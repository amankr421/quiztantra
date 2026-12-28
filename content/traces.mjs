// Only authored, closed functions below execute during compilation. Display their exact source.
import assert from "node:assert/strict";
const sum = (a) => a.reduce((s, v) => s + v, 0);
const windows = (a) =>
  a.flatMap((_, i) => a.slice(i).map((_, j) => a.slice(i, i + j + 1)));
const subsets = (a) =>
  a.reduce((all, x) => all.concat(all.map((s) => s.concat(x))), [[]]);
const lessons = [
  [
    "positive",
    "Positive total",
    (a) => {
      let s = 0;
      for (const x of a) if (x > 0) s += x;
      return s;
    },
    (a) => sum(a.filter((x) => x > 0)),
    "Only positive entries contribute to the running total.",
  ],
  [
    "stride",
    "Alternating positions",
    (a) => {
      let s = 0;
      for (let i = 0; i < a.length; i += 2) s += a[i];
      return s;
    },
    (a) => sum(a.filter((_, i) => i % 2 === 0)),
    "The index starts at zero and increases by two. Add the values at even indices.",
  ],
  [
    "spread",
    "Range",
    (a) => {
      let lo = a[0],
        hi = lo;
      for (const x of a) {
        if (x < lo) lo = x;
        if (x > hi) hi = x;
      }
      return hi - lo;
    },
    (a) => Math.max(...a) - Math.min(...a),
    "The two bounds track the smallest and largest values. Subtract the smaller from the larger.",
  ],
  [
    "last",
    "Reverse search",
    (a) => {
      for (let i = a.length - 1; i >= 0; i--) if (a[i] < 0) return i;
      return -1;
    },
    (a) => a.findLastIndex((x) => x < 0),
    "Search from the right. Return the zero-based position of the last negative entry, or −1 if none exists.",
  ],
  [
    "unique",
    "Distinct entries",
    (a) => {
      const seen = new Set();
      for (const x of a) seen.add(x);
      return seen.size;
    },
    (a) => a.filter((x, i) => a.indexOf(x) === i).length,
    "Repeated entries occupy a single slot in a Set. Count each value once.",
  ],
  [
    "adjacent",
    "Neighbour comparisons",
    (a) => {
      let k = 0;
      for (let i = 1; i < a.length; i++) if (a[i] > a[i - 1]) k++;
      return k;
    },
    (a) => a.slice(1).filter((x, i) => x > a[i]).length,
    "Count strict rises between neighbouring entries. A tie does not count.",
  ],
  [
    "endpoints",
    "End pairs",
    (a) => {
      let s = 0;
      for (let i = 0, j = a.length - 1; i < j; i++, j--) s += a[i] * a[j];
      return s;
    },
    (a) =>
      sum(a.slice(0, Math.floor(a.length / 2)).map((x, i) => x * a.at(-1 - i))),
    "Multiply opposite ends, then move inward. An unpaired middle entry is ignored.",
  ],
  [
    "cancel",
    "Local cancellation",
    (a) => {
      const s = [];
      for (const x of a) {
        if (s.at(-1) === x) s.pop();
        else s.push(x);
      }
      return s.length;
    },
    (a) => {
      let b = a.slice();
      for (;;) {
        const i = b.findIndex((x, i) => i && x === b[i - 1]);
        if (i < 0) return b.length;
        b.splice(i - 1, 2);
      }
    },
    "Matching adjacent entries disappear in pairs. A deletion may expose another pair.",
  ],
  [
    "peak",
    "Peak balance",
    (a) => {
      let s = 0,
        b = 0;
      for (const x of a) {
        s += x;
        b = Math.max(s, b);
      }
      return b;
    },
    (a) => Math.max(0, ...a.map((_, i) => sum(a.slice(0, i + 1)))),
    "Compare every prefix sum with the initial balance of zero. The largest is retained.",
  ],
  [
    "runs",
    "Longest uphill run",
    (a) => {
      let n = 1,
        b = 1;
      for (let i = 1; i < a.length; i++) {
        n = a[i] > a[i - 1] ? n + 1 : 1;
        b = Math.max(b, n);
      }
      return b;
    },
    (a) =>
      Math.max(
        ...windows(a)
          .filter((w) => w.every((x, i) => !i || x > w[i - 1]))
          .map((w) => w.length),
      ),
    "A strict increase extends the current contiguous run. An equal or smaller entry restarts it at one.",
  ],
  [
    "pairs",
    "Sum pairs",
    (a) => {
      const seen = new Map();
      let n = 0;
      for (const x of a) {
        n += seen.get(3 - x) || 0;
        seen.set(x, (seen.get(x) || 0) + 1);
      }
      return n;
    },
    (a) =>
      sum(a.map((x, i) => a.slice(i + 1).filter((y) => x + y === 3).length)),
    "Before storing a value, count earlier positions with the complementary value. Each pair summing to three is counted once.",
  ],
  [
    "insert",
    "Insertion cost",
    (a) => {
      let n = 0;
      for (let i = 1; i < a.length; i++) {
        const v = a[i];
        let j = i;
        while (j && a[j - 1] > v) {
          a[j] = a[j - 1];
          j--;
          n++;
        }
        a[j] = v;
      }
      return n;
    },
    (a) => sum(a.map((x, i) => a.slice(i + 1).filter((y) => y < x).length)),
    "Each right shift removes one inverted pair. Count earlier values strictly larger than each later entry.",
  ],
  [
    "leader",
    "Suffix leaders",
    (a) => {
      let top = -Infinity,
        n = 0;
      for (const x of a.reverse()) {
        if (x > top) n++;
        top = Math.max(x, top);
      }
      return n;
    },
    (a) => a.filter((x, i) => a.slice(i + 1).every((y) => y < x)).length,
    "Scan from the right. Count a value only when it exceeds every value already seen.",
  ],
  [
    "second",
    "Distinct runner-up",
    (a) => {
      let u = -Infinity,
        v = u;
      for (const x of a) {
        if (x > u) {
          v = u;
          u = x;
        } else if (x < u && x > v) v = x;
      }
      return v;
    },
    (a) => [...new Set(a)].sort((a, b) => b - a)[1],
    "Keep the largest and second largest distinct values. Repeating the maximum does not promote it to second place.",
  ],
  [
    "kadane",
    "Maximum segment",
    (a) => {
      let s = 0,
        b = -Infinity;
      for (const x of a) {
        s = Math.max(x, s + x);
        b = Math.max(b, s);
      }
      return b;
    },
    (a) => Math.max(...windows(a).map(sum)),
    "At each entry decide whether to extend the last segment or start again. Keep the best nonempty sum.",
  ],
  [
    "nonadjacent",
    "Independent selections",
    (a) => {
      let past = 0,
        best = 0;
      for (const x of a) [past, best] = [best, Math.max(best, past + x)];
      return best;
    },
    (a) =>
      Math.max(
        ...subsets(a.map((_, i) => i))
          .filter((s) => s.every((v, i) => !i || s[i - 1] < v - 1))
          .map((s) => sum(s.map((i) => a[i]))),
      ),
    "Choose between skipping a value and adding it to the optimum two positions earlier. Taking no entries is allowed.",
  ],
  [
    "lis",
    "Increasing subsequence",
    (a) => {
      const tails = [];
      for (const x of a) {
        let i = 0;
        while (i < tails.length && tails[i] < x) i++;
        tails[i] = x;
      }
      return tails.length;
    },
    (a) =>
      Math.max(
        ...subsets(a)
          .filter((s) => s.every((x, i) => !i || s[i - 1] < x))
          .map((s) => s.length),
      ),
    "Each slot holds the smallest possible tail for a strictly increasing subsequence of that length. Equal values replace a tail.",
  ],
  [
    "zero",
    "Zero-sum intervals",
    (a) => {
      let s = 0,
        n = 0;
      const m = new Map([[0, 1]]);
      for (const x of a) {
        s += x;
        n += m.get(s) || 0;
        m.set(s, (m.get(s) || 0) + 1);
      }
      return n;
    },
    (a) => windows(a).filter((s) => sum(s) === 0).length,
    "Equal prefix sums enclose a zero-sum interval. Include the prefix before index zero and count all earlier matches.",
  ],
  [
    "water",
    "Bounded columns",
    (a) => {
      a = a.map(Math.abs);
      let i = 0,
        j = a.length - 1,
        l = 0,
        r = 0,
        s = 0;
      while (i <= j) {
        if (l <= r) {
          l = Math.max(l, a[i]);
          s += l - a[i++];
        } else {
          r = Math.max(r, a[j]);
          s += r - a[j--];
        }
      }
      return s;
    },
    (a) => {
      const h = a.map(Math.abs);
      return sum(
        h.map(
          (x, i) =>
            Math.min(Math.max(...h.slice(0, i + 1)), Math.max(...h.slice(i))) -
            x,
        ),
      );
    },
    "Use absolute heights. Each column holds the smaller of its left and right maxima minus its height.",
  ],
  [
    "product",
    "Signed products",
    (a) => {
      let hi = 1,
        lo = 1,
        b = -Infinity;
      for (const x of a) {
        const p = x * hi,
          q = x * lo;
        hi = Math.max(x, p, q);
        lo = Math.min(x, p, q);
        b = Math.max(b, hi);
      }
      return b;
    },
    (a) => Math.max(...windows(a).map((w) => w.reduce((p, x) => p * x, 1))),
    "Track both extreme products ending at each position. Multiplication by a negative exchanges the roles of the extrema.",
  ],
];
export function traces() {
  const packs = [];
  for (let round = 0; round < 10; round++) {
    const band = round % 3;
    const difficulty = ["Easy", "Medium", "Hard"][band];
    const rows = [];
    const tasks = lessons.slice([0, 6, 14][band], [6, 14, 20][band]);
    for (let j = 0; j < 20; j++) {
      const [key, label, run, oracle, why] = tasks[(j + round) % tasks.length];
      let state = (round + 2) * 1777 + j * 71;
      const input = Array.from({ length: 6 + 2 * band + (j % 3) }, () => {
        state = (state * 16807) % 2147483647;
        return (state % 10) - 4;
      });
      if (key === "cancel") input[2] = input[1];
      if (key === "zero") input[3] = -input[2];
      const result = run(input.slice());
      assert.equal(result, oracle(input.slice()));
      assert(Number.isSafeInteger(result));
      const options = [result, result + 1, result - 1, result + 2].map(String);
      options.unshift(...options.splice(state % 4));
      rows.push({
        key: key + "-" + j,
        doc: {
          type: "single",
          title:
            label +
            " · What does trace([" +
            input.join(", ") +
            "]) return in JavaScript?",
          code: "const trace = " + run.toString().replaceAll("\r", "") + ";",
          options,
          answers: [String(result)],
          explanation:
            why + " On this input the function returns " + result + ".",
          tags: "javascript,algorithm trace," + key,
        },
      });
    }
    packs.push({
      id: "js-trace-" + (round + 1),
      title:
        "JavaScript traces · " +
        difficulty +
        " · Set " +
        (Math.floor(round / 3) + 1),
      category: 24,
      language: "en",
      difficulty,
      minutes: [25, 40, 60][band],
      penalty: 0.25,
      rows,
    });
  }
  // Keep the initial 20-item sets and group two longer revision tests by band.
  const easy = packs.filter((p) => p.difficulty === "Easy");
  const combined = easy.flatMap((p) =>
    p.rows.map((r) => ({ ...r, key: p.id + "-" + r.key })),
  );
  return [
    ...packs.filter((p) => p.difficulty !== "Easy"),
    {
      ...easy[0],
      title: "JavaScript fundamentals · Revision",
      minutes: 40,
      rows: combined.slice(0, 30),
    },
    {
      ...easy[1],
      title: "JavaScript fundamentals · Full mock",
      minutes: 65,
      rows: combined.slice(30),
    },
  ];
}
