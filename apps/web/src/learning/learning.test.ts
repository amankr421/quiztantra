import { expect, it } from "vitest";
import {
  advance,
  dayMs,
  dayKey,
  group,
  stats,
  monday,
  streak,
  recommendation,
  shift,
  type Evidence,
} from "../../../../packages/validation/learning";
import { csv } from "./Export";
const rows = (n: number, correct: number): Evidence[] =>
  Array.from({ length: n }, (_, i) => ({
    ref: String(i),
    title: "Synthetic",
    subject: "Python",
    topic: "Sets",
    category: 2,
    level: "Easy",
    outcome: i < correct ? "Correct" : "Incorrect",
    marks: i < correct ? 1 : -0.25,
    spent: null,
    bookmarked: false,
    available: true,
  }));
it("excludes blanks from accuracy and no timing from averages", () => {
  const items = rows(2, 1);
  items.push({ ...items[0]!, outcome: "Unanswered", marks: 0, spent: 1550 });
  expect(stats(items)).toMatchObject({
    rate: 66.67,
    accuracy: 50,
    deducted: 0.25,
    seconds: 1.6,
  });
  expect(stats([]).accuracy).toBeNull();
  expect(group(items, "topic")[0]?.total).toBe(3);
});
it("uses local calendar days through daylight saving and leap days", () => {
  const local = dayKey("America/New_York");
  expect(local(Date.parse("2026-03-08T04:59Z"))).toBe("2026-03-07");
  expect(local(Date.parse("2026-03-09T04:00Z"))).toBe("2026-03-09");
  expect(shift("2024-02-28", 1)).toBe("2024-02-29");
  expect(monday("2026-01-01")).toBe("2025-12-29");
  expect(
    streak(["2026-02-01", "2026-02-02", "2026-02-02"], "2026-02-03"),
  ).toEqual({ current: 2, longest: 2 });
  expect(streak(["2026-02-01"], "2026-02-03").current).toBe(0);
});
it("uses bounded review intervals", () => {
  expect(advance(0, true, 0).due).toBe(3 * dayMs);
  expect(advance(4, true, 0).due).toBe(30 * dayMs);
  expect(advance(4, false, 0)).toEqual({ stage: 0, due: dayMs });
});
it("waits for evidence and handles adaptive thresholds", () => {
  expect(recommendation(rows(4, 0))).toBeUndefined();
  expect(recommendation(rows(5, 2))?.level).toBe("Easy");
  expect(recommendation(rows(6, 3))?.level).toBe("");
  expect(recommendation(rows(8, 6))?.level).toBe("");
  expect(recommendation(rows(8, 7))?.level).toBe("Hard");
});
it("escapes spreadsheet formulas while preserving numeric deductions", () => {
  expect(csv([[" =cmd", "a,b", -0.25]])).toContain(`"' =cmd","a,b","-0.25"`);
});
