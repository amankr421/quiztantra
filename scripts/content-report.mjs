// Aggregate-only read of QuizTantra's local binding. No mutations, prompts or credentials.
import { subjectCoverage } from "../content/coverage.mjs";
import { DatabaseSync } from "node:sqlite";
import { readdirSync, writeFileSync } from "node:fs";
const folder = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/";
const files = readdirSync(folder).filter((f) =>
  /^[a-f0-9]{64}\.sqlite$/.test(f),
);
if (files.length !== 1) throw Error("Expected exactly one local D1 binding");
const db = new DatabaseSync(folder + files[0], { readOnly: true });
const one = (q) => db.prepare(q).get();
const staged = `WITH staged AS (SELECT p.id pack,t.id category,t.name,p.language,json_extract(j.value,'$.doc.difficulty') difficulty,json_extract(j.value,'$.id') id,json_extract(j.value,'$.doc.type') format,
json_extract(j.value,'$.fingerprint') fingerprint,
json_extract(j.value,'$.doc.code')<>'' coding,
instr(','||json_extract(j.value,'$.doc.tags')||',',',math,')>0 math,
json_extract(j.value,'$.doc.answers[0]') answer,
json_extract(j.value,'$.doc.tags') tags,
CASE WHEN p.id LIKE 'course-native-%' OR p.id LIKE 'course-sql-%' THEN 'Authored problems' WHEN p.id LIKE 'course-quant-%' THEN 'Worked arithmetic' WHEN p.id LIKE 'course-%' THEN 'Adapted technical' WHEN p.id LIKE 'wn-%' THEN 'WordNet terms' WHEN p.id LIKE 'history-%' THEN 'Award records' WHEN p.id LIKE 'js-trace-%' OR p.id LIKE 'rules-%' OR p.id LIKE 'cross-%' OR p.id LIKE 'dice-%' THEN 'Generated exercises' WHEN p.id='applied-memory' THEN 'Computing recall' WHEN p.id LIKE 'vocab-%' THEN 'Shared vocabulary' ELSE 'Authored problems' END origin
FROM content_packs p JOIN json_each(p.payload) j JOIN taxonomy t ON t.id=json_extract(j.value,'$.doc.category') WHERE published_work IS NULL) `;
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
    staged +
      "SELECT count(*) rows,count(distinct id) identifiers,count(distinct fingerprint) fingerprints FROM staged",
  ),
  pendingTests: db
    .prepare(
      "SELECT json_array_length(payload) size,count(*) n FROM content_packs WHERE published_work IS NULL GROUP BY size",
    )
    .all(),
};
for (const field of ["origin", "name", "difficulty", "format", "language"])
  result[field] = db
    .prepare(
      staged +
        "SELECT " +
        field +
        ",count(*) n FROM staged GROUP BY 1 ORDER BY 1",
    )
    .all();
result.games = one(
  staged +
    `SELECT sum(format in ('single','boolean')) choice,
sum(format='single' AND coding) code, sum(format='single' AND math) math,
sum(format='boolean') boolean,sum(format='short') pairs,
sum(format='short' AND length(answer) between 3 and 30 AND answer NOT GLOB '*[^A-Za-z]*' AND length(replace(lower(answer),substr(lower(answer),1,1),''))>0) spellings
FROM staged`,
);
if (process.argv.includes("--ledger")) {
  const lines = [
    "# Official content inventory · v5",
    "",
    "Aggregate snapshot from local D1. No applicant, account or personal content is included. Run `npm run content:ledger` after staging. Numbers describe pending rows unless marked otherwise. A distinct fingerprint does not establish educational independence.",
    "",
    "Database size " +
      result.bytes +
      " logical bytes. Quick check " +
      result.integrity +
      ". Foreign key violations " +
      result.foreignKeyErrors +
      ".",
    "",
    result.staged.rows +
      " pending records, " +
      result.staged.identifiers +
      " IDs and " +
      result.staged.fingerprints +
      " prompt fingerprints. " +
      result.official.published +
      " official questions published. " +
      result.tests.total +
      " live official tests. " +
      result.pendingTests.reduce((n, p) => n + p.n, 0) +
      " staged tests.",
    "",
  ];
  function table(title, rows) {
    if (!rows.length) return;
    const cols = Object.keys(rows[0]);
    lines.push(
      "## " + title,
      "",
      "| " + cols.join(" | ") + " |",
      "| " + cols.map(() => "---").join(" | ") + " |",
      ...rows.map(
        (row) =>
          "| " +
          Object.values(row)
            .map((v) => String(v).replaceAll("|", "/"))
            .join(" | ") +
          " |",
      ),
      "",
    );
  }
  const totals = `count(*) total,sum(difficulty='Easy') Easy,sum(difficulty='Medium') Medium,sum(difficulty='Hard') Hard,sum(language='en') English,sum(language='hi') Hindi,sum(language='roman') Roman`;
  lines.push(
    "The initial minimum is 50 standalone questions per study subject or preparation track. Direct counts use the primary subject tag. Shared counts include selected related papers. New direct counts identify edition 5 additions within the direct column. A record counts once per pool. Pools overlap and must not be added together. Vocabulary, award records, computing recall and generated drills are excluded from this check. The launch snapshot includes pending packs only.",
    "",
  );
  table("Standalone question coverage", subjectCoverage(db));
  table(
    "Edition 5 topics",
    db
      .prepare(
        staged +
          "SELECT substr(tags,1,instr(tags,',')-1) subject,difficulty,count(*) questions,group_concat(substr(tags,instr(tags,',')+1,length(tags)-instr(tags,',')-8),', ') topics FROM staged WHERE pack LIKE 'applied-core-%' GROUP BY subject,difficulty ORDER BY subject,CASE difficulty WHEN 'Easy' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END",
      )
      .all(),
  );
  table(
    "Direct nodes including questions in cross-topic packs",
    db
      .prepare(
        staged +
          "SELECT name," +
          totals +
          " FROM staged GROUP BY category ORDER BY name",
      )
      .all(),
  );
  table(
    "Source families",
    db
      .prepare(
        staged +
          "SELECT origin," +
          totals +
          " FROM staged GROUP BY origin ORDER BY origin",
      )
      .all(),
  );
  table("Formats", result.format);
  table("Language of prompts", result.language);
  table("Pending test lengths", result.pendingTests);
  lines.push(
    "Game figures below overlap. Choice includes single and boolean items before mode-specific checks. Pairs and spellings are upper bounds before checking ambiguity, board size and selected difficulty. Public access requires release.",
    "",
  );
  table("Staged game candidates", [result.games]);
  table(
    "Study groups by leading tag",
    db
      .prepare(
        staged +
          "SELECT substr(tags,1,instr(tags||',',',')-1) topic," +
          totals +
          " FROM staged GROUP BY topic ORDER BY topic",
      )
      .all(),
  );
  table(
    "Coverage outside terminology, award recall and generated exercises",
    db
      .prepare(
        staged +
          `SELECT t.name, count(s.id) authored,
      coalesce(sum(s.language='hi'),0) Hindi, coalesce(sum(s.language='roman'),0) Roman
      FROM taxonomy t LEFT JOIN staged s ON s.category=t.id AND s.origin='Authored problems'
      WHERE t.retired=0 GROUP BY t.id ORDER BY t.name`,
      )
      .all(),
  );
  table(
    "Edition 4 by subject",
    db
      .prepare(
        staged +
          "SELECT substr(tags,1,instr(tags,',')-1) subject," +
          totals +
          " FROM staged WHERE pack LIKE 'course-%' GROUP BY subject ORDER BY subject",
      )
      .all(),
  );
  table(
    "Edition 4 by subject and topic",
    db
      .prepare(
        staged +
          "SELECT replace(replace(tags,',lang:en',''),',math','') syllabus," +
          totals +
          " FROM staged WHERE pack LIKE 'course-%' GROUP BY syllabus ORDER BY syllabus",
      )
      .all(),
  );
  table(
    "Pending test manifest",
    db
      .prepare(
        `SELECT p.id pack, t.name category, p.title, p.language, p.difficulty,
      json_array_length(p.payload) questions, p.minutes, p.penalty
      FROM content_packs p JOIN taxonomy t ON t.id=p.category
      WHERE p.published_work IS NULL ORDER BY t.name, p.id`,
      )
      .all(),
  );
  writeFileSync("docs/CONTENT_INVENTORY.md", lines.join("\n"));
}
console.log(JSON.stringify(result, null, 2));
db.close();
