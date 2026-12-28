import { readFileSync } from "node:fs";
export function reasoning() {
  const packs = [];
  for (const line of readFileSync(
    new URL("v1/reasoning.txt", import.meta.url),
    "utf8",
  )
    .trim()
    .split(/\r?\n/)) {
    if (line.startsWith("# ")) {
      const [id, title, category, difficulty, type] = line.slice(2).split("|");
      packs.push({
        id,
        title,
        category: +category,
        difficulty,
        language: "en",
        minutes: difficulty === "Easy" ? 10 : 20,
        penalty: 0,
        rows: [],
        type,
      });
      continue;
    }
    const { type, rows } = packs.at(-1);
    const [title, choices, solution, why] = line.split("|");
    const options =
      type === "boolean"
        ? ["True", "False"]
        : type === "short"
          ? []
          : choices.split(";");
    const answers =
      type === "multiple"
        ? solution.split(",").map((i) => options[+i])
        : [choices];
    rows.push({
      key: "case-" + (rows.length + 1),
      doc: {
        type,
        title,
        options,
        answers,
        explanation: why ?? solution,
        tags: "algorithms,reasoning",
      },
    });
  }
  return packs;
}
