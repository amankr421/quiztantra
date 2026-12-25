import { it, expect } from "vitest";
import { observe, enforce, trail } from "../../../api/src/integrity";
import {
  practice,
  standard,
  strict,
  policy,
  type EventKind,
} from "../../../../packages/validation/integrity";
function scenario() {
  const s = {
    integrity: trail(100),
    id: "test",
    current: 0,
    deadline: 60000,
    finished: 0,
    started: 100,
    since: 100,
    rev: 1,
    items: [],
  };
  const event = (kind: EventKind) => ({
    kind,
    id: crypto.randomUUID(),
    position: 0,
    sequence: s.integrity.events.length,
  });
  return { s, event };
}
it("ignores practice, stale questions, disabled signals and correlated event replays", () => {
  const { s, event } = scenario(),
    e = event("tab");
  expect(observe(s, practice, e, 500)).toBe(false);
  expect(observe(s, { ...standard, tab: false }, e, 500)).toBe(false);
  expect(observe(s, standard, { ...e, position: 1 }, 500)).toBe(false);
  expect(observe(s, standard, e, 500)).toBe(true);
  expect(observe(s, standard, event("exit"), 550)).toBe(false);
  expect(observe(s, standard, { ...e, sequence: 1 }, 5000)).toBe(false);
  expect(s.integrity.count).toBe(1);
});
it("keeps focus, connection gaps and warning-only thresholds advisory", () => {
  const { s, event } = scenario();
  for (const kind of ["focus", "offline", "copy"] as const)
    observe(s, { ...standard, max: 1 }, event(kind), 1000);
  expect(s.integrity.count).toBe(1);
  expect(s.integrity.events).toHaveLength(3);
  enforce(s, 30000);
  expect(s.finished).toBe(0);
});
it("seals once after grace and rejects invalid limits", () => {
  const { s, event } = scenario();
  expect(policy.safeParse({ ...strict, max: 0 }).success).toBe(false);
  observe(s, { ...strict, max: 1 }, event("exit"), 1000);
  enforce(s, 10999);
  expect(s.finished).toBe(0);
  enforce(s, 11000);
  enforce(s, 12000);
  expect(s.finished).toBe(11000);
  expect(s.rev).toBe(2);
});
