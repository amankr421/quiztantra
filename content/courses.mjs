import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
function course(name, category, subject) {
  const packs = [];
  for (const line of readFileSync(
    new URL("v2/" + name + ".txt", import.meta.url),
    "utf8",
  )
    .trim()
    .split(/\r?\n/)) {
    if (line.startsWith("# ")) {
      const [label, difficulty] = line.slice(2).split("|");
      packs.push({
        id: name + "-" + difficulty.toLowerCase(),
        title: subject + " · " + label,
        category,
        difficulty,
        language: "en",
        minutes: category === 26 ? 25 : 20,
        penalty: category === 14 ? 0.25 : 0,
        rows: [],
      });
      continue;
    }
    const [title, answer, second, reason] = line.split("|");
    const rows = packs.at(-1).rows;
    const key = name + "-" + (rows.length + 1);
    if (category === 14) {
      const checks = [
        [
          3 * 18 + 6,
          (4 / 10) * 100,
          10 % 7,
          27 / 9,
          (15 / 5) * 2,
          (23 - 3) / 4,
          39 - 12,
          960 - 60,
          2 * (9 + 5) - 2,
          Math.floor(67 / 8),
        ],
        [
          800 * 0.8 * 1.05,
          120 / (60 / 30 + 60 / 60),
          (900 * 3) / 10,
          (30 * 0.2) / 0.15 - 30,
          (36 / 6) * 4,
          (64 * 7 - 52 + 80) / 7,
          (63 / (54 + 72)) * 60,
          (18 * 20) / 24,
          10 + 14 * 2,
          Math.sqrt(196) * 4,
        ],
        [
          1200 / 1.2 + 1200 / 0.8 - 2400,
          1 / (1 / 6 + 1 / 8 - 1 / 24),
          (1 - 4 / 12 - 4 / 18) * 18,
          (300 / (32 - 12)) * 12,
          1200 * 0.9 * 0.1,
          40 * 0.75 ** 2,
          330 / 0.1 / 1.1,
          Math.hypot(12 - 6, 8),
          (91 + 45) / 4,
          Array.from({ length: 360 }, (_, i) => i + 1).filter(
            (i) => i % 18 === 0 && i % 24 === 0,
          ).length,
        ],
      ];
      assert(
        Math.abs(checks[packs.length - 1][rows.length] - Number(answer)) < 1e-7,
        key,
      );
    }
    const options = reason
      ? title.charCodeAt(3) % 2
        ? [answer, second]
        : [second, answer]
      : [];
    rows.push({
      key,
      source:
        "QuizTantra original · v2/" +
        name +
        "/" +
        packs.at(-1).difficulty +
        "/" +
        key,
      doc: {
        title,
        type: reason ? "single" : "number",
        answers: [answer],
        options,
        explanation: reason ?? second,
        tags: subject,
      },
    });
  }
  return packs;
}
function sampleSpaces() {
  const input = [];
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++)
      for (let c = 1; c <= 6; c++) input.push([a, b, c]);
  const tests = [
    ["the first roll is even", (a) => a % 2 === 0],
    ["the last result is a multiple of three", (a, b, c) => c % 3 === 0],
    ["the middle result is strictly greatest", (a, b, c) => b > a && b > c],
    ["the first and last results match", (a, b, c) => a === c],
    ["the three numbers are distinct", (...x) => new Set(x).size === 3],
    ["the total is odd", (...x) => x.reduce((a, b) => a + b) % 2 === 1],
    ["at least one six occurs", (...x) => x.includes(6)],
    ["the total is at most nine", (a, b, c) => a + b + c <= 9],
    ["the rolls are nondecreasing", (a, b, c) => a <= b && b <= c],
    ["exactly two results match", (...x) => new Set(x).size === 2],
    ["no neighbouring results match", (a, b, c) => a !== b && b !== c],
    [
      "the maximum exceeds the minimum by three",
      (...x) => Math.max(...x) - Math.min(...x) === 3,
    ],
    ["the first two numbers sum to the last", (a, b, c) => a + b === c],
    ["the product is divisible by six", (a, b, c) => (a * b * c) % 6 === 0],
    [
      "each number is within two of the middle result",
      (a, b, c) => Math.abs(a - b) <= 2 && Math.abs(b - c) <= 2,
    ],
    [
      "the numbers form an arithmetic progression in roll order",
      (a, b, c) => a + c === 2 * b,
    ],
    ["the median is three", (...x) => x.sort()[1] === 3],
    [
      "the total is prime",
      (a, b, c) => [3, 5, 7, 11, 13, 17].includes(a + b + c),
    ],
    [
      "the first roll exceeds the last by at least two",
      (a, b, c) => a >= c + 2,
    ],
    [
      "the result can form a triangle with positive area",
      (...x) => 2 * Math.max(...x) < x.reduce((a, b) => a + b),
    ],
  ];
  const sets = tests.map(([, f]) => new Set(input.filter((row) => f(...row))));
  const bands = [
    ["Medium", "Joint events"],
    ["Easy", "One event"],
    ["Hard", "Conditioning"],
  ];
  const used = new Set();
  return bands.map(([difficulty, label], index) => {
    const rows = [];
    for (let i = 0; i < 20; i++) {
      const [a] = tests[i],
        left = sets[i];
      const match = Array.from(
        { length: 20 },
        (_, k) => (i + (index === 0 ? 3 : 9) + k) % 20,
      )
        .map((j) => {
          const right = sets[j],
            hit = input.filter(
              (row) => left.has(row) && (index === 1 || right.has(row)),
            );
          const base = index === 2 ? right.size : 216;
          return { j, hit, base };
        })
        .find(
          ({ j, hit, base }) =>
            i !== j &&
            hit.length > 0 &&
            hit.length < base &&
            (index === 1 || hit.length < left.size) &&
            !used.has(hit.map((row) => row.join("")).join("|") + "/" + base),
        );
      const { j, hit, base } = match,
        [b] = tests[j];
      const key = i + "-" + index;
      const signature = hit.map((row) => row.join("")).join("|") + "/" + base;
      assert(!used.has(signature) && hit.length > 0 && hit.length < base, key);
      used.add(signature);
      const counts = Array.from(
        { length: 6 },
        (_, k) => hit.filter((row) => row[0] === k + 1).length,
      );
      const event =
        index === 2
          ? "Given that " + b + ", what is the probability that " + a + "?"
          : index === 1
            ? "Count the ordered outcomes where " + a + "."
            : "In how many ordered outcomes do both conditions hold? (i) " +
              a +
              " (ii) " +
              b +
              ".";
      const gcd = (x, y) => (y ? gcd(y, x % y) : x);
      const ratio = (n) => n / gcd(n, base) + "/" + base / gcd(n, base);
      const answer = index === 2 ? ratio(hit.length) : String(hit.length);
      const options =
        index === 2
          ? [
              answer,
              ...[
                hit.length - 1,
                hit.length + 1,
                hit.length * 2,
                Math.floor(hit.length / 2),
                hit.length + 2,
                hit.length - 2,
                hit.length + 3,
              ]
                .filter(
                  (n, k, l) =>
                    n > 0 && n < base && l.indexOf(n) === k && n !== hit.length,
                )
                .map(ratio)
                .slice(0, 3),
            ]
          : [];
      if (index === 2) {
        options.splice((i * 7) % 4, 0, options.shift());
      }
      rows.push({
        key,
        meaning:
          a +
          " " +
          (index === 1 ? "alone" : (index === 2 ? "given " : "and ") + b),
        source: "QuizTantra original · ordered sample spaces · " + key,
        doc: {
          type: index === 2 ? "single" : "number",
          title:
            "A fair six-sided die numbered 1 to 6 is rolled independently three times. " +
            event,
          answers: [answer],
          options,
          tags: "statistics,finite events",
          explanation:
            "Fix the first roll at 1 through 6 in turn. For each, list the 36 possible second and third rolls and retain those meeting " +
            (index === 1 ? "the condition" : "both conditions") +
            ". Counts by first roll: " +
            counts.join(", ") +
            ". Total: " +
            hit.length +
            " of 216." +
            (index === 2
              ? " The given condition leaves " +
                base +
                " equally likely outcomes. Divide the joint count by this smaller denominator to get " +
                answer +
                "."
              : ""),
        },
      });
    }
    return {
      id: "dice-" + index,
      category: 6,
      difficulty,
      title: "Counting outcomes · " + label,
      language: "en",
      minutes: [35, 25, 45][index],
      penalty: 0,
      rows,
    };
  });
}
export const courses = () => [
  ...course("grammar", 26, "English grammar"),
  ...course("aptitude", 14, "SSC aptitude"),
  ...course("systems", 1, "Computer science"),
  ...sampleSpaces(),
];
