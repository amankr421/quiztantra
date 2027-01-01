import { discover, live, windowSQL } from "./discovery";
import { Hono } from "hono";
import { z } from "zod";
import {
  body,
  ok,
  sql,
  refuse,
  limit,
  requireUser,
  staff,
  type App,
  type C,
} from "./core";
import { digest, random } from "./security";
import {
  question,
  quiz,
  issue,
  normal,
  grants,
  publishIssue,
  type Doc,
  type Question,
  type Quiz,
} from "../../../packages/validation/studio";
const app = new Hono<App>();
const id = z.uuid(),
  base = { id, version: z.int().positive() };
export function owner(c: C) {
  const u = requireUser(c);
  if (
    !u.permissions.split(",").includes("quiz.private") ||
    (staff(u.role) && !u.mfa)
  )
    refuse(403, "Verify access first.");
  return u.id;
}
import { policy } from "./policy";
const official = (c: C) => {
  if (c.req.query("bank") !== "official") return false;
  requireUser(c, "operations.read");
  return true;
};
const moderator = (c: C) => requireUser(c, "content.review").id;
const missing = () => refuse(404, "Content unavailable.");
const conflict = () => refuse(409, "Content changed. Reload before saving.");
const details = (manage = false) =>
  `SELECT ${manage ? "w.updated," : ""}w.id,w.version,w.doc,w.archived,r.state,r.reason,r.version published,r.access publishedAccess,r.id release FROM works w LEFT JOIN releases r ON r.rowid=(SELECT max(rowid) FROM releases WHERE work=w.id)`;
type Row = {
  id: string;
  version: number;
  doc: string;
  archived: number;
  release: string | null;
  publishedAccess: string | null;
  state: string | null;
  reason: string | null;
  published: number | null;
};
async function mine(c: C, key: string) {
  const r = await sql(
    c,
    details() +
      " WHERE w.id=? AND w.owner=? AND w.deleted=0 AND NOT EXISTS(SELECT 1 FROM official_tests WHERE work=w.id)",
    key,
    owner(c),
  ).first<Row>();
  if (!r) return missing();
  return { ...r, doc: JSON.parse(r.doc) as Doc };
}
export async function validTerms(c: C, docs: Doc[]) {
  const list = await sql(c, "SELECT id FROM taxonomy WHERE retired=0").all<{
    id: number;
  }>();
  const allowed = new Set(list.results.map((t) => t.id));
  if (docs.some((d) => !allowed.has(d.category)))
    refuse(400, "Choose an active category or subject.");
}
export async function questions(c: C, q: Quiz, who: string, active = false) {
  if (!q.items.length) return [];
  const rows = await sql(
    c,
    `SELECT r.doc,w.archived,w.deleted FROM json_each(?) j
 JOIN revisions r ON r.work=json_extract(j.value,'$.id') AND r.version=json_extract(j.value,'$.version')
 JOIN works w ON w.id=r.work WHERE w.owner=? AND w.kind='question' ORDER BY CAST(j.key AS INTEGER)`,
    JSON.stringify(q.items),
    who,
  ).all<{ doc: string; archived: number; deleted: number }>();
  if (
    rows.results.length !== q.items.length ||
    (active && rows.results.some((t) => t.deleted || t.archived))
  )
    refuse(400, "Remove unavailable questions before publishing.");
  return rows.results.map((t) => JSON.parse(t.doc) as Question);
}
export const fp = (q: Question) =>
  digest(
    normal(q.title) + "\n" + normal(q.math) + "\n" + q.code + "\n" + q.image,
  );
export async function duplicates(c: C, keys: string[], skip = "") {
  const rows = await sql(
    c,
    official(c)
      ? "SELECT fingerprint FROM official_bank WHERE id<>? AND fingerprint IN (SELECT value FROM json_each(?))"
      : "SELECT fingerprint FROM works WHERE owner=? AND deleted=0 AND id<>? AND fingerprint IN (SELECT value FROM json_each(?))",
    ...(official(c) ? [] : [owner(c)]),
    skip,
    JSON.stringify(keys),
  ).all<{ fingerprint: string }>();
  const seen = new Set(rows.results.map((r) => r.fingerprint));
  return keys.map((k) => {
    const dup = seen.has(k);
    seen.add(k);
    return dup;
  });
}
async function write<T>(run: () => Promise<T>) {
  try {
    return await run();
  } catch (e) {
    if (String(e).includes("UNIQUE constraint"))
      refuse(409, "A matching record already exists.");
    throw e;
  }
}
// Avoid sharing capacity across unrelated operations. Match only fixed route
// names so arbitrary URLs cannot create unlimited counter keys.
const budgets = new Map<string, [number, number]>([
  ["save", [600, 90]],
  ["open", [300, 120]],
  ["action", [240, 60]],
  ["import", [100, 20]],
  ["report", [60, 10]],
  ["bookmark", [240, 60]],
  ["term", [120, 40]],
  ["review", [120, 40]],
]);
app.use("*", async (c, next) => {
  const path = c.req.path.slice("/api/v1/studio/".length);
  const caps = budgets.get(path);
  if (c.req.method === "POST" && caps) {
    const net = c.req.header("cf-connecting-ip") ?? "local";
    await limit(c, "studio-net-" + path, net, caps[0], 60);
    const uid = path === "open" ? c.get("user")?.id : owner(c);
    // Imports and reports have their own longer windows below.
    if (uid && path !== "import" && path !== "report" && path !== "action")
      await limit(c, "studio-user-" + path, uid, caps[1], 60);
  }
  await next();
});
app.get("/terms", async (c) =>
  ok(
    c,
    (await sql(c, "SELECT * FROM taxonomy ORDER BY depth,position,name").all())
      .results,
  ),
);
app.get("/works", async (c) => {
  const uid = owner(c),
    p = c.req.query();
  const page = Number(p.page || 1);
  if (!Number.isInteger(page) || page < 1 || page > 10000)
    refuse(400, "Invalid page.");
  const bank = official(c);
  const where = bank
    ? ["w.archived=?"]
    : [
        "w.owner=?",
        "w.kind=?",
        "w.deleted=0",
        "NOT EXISTS(SELECT 1 FROM official_tests WHERE work=w.id)",
        "w.archived=?",
      ];
  const args: (number | string)[] = [
    ...(bank ? [] : [uid, p.kind === "quiz" ? "quiz" : "question"]),
    p.archived === "1" ? 1 : 0,
  ];
  const manage = !bank && p.kind === "quiz" && p.manage === "1";
  if (manage && p.summary === "1") {
    // Count only this creator's active quizzes using owner_list and release_history.
    return ok(
      c,
      await sql(
        c,
        "SELECT count(*) total,count(*) FILTER (WHERE r.state='live') published,count(*) FILTER (WHERE coalesce(r.state,'') NOT IN ('live','pending')) drafts FROM works w LEFT JOIN releases r ON r.rowid=(SELECT max(rowid) FROM releases WHERE work=w.id) WHERE w.owner=? AND w.kind='quiz' AND w.deleted=0 AND w.archived=0 AND NOT EXISTS(SELECT 1 FROM official_tests WHERE work=w.id)",
        uid,
      ).first(),
    );
  }
  if (manage && p.archived !== "1") {
    if (p.status === "Published") where.push("r.state='live'");
    if (p.status === "Drafts")
      where.push("coalesce(r.state,'') NOT IN ('live','pending')");
    if (p.status === "In review") where.push("r.state='pending'");
  }
  if (bank && p.language) {
    where.push("w.content_language=?");
    args.push(p.language);
  }
  for (const key of ["type", "difficulty"] as const)
    if (p[key]) {
      where.push("json_extract(w.doc,'$." + key + "')=?");
      args.push(p[key]);
    }
  if (p.category) {
    where.push(
      "json_extract(w.doc,'$.category') IN (WITH RECURSIVE branch(id) AS (SELECT CAST(? AS INTEGER) UNION ALL SELECT t.id FROM taxonomy t JOIN branch b ON t.parent=b.id) SELECT id FROM branch)",
    );
    args.push(p.category);
  }
  if (p.q) {
    where.push(
      "instr(lower(json_extract(w.doc,'$.title')||' '||coalesce(json_extract(w.doc,'$.tags'),'')),?)",
    );
    args.push(p.q.slice(0, 120).toLowerCase());
  }
  const order =
    p.sort === "title"
      ? "json_extract(w.doc,'$.title') COLLATE NOCASE"
      : p.sort === "old"
        ? "w.updated"
        : "w.updated DESC";
  const rows = await sql(
    c,
    (bank
      ? "SELECT w.id,w.version,w.doc,w.archived,w.reviewer,w.editor,w.published FROM official_bank w"
      : details(manage)) +
      " WHERE " +
      where.join(" AND ") +
      " ORDER BY " +
      order +
      ",w.rowid DESC LIMIT 11 OFFSET ?",
    ...args,
    (page - 1) * 10,
  ).all<Row>();
  return ok(c, {
    rows: rows.results
      .slice(0, 10)
      .map((r) => ({ ...r, doc: JSON.parse(r.doc) })),
    more: rows.results.length > 10,
  });
});
app.get("/works/:id", async (c) => {
  const w = await mine(c, c.req.param("id"));
  const versions = (
    await sql(
      c,
      "SELECT version,created FROM revisions WHERE work=? ORDER BY version DESC LIMIT 100",
      w.id,
    ).all()
  ).results;
  return ok(c, {
    ...w,
    versions,
    questions: "items" in w.doc ? await questions(c, w.doc, owner(c)) : [],
  });
});
app.get("/works/:id/:version", async (c) => {
  const w = await mine(c, c.req.param("id"));
  const doc = await sql(
    c,
    "SELECT doc FROM revisions WHERE work=? AND version=?",
    w.id,
    c.req.param("version"),
  ).first<string>("doc");
  if (!doc) return missing();
  return ok(c, JSON.parse(doc));
});
app.post("/save", async (c) => {
  const uid = owner(c);
  const data = await body(
    c,
    z.strictObject({
      target: z.strictObject(base).optional(),
      doc: z.unknown(),
    }),
  );
  const parsed = (
    data.doc && typeof data.doc === "object" && "items" in data.doc
      ? quiz
      : question
  ).safeParse(data.doc);
  if (!parsed.success) refuse(400, issue(parsed.error));
  const d = parsed.data,
    key = data.target?.id ?? crypto.randomUUID();
  await validTerms(c, [d]);
  let fingerprint: string | null = null;
  if ("items" in d) await questions(c, d, uid);
  else {
    fingerprint = await fp(d);
    if ((await duplicates(c, [fingerprint], key))[0])
      refuse(
        409,
        "This prompt is already in your bank, including archived questions.",
      );
  }
  const kind = "items" in d ? "quiz" : "question";
  const statement = official(c)
    ? "items" in d
      ? refuse(400, "Only questions allowed.")
      : data.target
        ? sql(
            c,
            "UPDATE official_bank SET doc=?,fingerprint=?,editor=?,reviewer=NULL,version=version+1,updated=unixepoch() WHERE id=? AND version=? AND archived=0 RETURNING version",
            JSON.stringify(d),
            fingerprint,
            uid,
            key,
            data.target.version,
          )
        : sql(
            c,
            "INSERT INTO official_bank(id,editor,doc,fingerprint) VALUES(?,?,?,?) RETURNING version",
            key,
            uid,
            JSON.stringify(d),
            fingerprint,
          )
    : data.target
      ? sql(
          c,
          "UPDATE works SET doc=?,fingerprint=?,version=version+1,updated=unixepoch() WHERE id=? AND kind=? AND owner=? AND version=? AND deleted=0 AND archived=0 AND NOT EXISTS(SELECT 1 FROM official_tests WHERE work=works.id) RETURNING version",
          JSON.stringify(d),
          fingerprint,
          key,
          kind,
          uid,
          data.target.version,
        )
      : sql(
          c,
          "INSERT INTO works(id,kind,owner,doc,fingerprint) VALUES(?,?,?,?,?) RETURNING version",
          key,
          kind,
          uid,
          JSON.stringify(d),
          fingerprint,
        );
  const version = await write(() => statement.first<number>("version"));
  if (!version) return conflict();
  return ok(c, { id: key, version });
});
app.post("/import", async (c) => {
  const uid = owner(c);
  await limit(c, "import", uid, 20);
  const { rows, confirm } = await body(
    c,
    z.strictObject({
      rows: z.array(z.unknown()).min(1).max(50),
      confirm: z.boolean(),
    }),
  );
  const docs: Question[] = [],
    errors: string[] = [],
    keys: string[] = [];
  for (const row of rows) {
    const r = question.safeParse(row);
    errors.push(r.success ? "" : issue(r.error));
    if (r.success) {
      docs.push(r.data);
      keys.push(await fp(r.data));
    }
  }
  await validTerms(c, docs);
  const dup = await duplicates(c, keys);
  let i = 0;
  const issues = errors.map(
    (e) => e || (dup[i++] ? "Duplicate in file or bank" : ""),
  );
  if (!confirm) return ok(c, { issues });
  if (issues.some(Boolean))
    refuse(400, "Resolve all row issues before importing.");
  const added = docs.map(() => crypto.randomUUID());
  await write(() =>
    c.env.DB.batch(
      docs.map((d, n) =>
        sql(
          c,
          official(c)
            ? "INSERT INTO official_bank(id,editor,doc,fingerprint) VALUES(?,?,?,?)"
            : "INSERT INTO works(id,owner,kind,doc,fingerprint) VALUES(?,?,'question',?,?)",
          added[n],
          uid,
          JSON.stringify(d),
          keys[n],
        ),
      ),
    ),
  );
  return ok(c, { added });
});
app.post("/action", async (c) => {
  const {
    id: key,
    version,
    action,
    expectedRelease,
  } = await body(
    c,
    z.strictObject({
      ...base,
      expectedRelease: id.nullable().optional(),
      action: z.enum(["archive", "restore", "delete", "publish", "withdraw"]),
    }),
  );
  const w = await mine(c, key),
    uid = owner(c);
  await limit(
    c,
    "studio-user-" + action,
    uid,
    action === "publish" ? 30 : 60,
    60,
  );
  if (w.version !== version) return conflict();
  if (expectedRelease !== undefined && expectedRelease !== w.release)
    return conflict();
  if (action === "publish") {
    if (!(await policy(c)).publication)
      refuse(403, "Publication is paused. You can still edit drafts.");
    if (w.archived) return conflict();
    const d = w.doc,
      access = "items" in d ? d.access : "public";
    if ("items" in d) {
      const err = publishIssue(d);
      if (err) refuse(400, err);
      await validTerms(c, [d, ...(await questions(c, d, uid, true))]);
    } else await validTerms(c, [d]);
    const token = access === "unlisted" ? random() : "",
      release = crypto.randomUUID(),
      state = access === "public" ? "pending" : "live";
    const result = await sql(
      c,
      `INSERT INTO releases(id,work,version,access,digest,state)
 SELECT ?,id,version,?,?,? FROM works WHERE id=? AND owner=? AND version=? AND deleted=0 AND archived=0
 AND (SELECT id FROM releases WHERE work=? ORDER BY rowid DESC LIMIT 1) IS ?`,
      release,
      access,
      token ? await digest(token) : null,
      state,
      key,
      uid,
      version,
      key,
      w.release,
    ).run();
    if (!result.meta.changes) return conflict();
    return ok(c, { release, token, state });
  }
  if (action === "withdraw")
    await sql(
      c,
      "UPDATE releases SET state='withdrawn',digest=NULL WHERE work=? AND state IN ('pending','live')",
      key,
    ).run();
  else {
    const change =
      action === "delete"
        ? "deleted=1"
        : action === "archive"
          ? "archived=1"
          : "archived=0";
    const r = await sql(
      c,
      "UPDATE works SET " +
        change +
        " WHERE id=? AND version=? AND owner=? AND deleted=0",
      key,
      version,
      uid,
    ).run();
    if (!r.meta.changes) return conflict();
  }
  return ok(c);
});
const releaseQuery = `SELECT r.id,r.work,r.version,r.state,r.access,r.digest,r.reason,r.created,w.owner,w.kind,v.doc FROM releases r JOIN works w ON w.id=r.work JOIN revisions v ON v.work=r.work AND v.version=r.version JOIN users u ON u.id=w.owner`;
type Release = {
  created: number;
  id: string;
  work: string;
  version: number;
  state: string;
  access: string;
  digest: string | null;
  reason: string | null;
  owner: string;
  kind: string;
  doc: string;
};
export const credentials = {
  release: id,
  token: z.string().max(64).default(""),
};
export async function permitted(c: C, key: string, token: string) {
  const r = await sql(
    c,
    releaseQuery + " WHERE r.id=? AND " + live + windowSQL,
    key,
  ).first<Release>();
  if (!r) return missing();
  const d = JSON.parse(r.doc) as Doc;
  if (r.access === "private" && "items" in d) {
    const uid = owner(c);
    if (uid !== r.owner && !grants(d).includes(uid)) return missing();
  }
  if (
    r.access === "unlisted" &&
    (!token || !r.digest || (await digest(token)) !== r.digest)
  )
    return missing();
  const expires =
    r.access === "unlisted" && "items" in d
      ? Math.max(r.created, d.opens) + 2592000
      : 0;
  const closes =
    "items" in d
      ? d.closes && expires
        ? Math.min(d.closes, expires)
        : d.closes || expires
      : 0;
  return { r, d, closes };
}
export function safe(q: Question) {
  const { title, type, options, image, alt, math, code, difficulty, marks } = q;
  return { title, type, options, image, alt, math, code, difficulty, marks };
}
app.post("/open", async (c) => {
  const p = await body(c, z.strictObject(credentials));
  const { r, d, closes } = await permitted(c, p.release, p.token);
  if (!("items" in d))
    return ok(c, { title: "Published question", questions: [safe(d)] });
  const { title, description, instructions, duration, attempts, image, alt } =
    d;
  const latest = c.get("user")
    ? await sql(
        c,
        "SELECT id,ordinal,finished FROM attempts WHERE release=? AND student=? ORDER BY ordinal DESC LIMIT 1",
        r.id,
        c.get("user")!.id,
      ).first()
    : null;
  return ok(c, {
    latest,
    title,
    description,
    instructions,
    duration,
    attempts,
    timer: d.timer,
    penalty: d.penalty,
    pass: d.pass,
    forward: d.forward,
    feedback: d.feedback,
    integrity: d.integrity,
    closes,
    image,
    alt,
    questions: d.items.map(({ marks }) => ({ marks })),
  });
});
app.post("/report", async (c) => {
  const p = await body(
    c,
    z.strictObject({
      ...credentials,
      item: z.int().min(0),
      reason: z.string().trim().min(4).max(500),
    }),
  );
  const { d } = await permitted(c, p.release, p.token);
  if (p.item >= ("items" in d ? d.items.length : 1)) return missing();
  await limit(c, "reports", owner(c), 10);
  await write(() =>
    sql(
      c,
      "INSERT INTO reports(id,release,actor,item,reason) VALUES(?,?,?,?,?)",
      crypto.randomUUID(),
      p.release,
      owner(c),
      p.item,
      p.reason,
    ).run(),
  );
  return ok(c);
});
app.post("/bookmark", async (c) => {
  const uid = owner(c);
  const p = await body(c, z.strictObject({ release: id, saved: z.boolean() }));
  if (p.saved) {
    const { r } = await permitted(c, p.release, "");
    if (r.access !== "public") return missing();
    await sql(
      c,
      "INSERT OR IGNORE INTO saved_releases(user_id,release) VALUES(?,?)",
      uid,
      p.release,
    ).run();
  } else
    await sql(
      c,
      "DELETE FROM saved_releases WHERE user_id=? AND release=?",
      uid,
      p.release,
    ).run();
  return ok(c);
});
app.get("/discover", async (c) => ok(c, await discover(c)));
app.get("/catalog", async (c) => {
  const query = c.req.query();
  const offset =
    Math.min(10000, Math.max(0, parseInt(query.page || "1") - 1 || 0)) * 10;
  const review = query.review === "1";
  if (review) moderator(c);
  const where = review
    ? `(r.access='public' OR EXISTS(SELECT 1 FROM reports WHERE release=r.id AND resolution IS NULL))`
    : "r.access='public' AND " + live + windowSQL;
  const state = review ? query.state || "" : "";
  const kind = query.kind || "";
  const user = c.get("user");
  const viewer = user && (!staff(user.role) || user.mfa) ? user.id : "";
  const collection = query.collection || "";
  if (collection === "Saved") owner(c);
  const category = Number(query.category) || 0;
  const level = query.level || "";
  const rows = await sql(
    c,
    `SELECT r.id,w.kind,r.state,r.version,r.official,json_extract(v.doc,'$.title') title,json_extract(v.doc,'$.difficulty') difficulty,
 json_extract(v.doc,'$.duration') minutes,json_extract(v.doc,'$.penalty') penalty,json_array_length(v.doc,'$.items') questions,
 (SELECT language FROM discovery_labels WHERE work=w.id) language,
 EXISTS(SELECT 1 FROM saved_releases WHERE user_id=? AND release=r.id) saved,
 (SELECT count(*) FROM reports WHERE release=r.id AND resolution IS NULL) reported
 FROM releases r JOIN works w ON w.id=r.work JOIN revisions v ON v.work=r.work AND v.version=r.version JOIN users u ON u.id=w.owner
 WHERE ` +
      where +
      ` AND (?<>0 OR r.official=0 OR json_extract(v.doc,'$.category')<>29) AND (?!='Official' OR r.official=1) AND (?!='Community' OR r.official=0) AND (?!='Saved' OR saved=1)
 AND (?='' OR (r.official=1 AND EXISTS(SELECT 1 FROM official_tests ot WHERE ot.work=r.work) AND NOT EXISTS(SELECT 1 FROM official_tests ot JOIN official_bank ob ON ob.id=ot.source WHERE ot.work=r.work AND ob.content_language<>?)))
 AND (?=0 OR json_extract(v.doc,'$.category') IN (WITH RECURSIVE branch(id) AS (SELECT ? UNION ALL SELECT t.id FROM taxonomy t JOIN branch b ON t.parent=b.id) SELECT id FROM branch))
 AND (?='' OR json_extract(v.doc,'$.difficulty')=?)
 AND (?='' OR w.kind=?) AND (?='' OR r.state=? OR (?='reported' AND EXISTS(SELECT 1 FROM reports WHERE release=r.id AND resolution IS NULL))) AND instr(lower(json_extract(v.doc,'$.title')),?) ORDER BY r.rowid DESC LIMIT 11 OFFSET ?`,
    viewer,
    review || collection === "Saved" ? 1 : category,
    collection,
    collection,
    collection,
    query.language || "",
    query.language || "",
    category,
    category,
    level,
    level,
    kind,
    kind,
    state,
    state,
    state,
    (query.q || "").toLowerCase().slice(0, 120),
    offset,
  ).all();
  return ok(c, {
    rows: rows.results.slice(0, 10).map((r) =>
      review
        ? r
        : {
            id: r.id,
            kind: r.kind,
            title: r.title,
            official: r.official,
            saved: r.saved,
            difficulty: r.difficulty,
          },
    ),
    more: rows.results.length > 10,
  });
});
app.get("/review/:id", async (c) => {
  moderator(c);
  const r = await sql(
    c,
    releaseQuery + " WHERE r.id=?",
    c.req.param("id"),
  ).first<Release>();
  if (!r) return missing();
  const reports = (
    await sql(
      c,
      "SELECT id,item,reason FROM reports WHERE release=? AND resolution IS NULL",
      r.id,
    ).all<{ id: string; item: number; reason: string }>()
  ).results;
  if (r.access !== "public" && !reports.length) return missing();
  const d = JSON.parse(r.doc) as Doc;
  const qs = "items" in d ? await questions(c, d, r.owner) : [d];
  return ok(c, {
    state: r.state,
    owner: r.owner,
    reports,
    questions: qs.map((q, i) =>
      r.access === "public" || reports.some((a) => a.item === i) ? q : null,
    ),
    quiz:
      "items" in d && r.access === "public" ? { ...d, participants: "" } : null,
  });
});
const reason = z.string().trim().min(4).max(500);
app.post("/review", async (c) => {
  const actor = moderator(c);
  const p = await body(
    c,
    z.strictObject({
      release: id,
      reason,
      decision: z.enum(["approve", "return", "dismiss"]),
      official: z.boolean().default(false),
      confirm: z.literal(true),
    }),
  );
  if (p.decision === "dismiss") {
    const result = await sql(
      c,
      "UPDATE reports SET resolution=?,reviewer=? WHERE release=? AND resolution IS NULL AND release IN (SELECT r.id FROM releases r JOIN works w ON w.id=r.work WHERE w.owner<>?)",
      p.reason,
      actor,
      p.release,
      actor,
    ).run();
    if (!result.meta.changes) return conflict();
  } else {
    const approve = p.decision === "approve";
    const [result] = await c.env.DB.batch([
      sql(
        c,
        `UPDATE releases SET state=?,reviewer=?,reason=?,official=?,digest=NULL WHERE id=? AND work IN (SELECT id FROM works WHERE owner<>? AND deleted=0 AND archived=0) AND ` +
          (approve
            ? "access='public' AND state='pending'"
            : "state IN ('live','pending') AND (access='public' OR EXISTS(SELECT 1 FROM reports WHERE release=releases.id AND resolution IS NULL))"),
        approve ? "live" : "returned",
        actor,
        p.reason,
        +(approve && p.official),
        p.release,
        actor,
      ),
      sql(
        c,
        "UPDATE reports SET resolution=?,reviewer=? WHERE release=? AND resolution IS NULL AND changes()>0",
        p.reason,
        actor,
        p.release,
      ),
    ]);
    if (!result!.meta.changes) return conflict();
  }
  return ok(c);
});
app.post("/term", async (c) => {
  const actor = requireUser(c, "operations.read").id;
  const p = await body(
    c,
    z.strictObject({
      description: z.string().trim().max(300).default(""),
      position: z.int().min(0).max(9999).default(0),
      id: z.int().positive().optional(),
      parent: z.int().positive().nullable(),
      name: z.string().trim().min(1).max(80),
      retired: z.boolean(),
      confirm: z.literal(true),
    }),
  );
  const parent = p.parent
    ? await sql(
        c,
        "SELECT depth FROM taxonomy WHERE id=? AND retired=0 AND depth<3",
        p.parent,
      ).first<{ depth: number }>()
    : null;
  if (p.parent && !parent) refuse(400, "Choose an active parent.");
  const cmd = p.id
    ? sql(
        c,
        `UPDATE taxonomy SET description=?,position=?,name=?,retired=? WHERE id=? AND parent IS ? AND (?=0 OR NOT EXISTS(SELECT 1 FROM taxonomy WHERE parent=? AND retired=0) AND NOT EXISTS(SELECT 1 FROM works WHERE deleted=0 AND json_extract(doc,'$.category')=?) AND NOT EXISTS(SELECT 1 FROM official_bank WHERE archived=0 AND json_extract(doc,'$.category')=?))`,
        p.description,
        p.position,
        p.name,
        +p.retired,
        p.id,
        p.parent,
        +p.retired,
        p.id,
        p.id,
        p.id,
      )
    : sql(
        c,
        "INSERT INTO taxonomy(description,position,name,parent,depth) VALUES(?,?,?,?,?)",
        p.description,
        p.position,
        p.name,
        p.parent,
        parent ? parent.depth + 1 : 0,
      );
  const rows = await write(() =>
    c.env.DB.batch([
      cmd,
      sql(
        c,
        "INSERT INTO audit(actor,action,detail) SELECT ?,'taxonomy',? WHERE changes()>0",
        actor,
        JSON.stringify(p),
      ),
    ]),
  );
  if (!rows[0]!.meta.changes)
    refuse(409, "Reassign existing content and retire active children first.");
  return ok(c);
});
export default app;
