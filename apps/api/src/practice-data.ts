import { blankQuiz, type Question } from "../../../packages/validation/studio";
import type {
  Config,
  Group,
  Result,
  State,
} from "../../../packages/validation/practice";
import { grade, points, sum } from "./grading";
import { fp } from "./studio";
import { rewards } from "../../../packages/validation/arena";
export type Data = {
  s: State;
  cfg: Config;
  qs: Question[];
  shared: boolean;
  summary?: Result;
};
export function rubric(cfg: Config, qs: Question[]) {
  return {
    ...blankQuiz(),
    penalty: cfg.penalty,
    pass: cfg.pass ?? 0,
    items: qs.map(() => ({ id: "", version: 1, marks: cfg.marks })),
  };
}
export async function load(
  db: D1Database,
  id: string,
  uid?: string,
): Promise<Data | undefined> {
  const row = await db
    .prepare(
      "SELECT settings,questions,progress,summary,share IS NOT NULL shared FROM practice WHERE id=? AND (? IS NULL OR owner=?)",
    )
    .bind(id, uid ?? null, uid ?? null)
    .first<{
      settings: string;
      questions: string;
      progress: string;
      shared: number;
      summary: string | null;
    }>();
  if (row)
    return {
      s: JSON.parse(row.progress),
      cfg: JSON.parse(row.settings),
      qs: JSON.parse(row.questions),
      summary: row.summary ? JSON.parse(row.summary) : undefined,
      shared: !!row.shared,
    };
}
export function tick(s: State, now: number) {
  if (!s.paused) s.spent[s.current]! += Math.max(0, now - s.since);
  s.since = now;
}
export function score({ s, cfg, qs }: Data): Result {
  const quiz = rubric(cfg, qs),
    base = grade(s, quiz, qs);
  const topics = new Map<string, Group>(),
    levels = new Map<string, Group>();
  function add(map: Map<string, Group>, name: string, hit: boolean) {
    if (!name) return;
    const group = map.get(name) ?? { name, total: 0, correct: 0 };
    group.total++;
    if (hit) group.correct++;
    map.set(name, group);
  }
  for (const item of s.items) {
    const q = qs[item.index]!,
      hit = points(item, q, quiz) > 0;
    add(levels, q.difficulty, hit);
    add(topics, q.tags.trim() || cfg.topic, hit);
  }
  return {
    ...base,
    elapsed: Math.ceil(sum(s.spent) / 1000),
    earned: sum(Array(base.correct).fill(cfg.marks)),
    deducted: sum(Array(base.incorrect).fill(cfg.penalty)),
    topics: [...topics.values()],
    levels: [...levels.values()],
    bookmarks: s.bookmarks.filter(Boolean).length,
  };
}
export async function persist(db: D1Database, d: Data, rev: number) {
  const { s } = d;
  if (s.finished) d.summary = score(d);
  const write = db
    .prepare(
      "UPDATE practice SET progress=?,summary=?,finished=?,rev=?,updated=? WHERE id=? AND rev=? AND finished=0",
    )
    .bind(
      JSON.stringify(s),
      d.summary ? JSON.stringify(d.summary) : null,
      s.finished,
      s.rev,
      Date.now(),
      s.id,
      rev,
    );
  if (!s.finished || !d.summary) return !!(await write.run()).meta.changes;
  const quiz = rubric(d.cfg, d.qs);
  const attempted = await Promise.all(
    s.items
      .filter((i) => i.value.length)
      .map(async (i) => {
        const q = d.qs[i.index]!;
        return [await fp(q), +(points(i, q, quiz) > 0)];
      }),
  );
  const stats = d.summary;
  const [change] = await db.batch([
    write,
    db
      .prepare(
        "INSERT OR IGNORE INTO practice_credit SELECT p.owner,json_extract(j.value,'$[0]'),p.id,json_extract(j.value,'$[1]') FROM practice p,json_each(?) j WHERE p.id=? AND p.finished=? AND p.rev=? AND NOT EXISTS (SELECT 1 FROM activity WHERE owner=p.owner AND event=p.id)",
      )
      .bind(JSON.stringify(attempted), s.id, s.finished, s.rev),
    db
      .prepare(
        "INSERT OR IGNORE INTO players SELECT owner,'Player '||upper(hex(randomblob(5))) FROM practice WHERE id=?",
      )
      .bind(s.id),
    db
      .prepare(
        "INSERT OR IGNORE INTO activity SELECT owner,id,'Practice','Practice',date(finished/1000,'unixepoch'),finished,?,?,?,'Completed',coalesce((SELECT sum(hit)*?+? FROM practice_credit WHERE owner=p.owner AND event=p.id),0),? FROM practice p WHERE id=? AND finished=? AND rev=?",
      )
      .bind(
        stats.correct,
        attempted.length,
        s.items.length,
        rewards.correct,
        rewards.practice,
        stats.elapsed * 1000,
        s.id,
        s.finished,
        s.rev,
      ),
  ]);
  return !!change!.meta.changes;
}
export async function expire(db: D1Database, id: string) {
  const d = await load(db, id);
  if (!d || d.s.finished || d.s.paused || !d.cfg.minutes) return 0;
  const s = d.s;
  if (Date.now() < s.deadline) return s.deadline;
  tick(s, s.deadline);
  s.finished = s.deadline;
  const rev = s.rev++;
  return (await persist(db, d, rev)) ? 0 : Date.now() + 500;
}
