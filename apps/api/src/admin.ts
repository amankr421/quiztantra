import { existingPassword } from "./core";
import { Hono } from "hono";
import { z } from "zod";
import { body, ok, reauth, refuse, requireUser, sql, type App } from "./core";
import operations from "./operations";
const admin = new Hono<App>();
admin.route("/", operations);
const columns = `SELECT u.id,u.email,p.name,u.status,u.verified_at,u.created_at,r.role,
 (SELECT max(last_seen) FROM sessions WHERE user_id=u.id) seen,
 (SELECT count(*) FROM attempts WHERE student=u.id) attempts,
 (SELECT count(*) FROM works WHERE owner=u.id AND kind='quiz' AND deleted=0) quizzes,
 (SELECT count(*) FROM practice WHERE owner=u.id) practice,
 EXISTS(SELECT 1 FROM staff_factors WHERE user_id=u.id) enrolled,(SELECT role FROM staff_invites WHERE user_id=u.id AND expires>unixepoch()) invited,
 (SELECT group_concat(permission) FROM role_permissions WHERE role=r.role) permissions
 FROM users u JOIN profiles p ON p.user_id=u.id JOIN user_roles r ON r.user_id=u.id`;
admin.get("/users", async (c) => {
  requireUser(c, "users.read");
  const page = Number(c.req.query("page") ?? 1);
  const q = (c.req.query("q") ?? "").trim().toLowerCase();
  if (!Number.isInteger(page) || page < 1 || page > 10000 || q.length > 100)
    refuse(400, "Invalid search.");
  const status = c.req.query("status") || "",
    role = c.req.query("role") || "";
  const [total, rows, roles] = await c.env.DB.batch<Record<string, unknown>>([
    sql(
      c,
      "SELECT count(*) total,count(CASE WHEN status='active' THEN 1 END) active FROM users",
    ),
    sql(
      c,
      columns +
        " WHERE (?='' OR u.status=? OR (?='verified' AND verified_at IS NOT NULL) OR (?='unverified' AND verified_at IS NULL)) AND (?='' OR r.role=?) AND (instr(lower(u.email),?) OR instr(lower(p.name),?) OR u.id=?) ORDER BY u.created_at DESC,u.id LIMIT 11 OFFSET ?",
      status,
      status,
      status,
      status,
      role,
      role,
      q,
      q,
      q,
      (page - 1) * 10,
    ),
    sql(
      c,
      "SELECT role,group_concat(permission) permissions FROM role_permissions GROUP BY role",
    ),
  ]);
  return ok(c, {
    ...total!.results[0],
    users: rows!.results.slice(0, 10),
    more: rows!.results.length > 10,
    roles: roles!.results,
  });
});
admin.get("/users/:id", async (c) => {
  requireUser(c, "users.read");
  const user = await sql(
    c,
    columns + " WHERE u.id=?",
    c.req.param("id"),
  ).first();
  if (!user) refuse(404, "User not found.");
  return ok(c, user);
});
admin.get("/audit", async (c) => {
  requireUser(c, "audit.read");
  return ok(
    c,
    (
      await sql(
        c,
        "SELECT id,actor,target,action,detail,at FROM audit ORDER BY id DESC LIMIT 50",
      ).all()
    ).results,
  );
});
admin.post("/permission", async (c) => {
  const u = requireUser(c, "roles.grant");
  const { current, permission, enabled } = await body(
    c,
    z.strictObject({
      current: existingPassword,
      permission: z.enum(["users.manage", "audit.read"]),
      enabled: z.boolean(),
      confirm: z.literal(true),
    }),
  );
  await reauth(c, current);
  const result = await sql(
    c,
    `INSERT INTO audit(actor,action,detail)
 SELECT user_id,?,? FROM sessions JOIN user_roles USING(user_id)
 WHERE id=? AND mfa=1 AND role='super_admin' AND expires_at>unixepoch()
 AND EXISTS(SELECT 1 FROM role_permissions WHERE role='admin' AND permission=?)!=?`,
    enabled ? "grant_admin" : "restrict_admin",
    permission,
    u.session,
    permission,
    +enabled,
  ).run();
  if (!result.meta.changes)
    refuse(409, "Permission unchanged. Refresh and try again.");
  return ok(c);
});
admin.post("/action", async (c) => {
  const u = requireUser(c, "users.manage");
  const data = await body(
    c,
    z.strictObject({
      id: z.uuid(),
      action: z.enum(["suspend", "restore", "revoke", "role"]),
      reason: z.string().trim().min(4).max(300).optional(),
      role: z
        .enum(["student", "teacher", "moderator", "admin", "super_admin"])
        .optional(),
      confirm: z.literal(true),
      current: existingPassword,
    }),
  );
  const role = data.action === "role";
  if (role !== !!data.role || u.id === data.id)
    refuse(403, "Action is not permitted.");
  if (data.action === "suspend" && !data.reason)
    refuse(403, "Give a suspension reason.");
  if (
    data.role === "moderator" ||
    data.role === "admin" ||
    data.role === "super_admin"
  )
    requireUser(c, "roles.grant");
  await reauth(c, data.current);
  // An audit row and its trigger effects commit together. Recheck both roles and actor session at write time.
  const result = await sql(
    c,
    `INSERT INTO audit(actor,target,action,detail,reason)
 SELECT ?,u.id,CASE WHEN ?='role' AND ? IN ('moderator','admin','super_admin') AND NOT EXISTS(SELECT 1 FROM staff_factors WHERE user_id=u.id) THEN 'invite_staff' ELSE ? END,?,? FROM users u JOIN user_roles r ON r.user_id=u.id
 WHERE u.id=? AND u.status!='deletion_requested'
 AND EXISTS(SELECT 1 FROM sessions s JOIN user_roles a ON s.user_id=a.user_id
 WHERE s.id=? AND s.mfa=1 AND s.expires_at>unixepoch() AND a.role=?
 AND (a.role='super_admin' OR (a.role='admin' AND r.role IN ('student','teacher'))))
 AND (?!='role' OR (r.role!=? AND u.status='active' AND (? NOT IN ('moderator','admin','super_admin') OR u.verified_at IS NOT NULL)))
 AND (?!='restore' OR u.status='suspended') AND (?!='suspend' OR u.status='active')`,
    u.id,
    data.action,
    data.role ?? null,
    data.action,
    data.role ?? null,
    data.reason ?? null,
    data.id,
    u.session,
    u.role,
    data.action,
    data.role ?? null,
    data.role ?? null,
    data.action,
    data.action,
  ).run();
  if (!result.meta.changes)
    refuse(403, "Check permissions, status and email verification.");
  return ok(c);
});
export default admin;
