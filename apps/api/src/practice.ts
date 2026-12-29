import { Hono } from "hono";
import { z } from "zod";
import { body, ok, refuse, sql, limit, type C, type App } from "./core";
import { digest, random } from "./security";
import { owner, safe, questions } from "./studio";
import { apply, begin, type Seed } from "./solo";
import { command } from "./exams";
import { points, sum } from "./grading";
import {
  expire,
  load,
  tick,
  rubric,
  persist,
  type Data,
} from "./practice-data";
import {
  config,
  source,
  outcome,
  type Source,
  type State,
  type Session,
  type Result,
  type Config,
} from "../../../packages/validation/practice";
import type { Question, Quiz } from "../../../packages/validation/studio";
import type { Item } from "../../../packages/validation/ai";
const app = new Hono<App>();
const missing = () => refuse(404, "Practice unavailable.");
const id = z.uuid();
const conflict = () =>
  refuse(409, "This session changed. Reload to see saved progress.");
async function read(c: C, key: string) {
  const d = await load(c.env.DB, key, owner(c));
  if (!d) return missing();
  if (
    !d.s.finished &&
    !d.s.paused &&
    d.cfg.minutes &&
    d.s.deadline <= Date.now()
  ) {
    await expire(c.env.DB, key);
    return (await load(c.env.DB, key, owner(c))) ?? missing();
  }
  return d;
}
function seed(key: string, cfg: Config, qs: Question[], now: number): Seed {
  return {
    id: key,
    started: now,
    deadline: cfg.minutes ? now + cfg.minutes * 60000 : Number.MAX_SAFE_INTEGER,
    timer: 0,
    forward: cfg.forward,
    instant: cfg.instant,
    shuffle: cfg.shuffle,
    mix: cfg.mix,
    types: qs.map((q) => q.type),
    counts: qs.map((q) => q.options.length),
  };
}
async function schedule(c: C, s: State, cfg: Config) {
  if (cfg.minutes && !s.finished && !s.paused)
    await c.env.SOLO.getByName("practice:" + s.id).practiceTimer(
      s.id,
      s.deadline,
    );
}
function view(c: C, d: Data) {
  const { s, cfg, qs, summary, shared } = d;
  const quiz = rubric(cfg, qs);
  const render = (i: number) => {
    const item = s.items[i]!,
      q = qs[item.index]!;
    const prompt = {
      ...safe(q),
      marks: cfg.marks,
      options: item.order.map((n) => q.options[n]!),
    };
    const solution = {
      answers: q.answers,
      explanation: q.explanation,
      points: points(item, q, quiz),
    };
    return { prompt, solution, topic: q.tags || cfg.topic };
  };
  const out: Session = {
    state: s,
    settings: cfg,
    summary,
    shared,
    now: Date.now(),
  };
  if (s.finished)
    out.review = s.items.map((_, i) => {
      const { prompt, solution, topic } = render(i);
      return { ...prompt, ...solution, topic };
    });
  else if (!s.paused) {
    const { prompt, solution } = render(s.current);
    out.prompt = prompt;
    if (cfg.instant && s.revealed[s.current]) out.feedback = solution;
  }
  return ok(c, out);
}
export async function material(c: C, p: Source): Promise<Question[]> {
  const uid = owner(c);
  if (p.kind === "Manual") return p.items;
  if (p.kind === "Retry") {
    const d = await read(c, p.id);
    if (!d.s.finished) return missing();
    const quiz = rubric(d.cfg, d.qs);
    return d.s.items.flatMap((item, i) => {
      const q = d.qs[item.index]!;
      return p.filter === "All" ||
        (p.filter === "Bookmarked"
          ? d.s.bookmarks[i]
          : outcome(points(item, q, quiz), !!item.value.length) === p.filter)
        ? [q]
        : [];
    });
  }
  if (p.kind === "AI") {
    const row = await sql(
      c,
      "SELECT items FROM ai_drafts WHERE owner=? AND id=? AND version=? AND lease<=unixepoch()",
      uid,
      p.id,
      p.version,
    ).first<string>("items");
    if (!row) return missing();
    const items = JSON.parse(row) as Item[];
    if (new Set(p.selected).size !== p.selected.length) return missing();
    return p.selected.map((i) => items[i]?.doc ?? missing());
  }
  if (p.kind === "Quiz") {
    const row = await sql(
      c,
      "SELECT doc FROM works WHERE kind='quiz' AND owner=? AND id=? AND archived=0 AND deleted=0",
      uid,
      p.id,
    ).first<string>("doc");
    if (!row) return missing();
    return questions(c, JSON.parse(row) as Quiz, uid, true);
  }
  if (new Set(p.ids).size !== p.ids.length) return missing();
  const { results } = await sql(
    c,
    p.kind === "Official"
      ? "SELECT doc FROM json_each(?) j JOIN official_bank w ON w.id=j.value WHERE ? IS NOT NULL AND w.published=1 AND w.reviewer IS NOT NULL AND w.archived=0 ORDER BY CAST(j.key AS INTEGER)"
      : "SELECT doc FROM json_each(?) j JOIN works w ON w.id=j.value WHERE w.owner=? AND w.kind='question' AND w.deleted=0 AND w.archived=0 ORDER BY CAST(j.key AS INTEGER)",
    JSON.stringify(p.ids),
    uid,
  ).all<{ doc: string }>();
  if (results.length !== p.ids.length) return missing();
  return results.map((r) => JSON.parse(r.doc));
}
app.post("/public", async (c) => {
  const { token } = await body(
    c,
    z.strictObject({ token: z.string().length(64) }),
  );
  const row = await sql(
    c,
    "SELECT summary FROM practice WHERE share=? AND finished>0",
    await digest(token),
  ).first<string>("summary");
  if (!row) return missing();
  const {
    total,
    score,
    accuracy,
    percentage,
    correct,
    incorrect,
    blank,
    elapsed,
  } = JSON.parse(row) as Result;
  return ok(c, {
    total,
    score,
    accuracy,
    percentage,
    correct,
    incorrect,
    blank,
    elapsed,
  });
});
app.use("*", async (c, next) => {
  const uid = owner(c);
  if (c.req.method === "POST")
    await limit(
      c,
      c.req.path.endsWith("/save") ? "practice-save" : "practice-controls",
      uid,
      c.req.path.endsWith("/save") ? 360 : 60,
      60,
    );
  await next();
});
app.post("/share", async (c) => {
  const p = await body(c, z.strictObject({ id, enable: z.boolean() }));
  const token = p.enable ? random() : "";
  const r = await sql(
    c,
    "UPDATE practice SET share=? WHERE id=? AND owner=? AND finished>0",
    token ? await digest(token) : null,
    p.id,
    owner(c),
  ).run();
  if (!r.meta.changes) return missing();
  return ok(c, { token });
});
app.post("/start", async (c) => {
  const p = await body(c, z.strictObject({ id, settings: config, source }));
  const cfg = p.settings;
  if (cfg.mode === "Mock test") cfg.instant = false;
  const qs = await material(c, p.source);
  if (!qs.length || qs.length > 100)
    return refuse(400, "Choose between 1 and 100 questions.");
  if ((cfg.pass ?? 0) > sum(qs.map(() => cfg.marks)))
    return refuse(400, "Passing marks exceed the maximum.");
  const docs = JSON.stringify(qs);
  if (new TextEncoder().encode(docs).length > 1500000)
    return refuse(400, "Choose fewer image-heavy questions per session.");
  const now = Date.now();
  const s: State = {
    ...begin(seed(p.id, cfg, qs, now)),
    paused: 0,
    spent: qs.map(() => 0),
    bookmarks: qs.map(() => false),
    revealed: qs.map(() => false),
  };
  const create = sql(
    c,
    "INSERT OR IGNORE INTO practice(id,owner,settings,questions,progress,updated,learning_source) VALUES(?,?,?,?,?,?,?)",
    p.id,
    owner(c),
    JSON.stringify(cfg),
    docs,
    JSON.stringify(s),
    now,
    JSON.stringify(p.source.kind === "Manual" ? { kind: "Manual" } : p.source),
  );
  if (p.source.kind === "Official")
    await c.env.DB.batch([
      create,
      sql(
        c,
        "INSERT OR REPLACE INTO practice_seen(owner,question,seen) SELECT ?,value,? FROM json_each(?) WHERE changes()>0",
        owner(c),
        now,
        JSON.stringify(p.source.ids),
      ),
    ]);
  else await create.run();
  const d = await read(c, p.id);
  await schedule(c, d.s, d.cfg);
  return ok(c, { id: p.id });
});
app.get("/", async (c) => {
  const uid = owner(c),
    page = Number(c.req.query("page") ?? 0);
  if (!Number.isSafeInteger(page) || page < 0 || page > 100000)
    return missing();
  const { results } = await sql(
    c,
    "SELECT id,settings,updated,json_extract(progress,'$.paused') paused,json_array_length(progress,'$.items') size,summary FROM practice WHERE owner=? ORDER BY (finished=0) DESC,updated DESC,rowid DESC LIMIT 16 OFFSET ?",
    uid,
    page * 15,
  ).all<{ settings: string; summary: string | null }>();
  const stats = await sql(
    c,
    "SELECT coalesce(sum(json_array_length(progress,'$.items')),0) total,round(coalesce(avg(json_extract(summary,'$.accuracy')),0),2) accuracy,coalesce(sum(json_extract(summary,'$.bookmarks')),0) bookmarks FROM practice WHERE owner=? AND finished>0",
    uid,
  ).first();
  const weak = await sql(
    c,
    "SELECT json_extract(j.value,'$.name') name,sum(json_extract(j.value,'$.correct')) correct,sum(json_extract(j.value,'$.total')) total FROM practice p,json_each(p.summary,'$.topics') j WHERE p.owner=? AND finished>0 GROUP BY name HAVING 2*correct<total ORDER BY 1.0*correct/total LIMIT 8",
    uid,
  ).all();
  return ok(c, {
    ...stats,
    weak: weak.results,
    more: results.length > 15,
    rows: results.slice(0, 15).map((r) => ({
      ...r,
      settings: JSON.parse(r.settings),
      summary: r.summary ? JSON.parse(r.summary) : null,
    })),
  });
});
app.get("/:id", async (c) => view(c, await read(c, c.req.param("id"))));
const change = command.extend({
  next: z.int().min(0).max(99).optional(),
  bookmark: z.boolean(),
  pause: z.boolean().optional(),
  resume: z.boolean().optional(),
});
app.post("/save", async (c) => {
  const { id: key, change: x } = await body(c, z.strictObject({ id, change }));
  const d = await read(c, key),
    { s, cfg, qs } = d,
    rev = s.rev;
  if (s.finished) return view(c, d);
  if (x.rev !== rev) return conflict();
  const now = Date.now(),
    k = s.current,
    item = s.items[k]!;
  if (cfg.minutes && !s.paused && now >= s.deadline)
    return view(c, await read(c, key));
  if (
    [x.next !== undefined, x.check, x.submit, x.pause, x.resume].filter(Boolean)
      .length > 1
  )
    return conflict();
  if (s.paused) {
    if (!x.resume) return conflict();
    if (cfg.minutes) s.deadline += now - s.paused;
    s.paused = 0;
    s.since = now;
    s.rev++;
  } else {
    if (x.resume || (x.pause && cfg.mode !== "Learning")) return conflict();
    tick(s, now);
    s.bookmarks[k] = x.bookmark;
    if (item.locked) {
      if (x.check || JSON.stringify(x.value) !== JSON.stringify(item.value))
        return conflict();
      item.marked = x.marked;
      if (x.next !== undefined) {
        if (!s.items[x.next] || (cfg.forward && x.next !== k + 1))
          return conflict();
        s.current = x.next;
        s.items[x.next]!.visited = true;
      }
      if (x.submit) s.finished = now;
      s.rev++;
    } else {
      const target = x.next === undefined ? undefined : s.items[x.next];
      if (target?.locked && !cfg.forward) target.locked = false;
      const instant =
        cfg.instant &&
        ["single", "boolean"].includes(qs[item.index]!.type) &&
        x.value.length > 0;
      if (instant && !x.check) return conflict();
      if (!apply(s, seed(key, cfg, qs, now), x, now)) return conflict();
      if (target && s.revealed[s.current]) target.locked = true;
      if (x.check) s.revealed[k] = true;
    }
    if (x.pause) s.paused = now;
  }
  if (!(await persist(c.env.DB, d, rev))) return conflict();
  if (x.resume) await schedule(c, s, cfg);
  return view(c, d);
});
export default app;
