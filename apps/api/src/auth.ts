import { verifyCode } from "./staff-auth";
import { adminPasswordIssue } from "../../../packages/validation/password";
import { staff } from "./core";
import { existingPassword } from "./core";
import { Hono } from "hono";
import { z } from "zod";
import {
  body,
  changes,
  clear,
  email,
  hashes,
  issue,
  limit,
  name,
  ok,
  refuse,
  requireUser,
  same,
  sql,
  type App,
  type C,
} from "./core";
import { digest } from "./security";
import { notify, sendLink, otpDigest } from "./mail";
import { authBurst, checkLogin, registration } from "./auth-limits";
const auth = new Hono<App>();
for (const action of [
  "login",
  "register",
  "verify",
  "reset",
  "resend",
  "reset-request",
  "logout",
]) {
  auth.use("/" + action, async (c, next) => {
    await authBurst(c, action);
    await next();
  });
}
const accepted = (c: C) => ok(c, { accepted: true }, 202);
const token = z.string().regex(/^[0-9a-f]{64}$/);
const invalid = () =>
  refuse(400, "This link is invalid or expired. Request a new link.");
auth.post("/register", async (c) => {
  const data = await body(
    c,
    z
      .strictObject({ name, email, ...changes, accepted: z.literal(true) })
      .refine(same),
  );
  await registration(c, data.email);
  const encoded = await hashes(c).encode(data.password);
  const id = crypto.randomUUID();
  const [user] = await c.env.DB.batch([
    sql(
      c,
      "INSERT INTO users(id,email,accepted_at,notice_version) VALUES(?,?,unixepoch(),'preview-2') ON CONFLICT(email) DO NOTHING",
      id,
      data.email,
    ),
    sql(
      c,
      "INSERT INTO credentials SELECT id,?,unixepoch() FROM users WHERE id=?",
      encoded,
      id,
    ),
    sql(
      c,
      "INSERT INTO profiles(user_id,name) SELECT id,? FROM users WHERE id=?",
      data.name,
      id,
    ),
  ]);
  if (user!.meta.changes)
    c.executionCtx.waitUntil(sendLink(c, data.email, "verify"));
  return accepted(c);
});
auth.post("/login", async (c) => {
  const data = await body(
    c,
    z.strictObject({
      email,
      password: existingPassword,
      remember: z.boolean().default(false),
    }),
  );
  const row = await sql(
    c,
    "SELECT id,epoch,status,verified_at,encoded FROM users JOIN credentials ON user_id=id WHERE email=?",
    data.email,
  ).first<{
    id: string;
    epoch: number;
    status: string;
    verified_at: number | null;
    encoded: string;
  }>();
  const matches = await checkLogin(c, data.email, () =>
    hashes(c).matches(data.password, row?.encoded ?? ""),
  );
  if (!matches || !row || row.status !== "active") {
    if (row)
      await sql(
        c,
        "INSERT INTO security_events(user_id,event) VALUES(?,'login_failed')",
        row.id,
      ).run();
    refuse(401, "Check your sign-in details or account access.");
  }
  if (!row.verified_at) refuse(403, "Verify your email before signing in.");
  await issue(c, row.id, row.epoch, data.remember);
  return ok(c);
});
for (const path of ["/resend", "/reset-request"] as const) {
  auth.post(path, async (c) => {
    const data = await body(
      c,
      z.strictObject({ email, staffOnly: z.boolean().optional() }),
    );
    await limit(c, path, data.email, 4, 3600);
    c.executionCtx.waitUntil(
      sendLink(
        c,
        data.email,
        path === "/resend" ? "verify" : "reset",
        path === "/reset-request" && data.staffOnly,
      ),
    );
    return accepted(c);
  });
}
auth.post("/verify", async (c) => {
  const data = await body(
    c,
    z.union([
      z.strictObject({ token, password: existingPassword }),
      z.strictObject({
        email,
        code: z.string().regex(/^[0-9]{6}$/),
        password: existingPassword,
      }),
    ]),
  );
  const bad = () =>
    refuse(400, "Check your code and password or request a new code.");
  if ("code" in data) await limit(c, "verify-otp", data.email, 6, 600);
  const hash =
    "code" in data
      ? await otpDigest(c.env, data.email, data.code)
      : await digest(data.token);
  const stored = await sql(
    c,
    "SELECT encoded FROM credentials JOIN tokens USING(user_id) WHERE digest=? AND purpose='verify' AND expires_at>unixepoch()",
    hash,
  ).first<string>("encoded");
  if (!stored) return "code" in data ? bad() : invalid();
  await limit(c, "verify", hash, 6);
  if (!(await hashes(c).matches(data.password, stored!))) {
    if ("code" in data) return bad();
    refuse(400, "Check the registration password or request a new link.");
  }
  const result = await sql(
    c,
    `UPDATE users SET verified_at=unixepoch() WHERE status='active' AND verified_at IS NULL AND id IN
 (SELECT user_id FROM tokens WHERE digest=? AND purpose='verify' AND expires_at>unixepoch())`,
    hash,
  ).run();
  if (!result.meta.changes) return "code" in data ? bad() : invalid();
  return ok(c);
});
auth.post("/reset-policy", async (c) => {
  await authBurst(c, "reset-policy");
  const p = await body(c, z.strictObject({ token }));
  const role = await sql(
    c,
    "SELECT role FROM tokens JOIN user_roles USING(user_id) WHERE digest=? AND purpose='reset' AND expires_at>unixepoch()",
    await digest(p.token),
  ).first<string>("role");
  return ok(c, { admin: staff(role ?? "") });
});
auth.post("/reset", async (c) => {
  const data = await body(
    c,
    z
      .strictObject({ token, ...changes, code: z.string().max(6).optional() })
      .refine(same),
  );
  const hash = await digest(data.token);
  const row = await sql(
    c,
    "SELECT email,role,id FROM tokens JOIN users ON tokens.user_id=users.id JOIN user_roles ON user_roles.user_id=users.id WHERE digest=? AND purpose='reset' AND expires_at>unixepoch() AND status='active'",
    hash,
  ).first<{ email: string; role: string; id: string }>();
  if (!row) return invalid();
  await limit(c, "reset-token", hash, 6);
  if (staff(row.role)) {
    const problem = adminPasswordIssue(data.password);
    if (problem) refuse(400, problem);
    if (!data.code || !/^\d{6}$/.test(data.code))
      refuse(403, "Enter the six-digit authenticator code.");
    await verifyCode(c, row.id, data.code);
  }
  const encoded = await hashes(c).encode(data.password);
  const result = await sql(
    c,
    `UPDATE credentials SET encoded=?,changed_at=unixepoch() WHERE user_id IN
 (SELECT user_id FROM tokens WHERE digest=? AND purpose='reset' AND expires_at>unixepoch())`,
    encoded,
    hash,
  ).run();
  if (!result.meta.changes) invalid();
  notify(c, row.email);
  return ok(c);
});
auth.post("/logout", async (c) => {
  await body(c, z.strictObject({}));
  const u = requireUser(c);
  await sql(c, "DELETE FROM sessions WHERE id=?", u.session).run();
  clear(c);
  return ok(c);
});
export default auth;
