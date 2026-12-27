import { Hono } from "hono";
import { z } from "zod";
import {
  type App,
  type C,
  sql,
  body,
  requireUser,
  refuse,
  ok,
  existingPassword,
  reauth,
} from "./core";
import { current, settings } from "./policy";
import { overview, providerInfo, table, cases } from "./analytics";
const app = new Hono<App>();
const reason = z.string().trim().min(4).max(300),
  id = z.uuid(),
  version = z.int().min(0);
const conflict = () =>
  refuse(409, "Unavailable or already changed. Refresh and check the record.");
async function change(
  c: C,
  stmt: D1PreparedStatement,
  action: string,
  detail: string,
  why: string,
  after: D1PreparedStatement[] = [],
) {
  const [result] = await c.env.DB.batch([
    stmt,
    sql(
      c,
      "INSERT INTO audit(actor,action,detail,reason) SELECT ?,?,?,? WHERE changes()>0",
      requireUser(c).id,
      action,
      detail,
      why,
    ),
    ...after,
  ]);
  if (!result!.meta.changes) conflict();
  return ok(c);
}
app.get("/table", async (c) => ok(c, await table(c)));
app.get("/overview", async (c) => ok(c, await overview(c)));
app.get("/provider", async (c) => ok(c, await providerInfo(c)));
app.get("/settings", async (c) => {
  requireUser(c, "platform.manage");
  return ok(c, await current(c));
});
app.post("/settings", async (c) => {
  requireUser(c, "platform.manage");
  const x = await body(
    c,
    z.strictObject({
      version,
      doc: settings,
      reason,
      current: existingPassword,
    }),
  );
  await reauth(c, x.current);
  const previous = await current(c);
  if (previous.version !== x.version) return conflict();
  const doc = JSON.stringify(x.doc);
  return change(
    c,
    x.version
      ? sql(
          c,
          "UPDATE platform SET version=version+1,doc=? WHERE id=1 AND version=?",
          doc,
          x.version,
        )
      : sql(c, "INSERT OR IGNORE INTO platform VALUES(1,1,?)", doc),
    "settings",
    JSON.stringify({ before: previous.doc, after: x.doc }),
    x.reason,
  );
});
app.post("/notice", async (c) => {
  requireUser(c, "operations.read");
  const date = z.int().min(0).max(253402300799);
  const x = await body(
    c,
    z.strictObject({
      id: id.optional(),
      version,
      title: z.string().trim().min(1).max(100),
      message: z.string().trim().min(1).max(800),
      kind: z.enum(["Information", "Warning", "Maintenance"]),
      audience: z.enum(["Everyone", "Members", "Visitors"]),
      starts: date,
      expires: date.nullable(),
      published: z.boolean(),
      dismissible: z.boolean(),
    }),
  );
  if ((x.expires !== null && x.expires <= x.starts) || !!x.id !== !!x.version)
    refuse(400, "Check the publication window.");
  const key = x.id ?? crypto.randomUUID(),
    values = [
      x.title,
      x.message,
      x.kind,
      x.audience,
      x.starts,
      x.expires,
      +x.published,
      +x.dismissible,
    ];
  return change(
    c,
    x.id
      ? sql(
          c,
          "UPDATE notices SET version=version+1,title=?,message=?,kind=?,audience=?,starts=?,expires=?,published=?,dismissible=? WHERE id=? AND version=?",
          ...values,
          key,
          x.version,
        )
      : sql(
          c,
          "INSERT INTO notices VALUES(?,1,?,?,?,?,?,?,?,?)",
          key,
          ...values,
        ),
    x.published ? "notice_publish" : "notice_draft",
    key + " v" + (x.version + 1),
    x.audience,
  );
});
app.post("/content", async (c) => {
  const u = requireUser(c, "operations.read");
  const x = await body(
    c,
    z.strictObject({
      id,
      version,
      reason,
      action: z.enum(["archive", "restore", "approve", "withdraw"]),
      kind: z.enum(["official", "quiz", "design"]),
    }),
  );
  const archive = x.action === "archive";
  if (x.kind === "design") {
    if (x.action !== "withdraw") return conflict();
    return change(
      c,
      sql(
        c,
        "UPDATE blueprints SET status='Rejected' WHERE id=? AND version=? AND status='Approved' AND owner<>?",
        x.id,
        x.version,
        u.id,
      ),
      "game_withdraw",
      x.id,
      x.reason,
    );
  }
  if (x.action === "withdraw") return conflict();
  if (x.action === "approve") {
    if (x.kind !== "official") return conflict();
    return change(
      c,
      sql(
        c,
        "UPDATE official_bank SET reviewer=? WHERE id=? AND version=? AND editor<>? AND reviewer IS NULL AND archived=0",
        u.id,
        x.id,
        x.version,
        u.id,
      ),
      "bank_approve",
      x.id + " v" + x.version,
      x.reason,
    );
  }
  const cmd =
    x.kind === "official"
      ? sql(
          c,
          "UPDATE official_bank SET archived=?,reviewer=NULL WHERE id=? AND version=? AND archived<>?",
          +archive,
          x.id,
          x.version,
          +archive,
        )
      : sql(
          c,
          "UPDATE works SET archived=? WHERE kind='quiz' AND deleted=0 AND id=? AND version=? AND archived<>? AND owner<>? AND EXISTS(SELECT 1 FROM releases WHERE work=works.id AND access='public' AND version=works.version)",
          +archive,
          x.id,
          x.version,
          +archive,
          u.id,
        );
  return change(
    c,
    cmd,
    x.kind + "_" + x.action,
    x.id + " v" + x.version,
    x.reason,
  );
});
app.post("/triage", async (c) => {
  const u = requireUser(c, "content.review");
  const x = await body(
    c,
    z.strictObject({
      id,
      version,
      status: z.enum(["Under review", "Resolved", "Rejected"]),
      notes: reason,
      reason,
    }),
  );
  const final = x.status !== "Under review";
  const stmt = sql(
    c,
    `INSERT INTO triage(id,status,reviewer,notes,version)
 SELECT id,?,?,?,1 FROM (${cases}) WHERE id=? AND actor<>? AND resolution IS NULL AND (?=0 OR EXISTS(SELECT 1 FROM triage WHERE id=? AND version=?))
 ON CONFLICT(id) DO UPDATE SET status=excluded.status,reviewer=excluded.reviewer,notes=excluded.notes,version=version+1,updated=unixepoch()
 WHERE version=? AND status='Under review'`,
    x.status,
    u.id,
    x.notes,
    x.id,
    u.id,
    x.version,
    x.id,
    x.version,
    x.version,
  );
  return change(
    c,
    stmt,
    "report_" + x.status,
    x.id,
    x.reason,
    final
      ? [
          sql(
            c,
            "UPDATE reports SET resolution=?,reviewer=? WHERE id=? AND resolution IS NULL AND changes()>0",
            x.reason,
            u.id,
            x.id,
          ),
        ]
      : [],
  );
});
app.post("/exclude", async (c) => {
  const u = requireUser(c, "operations.read");
  const x = await body(
    c,
    z.strictObject({ owner: id, event: z.string().min(1).max(160), reason }),
  );
  const r = await sql(
    c,
    "INSERT OR IGNORE INTO exclusions(owner,event,actor,reason) SELECT owner,event,?,? FROM activity WHERE owner=? AND event=?",
    u.id,
    x.reason,
    x.owner,
    x.event,
  ).run();
  if (!r.meta.changes) return conflict();
  return ok(c);
});
app.post("/close", async (c) => {
  const u = requireUser(c, "operations.read");
  const x = await body(
    c,
    z.strictObject({
      id: z.union([id, z.string().regex(/^[A-F0-9]{32}$/)]),
      kind: z.enum(["live", "game"]),
      reason,
    }),
  );
  const game = x.kind === "game";
  if (game !== /^[A-F0-9]{32}$/.test(x.id))
    refuse(400, "Check the room identifier.");
  const r = await sql(
    c,
    "INSERT INTO audit(actor,action,detail,reason) SELECT ?,?,?,? WHERE EXISTS(" +
      (game
        ? "SELECT 1 FROM games WHERE code=? AND phase IN ('lobby','playing')"
        : "SELECT 1 FROM live_rooms WHERE id=? AND phase IN ('lobby','running','paused')") +
      ")",
    u.id,
    x.kind + "_close_requested",
    x.id,
    x.reason,
    x.id,
  ).run();
  if (!r.meta.changes) return conflict();
  if (game) {
    if (!(await c.env.GAMES.getByName(x.id).moderateClose(x.id)))
      return conflict();
  } else await c.env.ROOMS.getByName(x.id).moderateClose();
  await sql(
    c,
    "INSERT INTO audit(actor,action,detail,reason) VALUES(?,?,?,?)",
    u.id,
    x.kind + "_close",
    x.id,
    x.reason,
  ).run();
  return ok(c);
});
export default app;
