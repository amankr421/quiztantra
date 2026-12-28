import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { Secret, TOTP } from "otpauth";
import { z } from "zod";
import { adminPasswordIssue } from "../../../packages/validation/password";
import {
  type C,
  type App,
  sql,
  body,
  ok,
  refuse,
  existingPassword,
  requireUser,
  staff,
  hashes,
  email,
  local,
  limit,
  cookie,
} from "./core";
import { digest, random, stamp } from "./security";
import { authBurst, checkLogin } from "./auth-limits";
const app = new Hono<App>();
const week = 604800,
  code = z.string().regex(/^\d{6}$/),
  credentials = { email, password: existingPassword };
const trustName = (c: C) => (local(c.env) ? "qt-trust" : "__Host-qt-trust");
const encoder = new TextEncoder();
const encode = (a: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(a)));
const decode = (s: string) => Uint8Array.from(atob(s), (v) => v.charCodeAt(0));
async function key(c: C) {
  const raw = c.env.TOTP_KEY;
  if (!raw || raw.length < 64)
    refuse(503, "Administrator encryption is not configured.");
  return crypto.subtle.importKey(
    "raw",
    await crypto.subtle.digest("SHA-256", encoder.encode(raw)),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
}
async function seal(c: C, id: string, secret: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(id) },
    await key(c),
    encoder.encode(secret),
  );
  return encode(iv.buffer) + "." + encode(data);
}
async function step(c: C, id: string, cipher: string, token: string) {
  const [iv, data] = cipher.split(".");
  const raw = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decode(iv!), additionalData: encoder.encode(id) },
    await key(c),
    decode(data!),
  );
  const now = Date.now();
  const delta = new TOTP({
    secret: new TextDecoder().decode(raw),
    period: 30,
    digits: 6,
    algorithm: "SHA1",
  }).validate({ token, timestamp: now, window: 1 });
  if (delta === null)
    refuse(
      403,
      "Invalid or expired authenticator code. Check your clock and use the latest code.",
    );
  return Math.floor(now / 30000) + delta;
}
export async function verifyCode(c: C, id: string, token: string) {
  await limit(c, "staff-factor", id, 10, 300);
  const secret = await sql(
    c,
    "SELECT secret FROM staff_factors WHERE user_id=?",
    id,
  ).first<string>("secret");
  if (!secret) refuse(403, "Set up an authenticator first.");
  const n = await step(c, id, secret, token);
  const r = await sql(
    c,
    "UPDATE staff_factors SET last_step=? WHERE user_id=? AND secret=? AND last_step<?",
    n,
    id,
    secret,
    n,
  ).run();
  if (!r.meta.changes)
    refuse(403, "That code has already been used. Wait for the next code.");
}
async function identify(c: C, p: { email: string; password: string }) {
  const row = await sql(
    c,
    `SELECT u.id,u.epoch,r.role,d.encoded,f.secret FROM users u JOIN user_roles r ON r.user_id=u.id JOIN credentials d ON d.user_id=u.id LEFT JOIN staff_factors f ON f.user_id=u.id WHERE u.email=? AND u.status='active' AND u.verified_at IS NOT NULL`,
    p.email,
  ).first<{
    id: string;
    epoch: number;
    encoded: string;
    role: string;
    secret: string | null;
  }>();
  const valid = await checkLogin(c, p.email, () =>
    hashes(c).matches(p.password, row?.encoded ?? ""),
  );
  if (!valid || !row)
    refuse(403, "Check the verified account email and password.");
  return row;
}
app.use("*", async (c, next) => {
  if (c.req.method === "POST") await authBurst(c, "staff");
  await next();
});
app.post("/begin", async (c) => {
  const p = await body(
    c,
    z.strictObject({
      ...credentials,
      proof: z.string().trim().max(64).default(""),
    }),
  );
  const u = await identify(c, p);
  await limit(c, "staff-setup", u.id, 10, 600);
  const grant = await sql(
    c,
    "SELECT role,actor FROM staff_invites WHERE user_id=? AND epoch=? AND expires>unixepoch()",
    u.id,
    u.epoch,
  ).first<{ role: string; actor: string | null }>();
  const reset = staff(u.role) && !!u.secret;
  if (reset) {
    if (code.safeParse(p.proof).success) await verifyCode(c, u.id, p.proof);
    else {
      await limit(c, "staff-recovery", u.id, 6, 600);
      const used = await sql(
        c,
        `UPDATE staff_factors SET recovery=json_remove(recovery,'$['||(SELECT key FROM json_each(recovery) WHERE value=?)||']') WHERE user_id=? AND secret=? AND EXISTS(SELECT 1 FROM json_each(recovery) WHERE value=?)`,
        await digest(p.proof),
        u.id,
        u.secret,
        await digest(p.proof),
      ).run();
      if (!used.meta.changes)
        refuse(
          403,
          "Enter a current authenticator code or an unused recovery code.",
        );
    }
  } else if (!grant)
    refuse(
      403,
      "Setup has not been authorized or has expired. Ask the owner for access.",
    );
  const secret = new Secret({ size: 20 }).base32,
    ticket = random();
  await sql(
    c,
    "INSERT OR REPLACE INTO staff_setup VALUES(?,?,?,?,?,?,unixepoch()+600)",
    u.id,
    await digest(ticket),
    u.epoch,
    reset ? u.role : grant!.role,
    reset ? u.id : grant!.actor,
    await seal(c, u.id, secret),
  ).run();
  return ok(c, { secret, ticket });
});
app.post("/finish", async (c) => {
  const p = await body(
    c,
    z.strictObject({
      ticket: z.string().length(64),
      password: existingPassword,
      confirm: existingPassword,
      code,
    }),
  );
  const problem = adminPasswordIssue(p.password);
  if (problem || p.password !== p.confirm)
    refuse(400, problem || "Passwords do not match.");
  const ticket = await digest(p.ticket);
  const entry = await sql(
    c,
    "SELECT user_id,secret FROM staff_setup WHERE ticket=? AND expires>unixepoch()",
    ticket,
  ).first<{ user_id: string; secret: string }>();
  if (!entry) refuse(403, "Setup expired. Start again.");
  const id = entry.user_id;
  await limit(c, "finish-setup", id, 10, 300);
  const n = await step(c, id, entry.secret, p.code);
  const codes = Array.from({ length: 8 }, () => random().slice(0, 32)),
    recovery = JSON.stringify(await Promise.all(codes.map(digest)));
  const encoded = await hashes(c).encode(p.password);
  // The activation trigger grants the invited role only on first enrollment.
  // Each following write depends on the successful conditional upsert.
  const [saved, changed] = await c.env.DB.batch([
    sql(
      c,
      `INSERT INTO staff_factors(user_id,secret,last_step,recovery)
 SELECT s.user_id,s.secret,?,? FROM staff_setup s JOIN users u ON u.id=s.user_id JOIN user_roles r ON r.user_id=u.id
 WHERE s.ticket=? AND s.expires>unixepoch() AND s.epoch=u.epoch AND u.status='active' AND u.verified_at IS NOT NULL
 AND ((s.actor=u.id AND r.role=s.role AND EXISTS(SELECT 1 FROM staff_factors WHERE user_id=u.id)) OR
 (EXISTS(SELECT 1 FROM staff_invites g WHERE g.user_id=u.id AND g.epoch=u.epoch AND g.role=s.role AND g.actor IS s.actor AND g.expires>unixepoch())
 AND ((s.actor IS NULL AND s.role='super_admin' AND NOT EXISTS(SELECT 1 FROM user_roles WHERE role='super_admin')) OR EXISTS(SELECT 1 FROM user_roles WHERE user_id=s.actor AND role='super_admin'))))
 ON CONFLICT(user_id) DO UPDATE SET secret=excluded.secret,last_step=excluded.last_step,recovery=excluded.recovery,changed=unixepoch()`,
      n,
      recovery,
      ticket,
    ),
    sql(
      c,
      "UPDATE credentials SET encoded=?,changed_at=unixepoch() WHERE user_id=? AND changes()>0",
      encoded,
      id,
    ),
    sql(
      c,
      "INSERT INTO audit(actor,target,action) SELECT ?,?,'authenticator_enrolled' WHERE changes()>0",
      id,
      id,
    ),
  ]);
  if (!saved!.meta.changes || !changed!.meta.changes)
    refuse(409, "Authorization changed or expired. Restart setup.");
  return ok(c, { codes });
});
app.post("/login", async (c) => {
  const p = await body(
    c,
    z.strictObject({
      ...credentials,
      code: z.union([code, z.literal("")]),
      remember: z.boolean(),
      trust: z.boolean(),
    }),
  );
  const u = await identify(c, p);
  if (!staff(u.role) || !u.secret)
    refuse(403, "An enrolled staff account is required.");
  const raw = random(),
    sid = crypto.randomUUID(),
    proof = getCookie(c, trustName(c)) ?? "";
  if (p.code) await verifyCode(c, u.id, p.code);
  else if (p.trust) refuse(403, "Enter a current code to trust this browser.");
  const trust = random(),
    remember = p.remember ? week : 43200;
  const [issued] = await c.env.DB.batch([
    sql(
      c,
      `INSERT INTO sessions(id,user_id,digest,epoch,expires_at,remembered,mfa,strong_at)
 SELECT ?,id,?,epoch,unixepoch()+?,?,1,? FROM users WHERE id=? AND epoch=? AND status='active' AND verified_at IS NOT NULL
 AND (?=1 OR EXISTS(SELECT 1 FROM trusted_browsers WHERE user_id=users.id AND digest=? AND expires>unixepoch()))`,
      sid,
      await digest(raw),
      remember,
      +p.remember,
      p.code ? stamp() : 0,
      u.id,
      u.epoch,
      +!!p.code,
      await digest(proof),
    ),
    sql(
      c,
      "DELETE FROM sessions WHERE id=? AND EXISTS(SELECT 1 FROM sessions WHERE id=?)",
      c.get("user")?.session ?? "",
      sid,
    ),
    sql(
      c,
      "DELETE FROM trusted_browsers WHERE user_id=? AND (expires<=unixepoch() OR (digest=? AND ?=1)) AND EXISTS(SELECT 1 FROM sessions WHERE id=?)",
      u.id,
      await digest(proof),
      +p.trust,
      sid,
    ),
    sql(
      c,
      "INSERT INTO trusted_browsers(id,user_id,digest,expires) SELECT ?,user_id,?,unixepoch()+604800 FROM sessions WHERE id=? AND ?=1",
      crypto.randomUUID(),
      await digest(trust),
      sid,
      +p.trust,
    ),
    sql(
      c,
      "INSERT INTO security_events(user_id,event) SELECT user_id,? FROM sessions WHERE id=?",
      p.code ? "admin_totp" : "admin_trusted",
      sid,
    ),
  ]);
  if (!issued!.meta.changes)
    refuse(
      403,
      "Enter your six-digit authenticator code. This browser is not trusted.",
    );
  const options = { path: "/", httpOnly: true, secure: !local(c.env) };
  setCookie(c, cookie(c), raw, {
    ...options,
    sameSite: "Lax",
    ...(p.remember ? { maxAge: week } : {}),
  });
  if (p.trust)
    setCookie(c, trustName(c), trust, {
      ...options,
      sameSite: "Strict",
      maxAge: week,
    });
  return ok(c);
});
app.get("/browsers", async (c) => {
  const u = requireUser(c, "content.review");
  return ok(
    c,
    (
      await sql(
        c,
        "SELECT id,created,expires,digest=? AS current FROM trusted_browsers WHERE user_id=? AND expires>unixepoch() ORDER BY created DESC",
        await digest(getCookie(c, trustName(c)) ?? ""),
        u.id,
      ).all()
    ).results,
  );
});
app.post("/forget", async (c) => {
  const u = requireUser(c, "content.review"),
    p = await body(c, z.strictObject({ id: z.uuid() }));
  await c.env.DB.batch([
    sql(c, "DELETE FROM trusted_browsers WHERE user_id=? AND id=?", u.id, p.id),
    sql(
      c,
      "INSERT INTO audit(actor,target,action) SELECT ?,?,'browser_revoked' WHERE changes()>0",
      u.id,
      u.id,
    ),
  ]);
  return ok(c);
});
export default app;
