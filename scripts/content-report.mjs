// Aggregate-only read of QuizTantra's local binding. No mutations, prompts or credentials.
import { DatabaseSync } from "node:sqlite";
import { readdirSync } from "node:fs";
const folder = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/";
const files = readdirSync(folder).filter((f) =>
  /^[a-f0-9]{64}\.sqlite$/.test(f),
);
if (files.length !== 1) throw Error("Expected exactly one local D1 binding");
const db = new DatabaseSync(folder + files[0], { readOnly: true });
const one = (q) => db.prepare(q).get();
const staged = `WITH staged AS (SELECT p.category,t.name,p.language,p.difficulty,json_extract(j.value,'$.id') id,json_extract(j.value,'$.doc.type') format FROM content_packs p JOIN taxonomy t ON t.id=p.category JOIN json_each(p.payload) j WHERE published_work IS NULL) `;
const result = {
  bytes:
    one("pragma page_size").page_size * one("pragma page_count").page_count,
  integrity: one("pragma quick_check").quick_check,
  foreignKeyErrors: db.prepare("pragma foreign_key_check").all().length,
  official: one(
    "SELECT count(*) total,count(reviewer) approved,coalesce(sum(published),0) published FROM official_bank WHERE archived=0",
  ),
  tests: one(
    "SELECT count(*) total FROM releases WHERE official=1 AND state='live'",
  ),
  staged: one(
    staged + "SELECT count(*) rows,count(distinct id) identifiers FROM staged",
  ),
  pendingTests: db
    .prepare(
      "SELECT json_array_length(payload) size,count(*) n FROM content_packs WHERE published_work IS NULL GROUP BY size",
    )
    .all(),
};
for (const field of ["name", "difficulty", "format", "language"])
  result[field] = db
    .prepare(
      staged +
        "SELECT " +
        field +
        ",count(*) n FROM staged GROUP BY 1 ORDER BY 1",
    )
    .all();
console.log(JSON.stringify(result, null, 2));
db.close();
