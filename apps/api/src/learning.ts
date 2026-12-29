import { Hono } from "hono";
import { z } from "zod";
import { type App, type C, body, sql, limit, ok, refuse } from "./core";
import { owner, safe } from "./studio";
import { valid, points } from "./grading";
import {
  advance,
  dayMs,
  metrics,
  type Stored,
} from "../../../packages/validation/learning";
import {
  activeSQL,
  historySQL,
  pendingSQL,
  savedSQL,
  startsSQL,
  evidence,
  missing,
} from "./learning-data";
const app = new Hono<App>();
app.get("/", async (c) => {
  const uid = owner(c);
  const [
    prefs,
    goals,
    collections,
    cards,
    events,
    saved,
    active,
    games,
    pending,
    started,
  ] = await c.env.DB.batch<Record<string, unknown>>([
    sql(
      c,
      "SELECT zone,personalized FROM learning_preferences WHERE owner=?",
      uid,
    ),
    sql(
      c,
      "SELECT id,metric,subject,period,target,created,paused FROM study_goals WHERE owner=? AND ended IS NULL ORDER BY created DESC",
      uid,
    ),
    sql(
      c,
      "SELECT id,name FROM learning_collections WHERE owner=? ORDER BY name",
      uid,
    ),
    sql(
      c,
      "SELECT ref,version,saved,collection,note,status,stage,due FROM learning_cards WHERE owner=?",
      uid,
    ),
    sql(
      c,
      "SELECT ref,at,hit FROM revision_events WHERE owner=? ORDER BY at DESC",
      uid,
    ),
    sql(c, savedSQL, uid),
    sql(c, activeSQL, uid, uid, uid),
    sql(
      c,
      "SELECT kind,at,xp FROM activity WHERE owner=? ORDER BY at DESC",
      uid,
    ),
    sql(c, pendingSQL, uid, uid),
    sql(c, startsSQL, uid, uid, uid),
  ]);
  return ok(c, {
    preferences: prefs!.results[0] ?? null,
    goals: goals!.results,
    collections: collections!.results,
    cards: cards!.results,
    events: events!.results,
    saved: saved!.results,
    active: active!.results,
    games: games!.results.filter((g) => g.kind !== "Practice"),
    hasActivity: !!games!.results.length,
    pending: pending!.results[0]!.n,
    started: started!.results,
  });
});
app.get("/history", async (c) => {
  const uid = owner(c),
    page = Number(c.req.query("page") || 0);
  if (!Number.isSafeInteger(page) || page < 0 || page > 100000)
    return missing();
  const keys = await sql(c, historySQL, uid, uid, uid, page * 8).all<{
    k: string;
  }>();
  const rows = [];
  for (const { k } of keys.results.slice(0, 8))
    rows.push((await evidence(c, uid, k)).row);
  return ok(c, { rows, more: keys.results.length > 8 });
});
const id = z.uuid(),
  label = z.string().trim().min(1).max(80);
const edit = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("settings"),
    zone: label,
    personalized: z.boolean(),
  }),
  z.strictObject({
    action: z.literal("goal"),
    id: id.optional(),
    metric: z.enum(metrics),
    target: z.int().positive().max(100000),
    period: z.enum(["Daily", "Weekly"]),
    subject: z.string().trim().max(250),
    paused: z.boolean(),
  }),
  z.strictObject({ action: z.literal("end"), id }),
  z.strictObject({
    action: z.literal("collection"),
    id: id.optional(),
    name: label,
  }),
  z.strictObject({ action: z.literal("delete"), id }),
]);
async function write(c: C) {
  const uid = owner(c);
  await limit(c, "learning-write", uid, 100, 60);
  return uid;
}
app.post("/edit", async (c) => {
  const uid = await write(c),
    p = await body(c, edit);
  if (p.action === "settings") {
    try {
      new Intl.DateTimeFormat("en", { timeZone: p.zone });
    } catch {
      return refuse(400, "Choose a valid time zone.");
    }
    await sql(
      c,
      "INSERT OR REPLACE INTO learning_preferences VALUES(?,?,?)",
      uid,
      p.zone,
      +p.personalized,
    ).run();
    return ok(c);
  }
  const key = p.id || crypto.randomUUID();
  if (p.action === "goal" && p.metric === "Accuracy" && p.target > 100)
    return refuse(400, "Accuracy cannot exceed 100%.");
  const stmt =
    p.action === "end"
      ? sql(
          c,
          "UPDATE study_goals SET ended=? WHERE id=? AND owner=? AND ended IS NULL",
          Date.now(),
          key,
          uid,
        )
      : p.action === "delete"
        ? sql(
            c,
            "DELETE FROM learning_collections WHERE id=? AND owner=?",
            key,
            uid,
          )
        : p.action === "collection"
          ? p.id
            ? sql(
                c,
                "UPDATE OR IGNORE learning_collections SET name=? WHERE id=? AND owner=?",
                p.name,
                key,
                uid,
              )
            : sql(
                c,
                "INSERT OR IGNORE INTO learning_collections VALUES(?,?,?)",
                key,
                uid,
                p.name,
              )
          : p.id
            ? sql(
                c,
                "UPDATE study_goals SET metric=?,period=?,subject=?,target=?,paused=? WHERE id=? AND owner=? AND ended IS NULL",
                p.metric,
                p.period,
                p.subject,
                p.target,
                +p.paused,
                key,
                uid,
              )
            : sql(
                c,
                "INSERT INTO study_goals(id,owner,metric,period,subject,target,created,paused) VALUES(?,?,?,?,?,?,?,?)",
                key,
                uid,
                p.metric,
                p.period,
                p.subject,
                p.target,
                Date.now(),
                +p.paused,
              );
  if (!(await stmt.run()).meta.changes)
    return refuse(409, "Unavailable record or duplicate collection name.");
  return ok(c, { id: key });
});
const ref = z.string().regex(/^[elp]:[\w-]{1,80}:\d{1,4}$/),
  version = z.int().nonnegative();
const card = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("review"), ref, reveal: z.boolean() }),
  z.strictObject({
    action: z.literal("retry"),
    ref,
    version,
    value: z.array(z.string().trim().min(1).max(500)).min(1).max(8),
  }),
  z.strictObject({
    action: z.literal("save"),
    ref,
    version,
    saved: z.boolean(),
    note: z.string().max(2000),
    collection: id.nullable(),
  }),
  z.strictObject({
    action: z.enum(["resolved", "removed", "open", "later"]),
    ref,
    version,
  }),
]);
app.post("/card", async (c) => {
  const uid = await write(c),
    p = await body(c, card);
  const pos = p.ref.lastIndexOf(":"),
    idx = Number(p.ref.slice(pos + 1));
  const { row, qs, state, quiz } = await evidence(c, uid, p.ref.slice(0, pos));
  const entry = row.items[idx];
  if (!entry?.available || entry.ref !== p.ref) return missing();
  const item = state.items[idx]!,
    q = qs[item.index]!;
  const prompt = safe(q),
    previous = item.value.map((s) => q.options[item.order[+s]!] ?? s);
  const review = {
    prompt,
    previous,
    answers: q.answers,
    explanation: q.explanation,
  };
  if (p.action === "review")
    return ok(c, p.reveal ? review : { prompt, previous });
  const old = await sql(
    c,
    "SELECT * FROM learning_cards WHERE owner=? AND ref=?",
    uid,
    p.ref,
  ).first<Stored>();
  const conflict = () =>
    refuse(409, "This question changed. Refresh before trying again.");
  if ((old?.version ?? 0) !== p.version) return conflict();
  const now = Date.now();
  let saved = old?.saved ?? +entry.bookmarked,
    note = old?.note ?? "",
    collection = old?.collection ?? null,
    status = old?.status ?? "open",
    stage = old?.stage ?? 0,
    due = old?.due ?? (entry.outcome === "Correct" ? null : row.at + dayMs),
    hit = false;
  if (p.action === "save") {
    saved = +p.saved;
    note = p.note;
    collection = saved ? p.collection : null;
  } else if (p.action === "retry") {
    const retry = {
      ...item,
      value: p.value,
      order: q.options.map((_, i) => i),
    };
    if (!valid(retry, q.type, p.value))
      return refuse(400, "Choose a valid response.");
    hit = points(retry, q, quiz) > 0;
    const next = advance(stage, hit, now);
    stage = next.stage;
    due = next.due;
    status = "open";
  } else if (p.action === "later") {
    due = now + dayMs;
    status = "open";
  } else {
    status = p.action;
    stage = 0;
    due = status === "open" ? now : null;
  }
  const statements = [
    sql(
      c,
      `INSERT INTO learning_cards(owner,ref,saved,note,collection,status,stage,due,version)
 SELECT ?,?,?,?,?,?,?,?,? WHERE (? IS NULL OR EXISTS(SELECT 1 FROM learning_collections WHERE id=? AND owner=?))
 ON CONFLICT(owner,ref) DO UPDATE SET saved=excluded.saved,note=excluded.note,collection=excluded.collection,status=excluded.status,stage=excluded.stage,due=excluded.due,version=excluded.version WHERE learning_cards.version=?`,
      uid,
      p.ref,
      saved,
      note,
      collection,
      status,
      stage,
      due,
      p.version + 1,
      collection,
      collection,
      uid,
      p.version,
    ),
  ];
  if (p.action === "retry" || p.action === "resolved")
    statements.push(
      sql(
        c,
        "INSERT INTO revision_events SELECT ?,?,?,?,? WHERE changes()>0",
        uid,
        p.ref,
        p.version + 1,
        now,
        p.action === "resolved" ? 2 : +hit,
      ),
    );
  const result = await c.env.DB.batch(statements);
  if (!result[0]!.meta.changes) return conflict();
  return ok(c, p.action === "retry" ? { ...review, hit } : null);
});
export default app;
