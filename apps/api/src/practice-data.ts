import { blankQuiz, type Question } from "../../../packages/validation/studio";
import type {
  Config,
  Group,
  Result,
  State,
} from "../../../packages/validation/practice";
import { grade, points, sum } from "./grading";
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
  const change = await db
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
    )
    .run();
  return !!change.meta.changes;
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
