import { passwordIssue } from "../../../packages/validation/password";
import type { Context } from "hono";
import type { Hasher } from "./security";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import { digest, random, stamp } from "./security";
export type Env = {
  DB: D1Database;
  GAMES: DurableObjectNamespace<import("./game").GameRoom>;
  ROOMS: DurableObjectNamespace<import("./room").ExamRoom>;
  SOLO: DurableObjectNamespace<import("./solo").Solo>;
  HASHER: DurableObjectNamespace<Hasher>;
  MODE: string;
  ORIGIN: string;
  PAGES_ORIGIN?: string;
  REDIRECT_WEB?: string;
  ASSETS?: Fetcher;
  MAIL_KEY?: string;
  QT_MAIL_KEY?: string;
  QT_MAIL_URL?: string;
  TOTP_KEY?: string;
  RATE_SECRET: string;
  LOCAL_MAIL?: Fetcher;
  LOCAL_AI?: Fetcher;
  AI?: Ai;
  AI_MODEL?: string;
  AI_DAILY?: string;
  AI_GLOBAL?: string;
};
export type User = {
  id: string;
  email: string;
  name: string;
  role: string;
  verified: number | null;
  theme: string;
  epoch: number;
  session: string;
  strong_at: number;
  mfa: number;
  enrolled: number;
  permissions: string;
  remembered: number;
  csrf: string;
};
export type App = {
  Bindings: Env;
  Variables: { requestId: string; user: User | null };
};
export type C = Context<App>;
export const local = (e: Env) =>
  e.MODE === "local" && /^http:\/\/localhost:(8787|8793)$/.test(e.ORIGIN);
export class Failure extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429 | 503,
    message: string,
  ) {
    super(message);
  }
}
export function refuse(status: Failure["status"], msg: string): never {
  throw new Failure(status, msg);
}
export function ok(c: C, data: unknown = null, status: 200 | 201 | 202 = 200) {
  return c.json({ data, requestId: c.get("requestId") }, status);
}
export const sql = (c: C, query: string, ...args: unknown[]) =>
  c.env.DB.prepare(query).bind(...args);
export async function body<T extends z.ZodType>(
  c: C,
  schema: T,
): Promise<z.output<T>> {
  const input = await c.req.json().catch(() => refuse(400, "Invalid JSON."));
  const parsed = schema.safeParse(input);
  if (!parsed.success) refuse(400, "Check the fields and try again.");
  return parsed.data;
}
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
export const name = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[^\p{Cc}]+$/u);
// Existing credentials only have a length bound, including legacy passphrases.
export const existingPassword = z
  .string()
  .min(1)
  .refine((v) => Array.from(v).length <= 128);
export const changes = {
  password: existingPassword.refine((v) => !passwordIssue(v)),
  confirm: existingPassword,
};
export const same = (x: { password: string; confirm: string }) =>
  x.password === x.confirm;
export const hashes = (c: C) => c.env.HASHER.getByName("auth-v1");
export async function limit(
  c: C,
  scope: string,
  key: string,
  max: number,
  seconds = 900,
) {
  if (!c.env.RATE_SECRET) refuse(503, "Service is not configured.");
  const bucket = await digest(c.env.RATE_SECRET + ":" + scope + ":" + key);
  const row = await sql(
    c,
    `INSERT INTO limits VALUES(?,1,unixepoch()+?)
 ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN until<=unixepoch() OR hits=0 THEN 1 ELSE hits+1 END,
 until=CASE WHEN until<=unixepoch() OR hits=0 THEN excluded.until ELSE until END
 WHERE hits<? OR until<=unixepoch() RETURNING until`,
    bucket,
    seconds,
    max,
  ).first<{ until: number }>();
  if (!row) {
    const remaining = await sql(
      c,
      "SELECT max(1, until-unixepoch()) AS remaining FROM limits WHERE bucket=?",
      bucket,
    ).first<number>("remaining");
    const wait = remaining ?? 1;
    c.header("Retry-After", String(wait));
    if (
      [
        "register",
        "/resend",
        "/reset-request",
        "failed-email-short",
        "failed-email-long",
      ].includes(scope)
    )
      c.header("X-Retry-Scope", "email");
    if (local(c.env))
      console.warn("Rate limit", c.get("requestId"), scope, 429, wait);
    const message = scope.startsWith("failed-email")
      ? "Several sign-in attempts failed. You can reset your password or wait."
      : scope === "register" || scope === "/resend"
        ? "Check your inbox and spam folder for verification instructions."
        : scope === "/reset-request"
          ? "Check your inbox and spam folder for a reset link."
          : scope === "verify"
            ? "Check your registration password or request a new verification message."
            : "This action is temporarily limited.";
    refuse(429, message);
  }
  return { bucket, until: row.until };
}
export const cookie = (c: C) => (local(c.env) ? "qt-local" : "__Host-qt");
export const clear = (c: C) =>
  deleteCookie(c, cookie(c), {
    path: "/",
    secure: !local(c.env),
    httpOnly: true,
    sameSite: "Lax",
  });
export const token = (c: C) => getCookie(c, cookie(c));
export const sessionActive =
  "s.epoch=u.epoch AND u.status='active' AND s.expires_at>unixepoch() AND s.last_seen>unixepoch()-CASE s.remembered WHEN 1 THEN 604800 ELSE 1800 END";
export async function lookup(c: C): Promise<User | null> {
  const raw = token(c);
  if (!raw || !/^[0-9a-f]{64}$/.test(raw)) return null;
  const u = await sql(
    c,
    `SELECT u.id,u.email,u.verified_at verified,u.epoch,p.name,t.theme,r.role,s.id session,s.strong_at,s.mfa,s.remembered,s.last_seen,
 EXISTS(SELECT 1 FROM passkeys WHERE user_id=u.id) enrolled,
 (SELECT group_concat(permission) FROM role_permissions WHERE role=r.role) permissions
 FROM sessions s JOIN users u ON u.id=s.user_id JOIN profiles p ON p.user_id=u.id
 JOIN preferences t ON t.user_id=u.id JOIN user_roles r ON r.user_id=u.id
 WHERE s.digest=? AND ${sessionActive}`,
    await digest(raw),
  ).first<User & { last_seen: number }>();
  if (!u) return null;
  if (u.last_seen < stamp() - 300)
    await sql(
      c,
      "UPDATE sessions SET last_seen=unixepoch() WHERE id=?",
      u.session,
    ).run();
  return { ...u, csrf: await digest("csrf:" + raw) };
}
export function requireUser(c: C, permission?: string) {
  const u = c.get("user");
  if (!u) refuse(401, "Please sign in again.");
  if (
    permission &&
    (!u.mfa || !u.verified || !u.permissions.split(",").includes(permission))
  )
    refuse(403, "Access denied.");
  if (
    permission &&
    staff(u.role) &&
    c.req.method === "POST" &&
    c.req.path !== "/api/v1/staff/forget" &&
    u.strong_at < stamp() - 600
  )
    refuse(
      403,
      "Sign in again at Admin Login with a fresh authenticator code before making administrative changes.",
    );
  return u;
}
export const staff = (role: string) =>
  role === "moderator" || role === "admin" || role === "super_admin";
export async function issue(
  c: C,
  id: string,
  epoch: number,
  remember: boolean,
  mfa = false,
) {
  const raw = random(),
    sid = crypto.randomUUID(),
    ttl = remember ? 2592000 : 43200;
  const existing = c.get("user");
  const [inserted] = await c.env.DB.batch([
    sql(
      c,
      `INSERT INTO sessions(id,user_id,digest,epoch,expires_at,remembered,mfa)
 SELECT ?,id,?,epoch,unixepoch()+?,?,? FROM users WHERE id=? AND epoch=? AND status='active'
 AND (?=0 OR EXISTS(SELECT 1 FROM sessions WHERE id=? AND user_id=users.id AND expires_at>unixepoch()))`,
      sid,
      await digest(raw),
      ttl,
      +remember,
      +mfa,
      id,
      epoch,
      +mfa,
      existing?.session ?? "",
    ),
    sql(
      c,
      "DELETE FROM sessions WHERE id=? AND EXISTS(SELECT 1 FROM sessions WHERE id=?)",
      existing?.session ?? "",
      sid,
    ),
    sql(
      c,
      "INSERT INTO security_events(user_id,event) SELECT user_id,? FROM sessions WHERE id=?",
      mfa ? "mfa_verified" : "login",
      sid,
    ),
  ]);
  if (!inserted!.meta.changes) refuse(401, "Please sign in again.");
  setCookie(c, cookie(c), raw, {
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    secure: !local(c.env),
    ...(remember ? { maxAge: ttl } : {}),
  });
}
export async function reauth(c: C, current: string) {
  const u = requireUser(c);
  if (staff(u.role) && (!u.mfa || u.strong_at < stamp() - 600))
    refuse(
      403,
      "Sign in again at Admin Login with a current authenticator code, then retry within 10 minutes.",
    );
  await limit(c, "reauth", u.id, 8);
  const stored = await sql(
    c,
    "SELECT encoded FROM credentials WHERE user_id=?",
    u.id,
  ).first<string>("encoded");
  if (!stored || !(await hashes(c).matches(current, stored)))
    refuse(403, "Check your current password.");
  return stored;
}
