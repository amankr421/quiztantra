// Adapted from WordNet 3.0, © 2006 Princeton University. See v2/LICENSE.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
function ordered(list, seed) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function concepts() {
  const groups = new Map(),
    ids = new Set(),
    terms = new Set(),
    clues = new Set();
  for (const line of readFileSync(
    new URL("v2/concepts.tsv", import.meta.url),
    "utf8",
  )
    .trim()
    .split(/\r?\n/)) {
    const [cat, topic, id, word, clue] = line.split("\t");
    assert(/^\d{8}$/.test(id) && word && clue && topic && +cat);
    for (const [set, key] of [
      [ids, id],
      [terms, word.toLowerCase()],
      [clues, clue.toLowerCase()],
    ]) {
      assert(!set.has(key), key);
      set.add(key);
    }
    if (!groups.has(topic)) groups.set(topic, []);
    groups.get(topic).push({ category: +cat, word, clue, id });
  }
  const packs = [];
  for (const [topic, group] of groups) {
    if (group.length < 10) continue;
    const category = group[0].category;
    // Each sense is the focus of exactly one item. Other senses are contrast examples.
    const shuffled = ordered(group, category);

    let pos = 0;
    for (const [level, until] of [
      ["Easy", 0.4],
      ["Medium", 0.75],
      ["Hard", 1],
    ]) {
      if (group.length < 30 && level !== "Medium") continue;
      const end =
        group.length < 30 ? group.length : Math.round(until * group.length);
      const pages = Math.ceil((end - pos) / 40);
      for (let page = 1; page <= pages; page++) {
        const rows = [];
        const count = Math.ceil((end - pos) / (pages - page + 1));
        const label = topic.toLowerCase().replaceAll(" ", "-");
        for (let j = 0; j < count; j++) {
          const a = shuffled[pos++];
          const choices = [];
          const seed = Number(a.id);
          for (const t of ordered(group, seed)) {
            if (
              t === a ||
              [a, ...choices].some(
                (x) =>
                  [x.word, x.clue].some((k) =>
                    k.toLowerCase().includes(t.word.toLowerCase()),
                  ) ||
                  [t.word, t.clue].some((k) =>
                    k.toLowerCase().includes(x.word.toLowerCase()),
                  ),
              )
            )
              continue;
            choices.push(t);
            if (choices.length === 3) break;
          }
          if (choices.length !== 3)
            throw Error("Insufficient contrasts: " + a.word);
          const [b, c, d] = choices;
          const all = ordered([a, b, c, d], seed + 29);
          let type = "single",
            title,
            answers,
            options,
            explanation;
          const gloss = (t) => t.word + " — " + t.clue;
          if (level === "Easy") {
            if (
              j % 5 === 0 &&
              /^[a-z]{4,18}$/.test(a.word) &&
              new Set(a.word).size > 1
            ) {
              type = "short";
              title =
                "Complete the term (" +
                a.word[0] +
                "…, " +
                a.word.length +
                " letters) · " +
                a.clue;
              options = [];
              answers = [a.word];
            } else if (j % 5 === 1) {
              type = "boolean";
              const yes = (Math.floor(j / 5) + page) % 2 === 0;
              title =
                "Does “" +
                (yes ? a.word : b.word) +
                "” match this definition? " +
                a.clue;
              options = ["True", "False"];
              answers = [options[yes ? 0 : 1]];
            } else {
              title = "Identify the term · " + a.clue;
              answers = [a.word];
              options = all.map((t) => t.word);
            }
            explanation = gloss(a) + ". Compare " + gloss(b) + ".";
          } else if (level === "Medium") {
            title =
              "Which definition describes “" +
              a.word +
              "” in this set on " +
              topic.toLowerCase() +
              "?";
            answers = [a.clue];
            options = all.map((t) => t.clue);
            explanation =
              gloss(a) +
              ". Compare the alternatives. " +
              [b, c, d].map(gloss).join(". ") +
              ".";
          } else {
            const order = ordered([a, b, c], seed + 3);
            const line = (x, y, z) => [x, y, z].map((t) => t.word).join(" → ");
            title =
              order.map((t, k) => k + 1 + ") " + t.clue).join(" · ") +
              " — Which sequence matches all three?";
            const [x, y, z] = order;
            answers = [line(x, y, z)];
            options = ordered(
              [
                answers[0],
                line(z, y, x),
                line(x, z, y),
                line(y, x, z),
                line(x, y, d),
              ],
              seed + 729,
            );
            explanation =
              order.map((t, i) => i + 1 + ". " + gloss(t)).join(". ") +
              ". Contrast: " +
              gloss(d) +
              ".";
          }
          rows.push({
            key: a.id,
            meaning: a.clue,
            source:
              "WordNet 3.0 · noun " +
              a.id +
              " · © 2006 Princeton University · content/v2/LICENSE · adapted",
            doc: {
              title,
              answers,
              options,
              explanation,
              type,
              tags: topic + ",terminology",
            },
          });
        }
        packs.push({
          id: "wn-" + label + "-" + level.toLowerCase() + "-" + page,
          title:
            topic +
            " · " +
            {
              Easy: "Recognition",
              Medium: "Definitions in context",
              Hard: "Three-way distinctions",
            }[level] +
            (pages > 1 ? " " + page : ""),
          category,
          language: "en",
          difficulty: level,
          minutes: Math.ceil(
            count * { Easy: 0.75, Medium: 1, Hard: 1.75 }[level],
          ),
          penalty: level === "Hard" ? 0.25 : 0,
          rows,
        });
      }
    }
  }
  return packs;
}
