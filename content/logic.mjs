// Closed Boolean grammar. No learner input, external programs or model inference.
// Each rule must depend on all four inputs and differ up to every input renaming.
import { DatabaseSync } from "node:sqlite";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";

const permute = (xs) =>
  !xs.length
    ? [[]]
    : xs.flatMap((x) =>
        permute(xs.filter((y) => x !== y)).map((ys) => [x, ...ys]),
      );
const names = ["A", "B", "C", "D"];
const bits = Array.from({ length: 16 }, (_, i) =>
  [8, 4, 2, 1].map((mask) => +!!(mask & i)),
);
const permutations = permute([0, 1, 2, 3]).map((order) =>
  bits.map((row) => parseInt(order.map((i) => row[i]).join(""), 2)),
);
const not = (x) => 1 - x;
function evaluate(tree, row) {
  if (typeof tree === "number") return row[tree];
  const [op, x, y] = tree,
    a = evaluate(x, row);
  if (op === "!") return not(a);
  const b = evaluate(y, row);
  return op === "&" ? a * b : op === "|" ? Math.max(a, b) : Math.abs(a - b);
}
function expression(t, style) {
  if (typeof t === "number") return names[t];
  const [op, x, y] = t,
    a = expression(x, style);
  if (op === "!")
    return style === "sql"
      ? "(NOT " + a + ")"
      : style === "js"
        ? "(1-" + a + ")"
        : "¬" + a;
  const sign =
    style === "js"
      ? op
      : style === "sql"
        ? { "&": "AND", "|": "OR", "^": "<>" }[op]
        : { "&": "∧", "|": "∨", "^": "⊕" }[op];
  return "(" + a + " " + sign + " " + expression(y, style) + ")";
}
const domains = [
  [1, "SQL", "SQL filters", "SELECT count(*) FROM flags WHERE "],
  [2, "JS", "JavaScript bitwise operators", ""],
  [3, "Data", "Record selection", ""],
  [4, "AI", "Classifying four-bit records", ""],
  [11, "Logic", "Logical constraints", ""],
  [23, "Algebra", "Boolean algebra", ""],
  [27, "Equation", "Binary equations", ""],
  [18, "Gates", "Logic gates", ""],
  [24, "Scan", "Algorithm traces", ""],
];
const locales = ["en", "hi", "roman"];
const labels = {
  en: [
    "Use 1 for true and 0 for false. ¬ means NOT, ∧ AND, ∨ OR and ⊕ exclusive OR.",
    "Read the columns in order A, B, C, D.",
    "How many",
    "Which input",
    "Evaluate the inner operations first. The inputs giving 1 are",
    "Answer",
  ],
  hi: [
    "सत्य का मान 1 और असत्य का मान 0 है। ¬ का अर्थ नहीं, ∧ का और, ∨ का या तथा ⊕ का ठीक एक सत्य है।",
    "स्तंभों का क्रम A, B, C, D है।",
    "कितने",
    "कौन सा इनपुट",
    "पहले सबसे अंदर की संक्रिया करें। इन इनपुट पर मान 1 है",
    "उत्तर",
  ],
  roman: [
    "Sahi ka maan 1 aur galat ka 0 hai. ¬ ka matlab nahin, ∧ ka aur, ∨ ka ya, aur ⊕ ka sirf ek sahi hai.",
    "Column ka kram A, B, C, D hai.",
    "Kitne",
    "Kaunsa input",
    "Pehle andar ki kriya hal karein. In input par maan 1 hai",
    "Uttar",
  ],
};
export function logic() {
  let seed = 9351;
  const pick = (n) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  };
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE flags(A INTEGER,B INTEGER,C INTEGER,D INTEGER);INSERT INTO flags VALUES " +
      bits.map((row) => "(" + row.join(",") + ")").join(","),
  );
  const packs = [],
    used = new Set(),
    past = [];
  const words = (t) =>
    expression(t)
      .replaceAll("¬", " not ")
      .replaceAll("∧", " and ")
      .replaceAll("∨", " or ")
      .replaceAll("⊕", " xor ")
      .match(/[A-Za-z]+/g);
  function rule(level) {
    for (let tries = 0; tries < 20000; tries++) {
      const leaves = shuffle([
        0,
        1,
        2,
        3,
        ...Array.from({ length: 1 + level }, () => pick(4)),
      ]);
      const nodes = leaves.map((x) => (pick(4) === 0 ? ["!", x] : x));
      while (nodes.length > 1) {
        const a = nodes.shift(),
          b = nodes.shift();
        const node = [["&", "|", "^"][pick(3)], a, b];
        nodes.splice(
          pick(nodes.length + 1),
          0,
          pick(6) === 0 ? ["!", node] : node,
        );
      }
      const t = nodes[0],
        truth = bits.map((r) => evaluate(t, r));
      const count = truth.reduce((x, y) => x + y);
      if (
        count < 3 ||
        count > 12 ||
        [1, 2, 4, 8].some((m) => truth.every((x, i) => x === truth[i ^ m]))
      )
        continue;
      function redundant(node) {
        if (typeof node === "number") return false;
        const vals = bits.map((row) => evaluate(node, row));
        return (
          new Set(vals).size < 2 ||
          node
            .slice(1)
            .some(
              (child) =>
                redundant(child) ||
                bits.every((row, j) => vals[j] === evaluate(child, row)),
            )
        );
      }
      if (redundant(t)) continue;
      const key = Math.min(
        ...permutations.map((order) =>
          order.reduce((v, i) => v * 2 + truth[i], 0),
        ),
      );
      if (used.has(key)) continue;
      const tokens = words(t);
      const triples = new Set(
        tokens.slice(2).map((_, i) => tokens.slice(i, i + 3).join(" ")),
      );
      if (
        past.some((prev) => {
          let same = 0;
          for (const x of triples) if (prev.has(x)) same++;
          return same >= 3 && same / (triples.size + prev.size - same) > 0.72;
        })
      )
        continue;
      past.push(triples);
      const sql = expression(t, "sql");
      const check = db
        .prepare("SELECT " + sql + " AS v FROM flags ORDER BY rowid")
        .all()
        .map((x) => x.v);
      assert.deepEqual(check, truth);
      used.add(key);
      return { key, t, truth, count, sql };
    }
    throw Error("Insufficient distinct functions at " + level);
  }
  const bands = ["Easy", "Medium", "Hard"];
  for (let level = 0; level < 3; level++) {
    for (const [category, kind, theme, prefix] of domains) {
      for (const [langIndex, lang] of locales.entries()) {
        const pack = {
          id: "rules-" + category + "-" + level + "-" + lang,
          title:
            theme +
            " · " +
            bands[level] +
            " · " +
            ["English", "हिन्दी", "Roman Hindi"][langIndex],
          difficulty: bands[level],
          category,
          language: lang,
          minutes: [20, 35, 45][level],
          penalty: level === 2 ? 0.25 : 0,
          rows: [],
        };
        for (let i = 0; i < 12; i++) {
          const { t, key, truth, count, sql } = rule(level);
          const [legend, order, , , why, answer] = labels[lang];
          const text = (...values) => values[langIndex];
          const positive = bits
            .filter((_, j) => truth[j])
            .map((row) => row.join(""));
          const negative = bits
            .filter((_, j) => !truth[j])
            .map((row) => row.join(""));
          const sample = shuffle(bits.map((row) => row.join(""))).slice(0, 6);
          if (!sample.some((x) => positive.includes(x)))
            sample[0] = positive[0];
          const accepted = sample.filter((x) => positive.includes(x));
          const equation = expression(t);
          const target = pick(2),
            good = target ? positive : negative,
            bad = target ? negative : positive;
          const all = text(
            "Use all 16 four-bit inputs once each.",
            "चार बिट के सभी 16 इनपुट एक-एक बार लें।",
            "Chaar bit ke sabhi 16 input ek-ek baar lein.",
          );
          let title = "",
            code = "",
            result,
            options = [],
            explain = "";
          const rows = order + " " + sample.join(", ") + ". ";
          const script = expression(t, "js");
          if (kind === "JS" || kind === "Scan") {
            const update =
              kind === "Scan"
                ? ["n += 1", "n = n * 2 + 1", "n += i + 1"][level]
                : "n += 1";
            const values = sample.map((s) => s.split("").map(Number));
            const run =
              "const rows = " +
              JSON.stringify(values) +
              ";\nlet n = 0;\nfor (let i = 0; i < rows.length; i++) {\n  const [A,B,C,D] = rows[i];\n  if (" +
              script +
              ") " +
              update +
              ";\n}\nn;";
            result = sample.reduce(
              (n, s, j) =>
                !positive.includes(s)
                  ? n
                  : kind === "JS" || level === 0
                    ? n + 1
                    : level === 1
                      ? n * 2 + 1
                      : n + j + 1,
              0,
            );
            assert.equal(
              runInNewContext(run, Object.create(null), {
                timeout: 250,
                contextCodeGeneration: { strings: false, wasm: false },
              }),
              result,
            );
            code = run;
            title = text(
              "What is the final value of n in this JavaScript scan?",
              "इस JavaScript कोड के अंत में n का मान क्या होगा?",
              "Is JavaScript code ke ant mein n ka maan kya hoga?",
            );
            explain =
              text(
                "The condition succeeds for rows",
                "इन पंक्तियों में शर्त सही है",
                "In panktiyon mein shart sahi hai",
              ) +
              " " +
              accepted.join(", ") +
              ". " +
              update +
              ".";
          } else if (kind === "SQL") {
            code = prefix + sql + ";";
            title =
              order +
              " " +
              all +
              " " +
              text(
                "Table flags has four INTEGER columns. What count does SQLite return?",
                "तालिका flags में चार INTEGER स्तंभ हैं। SQLite कितनी पंक्तियाँ गिनेगा?",
                "Table flags mein chaar INTEGER column hain. SQLite kitni panktiyan ginega?",
              );
            result = count;
            assert.equal(Object.values(db.prepare(code).get())[0], count);
          } else if (kind === "Data" || kind === "AI") {
            const truthLabels = sample.map(() => pick(2));
            const metric =
              kind === "Data" ? 0 : level === 0 ? 1 : level === 1 ? 2 : 3;
            result = sample.filter((s, j) =>
              metric <= 1
                ? accepted.includes(s)
                : metric === 2
                  ? accepted.includes(s) && !truthLabels[j]
                  : +accepted.includes(s) === truthLabels[j],
            ).length;
            const question = [
              text(
                "How many rows pass this filter?",
                "इस फ़िल्टर से कितनी पंक्तियाँ गुजरेंगी?",
                "Kitni panktiyan filter se guzrengi?",
              ),
              text(
                "How many records are classified as positive (1)?",
                "कितने रिकॉर्ड का वर्ग 1 होगा?",
                "Kitne record ka varg 1 hoga?",
              ),
              text(
                "Count false positives (prediction 1, label 0).",
                "गलत सकारात्मक परिणाम गिनें (अनुमान 1, वास्तविक मान 0)।",
                "Galat positive ginein (anumaan 1, asal maan 0).",
              ),
              text(
                "How many predictions match their label?",
                "कितने अनुमान वास्तविक मान से मिलते हैं?",
                "Kitne anumaan asal maan se milte hain?",
              ),
            ][metric];
            title =
              rows +
              (metric > 1
                ? text("Labels", "वास्तविक मान", "Asal maan") +
                  " = " +
                  truthLabels.join(", ") +
                  ". "
                : "") +
              equation +
              ". " +
              question +
              " " +
              legend;
            explain =
              text(
                "Outputs in row order",
                "क्रम में परिणाम",
                "Kram mein parinaam",
              ) +
              " = " +
              sample.map((x) => +accepted.includes(x)).join(", ") +
              ".";
          } else {
            const role =
              kind === "Gates"
                ? text("Circuit", "परिपथ", "Circuit")
                : text("Rule", "नियम", "Niyam");
            const intro = role + " F = " + equation + ". " + order + " ";
            if (level === 0) {
              result = good[pick(good.length)];
              options = shuffle([result, ...shuffle([...bad]).slice(0, 3)]);
              title =
                intro +
                text(
                  "Which input gives",
                  "किस इनपुट से मिलेगा",
                  "Kis input par milega",
                ) +
                " F = " +
                target +
                "? " +
                legend;
            } else if (level === 1) {
              result = good.length;
              title =
                intro +
                all +
                " " +
                text(
                  "How many satisfy",
                  "कितने इस शर्त को पूरा करते हैं",
                  "Kitne is shart ko poora karte hain",
                ) +
                " F = " +
                target +
                "? " +
                legend;
            } else {
              const a = sample[0];
              const costs = good.map(
                (x) => x.split("").filter((v, k) => v !== a[k]).length,
              );
              result = Math.min(...costs);
              title =
                intro +
                text(
                  "Starting at " +
                    a +
                    ", what is the minimum number of bit flips to get",
                  "आरंभिक मान " + a + " से कम से कम कितने बिट बदलने पर मिलेगा",
                  "Shuruat " +
                    a +
                    " se kam se kam kitne bit badalne par milega",
                ) +
                " F = " +
                target +
                "? " +
                legend;
              explain =
                text("Closest input", "निकटतम इनपुट", "Sabse paas ka input") +
                " = " +
                good[costs.indexOf(result)] +
                ".";
            }
          }
          const maximum =
            kind === "SQL"
              ? 16
              : kind === "Scan" && level > 0
                ? level === 1
                  ? 63
                  : 21
                : ["Data", "AI", "JS", "Scan"].includes(kind)
                  ? 6
                  : level === 2
                    ? 4
                    : 16;
          if (!options.length)
            options = shuffle([
              result,
              ...shuffle(
                Array.from({ length: maximum + 1 }, (_, k) => k).filter(
                  (k) => k !== result && Math.abs(result - k) <= 4,
                ),
              ).slice(0, 3),
            ]).map(String);
          const explanation =
            why +
            " · " +
            positive.join(", ") +
            ". " +
            explain +
            " " +
            answer +
            " = " +
            result +
            ".";
          pack.rows.push({
            key: String(key),
            meaning: equation
              .replaceAll("¬", " not ")
              .replaceAll("∧", " and ")
              .replaceAll("∨", " or ")
              .replaceAll("⊕", " xor "),
            source:
              "QuizTantra · finite logic / " +
              key +
              " · exhaustive table and SQLite comparison",
            doc: {
              title,
              code,
              explanation,
              options,
              answers: [String(result)],
              type: "single",
              tags: kind + ",logic," + theme,
            },
          });
        }
        packs.push(pack);
      }
    }
  }
  db.close();
  return packs;
}
