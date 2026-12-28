import { verifyNumbers } from "./answers.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export function applied() {
  const packs = [],
    seen = new Set();
  for (const file of [
    "code",
    "systems",
    "data",
    "foundation",
    "mock",
    "pairs",
    "exams",
    "study",
    "branches",
  ]) {
    const input = readFileSync(
      new URL("v3/" + file + ".txt", import.meta.url),
      "utf8",
    );
    let p;
    for (const line of input.trim().split(/\r?\n/)) {
      if (!line) continue;
      if (line.startsWith("#")) {
        const [
          slug,
          subject,
          category,
          language,
          minutes,
          label,
          level = "Medium",
        ] = line.slice(1).split("|");
        p = {
          id: "applied-" + slug,
          title: subject + " · " + label,
          category: +category,
          language,
          minutes: +minutes,
          penalty: file === "mock" ? 0.25 : 0,
          difficulty: level,
          rows: [],
        };
        packs.push(p);
        continue;
      }
      const [meta, prompt, choices, explanation, body = "", extra] =
        line.split("|");
      assert(!extra && explanation?.length >= 20, line);
      const [rank, ...rest] = meta.split(" ");
      const topic = rest.join(" ");
      const subject = p.title.split(" · ")[0];
      const key = subject + "/" + topic;
      assert(topic && !seen.has(key), key);
      seen.add(key);
      const code = body.replaceAll(/~(?!T\()/g, "\n");
      const title = prompt;
      let options = choices.split(";"),
        type = "single",
        answers = [options[0]];
      if (choices.startsWith("=")) {
        type = "number";
        answers = [choices.slice(1)];
        options = [];
      } else if (choices.startsWith("@")) {
        type = "short";
        answers = [choices.slice(1)];
        options = [];
      } else if (["True", "False"].includes(choices)) {
        type = "boolean";
        options = ["True", "False"];
      } else {
        if (choices.includes("+*")) {
          answers = options[0].split("+*");
          options = [...answers, ...options.slice(1)];
          type = "multiple";
        }
        assert(options.length >= 3, line);
        const hash = (v) =>
          createHash("sha256")
            .update(key + "/" + v)
            .digest("hex");
        options.sort((a, b) => hash(a).localeCompare(hash(b)));
      }
      if (subject === "DBMS and SQL" && code) {
        const db = new DatabaseSync(":memory:");
        try {
          assert(/^WITH |^SELECT /.test(code) && !code.includes(";"));
          const rows = db.prepare(code).all();
          assert.equal(rows.length, 1);
          assert.deepEqual(Object.values(rows[0]).map(String), answers, key);
        } finally {
          db.close();
        }
      }
      p.rows.push({
        key,
        source: "QuizTantra original · v3/" + file + "/" + key,
        doc: {
          title,
          type,
          options,
          answers,
          explanation,
          code,
          tags:
            subject +
            "," +
            topic +
            (p.category === 5 || p.category === 10 ? ",math" : ""),
          difficulty: { E: "Easy", M: "Medium", H: "Hard" }[rank],
        },
      });
    }
  }
  for (const p of packs)
    assert(p.rows.length >= 10 && p.rows.every((r) => r.doc.difficulty), p.id);
  verifyNumbers(packs);
  return packs;
}
