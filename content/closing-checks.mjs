import assert from "node:assert/strict";
// Independent calculations in the order of numeric prompts within each assessment.
// Small discrete problems use explicit enumeration to check the reasoning.
export function verifyCoreNumbers(packs) {
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const permutations = (items) =>
    items.length
      ? items.flatMap((x) =>
          permutations(items.filter((y) => x !== y)).map((p) => [x, ...p]),
        )
      : [[]];
  const paths = (x, y) =>
    x === 1 && y === 1
      ? 0
      : x === 3 && y === 2
        ? 1
        : (x < 3 ? paths(x + 1, y) : 0) + (y < 2 ? paths(x, y + 1) : 0);
  const expected = {
    warehouse: [
      12 + 13,
      (600 / (10 * 20 * 30)) * 100,
      [2, 3, 4, 11, 14, 19][2],
      Math.abs(1 - 4) + Math.abs(5 - 1),
      (2 + 5 + 11) / 3,
      (100 * (9 + 11)) / (10 + 90),
      (120 * 3) / (2 + 3 + 5),
      3 * 2,
      65 + 54 - (120 - 21),
      (16 / 20) * 100,
      (5 - 2) / 5,
    ],
    ai: [
      Math.abs(14 - 9),
      3 ** 2,
      (42 / 50) * 100,
      ((25 - 5) / 25) * 100,
      ((60 - 12) / 60) * 100,
      0 / 1,
      (6 - 12) / 4,
      5 - 0.2 * -3,
      250 - 250 / 5,
      0.7 * 100,
      2 / (1 / 0.75 + 1 / 0.5),
      5 * 6 + 1 - (3 * 6 + 9),
      50 * (18 / 20 + 40 / 80),
      (100 * 10) / (10 + 90),
      Math.max(Math.min(8, 2), Math.min(5, 4)),
      0.8 * 90 + 0.2 * 60 - (0.3 * 90 + 0.7 * 60),
    ],
    cloud: [
      2 * 15,
      30 * 24 * 60 * 0.001,
      80 * 0.25,
      120 - 6 * 15,
      Math.min(12 * 6, 50),
      100 * 0.02 ** 2,
      100 * 0.99 * 0.98,
      180 / (0.4 - 0.1),
      80 * 3 + (125 - 100) * 2,
      3 ** 3,
      range(12).find((n) => n - Math.ceil(n / 3) >= 5),
      20 + 4 * 6 + 8,
    ],
    reason: [
      8 / 2,
      15 * 2 + 1,
      (15 * 2) / 5,
      permutations([..."PQRS"])
        .find(
          (p) =>
            p.indexOf("P") < p.indexOf("Q") &&
            p.indexOf("Q") < p.indexOf("S") &&
            p.indexOf("S") + 1 === p.indexOf("R"),
        )
        .indexOf("Q") + 1,
      3 + 1 + 2,
      2 + 6 / 2,
      7 + 12 - 1,
      18 + 17 - 30,
      permutations([1, 2, 3, 4]).filter(
        (p) => Math.abs(p.indexOf(1) - p.indexOf(2)) === 1,
      ).length,
      Math.ceil(9 / 4),
      paths(0, 0),
      permutations([1, 2, 3]).filter(([a, b, c]) => a < b && c % 2).length,
      range(100).find(
        (n) =>
          Math.floor(n / 10) + (n % 10) === 11 &&
          (n % 10) * 10 + Math.floor(n / 10) - n === 27,
      ),
    ],
    security: [
      (12 / 80) * 100,
      0.2 * 5000,
      16.5 - 6,
      45 + 38 - 12,
      0.3 * 8000 - 0.1 * 5000,
      Math.round(98000 / 120) / 10,
      35 + 15 + 5 - 45,
    ],
    iot: [
      1000 / 100,
      20 - 23,
      (3 / 12) * 100,
      1e6 / 250,
      2 ** 10 - 1,
      2560 / 256,
      9600 / 10,
      8 - 1,
      [10, 11, 90, 12, 13].sort((a, b) => a - b)[2],
      20 * 30 * 2,
      (50 * 2 + 2 * 8) / 10,
      Math.floor((4096 - 256) / 15),
      (20 * 3600 * 2) / 1000,
      Math.ceil(28 / Math.floor((64 - 9) / 6)),
      100 * (1 - 3 / 10 - 8 / 20),
      250 / (75 - 50),
      range(5).find((i) => (8 * i) / 4 > 5),
    ],
    history: [
      1885 + 50,
      3 + 3 - 1,
      1624 + 7 - 1,
      6 / 2 - 8 / 4,
      [1715, 1718].find((x) => x > 1712 && x < 1716),
      (240 * 8) / 0.75,
      100 * (1 - 120 / 60 / (100 / 40)),
      5600 - 5000 - 700 + 450,
      90 + 70 - 2 * 40,
      14 - 9,
    ],
    physics: [
      0 * 1,
      90 / 30,
      35,
      12 / 4,
      3 ** 2,
      (10 * 3 ** 2) / 2,
      (24 * 6) / 2,
      15 * 0.4,
      (20 * 30) / 50,
      (1000 * 10 * 2) / 1000,
      (100 * 600) / 800,
      0.5 * 4200 * 4,
      1 / (1 / 6 + 1 / 3),
      12 ** 2 / 6,
      (0.75 * 40) / 60,
      (340 * 0.6) / 2,
      1 / 0.2,
      24 / 15,
      (230 * 100) / 500,
      12 * Math.sqrt((2 * 20) / 10),
      (10 * 3) / 5,
      (100 * 200 * 10 * 6) / (30 * 500),
      (200 * 80 + 300 * 20) / 500,
      (12 * 5) / (1 + 5),
      16 / (4 + 8 / 2) / 2,
      1 / (1 / 10 - 1 / 30),
      (3 * 120) / (2 * 1.2),
    ],
    geo: [
      20000 / 80,
      (8 * 25000) / 1e5,
      (220 - 120) / (6 - 1),
      (30 * 24) / 360,
      900 - 500 + 300 - 450,
      (100 * (60 - 45)) / 150,
      (100 * 30 + 400 * 10) / 40,
      0.02 * 3e6 * 0.4,
      80 + 15 - 60 - 42,
      12 * (50000 / 1e5) ** 2,
      360 - 179 - 178,
      24 - (6 * (2900 - 400)) / 1000,
      100 * (2 * 0.85 - 1),
    ],
    os: [
      4,
      0.9 * (5 + 40) + 0.1 * (5 + 120),
      Math.abs(50 - 55) + Math.abs(55 - 80) + Math.abs(80 - 10),
      Math.max(8 - 6, 14 - 10, 5),
      ((2 ** 24 / 4096) * 4) / 1024,
    ],
    net: [
      800 + 150,
      1500 - 20 - 20,
      128 - 64,
      300 - 125,
      100 * 0.9 ** 2,
      3000 % 1480,
      (((4 + 3 - 1) * 1000) / 1e6) * 1000,
      (100 * 2) / (2 + 18),
      (40e6 * 0.08) / 8000,
      (3 * 1200 * 8) / 12000,
      200 + 50 + 50,
      Math.min(3 + 7, 5 + 4, 3 + 1 + 4, 5 + 1 + 7),
    ],
  };
  assert.equal(packs.length, Object.keys(expected).length);
  for (const p of packs) {
    const checks = expected[p.id.slice("applied-core-".length)];
    const questions = p.rows.filter((r) => r.doc.type === "number");
    assert.equal(questions.length, checks.length, p.id);
    questions.forEach(({ key, doc }, i) =>
      assert(Math.abs(Number(doc.answers[0]) - checks[i]) < 1e-8, key),
    );
  }
}
