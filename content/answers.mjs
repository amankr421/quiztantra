// Independent checks of the fixed, original v3 quantitative problems.
import assert from "node:assert/strict";
function lru() {
  const resident = new Set();
  let faults = 0;
  for (const page of [1, 2, 3, 1, 4, 2]) {
    if (!resident.delete(page)) {
      faults++;
      if (resident.size === 3) resident.delete(resident.values().next().value);
    }
    resident.add(page);
  }
  return faults;
}
function paths(x, y) {
  if (x === 1 && y === 1) return 0;
  if (x === 3 && y === 2) return 1;
  return (x < 3 ? paths(x + 1, y) : 0) + (y < 2 ? paths(x, y + 1) : 0);
}
function roundRobin() {
  let clock = 0;
  const bursts = [5, 3];
  while (bursts[1] > 0)
    for (let i = 0; i < 2; i++) {
      const part = Math.min(2, bursts[i]);
      bursts[i] -= part;
      clock += part;
    }
  return clock;
}
const expected = {
  cs: [
    Math.log2(16),
    (32 * 16 * 24) / 8,
    257 % 256,
    1 / (0.2 + 0.8 / 4),
    32 - Math.log2(64 * 128),
  ],
  os: [Math.ceil(17 / 4), 10 + 1, roundRobin(), lru()],
  net: [
    2 ** (32 - 27),
    (1000 / 200000) * 1000,
    (64000 * 8) / 0.04 / 1e6,
    12000 / 6000 + 12000 / 3000,
  ],
  web: [200 + 2 * (10 + 2)],
  dsa: [1 + Math.log2(64), 1 + 2 + 4 + 8, 3 - 2],
  ds: [0.2 * 90 + 0.8 * 60, (48 - 40) / 4, (100 * 90) / (90 + 90)],
  ai: [30 - 30, (60 / 80) * 100],
  warehouse: [(30 / 200) * 100, (45 / 60) * 100, 0.6 / 0.4],
  cloud: [Math.ceil(50 / 12), 24 / 4, 900 / (50 - 20)],
  iot: [1 / 0.25, 2 ** 10, (20 + 2 * 9) / 10, (9 - 250 + 256) % 256],
  apt: [
    500 * 0.8,
    (840 * 3) / 7,
    (96 * 5) / 12,
    11 * 60 + 10 - (9 * 60 + 35),
    ((2 * 0.25) / 5) * 100,
    900 / 1.2,
    1 / (1 / 12 + 1 / 6),
    70 * 6 - 68 * 5,
    (250 * 3.6) / (72 - 54),
    100 * (1 - 1 / 1.25),
  ],
  reason: [7 + 9 - 1, 25 + 22 - (40 - 5)],
  math: [
    9 - -6,
    21 / 60,
    54 / 6,
    Math.log2(128),
    (7 + Math.sqrt(49 - 48)) / 2,
    (1 - 7) / (6 - 2),
    Array.from({ length: 10 }, (_, i) => 2 * i + 1).reduce((a, b) => a + b),
    1 - 0.5 ** 2,
    120 / (2 * 2),
    Math.max(...Array.from({ length: 21 }, (_, i) => i * (20 - i))),
  ],
  gk: [3.5 * 4, 1 / 0.5, 120 - 95],
  science: [6 / 3, 100 * 0.6, 3 ** 2],
  placement: [
    500 - 45 * 8,
    (36 / 48) * 100,
    Math.ceil(43 / 6),
    (18 * 20) / 60,
    17 * 2 - 1,
    12 - 1,
    350,
    3 * 1024,
    (16400 - 10000) * 0.05,
    (4 * 80 + 6 * 100) / 10,
    (180 / 12) * 3.6,
    (8 / (5 - 3)) * 5,
    72 / 3 + 1,
    2 / 4,
    (8 * 9) / 2,
    (24 * 8) / 8,
    (6 * 15) / 10,
    1 / (1 / 4 - 1 / 12),
    100 * (1 - Math.sqrt(0.64)),
    ((4 * 3) / 2) * 2,
    (((2 * 3) / 5) * 2) / 4,
    2 / (1 / 40 + 1 / 60),
    180 - 3.5 * 30,
    31 * 2 + 1 - 31,
    72 + 55 - 100,
    2 + 5 + 3 + 3 * 5,
    paths(0, 0),
    [3, 5, 7].length,
    (1024 * (60 + 4)) / 1024,
  ],
  rush: [
    200 - 137,
    (60 * 3) / 4,
    25 * 16,
    [2, 8, 4].sort()[1],
    (75 / 3) * 7,
    (15 * 6) / 2,
    94 % 8,
    8 / 4,
    (((90 * 3) / 5) * 2) / 3,
    Array.from({ length: 72 }, (_, i) => i + 1).find(
      (x) => !(x % 12) && !(x % 18),
    ),
    (9 / 3) * 21,
    (40 + 8) / 3,
  ],
};
// For calculated multiple choice answers use topic identities rather than the
// position of an alternative. Units and fractions are kept in the visible key.
const computed = {
  bank: {
    ledger: 900 + 250 - 400,
    budget: 850 - 600,
    interest: (8000 * 0.06 * 9) / 12,
    duplicates: 240 + 90,
    installments: Math.round((1000 * 1.1 - 400) * 1.1 - 400),
  },
  rail: {
    duration: 15 + 70,
    stops: 8 - 1,
    seats: 5 * 72 - 12,
    platform: (120 + 180) / 15,
    dwell: 144 / ((150 - 30) / 60),
    crossing: (36 + 54) / 3.6,
    route: (270 - 90) / (4 - 1.5 - 0.25),
  },
  ssc: {
    counting: Array.from({ length: 60 }, (_, i) => i + 1).filter(
      (x) => (x % 4 === 0) !== (x % 6 === 0),
    ).length,
  },
  gate: {
    degree: 18 / 2,
    subsets: 2 ** 3,
    functions: 2 ** 3,
    edges: (6 * 5) / 2,
    recurrence: 2 ** 4 - 1,
    onto: 2 ** 4 - 2,
    spanning: 17 - (12 - 1),
  },
  cuet: {
    total: 17 + 23 + 10,
    units: 2.5 * 1000,
    difference: 180 - 150,
    "percentage points": 75 - 60,
    "missing cell": 4 * 16 - 10 - 17 - 20,
    denominator: (100 * 0.8 + 300 * 0.5) / 4 + "%",
  },
  geo: {
    scale: (2 * 50000) / 100000 + " km",
    relief: 820 - 310 + " m",
    gradient: (150 / 3000) * 100 + "%",
  },
  physics: {
    speed: 400 / 80,
    waves: 12 / 3,
    impulse: 8 * 0.25,
    spring: 8 / 0.04,
    wavelength: 330 / 110,
    power: 900 / 15,
    collision: (2 * 6) / (2 + 1),
    lift: 50 * (10 + 2),
  },
  algebra: {
    coefficient: -7,
    substitution: (-3) ** 2 - 5,
    identity: 9 ** 2 - 2 * 14,
    remainder: 2 ** 3 - 2 * 2 + 1,
    symmetric: 4 ** 2 - 2,
  },
  eq: { reciprocal: 2, cubic: Math.cbrt(-27), logarithm: 2 ** 5 },
  linear: { intercept: 3 * 0 - 5, "break even": (100 - 40) / (5 - 2) },
};
export function verifyNumbers(packs) {
  for (const [slug, checks] of Object.entries(computed)) {
    const p = packs.find((p) => p.id === "applied-" + slug);
    assert(p, slug);
    for (const [topic, value] of Object.entries(checks)) {
      const r = p.rows.find((r) => r.key.endsWith("/" + topic));
      assert.deepEqual(r?.doc.answers, [String(value)], slug + "/" + topic);
    }
  }
  for (const p of packs) {
    const answers = expected[p.id.slice(8)] ?? [];
    const rows = p.rows.filter(
      (r) => r.doc.type === "number" || p.id === "applied-rush",
    );
    assert.equal(answers.length, rows.length, p.id);
    rows.forEach((r, i) =>
      assert(Math.abs(+r.doc.answers[0] - answers[i]) < 1e-8, r.key),
    );
  }
}
