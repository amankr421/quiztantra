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
type Purpose = "enroll" | "rotate" | "recover";
async function ticketDigest(c: C, purpose: Purpose, raw: string) {
  const session = purpose === "recover" ? "" : requireUser(c).session;
  return digest(purpose + ":" + session + ":" + raw);
}
async function prepare(
  c: C,
  u: { id: string; epoch: number },
  role: string,
  actor: string | null,
  purpose: Purpose,
) {
  const secret = new Secret({ size: 20 }).base32,
    ticket = random();
  await sql(
    c,
    "INSERT OR REPLACE INTO staff_setup VALUES(?,?,?,?,?,?,unixepoch()+600)",
    u.id,
    await ticketDigest(c, purpose, ticket),
    u.epoch,
    role,
    actor,
    await seal(c, u.id, secret),
  ).run();
  return ok(c, { secret, ticket });
}
async function invitation(c: C, u: { id: string; epoch: number }) {
  return sql(
    c,
    `SELECT role,actor FROM staff_invites WHERE user_id=? AND epoch=? AND expires>unixepoch() AND NOT EXISTS(SELECT 1 FROM staff_factors WHERE user_id=staff_invites.user_id)
 AND ((actor IS NULL AND role='super_admin' AND NOT EXISTS(SELECT 1 FROM user_roles WHERE role='super_admin'))
 OR EXISTS(SELECT 1 FROM user_roles r JOIN users u ON u.id=r.user_id WHERE r.user_id=staff_invites.actor AND r.role='super_admin' AND u.status='active'))`,
    u.id,
    u.epoch,
  ).first<{ role: string; actor: string | null }>();
}
app.get("/eligibility", async (c) =>
  ok(c, { eligible: !!(await invitation(c, requireUser(c))) }),
);
app.post("/begin", async (c) => {
  const current = requireUser(c);
  const p = await body(c, z.strictObject(credentials));
  const grant = await invitation(c, current);
  if (!grant || p.email !== current.email)
    refuse(403, "No active enrollment authorization. Contact the owner.");
  const u = await identify(c, p);
  await limit(c, "staff-setup", u.id, 10, 600);
  if (u.secret || current.id !== u.id || current.epoch !== u.epoch)
    refuse(403, "No active enrollment authorization. Contact the owner.");
  return prepare(c, u, grant.role, grant.actor, "enroll");
});
app.post("/rotate", async (c) => {
  const u = requireUser(c);
  if (!staff(u.role) || !u.mfa || !u.verified)
    refuse(403, "Use Admin Login first.");
  const p = await body(c, z.strictObject({ password: existingPassword, code }));
  await limit(c, "staff-setup", u.id, 10, 600);
  const account = await identify(c, { email: u.email, password: p.password });
  if (account.id !== u.id || account.epoch !== u.epoch)
    refuse(403, "Sign in again.");
  await verifyCode(c, u.id, p.code);
  return prepare(c, u, u.role, u.id, "rotate");
});
app.post("/recover", async (c) => {
  const p = await body(
    c,
    z.strictObject({
      ...credentials,
      token: z.string().regex(/^[0-9a-f]{64}$/),
      proof: z
        .string()
        .trim()
        .regex(/^[0-9a-f]{32}$/),
    }),
  );
  const u = await identify(c, p);
  if (!staff(u.role) || !u.secret) refuse(403, "Recovery unavailable.");
  await limit(c, "staff-recovery", u.id, 6, 600);
  const hash = await digest(p.token),
    proof = await digest(p.proof);
  // Consume both independent proofs once, for the same active credential epoch.
  const [used] = await c.env.DB.batch([
    sql(
      c,
      `UPDATE staff_factors SET recovery=json_remove(recovery,'$['||(SELECT key FROM json_each(recovery) WHERE value=?)||']')
 WHERE user_id=? AND secret=? AND EXISTS(SELECT 1 FROM json_each(recovery) WHERE value=?)
 AND EXISTS(SELECT 1 FROM tokens t JOIN users u ON u.id=t.user_id WHERE t.user_id=staff_factors.user_id AND t.digest=? AND t.purpose='reset' AND t.expires_at>unixepoch() AND u.epoch=? AND u.status='active')`,
      proof,
      u.id,
      u.secret,
      proof,
      hash,
      u.epoch,
    ),
    sql(c, "DELETE FROM tokens WHERE digest=? AND changes()>0", hash),
    sql(
      c,
      "INSERT INTO audit(actor,target,action) SELECT ?,?,'staff_recovery_started' WHERE changes()>0",
      u.id,
      u.id,
    ),
  ]);
  if (!used!.meta.changes)
    refuse(403, "Use a valid email link and an unused recovery code.");
  return prepare(c, u, u.role, u.id, "recover");
});
app.post("/finish", async (c) => {
  const p = await body(
    c,
    z.strictObject({
      ticket: z.string().length(64),
      purpose: z.enum(["enroll", "recover", "rotate"]).default("enroll"),
      password: existingPassword.optional(),
      confirm: existingPassword.optional(),
      code,
    }),
  );
  const initial = p.purpose === "enroll";
  if (initial) {
    const problem = adminPasswordIssue(p.password ?? "");
    if (problem || p.password !== p.confirm)
      refuse(400, problem || "Passwords do not match.");
  }
  const ticket = await ticketDigest(c, p.purpose, p.ticket);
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
  const session = c.get("user");
  // Enrollment can only insert. Replacement can only update the existing factor.
  const save = initial
    ? sql(
        c,
        `INSERT INTO staff_factors(user_id,secret,last_step,recovery)
 SELECT s.user_id,s.secret,?,? FROM staff_setup s JOIN users u ON u.id=s.user_id
 JOIN staff_invites g ON g.user_id=u.id AND g.epoch=u.epoch AND g.role=s.role AND g.actor IS s.actor AND g.expires>unixepoch()
 WHERE s.ticket=? AND s.expires>unixepoch() AND s.epoch=u.epoch AND u.status='active' AND u.verified_at IS NOT NULL
 AND EXISTS(SELECT 1 FROM sessions WHERE user_id=u.id AND id=? AND epoch=u.epoch AND expires_at>unixepoch()) AND NOT EXISTS(SELECT 1 FROM staff_factors WHERE user_id=u.id)
 AND ((s.actor IS NULL AND s.role='super_admin' AND NOT EXISTS(SELECT 1 FROM user_roles WHERE role='super_admin'))
 OR EXISTS(SELECT 1 FROM user_roles r JOIN users a ON a.id=r.user_id WHERE r.user_id=s.actor AND r.role='super_admin' AND a.status='active'))`,
        n,
        recovery,
        ticket,
        session?.session ?? "",
      )
    : sql(
        c,
        `UPDATE staff_factors SET secret=?,last_step=?,recovery=?,changed=unixepoch() WHERE user_id=?
 AND EXISTS(SELECT 1 FROM staff_setup s JOIN users u ON u.id=s.user_id JOIN user_roles r ON r.user_id=u.id
 WHERE s.ticket=? AND s.user_id=staff_factors.user_id AND s.actor=u.id AND s.role=r.role AND s.expires>unixepoch()
 AND s.epoch=u.epoch AND u.status='active' AND u.verified_at IS NOT NULL
 AND (?='recover' OR EXISTS(SELECT 1 FROM sessions x WHERE x.id=? AND x.user_id=u.id AND x.epoch=u.epoch AND x.mfa=1 AND x.expires_at>unixepoch())))`,
        entry.secret,
        n,
        recovery,
        id,
        ticket,
        p.purpose,
        session?.session ?? "",
      );
  const [saved, changed] = await c.env.DB.batch([
    save,
    initial
      ? sql(
          c,
          "UPDATE credentials SET encoded=?,changed_at=unixepoch() WHERE user_id=? AND changes()>0",
          await hashes(c).encode(p.password!),
          id,
        )
      : sql(c, "UPDATE users SET epoch=epoch+1 WHERE id=? AND changes()>0", id),
    sql(
      c,
      "INSERT INTO audit(actor,target,action) SELECT ?,?,? WHERE changes()>0",
      id,
      id,
      initial
        ? "authenticator_enrolled"
        : p.purpose === "rotate"
          ? "authenticator_replaced"
          : "authenticator_recovered",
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
  if (Array.from(p.password).length < 12 || !staff(u.role) || !u.secret)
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
