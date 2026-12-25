import { Hono } from "hono";
import { z } from "zod";
import { body, limit, ok, refuse, sql, type App, type C } from "./core";
import { credentials, owner, permitted, questions, safe } from "./studio";
import type { Quiz } from "../../../packages/validation/studio";
import type {
  Progress,
  View,
  Command,
} from "../../../packages/validation/exam";
import { points } from "./grading";
import { review } from "./review";
import { signal } from "../../../packages/validation/integrity";
const app = new Hono<App>();
const missing = () => refuse(404, "Attempt unavailable.");
const id = z.uuid();
export const command = z.strictObject({
  rev: z.int().nonnegative(),
  value: z.array(z.string().max(500)).max(8),
  marked: z.boolean(),
  submit: z.boolean().optional(),
  check: z.boolean().optional(),
  next: z.int().min(0).max(49).optional(),
});
app.use("*", async (c, next) => {
  const who = owner(c);
  const op = c.req.path.split("/")[4]!;
  if (["start", "save", "release"].includes(op)) {
    await limit(c, "exam-" + op, who, op === "save" ? 180 : 30, 60);
  }
  await next();
});
type Row = {
  id: string;
  started: number;
  deadline: number;
  finished: number | null;
  summary: string | null;
  released: number | null;
  responses: string | null;
  doc: string;
  owner: string;
  live: number;
};
const select = `SELECT a.id,a.started,a.deadline,a.finished,a.summary,a.released,a.responses,json_remove(v.doc,'$.image','$.participants') doc,w.owner,
 (r.state='live' AND u.status='active' AND w.archived=0 AND w.deleted=0) live
 FROM attempts a JOIN releases r ON r.id=a.release JOIN revisions v ON v.work=r.work AND v.version=r.version JOIN works w ON w.id=r.work JOIN users u ON u.id=w.owner WHERE a.id=? AND a.student=?`;
async function read(c: C, key: string) {
  const row = await sql(c, select, key, owner(c)).first<Row>();
  if (!row) return missing();
  return row;
}
async function view(c: C, key: string, cmd?: Command, init = false) {
  let row = await read(c, key);
  const d = JSON.parse(row.doc) as Quiz;
  const { title, timer, forward, feedback, pass, penalty } = d;
  const rules = {
    title,
    timer,
    forward,
    feedback,
    pass,
    penalty,
    integrity: d.integrity,
  };
  let state: Progress,
    conflict = false;
  const list =
    init && !row.finished ? await questions(c, d, row.owner) : undefined;
  if (!row.finished) {
    if (!row.live && Date.now() < row.deadline) return missing();
    const stub = c.env.SOLO.getByName(key);
    const seed = list
      ? {
          id: key,
          integrity: d.integrity,
          started: row.started,
          deadline: row.deadline,
          timer,
          forward,
          instant: feedback === "instant",
          shuffle: d.shuffle,
          mix: d.mix,
          types: list.map((q) => q.type),
          counts: list.map((q) => q.options.length),
        }
      : undefined;
    const turn = await stub.turn(seed, cmd);
    if (turn.pending)
      return refuse(
        503,
        "Submission saved. Results are syncing. Retry shortly.",
      );
    state = turn.state;
    conflict = turn.conflict;
    if (state.finished) row = await read(c, key);
  } else state = JSON.parse(row.responses!) as Progress;
  const out: View = { state, rules, conflict, now: Date.now() };
  if (state.finished && !row.released) {
    out.automatic = state.integrity?.automatic;
    delete state.integrity;
    return ok(c, out);
  }
  if (!row.live && !state.finished) return missing();
  // Autosave acknowledges progress without retransmitting question media.
  if (
    !state.finished &&
    cmd &&
    !cmd.check &&
    !cmd.submit &&
    cmd.next === undefined &&
    !conflict
  )
    return ok(c, out);
  // Only fetch the newly visited revision when navigating. A released
  // review needs the entire pinned set in its original order.
  const index = state.items[state.current]!.index;
  const single = !list && !state.finished;
  const prompts =
    list ??
    (await questions(
      c,
      single ? { ...d, items: [d.items[index]!] } : d,
      row.owner,
    ));
  function render(i: number, solution: boolean) {
    const item = state.items[i]!,
      q = prompts[single ? 0 : item.index]!;
    const prompt = {
      ...safe(q),
      marks: d.items[item.index]!.marks,
      options: item.order.map((k) => q.options[k]!),
    };
    const key = {
      answers: q.answers,
      explanation: q.explanation,
      points: points(item, q, d),
    };
    return { prompt, key: solution ? key : undefined };
  }
  if (state.finished) {
    out.summary = JSON.parse(row.summary!);
    out.review = state.items.map((_, i) => {
      const { prompt, key } = render(i, true);
      return { ...prompt, ...key! };
    });
  } else {
    const result = render(
      state.current,
      feedback === "instant" && state.items[state.current]!.locked,
    );
    out.prompt = result.prompt;
    out.checked = result.key;
  }
  return ok(c, out);
}
app.post("/start", async (c) => {
  const p = await body(
    c,
    z.strictObject({
      ...credentials,
      ordinal: z.int().min(1).max(100),
      accepted: id.optional(),
    }),
  );
  const { r, d, closes } = await permitted(c, p.release, p.token);
  if (!("items" in d)) return missing();
  if (d.integrity?.enabled && p.accepted !== r.id)
    refuse(403, "Acknowledge the examination rules first.");
  const uid = owner(c),
    now = Date.now(),
    key = crypto.randomUUID();
  const deadline = Math.min(
    now + d.duration * 60000,
    closes ? closes * 1000 : Infinity,
  );
  if (now >= deadline || p.ordinal > d.attempts)
    refuse(409, "No attempts available.");
  await sql(
    c,
    `INSERT OR IGNORE INTO attempts(id,release,student,ordinal,started,deadline)
 SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM releases WHERE id=? AND state='live')
 AND (SELECT count(*) FROM attempts WHERE release=? AND student=?)=?`,
    key,
    r.id,
    uid,
    p.ordinal,
    now,
    deadline,
    r.id,
    r.id,
    uid,
    p.ordinal - 1,
  ).run();
  const active = await sql(
    c,
    "SELECT id FROM attempts WHERE release=? AND student=? AND ordinal=?",
    r.id,
    uid,
    p.ordinal,
  ).first<string>("id");
  if (!active) refuse(409, "Refresh to resume your current attempt.");
  return view(c, active, undefined, true);
});
app.get("/attempt/:id", (c) => view(c, c.req.param("id"), undefined, true));
app.post("/observe", async (c) => {
  const p = await body(c, z.strictObject({ attempt: id, signal }));
  await limit(c, "exam-observe", owner(c), 60, 60);
  const row = await read(c, p.attempt);
  if (!row.live || row.finished || !JSON.parse(row.doc).integrity?.enabled)
    return missing();
  const result = await c.env.SOLO.getByName(p.attempt).turn(
    undefined,
    undefined,
    p.signal,
  );
  if (result.pending || result.state.finished) return ok(c, { finished: true });
  return ok(c, { integrity: result.state.integrity, now: result.now });
});
app.post("/save", async (c) => {
  const { attempt, change } = await body(
    c,
    z.strictObject({ attempt: id, change: command }),
  );
  return view(c, attempt, change);
});
app.post("/review", (c) => review(c, owner(c)));
app.post("/release", async (c) => {
  const p = await body(c, z.strictObject({ attempt: id }));
  const r = await sql(
    c,
    `UPDATE attempts SET released=coalesce(released,?) WHERE id=? AND finished IS NOT NULL
 AND release IN (SELECT r.id FROM releases r JOIN works w ON w.id=r.work WHERE w.owner=?) RETURNING id`,
    Date.now(),
    p.attempt,
    owner(c),
  ).first();
  if (!r) return missing();
  return ok(c);
});
app.get("/history", async (c) => {
  const uid = owner(c),
    work = c.req.query("work");
  const page = Number(c.req.query("page") ?? 0);
  if (!Number.isSafeInteger(page) || page < 0 || page > 100000)
    refuse(400, "Invalid page.");
  if (
    work &&
    !(await sql(
      c,
      "SELECT 1 FROM works WHERE id=? AND owner=? AND kind='quiz'",
      work,
      uid,
    ).first())
  )
    return missing();
  const from =
    ` FROM attempts a JOIN releases r ON r.id=a.release JOIN revisions v ON v.work=r.work AND v.version=r.version JOIN works w ON w.id=r.work JOIN profiles p ON p.user_id=a.student WHERE ` +
    (work ? "w.owner=? AND w.id=?" : "a.student=?");
  const params = work ? [uid, work] : [uid];
  const { results } = await sql(
    c,
    `SELECT a.id,a.release,a.ordinal,a.started,a.finished,a.released,a.summary,p.name,r.version,json_extract(a.responses,'$.integrity') integrity,json_extract(v.doc,'$.title') title` +
      from +
      " ORDER BY a.started DESC,a.id LIMIT 21 OFFSET ?",
    ...params,
    page * 20,
  ).all<{
    summary: string | null;
    released: number | null;
    integrity: string | null;
  }>();
  const stats = work
    ? await sql(
        c,
        `SELECT count(*) count,round(avg(json_extract(a.summary,'$.percentage')),2) mean,sum(json_extract(a.summary,'$.passed')) passed` +
          from +
          " AND a.finished IS NOT NULL",
        ...params,
      ).first()
    : undefined;
  return ok(c, {
    stats,
    more: results.length > 20,
    rows: results.slice(0, 20).map((r) => ({
      ...r,
      integrity:
        r.integrity && (work || r.released)
          ? JSON.parse(r.integrity)
          : undefined,
      summary: r.summary && (work || r.released) ? JSON.parse(r.summary) : null,
    })),
  });
});
export default app;
