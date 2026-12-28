import { build } from "esbuild";
import assert from "node:assert/strict";
import { compile } from "../../../content/index.mjs";
import { linear, solve } from "../../../content/linear.mjs";
import { traces } from "../../../content/traces.mjs";
import { vocabulary } from "../../../content/vocabulary.mjs";
import { statistics } from "../../../content/statistics.mjs";
import { reasoning } from "../../../content/reasoning.mjs";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const { outputFiles } = await build({
  entryPoints: ["apps/api/src/arena-bank.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
  plugins: [
    {
      name: "portable-digest",
      setup(b) {
        b.onResolve({ filter: /^\.\/security$/ }, () => ({
          path: "digest",
          namespace: "test",
        }));
        b.onLoad({ filter: /.*/, namespace: "test" }, () => ({
          contents:
            'import {createHash} from "node:crypto";export const digest=s=>createHash("sha256").update(s).digest("hex")',
        }));
      },
    },
  ],
});
const { deck } = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].contents).toString("base64")
);
const rules = {
  topic: "Arithmetic",
  difficulty: "Medium",
  category: "Mathematics",
  count: 5,
};
const unique = new Set();
for (let i = 0; i < 365; i++) {
  const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
  const day = await deck(rules, date);
  assert.deepEqual(day, await deck(rules, date));
  for (const q of day) {
    assert(!unique.has(q.title));
    unique.add(q.title);
    assert.equal(
      +q.answers[0],
      solve(
        q.title
          .slice(9)
          .replaceAll(" ", "")
          .replaceAll("×", "*")
          .replaceAll("−", "-"),
        0,
      ),
    );
  }
}
assert.equal(unique.size, 1825);
const bad = linear()[0];
const original = bad.rows[0];
const modified = (patch) => ({
  ...original,
  key: "new",
  doc: { ...original.doc, ...patch },
});
for (const extra of [
  modified({}),
  modified({ title: original.doc.title + " Today" }),
  modified({ explanation: "" }),
  modified({ options: ["x", "x"] }),
  modified({ type: "invalid" }),
  modified({ answers: [] }),
]) {
  assert.throws(() => compile([{ ...bad, rows: [original, extra] }]));
}
const packs = [
  ...linear(),
  ...traces(),
  ...reasoning(),
  ...vocabulary(),
  ...statistics(),
];
const statements = compile(packs);
const db = new DatabaseSync(":memory:");
db.exec(
  "CREATE TABLE taxonomy(id INTEGER PRIMARY KEY); INSERT INTO taxonomy VALUES(28),(24),(1),(2),(5),(6),(8),(26); CREATE TABLE works(id TEXT PRIMARY KEY); CREATE TABLE users(id TEXT PRIMARY KEY); CREATE TABLE official_bank(id TEXT PRIMARY KEY,doc TEXT,published INTEGER,archived INTEGER,reviewer TEXT);",
);
db.exec(readFileSync("database/migrations/0014_content.sql", "utf8"));
for (const stmt of [...statements, ...statements]) db.exec(stmt);
assert.equal(
  db.prepare("select count(*) n from content_packs").get().n,
  packs.length,
);
assert.throws(() =>
  db.exec(statements[0].replace(/'[a-f0-9]{64}'\) ON/, "'changed') ON")),
);
console.log(
  "365 deterministic days, 1825 distinct arithmetic prompts, six invalid fixtures rejected, immutable replay and",
  packs.length,
  "packs passed",
);
