import type { Prompt, Summary } from "./exam";
export type Outcome = "Correct" | "Incorrect" | "Unanswered";
export type Evidence = {
  ref: string;
  title: string;
  subject: string;
  topic: string;
  category: number;
  level: string;
  outcome: Outcome;
  marks: number;
  spent: number | null;
  bookmarked: boolean;
  available: boolean;
};
export type RecordRow = {
  key: string;
  kind: "Exam" | "Live" | "Practice";
  title: string;
  at: number;
  link: string;
  source: string;
  items: Evidence[];
  summary: Summary | null;
};
export type Stored = {
  ref: string;
  version: number;
  saved: number;
  collection: string | null;
  note: string;
  status: "open" | "resolved" | "removed";
  stage: number;
  due: number | null;
};
export type Card = Evidence &
  Stored & { at: number; link: string; session: string };
export type Review = {
  prompt: Prompt;
  previous: string[];
  answers?: string[];
  explanation?: string;
  hit?: boolean;
};
export const metrics = [
  "Questions",
  "Exams",
  "Practice sessions",
  "Mistakes resolved",
  "Accuracy",
] as const;
export type Goal = {
  id: string;
  metric: (typeof metrics)[number];
  subject: string;
  period: "Daily" | "Weekly";
  target: number;
  created: number;
  paused: number;
};
export type Profile = {
  preferences: { zone: string; personalized: number } | null;
  goals: Goal[];
  collections: { id: string; name: string }[];
  cards: Stored[];
  events: { ref: string; at: number; hit: number }[];
  saved: { id: string; title: string }[];
  active: { link: string; title: string; deadline: number }[];
  games: { kind: string; at: number; xp: number }[];
  hasActivity: boolean;
  pending: number;
  started: { at: number; kind: string; finished: number }[];
};
export const intervals = [1, 3, 7, 14, 30];
export const dayMs = 86400000;
export function advance(stage: number, hit: boolean, now: number) {
  const next = hit ? Math.min(stage + 1, intervals.length - 1) : 0;
  return { stage: next, due: now + intervals[next]! * dayMs };
}
export function dayKey(zone: string) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return (ms: number) => {
    const parts = fmt.formatToParts(ms);
    return ["year", "month", "day"]
      .map((k) => parts.find((x) => x.type === k)!.value)
      .join("-");
  };
}
export const shift = (day: string, n: number) =>
  new Date(Date.parse(day) + dayMs * n).toISOString().slice(0, 10);
export const monday = (day: string) =>
  shift(day, -((new Date(day).getUTCDay() + 6) % 7));
export function streak(dates: string[], today: string) {
  const days = new Set(dates);
  let current = 0,
    longest = 0;
  for (
    let key = days.has(today) ? today : shift(today, -1);
    days.has(key);
    key = shift(key, -1)
  )
    current++;
  for (const start of days) {
    if (days.has(shift(start, -1))) continue;
    let n = 1;
    while (days.has(shift(start, n))) n++;
    longest = Math.max(longest, n);
  }
  return { current, longest };
}
export const pct = (n: number, d: number) =>
  d ? Math.round((n * 10000) / d) / 100 : null;
export function stats(items: Evidence[]) {
  let correct = 0,
    incorrect = 0,
    earned = 0,
    deducted = 0,
    ms = 0,
    timed = 0;
  for (const i of items) {
    if (i.outcome === "Correct") correct++;
    if (i.outcome === "Incorrect") incorrect++;
    if (i.marks > 0) earned += i.marks;
    else deducted -= i.marks;
    if (i.spent !== null) {
      ms += i.spent;
      timed++;
    }
  }
  const answered = correct + incorrect;
  return {
    correct,
    incorrect,
    answered,
    blank: items.length - answered,
    total: items.length,
    accuracy: pct(correct, answered),
    rate: pct(answered, items.length),
    earned: +earned.toFixed(6),
    deducted: +deducted.toFixed(6),
    timed,
    seconds: timed ? Math.round(ms / timed / 100) / 10 : null,
  };
}
export function group(
  items: Evidence[],
  field: "topic" | "subject" | "level" | "category",
) {
  const groups = new Map<string, Evidence[]>();
  for (const i of items) {
    const k = String(i[field]);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(i);
  }
  return Array.from(groups, ([name, rows]) => ({ name, ...stats(rows) })).sort(
    (a, b) => b.total - a.total || a.name.localeCompare(b.name),
  );
}
export function recommendation(items: Evidence[]) {
  const candidates = group(items, "subject")
    .filter((g) => g.answered >= 5 && g.accuracy !== null)
    .sort((a, b) => a.accuracy! - b.accuracy!);
  const first = candidates[0];
  if (!first) return;
  const level =
    first.accuracy! < 50 ? "Easy" : first.accuracy! <= 75 ? "" : "Hard";
  return {
    ...first,
    level,
    category: items.find((i) => i.subject === first.name)!.category,
  };
}

export function cardsFor(rows: RecordRow[], profile: Profile) {
  const saved = new Map(profile.cards.map((c) => [c.ref, c]));
  return rows.flatMap((r) =>
    r.items.map((i): Card => ({
      ...i,
      session: r.title,
      at: r.at,
      link: r.link,
      version: 0,
      saved: +i.bookmarked,
      collection: null,
      note: "",
      stage: 0,
      status: "open",
      due: i.outcome === "Correct" ? null : r.at + dayMs,
      ...saved.get(i.ref),
    })),
  );
}
export function goalValue(
  g: Goal,
  start: string,
  date: (n: number) => string,
  rows: RecordRow[],
  events: Profile["events"],
  cards: Card[],
) {
  const end = shift(start, g.period === "Daily" ? 1 : 7);
  const inside = (n: number) => date(n) >= start && date(n) < end;
  const matches = (i: Evidence) => !g.subject || g.subject === i.subject;
  const list = rows.filter((r) => inside(r.at) && r.items.some(matches));
  if (g.metric === "Exams")
    return list.filter((r) => r.kind !== "Practice").length;
  if (g.metric === "Practice sessions")
    return list.filter((r) => r.kind === "Practice").length;
  if (g.metric === "Mistakes resolved") {
    const refs = new Set(
      cards
        .filter((i) => matches(i) && i.outcome !== "Correct")
        .map((i) => i.ref),
    );
    return new Set(
      events
        .filter((e) => e.hit === 2 && inside(e.at) && refs.has(e.ref))
        .map((e) => e.ref),
    ).size;
  }
  const s = stats(list.flatMap((r) => r.items.filter(matches)));
  return g.metric === "Questions" ? s.answered : s.accuracy;
}
export function overview(rows: RecordRow[], starts: Profile["started"]) {
  const s = stats(rows.flatMap((r) => r.items));
  const exams = rows.flatMap((r) =>
    r.kind !== "Practice" && r.summary ? [r.summary] : [],
  );
  const scores = exams.map((r) => r.percentage);
  const done = starts.filter((r) => r.finished).length;
  return {
    ...s,
    exams: exams.length,
    practice: rows.length - exams.length,
    mean: scores.length
      ? +(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)
      : null,
    best: scores.length ? Math.max(...scores) : null,
    passed: exams.filter((e) => e.passed).length,
    failed: exams.filter((e) => !e.passed).length,
    started: starts.length,
    done,
    completion: pct(done, starts.length),
    elapsed: rows.reduce((n, r) => n + (r.summary?.elapsed ?? 0), 0),
  };
}
