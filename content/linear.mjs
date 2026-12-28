import { readFileSync } from "node:fs";
// Parse only arithmetic and x. Never evaluate source as JavaScript.
export function solve(expression, x) {
  const tokens = expression.match(/\d+|./gu);
  let i = 0;
  function atom() {
    const token = tokens[i++];
    if (token === "(") {
      const value = sum();
      if (tokens[i++] !== ")") throw Error("Unclosed parenthesis");
      return value;
    }
    if (token === "-") return -atom();
    if (token === "x") return x;
    if (!/^\d+$/.test(token)) throw Error("Invalid expression");
    return Number(token);
  }
  function product() {
    let v = atom();
    while (["*", "/"].includes(tokens[i]))
      v = tokens[i++] === "*" ? v * atom() : v / atom();
    return v;
  }
  function sum() {
    let v = product();
    while (["+", "-"].includes(tokens[i]))
      v = tokens[i++] === "+" ? v + product() : v - product();
    return v;
  }
  const value = sum();
  if (i !== tokens.length || !Number.isFinite(value))
    throw Error("Invalid arithmetic");
  return value;
}
export function linear() {
  const packs = [];
  for (const line of readFileSync(
    new URL("v1/linear.txt", import.meta.url),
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
        category: 28,
        difficulty,
        language,
        minutes: +minutes,
        penalty: 0,
        rows: [],
      });
      continue;
    }
    const pack = packs.at(-1);
    const [key, title, equation, answer, why] = line.split("|");
    const [left, right] = equation.split("=");
    const gap = (x) => solve(left, x) - solve(right, x);
    const value = +answer;
    const slope = gap(1) - gap(0);
    if (
      !why ||
      !Number.isSafeInteger(value) ||
      !slope ||
      Math.abs(gap(value)) > 1e-7 ||
      Math.abs(-gap(0) / slope - value) > 1e-7
    )
      throw Error("Check model: " + key);
    const hi = pack.language === "hi";
    const explanation =
      why +
      " " +
      (hi ? "समीकरण" : "Model") +
      ": " +
      equation.replaceAll("*", " × ").replaceAll("/", " ÷ ") +
      ". " +
      (hi ? "हल" : "Solution") +
      ": x = " +
      answer +
      ".";
    const choice = pack.rows.length % 2 === 0;
    const options = choice
      ? [
          value,
          value + 1,
          value - 1,
          value + Math.max(2, Math.round(Math.abs(value) / 5)),
        ].map(String)
      : [];
    if (choice)
      options.unshift(...options.splice((pack.rows.length / 2 + 1) % 4));
    pack.rows.push({
      key,
      doc: {
        title,
        type: choice ? "single" : "number",
        answers: [answer],
        options,
        explanation,
        tags: "math,linear equations," + key,
      },
    });
  }
  return packs;
}
