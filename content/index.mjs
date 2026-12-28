import { createHash } from "node:crypto";
import { build } from "esbuild";
import { vocabulary } from "./vocabulary.mjs";
import { reasoning } from "./reasoning.mjs";
import { traces } from "./traces.mjs";
import { linear } from "./linear.mjs";
import { statistics } from "./statistics.mjs";
const { outputFiles } = await build({
  entryPoints: ["packages/validation/studio.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const { question, blankQuestion, normal } = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].contents).toString("base64")
);
const sha = (s) => createHash("sha256").update(s).digest("hex");
const uuid = (s) =>
  sha(s)
    .slice(0, 32)
    .replace(
      /^(........)(....).(...).(...)(............)$/,
      "$1-$2-5$3-a$4-$5",
    );
const escape = (v) => "'" + String(v).replaceAll("'", "''") + "'";
export function compile(
  packs = [
    ...linear(),
    ...traces(),
    ...reasoning(),
    ...vocabulary(),
    ...statistics(),
  ],
) {
  const ids = new Set(),
    keys = new Set(),
    index = new Map(),
    issues = [],
    statements = [];
  for (const p of packs) {
    const {
      id,
      title,
      category,
      difficulty,
      language,
      minutes,
      penalty,
      rows,
    } = p;
    if (
      !/^[a-z0-9-]+$/.test(id) ||
      !title ||
      title.length > 120 ||
      ids.has(id) ||
      ![1, 2, 5, 6, 8, 26, 28, 24].includes(category) ||
      !["en", "hi"].includes(language) ||
      !rows.length ||
      rows.length > 50
    )
      throw Error("Invalid pack " + id);
    ids.add(id);
    const payload = rows.map(({ key, doc: input }) => {
      const stable = uuid("qt/v1/" + id + "/" + key);
      const doc = question.parse({
        ...blankQuestion(category),
        difficulty,
        ...input,
        source: "QuizTantra original · v1/" + id + "/" + key,
        tags: input.tags + ",lang:" + language,
      });
      const fingerprint = sha(
        [normal(doc.title), normal(doc.math), doc.code, doc.image].join("\n"),
      );
      if (keys.has(stable) || keys.has(fingerprint))
        issues.push(key + ": duplicate");
      keys.add(stable);
      keys.add(fingerprint);
      // Code trace instances reuse a function intentionally. Compare prompt/input
      // shingles within this exercise family and report all instances as variations.
      const words = normal(doc.title).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
      const shingles = new Set(
        words.slice(2).map((_, i) => words.slice(i, i + 3).join(" ")),
      );
      const hits = new Map(),
        candidate = { key, size: shingles.size, stable };
      for (const shingle of shingles) {
        const group = index.get(shingle) ?? [];
        for (const other of group) hits.set(other, (hits.get(other) ?? 0) + 1);
        group.push(candidate);
        index.set(shingle, group);
      }
      for (const [other, n] of hits)
        if (n >= 3 && n / (other.size + shingles.size - n) > 0.72)
          issues.push(key + ": near " + other.key);
      return { id: stable, fingerprint, doc };
    });
    const raw = JSON.stringify(payload);
    const revision = sha(
      JSON.stringify([
        id,
        title,
        category,
        difficulty,
        language,
        minutes,
        penalty,
        raw,
      ]),
    );
    const statement =
      "INSERT INTO content_packs(id,title,category,difficulty,language,minutes,penalty,payload,revision) VALUES(" +
      [
        id,
        title,
        category,
        difficulty,
        language,
        minutes,
        penalty,
        raw,
        revision,
      ]
        .map(escape)
        .join(",") +
      ") ON CONFLICT(id) DO UPDATE SET revision=CASE WHEN revision=excluded.revision THEN revision ELSE NULL END";
    if (Buffer.byteLength(statement) > 95000)
      throw Error("Split oversized pack " + id);
    statements.push(statement);
  }
  if (issues.length) throw Error("Quarantined build: " + issues.join(", "));
  return statements;
}
