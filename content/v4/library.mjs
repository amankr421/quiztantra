import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { sqlCases } from "./sql.mjs";
import { native } from "./native.mjs";
import { solve } from "../linear.mjs";

const read = (name) =>
  readFileSync(new URL(name + ".jsonl", import.meta.url), "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
const levels = ["Easy", "Medium", "Hard"];
const sources = {
  prep: "CodePrep · https://codeprep.dev · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/ · adapted",
  js: "Lydia Hallie · javascript-questions · MIT · adapted",
  trace: "OpenAI · HumanEval · MIT · adapted",
  quant: "OpenAI · GSM8K train · MIT · adapted",
};
function quantitative() {
  return read("quant").map(
    ([category, topic, level, id, title, explanation, key, steps]) => {
      assert.equal(steps.length === 2 ? 0 : steps.length === 3 ? 1 : 2, level);
      for (const [expr, value] of steps) {
        const text = expr
          .replaceAll(" ", "")
          .replace(
            /(\d*)\.(\d+)/g,
            (_, a, b) => "(" + a + b + "/" + 10 ** b.length + ")",
          );
        assert(/^[0-9/*+()-]+$/.test(text));
        assert(Math.abs(solve(text, 0) - Number(value)) < 1e-6, String(id));
      }
      assert.equal(Number(steps.at(-1)[1]), Number(key));
      const subject = category === 10 ? "Quantitative Aptitude" : "Mathematics";
      // Intermediate values capture a common mistake: stopping a step early.
      const options = [
        ...new Set(
          [
            key,
            ...steps
              .slice(0, -1)
              .reverse()
              .map((s) => String(Number(s[1]))),
          ].filter((s) => /^\d+$/.test(s)),
        ),
      ];
      const choice = options.length >= 3 && title.length <= 340;
      return {
        kind: "quant",
        id,
        category,
        subject,
        topic,
        level,
        doc: {
          title,
          type: choice ? "single" : "number",
          answers: [key],
          options: choice ? options.slice(0, 4) : [],
          explanation,
          tags: subject + "," + topic + ",math",
        },
      };
    },
  );
}
function technical() {
  return read("tech")
    .filter(
      ([kind, id]) => !(kind === "js" && ["86", "104", "143"].includes(id)),
    )
    .map(
      ([
        kind,
        id,
        category,
        subject,
        topic,
        level,
        title,
        code,
        options,
        answers,
        explanation,
      ]) => {
        const type =
          options.length === 0
            ? "number"
            : answers.length > 1
              ? "multiple"
              : options.join() === "True,False"
                ? "boolean"
                : "single";
        if (kind === "js") title = "JavaScript · " + title;
        return {
          kind,
          id,
          group:
            kind === "prep"
              ? "prep-" + subject.toLowerCase().replaceAll(" ", "-")
              : undefined,
          category,
          subject,
          topic,
          level,
          doc: {
            title,
            type,
            code,
            answers,
            options,
            explanation,
            tags: subject + (subject === topic ? "" : "," + topic),
          },
        };
      },
    );
}
export function papers(items) {
  const packs = [];
  for (const [group, rows] of Object.entries(
    Object.groupBy(items, (r) => r.group ?? r.kind + "-" + r.category),
  )) {
    const { category, subject, kind } = rows[0];
    assert(rows.every((r) => r.category === category));
    const pages = Math.ceil(rows.length / (kind === "quant" ? 30 : 20));
    for (let i = 0; i < pages; i++) {
      const batch = rows.slice(
        Math.round((i * rows.length) / pages),
        Math.round(((i + 1) * rows.length) / pages),
      );
      const score = batch.reduce((s, r) => s + r.level, 0) / batch.length;
      const difficulty = levels[Math.round(score)];
      const label =
        batch[0].label ??
        {
          trace: "Python algorithm walkthroughs",
          js: "JavaScript interview",
          prep: "Interview cases",
          quant: "Applied word problems",
        }[kind];
      const pack = {
        id: "course-" + group + "-" + (i + 1),
        category,
        title: subject + " · " + label + " " + (i + 1),
        difficulty,
        language: batch[0].language ?? "en",
        minutes: Math.ceil(batch.length * (1.3 + score * 0.85)),
        penalty: score >= 1.25 ? 0.25 : 0,
        rows: [],
      };
      for (const { doc, level, id, kind, source } of batch) {
        const key = kind + "-" + id;
        const sha = (v) =>
          createHash("sha256")
            .update(key + v)
            .digest("hex");
        if (doc.type !== "boolean")
          doc.options.sort((a, b) => sha(a).localeCompare(sha(b)));
        const meaning = ["native", "sql"].includes(kind)
          ? doc.code + " " + doc.explanation
          : doc.code
            ? doc.title + " " + doc.code
            : doc.title;
        pack.rows.push({
          key,
          meaning,
          source:
            source ?? sources[kind] + " · " + id + " · /content-licenses.txt",
          doc: { ...doc, difficulty: levels[level] },
        });
      }
      packs.push(pack);
    }
  }
  return packs;
}
function algorithms() {
  return read("algorithms").map(
    ([
      lang,
      path,
      topic,
      fn,
      level,
      code,
      call,
      answer,
      options,
      desc,
      [other, expected],
    ]) => {
      const dsa =
        /sorts|dynamic|search|greedy|backtracking|data_structures|divide|matrix|sliding/.test(
          topic,
        );
      const subject = dsa ? "Data Structures and Algorithms" : lang;
      return {
        kind: "algorithm",
        group: "algorithm-" + (dsa ? "dsa" : lang.toLowerCase()),
        id: lang + "-" + fn,
        category: dsa ? 24 : 2,
        subject,
        label: "Algorithm walkthroughs",
        level,
        source:
          "The Algorithms · " +
          lang +
          "/" +
          path +
          " · MIT · adapted · /content-licenses.txt",
        doc: {
          title: lang + " · Trace " + call + ". Which result is returned?",
          type: "single",
          code,
          answers: [answer],
          options,
          explanation:
            desc +
            "\nFor comparison, " +
            other +
            " returns " +
            expected +
            ". For " +
            call +
            " the result is " +
            answer +
            ".",
          tags: [
            subject,
            topic.replaceAll("_", " "),
            ...(dsa ? [lang] : []),
          ].join(","),
        },
      };
    },
  );
}
export function library() {
  return papers([
    ...quantitative(),
    ...technical(),
    ...algorithms(),
    ...sqlCases(),
    ...["c", "cpp", "java"].flatMap(native),
  ]);
}
