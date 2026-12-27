import {
  memory,
  rapid,
  word,
  survival,
} from "../../../packages/validation/arcade";
import type { Game, Move } from "../../../packages/validation/arena";
import type { Match, Player } from "./game";
import { safe } from "./studio";
import { normal } from "../../../packages/validation/studio";
import { shuffle } from "./subjects";
export const answered = (p: Player) => Object.keys(p.answers).length;
export function stats(m: Match, p: Player) {
  const s = m.config.spec,
    fast = s?.mode === rapid,
    pairs = s?.mode === memory;
  const end = fast ? answered(p) : pairs ? m.config.count : m.round;
  let streak = 0,
    best = 0,
    hits = 0,
    attempts = 0,
    elapsed = 0,
    lives = s?.lives ?? 3;
  for (let i = 0; i < end; i++) {
    if (s?.mode === survival && !lives) break;
    const a = p.answers[i];
    if (a) attempts++;
    if (a?.hit) {
      hits++;
      streak++;
      best = Math.max(best, streak);
    } else {
      streak = 0;
      if (s?.mode === survival) lives--;
    }
    elapsed += a?.ms ?? m.config.seconds * 1000;
  }
  const moves = Math.floor((p.flips?.length ?? 0) / 2);
  if (pairs || fast)
    elapsed = Math.max(
      0,
      (p.completed ?? Math.min(Date.now(), m.until)) - m.start,
    );
  const score = pairs
    ? Math.max(0, hits * 100 - (moves - hits) * 5 - Math.floor(elapsed / 1000))
    : Math.round(
        (hits * (s?.positive ?? 1) - (attempts - hits) * (s?.negative ?? 0)) *
          100,
      ) / 100;
  return {
    alias: p.alias,
    avatar: p.avatar,
    ready: p.ready,
    answered: !!p.answers[m.round],
    score,
    hits,
    attempts,
    elapsed,
    streak,
    best,
    lives,
    hints: p.hints?.length ?? 0,
    moves,
    outcome: "",
    xp: 0,
  };
}
export function extra(m: Match, p: Player): Partial<Game> {
  const s = m.config.spec;
  if (!s || m.phase !== "playing" || Date.now() < m.start) return {};
  const fast = s.mode === rapid,
    i = fast ? answered(p) : m.round,
    q = m.questions[i];
  const last = p.answers[i - 1];
  const feedback =
    s.instant && last
      ? (last.hit ? "Correct" : "Incorrect") +
        (fast && s.capacity > 1 ? "" : " · " + m.questions[i - 1]!.explanation)
      : undefined;
  if (s.mode === memory) {
    const flips = p.flips ?? [],
      lastTwo = flips.slice(-2);
    return {
      turn: flips.length,
      cards: m.cards!.map((id, j) => {
        const pair = Math.floor(id / 2),
          matched = !!p.answers[pair],
          visible =
            matched ||
            (flips.length % 2 ? flips.at(-1) === j : lastTwo.includes(j));
        return {
          matched,
          visible: visible
            ? id % 2
              ? m.questions[pair]!.answers[0]
              : m.questions[pair]!.title
            : undefined,
        };
      }),
      feedback:
        flips.length && flips.length % 2 === 0
          ? Math.floor(m.cards![lastTwo[0]!]! / 2) ===
            Math.floor(m.cards![lastTwo[1]!]! / 2)
            ? "Matched"
            : "Try again"
          : undefined,
      prompt: undefined,
    };
  }
  if (!q || (s.mode === survival && !stats(m, p).lives))
    return { prompt: undefined, feedback, round: i };
  if (s.mode === word)
    return {
      prompt: { ...safe(q), title: m.scrambles![i]!, options: [], code: "" },
      hint: p.hints?.includes(i) ? q.title : undefined,
      feedback,
    };
  return { prompt: safe(q), choice: p.answers[i]?.choice, round: i, feedback };
}
export function prepare(m: Match) {
  const s = m.config.spec;
  if (s?.mode === memory)
    m.cards = shuffle(
      Array.from({ length: m.questions.length * 2 }, (_, i) => i),
    );
  if (s?.mode === word)
    m.scrambles = m.questions.map((q) => {
      const value = q.answers[0]!.toUpperCase(),
        mixed = shuffle([...value]).join("");
      return mixed === value ? value.slice(1) + value[0] : mixed;
    });
}
export function specialMove(
  m: Match,
  p: Player,
  input: Extract<Move, { action: "flip" | "hint" | "guess" }>,
  now: number,
) {
  const s = m.config.spec;
  if (!s || m.phase !== "playing" || now < m.start || now >= m.until)
    return "Round closed.";
  if (input.action === "flip") {
    const flips = (p.flips ??= []),
      cards = m.cards;
    if (!cards || input.turn !== flips.length || flips.length >= 2000)
      return "Check the board.";
    const pair = Math.floor(cards[input.card]! / 2),
      prev = flips.at(-1);
    if (
      cards[input.card] === undefined ||
      p.answers[pair] ||
      (flips.length % 2 && prev === input.card)
    )
      return "Choose another card.";
    flips.push(input.card);
    if (flips.length % 2 === 0 && Math.floor(cards[prev!]! / 2) === pair) {
      p.answers[pair] = { choice: 0, hit: true, ms: now - m.start };
      if (answered(p) === m.config.count) {
        m.round = m.config.count;
        m.phase = "finished";
        m.until = now;
        p.completed = now;
      }
    }
    return;
  }
  if (s.mode !== word || input.round !== m.round) return "Round closed.";
  if (input.action === "hint") {
    const hints = (p.hints ??= []);
    if (!hints.includes(m.round)) hints.push(m.round);
    return;
  }
  const q = m.questions[m.round]!;
  p.answers[m.round] = {
    choice: -1,
    text: input.text,
    ms: now - m.start,
    hit: q.answers.some((a) => normal(a) === normal(input.text)),
  };
  m.until = now;
}
