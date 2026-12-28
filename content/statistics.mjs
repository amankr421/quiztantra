import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// Each worked answer has an independent numerical check. Enumerate finite
// sample spaces instead of repeating the counting argument in the explanation.
function product(n, k) {
  if (!k) return [[]];
  return product(n, k - 1).flatMap((row) =>
    Array.from({ length: n }, (_, i) => [...row, i + 1]),
  );
}
const sum = (a) => a.reduce((s, v) => s + v, 0);
const mean = (a) => sum(a) / a.length;
const sorted = (a) => a.toSorted((a, b) => a - b);
const median = (a) =>
  mean(
    sorted(a).slice(
      Math.floor((a.length - 1) / 2),
      Math.floor(a.length / 2) + 1,
    ),
  );
const variance = (a) => mean(a.map((x) => (x - mean(a)) ** 2));
const count = (n, k, f) => product(n, k).filter(f).length;
const heads = (a) => a.filter((x) => x === 1).length;
const tests = {
  mean: mean([12, 8, 15, 5]),
  middle: median([17, 3, 11, 9, 20]),
  mode: [3, 5, 5, 2, 3, 5].sort(
    (a, b) =>
      [3, 5, 5, 2, 3, 5].filter((x) => x === b).length -
      [3, 5, 5, 2, 3, 5].filter((x) => x === a).length,
  )[0],
  range: Math.max(-4, 0, 6, 2) - Math.min(-4, 0, 6, 2),
  frequency: 100 * mean([1, 1, 0, 1, 0]),
  even: median([18, 11, 16, 9]),
  spread: variance([7, 7, 7]),
  tally: sum([2, 5, 8, 4]),
  maximum: Math.max(0, 4, 6, 9, 15, 18),
  gap: mean([5, 7, 9]) - mean([3, 4, 5]),
  weighted: mean([14, 14, 24, 24, 24]),
  missing: Array.from({ length: 101 }, (_, x) => x).find(
    (x) => mean([21, 29, 30, x]) === 28,
  ),
  correction: mean([10, 15, 17, 18, 20]) - mean([10, 15, 7, 18, 20]),
  pooled: mean([12, 12, 12, 12, 18, 18]),
  trimmed: mean(sorted([85, 12, 13, 16, 10, 15, 8]).slice(1, -1)),
  pop: variance([2, 4, 6, 8]),
  shift: median([2, 3, 8, 10, 13].map((x) => 3 * x - 2)),
  pairs: count(6, 2, ([a, b]) => a + b === 8),
  coin: count(2, 4, (a) => heads(a) === 2),
  lock: count(5, 3, (a) => new Set(a).size === 3),
  streak: count(2, 6, (a) => !a.join("").includes("11") && heads(a) === 3),
  conditional: count(6, 3, (a) => sum(a) === 10 && a.includes(6)),
  collision: count(4, 4, (a) => new Set(a).size === 3),
  maximums: count(
    6,
    4,
    (a) => Math.max(...a) === 4 && a.filter((x) => x === 4).length === 2,
  ),
  ballot: count(
    2,
    6,
    (a) =>
      heads(a) === 3 &&
      a.every((_, i) => heads(a.slice(0, i + 1)) * 2 >= i + 1),
  ),
  derange: count(
    5,
    5,
    (a) => new Set(a).size === 5 && a.every((x, i) => x !== i + 1),
  ),
  adjacent: count(
    4,
    5,
    (a) => a.every((x, i) => a[i - 1] !== x) && a[0] === a.at(-1),
  ),
  large: count(6, 3, (a) => new Set(a).size === 3 && sum(a) % 2 === 0),
  runs: count(2, 7, (a) => a.filter((x, i) => a[i - 1] !== x).length === 3),
  strict: count(
    5,
    4,
    (a) => a.every((x, i) => !i || x >= a[i - 1]) && new Set(a).size === 3,
  ),
};
export function statistics() {
  const packs = [];
  const used = new Set();
  for (const line of readFileSync(
    new URL("v1/statistics.txt", import.meta.url),
    "utf8",
  )
    .trim()
    .split(/\r?\n/)) {
    if (line.startsWith("# ")) {
      const [id, title, difficulty, language, minutes] = line
        .slice(2)
        .split("|");
      packs.push({
        id,
        title,
        difficulty,
        language,
        minutes: +minutes,
        category: 6,
        penalty: 0,
        rows: [],
      });
      continue;
    }
    const [key, title, answer, explanation] = line.split("|");
    assert(!used.has(key));
    assert.equal(+answer, tests[key], key);
    used.add(key);
    const p = packs.at(-1);
    p.rows.push({
      key,
      doc: {
        title,
        type: "number",
        options: [],
        answers: [answer],
        explanation,
        tags:
          p.difficulty === "Hard"
            ? "statistics,sample spaces"
            : "statistics," + key,
      },
    });
  }
  assert.equal(used.size, Object.keys(tests).length);
  return packs;
}
