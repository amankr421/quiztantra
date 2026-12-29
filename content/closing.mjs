import { verifyCoreNumbers } from "./closing-checks.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// Line order sets the difficulty boundaries. Keys use the topic, never line numbers.
export function closing() {
  const result = [];
  for (const file of [
    "systems",
    "analytics",
    "decisions",
    "defence",
    "physical",
    "history",
  ]) {
    const input = readFileSync(
      new URL("v5/" + file + ".txt", import.meta.url),
      "utf8",
    );
    for (const section of input.trim().split(/^#/m).slice(1)) {
      const [header, ...lines] = section.trim().split(/\r?\n/);
      const [slug, subject, category, e, m, h] = header.split("|");
      const easy = Number(e),
        medium = Number(m),
        hard = Number(h);
      assert.equal(lines.length, easy + medium + hard, slug);
      const topics = new Set();
      const rows = lines.map((line, index) => {
        const [topic, title, choices, explanation, extra] = line.split("|");
        assert(
          !extra && topic && title && choices && explanation?.length >= 20,
          line,
        );
        assert(!topics.has(topic), topic);
        topics.add(topic);
        const key = slug + "/" + topic;
        const numeric = choices.startsWith("=");
        const boolean = ["True", "False"].includes(choices);
        const options = numeric
          ? []
          : boolean
            ? ["True", "False"]
            : choices.split(";");
        const answer = numeric ? choices.slice(1) : choices.split(";")[0];
        if (numeric) assert(Number.isFinite(Number(answer)) && answer.length);
        if (!numeric && !boolean) {
          assert.equal(options.length, 3, line);
          const rank = (value) =>
            createHash("sha256")
              .update(key + "/" + value)
              .digest("hex");
          options.sort((a, b) => rank(a).localeCompare(rank(b)));
        }
        return {
          key,
          source: "QuizTantra original · v5/" + file + "/" + key,
          doc: {
            title,
            options,
            answers: [answer],
            explanation,
            type: numeric ? "number" : boolean ? "boolean" : "single",
            difficulty:
              index < easy ? "Easy" : index < easy + medium ? "Medium" : "Hard",
            tags: subject + "," + topic,
          },
        };
      });
      result.push({
        id: "applied-core-" + slug,
        category: Number(category),
        language: "en",
        title: subject + " · Applied assessment",
        minutes: Math.ceil(easy + medium * 1.5 + hard * 2.5),
        difficulty: "Medium",
        penalty: 0,
        rows,
      });
    }
  }
  verifyCoreNumbers(result);
  return result;
}
