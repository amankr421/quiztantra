import { words } from "../apps/api/src/word-packs.ts";
import assert from "node:assert/strict";

// Reuse original bilingual game clues. A pair reused in a quiz is one concept, not two.
export function vocabulary() {
  const groups = new Map();
  for (const [key, entries] of Object.entries(words)) {
    const [area, topic] = key.split("|");
    const hi = area === "Hindi";
    const pairs = entries.split(";").map((s) => s.split(":"));
    assert.equal(new Set(pairs.flat().map((s) => s.toLowerCase())).size, 16);
    const category =
      area === "Programming"
        ? 2
        : area === "Computer Science"
          ? 1
          : area === "Reasoning"
            ? 5
            : topic === "Grammar toolkit"
              ? 26
              : 8;
    const id = hi
      ? "bilingual"
      : category === 8
        ? "english"
        : category === 26
          ? "grammar"
          : category === 5
            ? "math-terms"
            : category === 2
              ? "control-flow"
              : "data-handling";
    const list = groups.get(id) ?? [];
    pairs.forEach(([word, meaning], i) => {
      assert(
        /^[a-z]{3,30}$/i.test(word) && new Set(word.toLowerCase()).size > 1,
      );
      const wrong = [1, 3, 6].map((offset) => pairs[(i + offset) % 8]);
      const options = wrong.map((row) => row[0]);
      options.splice((i * 3 + word.length) % 4, 0, word);
      const other = wrong[i % 3];
      const explanation = hi
        ? word +
          " का अर्थ है ‘" +
          meaning +
          "’। ध्यान दें, " +
          other[0] +
          " का अर्थ है ‘" +
          other[1] +
          "’।"
        : word +
          " means “" +
          meaning +
          "”. Compare " +
          other[0] +
          ": " +
          other[1] +
          ".";
      list.push({
        key: word.toLowerCase(),
        doc: {
          type: "single",
          title:
            word === "Difference"
              ? "12 और 7 के अंतर को अंग्रेज़ी में क्या कहते हैं?"
              : hi
                ? "‘" + meaning + "’ के लिए सही अंग्रेज़ी शब्द चुनें।"
                : "Which term fits this clue? " + meaning + ".",
          answers: [word],
          options,
          explanation,
          tags: topic + ",vocabulary",
        },
      });
    });
    groups.set(id, list);
  }
  const names = {
    bilingual: ["हिंदी से अंग्रेज़ी · शब्द अभ्यास", 8],
    english: ["English vocabulary in context", 8],
    grammar: ["Parts of speech", 26],
    "math-terms": ["Geometry and number vocabulary", 5],
    "control-flow": ["Programming vocabulary", 2],
    "data-handling": ["Working with data", 1],
  };
  const packs = [];
  for (const [group, rows] of groups) {
    const [name, category] = names[group];
    for (let i = 0; i < rows.length; i += 32) {
      const items = rows.slice(i, i + 32);
      packs.push({
        id: "vocab-" + group + "-" + i,
        title: name + (rows.length > 32 ? " · " + (1 + i / 32) : ""),
        category,
        difficulty: "Easy",
        language: group === "bilingual" ? "hi" : "en",
        minutes: items.length,
        penalty: 0,
        rows: items,
      });
    }
  }
  return packs;
}
