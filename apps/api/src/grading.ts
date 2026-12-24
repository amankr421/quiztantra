import {
  normal,
  type Quiz,
  type Question,
} from "../../../packages/validation/studio";
import type {
  Item,
  Progress,
  Summary,
} from "../../../packages/validation/exam";
const numeric = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i;
// Compare decimal strings without rounding large integers or underflowing to zero.
function canonical(value: string) {
  const [base, exp = "0"] = value.toLowerCase().split("e");
  const [whole, frac = ""] = base!.replace(/^[-+]/, "").split(".");
  const digits = (whole + frac).replace(/^0+/, "");
  if (!digits) return "0";
  const significant = digits.replace(/0+$/, "");
  return (
    (value.startsWith("-") ? "-" : "") +
    significant +
    "e" +
    (BigInt(exp) + BigInt(digits.length - significant.length - frac.length))
  );
}

export function valid(item: Item, type: Question["type"], value: string[]) {
  if (!value.length) return true;
  if (type === "short" || type === "number") return value.length === 1;
  return (
    (type === "multiple" || value.length === 1) &&
    new Set(value).size === value.length &&
    value.every((s) => /^[0-7]$/.test(s) && Number(s) < item.order.length)
  );
}
function correct(item: Item, q: Question) {
  const value = item.value[0]!.trim();
  if (q.type === "number")
    return numeric.test(value) && canonical(value) === canonical(q.answers[0]!);
  if (q.type === "short")
    return q.answers.some((s) => normal(s) === normal(value));
  const keys = new Set(q.answers.map(normal));
  return (
    keys.size === item.value.length &&
    item.value.every((s) =>
      keys.has(normal(q.options[item.order[Number(s)]!]!)),
    )
  );
}
export function points(item: Item, q: Question, d: Quiz) {
  if (!item.value.length) return 0;
  return correct(item, q) ? d.items[item.index]!.marks : -d.penalty;
}
// Add exact decimal units from the authored JSON, including scientific notation.
export function sum(values: number[]) {
  const terms = values.map((n) => {
    const [base, exp] = String(n).split("e");
    const [whole, frac = ""] = base!.split(".");
    return {
      units: BigInt(whole + frac),
      scale: frac.length - Number(exp ?? 0),
    };
  });
  const scale = Math.max(0, ...terms.map((t) => t.scale));
  const units = terms.reduce(
    (a, t) => a + t.units * 10n ** BigInt(scale - t.scale),
    0n,
  );
  return Number(String(units) + "e-" + scale);
}
export function grade(s: Progress, d: Quiz, questions: Question[]): Summary {
  const scores = s.items.map((i) => points(i, questions[i.index]!, d));
  const total = sum(d.items.map((i) => i.marks)),
    score = sum(scores);
  const hits = scores.filter((p) => p > 0).length,
    attempted = s.items.filter((i) => i.value.length).length;
  return {
    score,
    total,
    correct: hits,
    incorrect: attempted - hits,
    blank: s.items.length - attempted,
    percentage: Math.round((score / total) * 10000) / 100,
    accuracy: attempted ? Math.round((hits / attempted) * 10000) / 100 : 0,
    passed: score >= d.pass,
    elapsed: Math.ceil((s.finished - s.started) / 1000),
  };
}
