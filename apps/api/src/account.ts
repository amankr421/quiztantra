import { adminPasswordIssue } from "../../../packages/validation/password";
import { existingPassword } from "./core";
import { Hono } from "hono";
import { z } from "zod";
import {
  body,
  changes,
  clear,
  hashes,
  name,
  ok,
  reauth,
  refuse,
  requireUser,
  same,
  sql,
  staff,
  type App,
} from "./core";
import { notify } from "./mail";
const me = new Hono<App>();
me.get("/", (c) => {
  const u = c.get("user");
  if (!u) return ok(c, null);
  const {
    id,
    name,
    email,
    verified,
    role,
    theme,
    enrolled,
    mfa,
    csrf,
    permissions,
  } = u;
  return ok(c, {
    id,
    name,
    email,
    verified,
    role,
    theme,
    enrolled: !!enrolled,
    mfa: !!mfa,
    csrf,
    permissions: staff(role) && !mfa ? [] : permissions.split(","),
  });
});
me.use("*", async (c, next) => {
  const u = requireUser(c);
  if (staff(u.role) && !u.mfa) refuse(403, "Use Admin Login first.");
  await next();
});
me.post("/profile", async (c) => {
  const u = requireUser(c);
  const data = await body(
    c,
    z.strictObject({ name, theme: z.enum(["system", "dark", "light"]) }),
  );
  await c.env.DB.batch([
    sql(
      c,
      "UPDATE profiles SET name=?,updated_at=unixepoch() WHERE user_id=?",
      data.name,
      u.id,
    ),
    sql(c, "UPDATE preferences SET theme=? WHERE user_id=?", data.theme, u.id),
  ]);
  return ok(c);
});
me.get("/sessions", async (c) => {
  const u = requireUser(c);
  const rows = await sql(
    c,
    `SELECT id,created_at,last_seen,expires_at,remembered,id=? AS is_current FROM sessions WHERE user_id=? AND expires_at>unixepoch() AND last_seen>unixepoch()-CASE remembered WHEN 1 THEN 604800 ELSE 1800 END ORDER BY created_at DESC`,
    u.session,
    u.id,
  ).all();
  return ok(c, rows.results);
});
me.post("/revoke", async (c) => {
  const u = requireUser(c);
  const { id } = await body(c, z.strictObject({ id: z.uuid() }));
  const result = await sql(
    c,
    "DELETE FROM sessions WHERE id=? AND user_id=?",
    id,
    u.id,
  ).run();
  if (!result.meta.changes) refuse(404, "Session not found.");
  if (id === u.session) clear(c);
  return ok(c);
});
me.post("/logout-all", async (c) => {
  const u = requireUser(c);
  await body(c, z.strictObject({}));
  await sql(c, "UPDATE users SET epoch=epoch+1 WHERE id=?", u.id).run();
  clear(c);
  return ok(c);
});
const current = existingPassword;
me.post("/password", async (c) => {
  const u = requireUser(c);
  const data = await body(
    c,
    z.strictObject({ current, ...changes }).refine(same),
  );
  if (staff(u.role) && adminPasswordIssue(data.password))
    refuse(400, adminPasswordIssue(data.password));
  const old = await reauth(c, data.current);
  const encoded = await hashes(c).encode(data.password);
  const changed = await sql(
    c,
    "UPDATE credentials SET encoded=?,changed_at=unixepoch() WHERE user_id=? AND encoded=? AND EXISTS(SELECT 1 FROM sessions WHERE id=?)",
    encoded,
    u.id,
    old,
    u.session,
  ).run();
  if (!changed.meta.changes) refuse(409, "Sign in and try again.");
  clear(c);
  notify(c, u.email);
  return ok(c);
});
me.post("/delete", async (c) => {
  const u = requireUser(c);
  const data = await body(
    c,
    z.strictObject({ current, confirm: z.literal("DELETE") }),
  );
  if (staff(u.role))
    refuse(403, "Transfer administrative duties before requesting deletion.");
  await reauth(c, data.current);
  const result = await sql(
    c,
    "UPDATE users SET status='deletion_requested' WHERE id=? AND epoch=? AND EXISTS(SELECT 1 FROM sessions WHERE id=?)",
    u.id,
    u.epoch,
    u.session,
  ).run();
  if (!result.meta.changes) refuse(409, "Sign in and try again.");
  clear(c);
  return ok(c, null, 202);
});
me.post("/export", async (c) => {
  const u = requireUser(c);
  const data = await body(c, z.strictObject({ current }));
  await reauth(c, data.current);
  const events = await sql(
    c,
    "SELECT event,at FROM security_events WHERE user_id=? ORDER BY at DESC",
    u.id,
  ).all();
  return ok(c, {
    email: u.email,
    name: u.name,
    role: u.role,
    theme: u.theme,
    verified: u.verified,
    events: events.results,
  });
});
export default me;
