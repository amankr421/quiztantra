// Generated content only. Isolated in-memory validation, never an approval.
import { subjectCoverage } from "../../../content/coverage.mjs";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { compile } from "../../../content/index.mjs";
import { release } from "../../../content/release.mjs";
const table = (name) =>
  readFileSync("content/v2/" + name + ".tsv", "utf8")
    .replaceAll("\\u0020", " ")
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split("\t"));
const nounIndex = new Map(),
  meaning = new Map(),
  focal = new Set();
for (const [, , id, term, clue] of table("concepts")) {
  nounIndex.set(id, { term, clue });
  meaning.set(term, clue);
}
const prizes = table("awards");
const awardsByField = new Map();
for (const [year, field, ...people] of prizes) {
  for (const person of people) {
    const key = field + "|" + person;
    const years = awardsByField.get(key) ?? [];
    years.push(year);
    awardsByField.set(key, years);
  }
}
function factCheck(q) {
  const [year, field] = q.source
    .match(/year=(\d{4}) · (.+?) · award metadata/)
    .slice(1);
  const people = prizes.find(([y, f]) => y === year && field === f).slice(2);
  assert(people.length > 0);
  const answer = q.answers[0];
  if (answer.includes(" → ")) {
    const years = answer.split(" → ").map((name) => {
      assert(q.title.includes(name));
      const dates = awardsByField.get(field + "|" + name);
      assert.equal(dates.length, 1);
      return dates[0];
    });
    assert.equal(new Set(years).size, 4);
    assert(years.includes(year));
    assert.deepEqual(years, years.toSorted());
  } else if (/^\d{4}$/.test(answer)) {
    assert.equal(answer, year);
    assert(people.some((name) => q.title.includes(name)));
  } else if (answer === field) {
    assert(people.some((name) => q.title.includes(name)));
    assert(q.title.includes(year));
  } else {
    assert(people.includes(answer));
    assert.equal(q.options.filter((name) => people.includes(name)).length, 1);
    assert(q.title.includes(year) && q.title.includes(field));
  }
}
// Detect drift in the screened edition even on a first install without predecessors.
for (const [file, expected] of Object.entries({
  "content/v4/algorithms.jsonl":
    "1edc9ad93edbec44585da495117ecbf846057ff557720e8242ccb1da4c468a2f",
  "content/v4/tech.jsonl":
    "94b1be6e941a56b1dab6dfad976888d7f528d063c51db83ce33426a60f5837c4",
  "content/v4/quant.jsonl":
    "d9de804c707a19d78639429174935e98149b4c901fd4e944305ff997084b1d96",
  "apps/web/public/content-licenses.txt":
    "2878be400fee91d5bc22a54085a6114863b671676e0833b06d946156b265abcb",
})) {
  assert.equal(
    createHash("sha256")
      .update(readFileSync(file, "utf8").replaceAll("\r", ""))
      .digest("hex"),
    expected,
    file,
  );
}
const packs = release(),
  statements = compile(packs);
const db = new DatabaseSync(":memory:");
db.exec(
  "CREATE TABLE taxonomy(id INTEGER PRIMARY KEY,depth INTEGER,name TEXT);CREATE TABLE works(id TEXT PRIMARY KEY);CREATE TABLE users(id TEXT PRIMARY KEY);CREATE TABLE official_bank(id TEXT PRIMARY KEY,doc TEXT,published INTEGER,archived INTEGER,reviewer TEXT,updated INTEGER)",
);
for (let i = 1; i <= 28; i++)
  db.prepare("INSERT INTO taxonomy(id) VALUES(?)").run(i);
for (const file of ["0014_content", "0015_languages", "0016_curriculum"])
  db.exec(readFileSync("database/migrations/" + file + ".sql", "utf8"));
for (const s of compile(release(false))) db.exec(s);
const index = packs.findIndex((p) => p.id.startsWith("wn-"));
const previous = packs[index];
const readRevision = () =>
  db.prepare("SELECT revision FROM content_packs WHERE id=?").get(previous.id)
    .revision;
assert.equal(readRevision(), previous.predecessor);
db.exec("SAVEPOINT published");
db.exec("INSERT INTO works(id) VALUES('synthetic')");
db.prepare(
  "UPDATE content_packs SET published_work='synthetic' WHERE id=?",
).run(previous.id);
db.exec(statements[index]);
assert.equal(readRevision(), previous.predecessor);
assert.throws(
  () =>
    db
      .prepare("UPDATE content_packs SET revision='changed' WHERE id=?")
      .run(previous.id),
  /immutable/,
);
db.exec("ROLLBACK TO published;RELEASE published");
assert.throws(
  () =>
    db.exec(statements[index].replace(previous.predecessor, "0".repeat(64))),
  /NOT NULL/,
);
assert.equal(readRevision(), previous.predecessor);
for (const s of [...statements, ...statements]) db.exec(s);
assert.notEqual(readRevision(), previous.predecessor);
assert.equal(
  db
    .prepare("SELECT revision FROM content_pack_history WHERE id=?")
    .get(previous.id).revision,
  previous.predecessor,
);
assert.equal(
  db
    .prepare(
      "SELECT sum(json_array_length(payload)) n FROM content_packs WHERE id like 'course-%'",
    )
    .get().n,
  1886,
);
assert.equal(
  db.prepare("SELECT count(*) n FROM content_pack_history").get().n,
  365,
);
const rows = db.prepare("SELECT * FROM content_packs ORDER BY id").all();
assert.equal(rows.length, packs.length);
const ids = new Set(),
  fps = new Set(),
  levels = new Map(),
  languages = new Map();
for (const {
  id,
  title,
  category,
  difficulty,
  language,
  minutes,
  penalty,
  payload,
  revision,
} of rows) {
  const digest = createHash("sha256")
    .update(
      JSON.stringify([
        id,
        title,
        category,
        difficulty,
        language,
        minutes,
        penalty,
        payload,
      ]),
    )
    .digest("hex");
  assert.equal(digest, revision);
  const docs = JSON.parse(payload);
  for (const item of docs) {
    const { doc: q } = item;
    assert(!ids.has(item.id) && !fps.has(item.fingerprint));
    ids.add(item.id);
    fps.add(item.fingerprint);
    assert(
      q.source &&
        q.explanation.length >= 12 &&
        (q.difficulty === difficulty || /^(applied|course)-/.test(id)),
    );
    assert(q.tags.split(",").includes("lang:" + language));
    assert(q.category === category || id.startsWith("cross-"));
    const dist = levels.get(q.category) ?? new Map();
    dist.set(q.difficulty, (dist.get(q.difficulty) ?? 0) + 1);
    levels.set(q.category, dist);
    languages.set(language, (languages.get(language) ?? 0) + 1);
    if (id.startsWith("history-")) factCheck(q);
    if (id.startsWith("wn-")) {
      assert.equal(q.category, 29);
      const key = q.source.match(/noun (\d{8})/)[1];
      assert(!focal.has(key));
      focal.add(key);
      const { term, clue } = nounIndex.get(key);
      assert(q.explanation.includes(term + " — " + clue));
      if (difficulty === "Hard") {
        const parts = q.answers[0].split(" → ");
        assert(parts.includes(term) && parts.length === 3);
        parts.forEach((word, i) =>
          assert(q.title.includes(i + 1 + ") " + meaning.get(word))),
        );
      } else if (difficulty === "Medium") {
        assert.equal(q.answers[0], clue);
        assert(q.title.includes("“" + term + "”"));
      } else {
        assert(q.title.endsWith(clue));
        if (q.type === "boolean")
          assert.equal(
            q.answers[0] === "True",
            q.title.includes("“" + term + "”"),
          );
        else assert.equal(q.answers[0], term);
      }
      if (q.type === "short") assert(/^[a-z]{4,18}$/.test(q.answers[0]));
    }
  }
}
assert(rows.length === 615 && ids.size === 16697 && levels.size === 29);
const coverage = subjectCoverage(db);
assert.equal(coverage.length, 39);
assert.equal(
  coverage.reduce((sum, r) => sum + r.newDirect, 0),
  403,
);
for (const r of coverage) {
  assert(r.total >= 50 && r.total === r.direct + r.shared, r.subject);
  assert.equal(r.total, r.Easy + r.Medium + r.Hard);
  if (r.newDirect) {
    assert.equal(r.total, 50, r.subject);
    assert.deepEqual([r.Easy, r.Medium, r.Hard], [20, 20, 10], r.subject);
  }
}
console.log(
  coverage.length,
  "subject and preparation pools meet the 50-question minimum",
);
for (const [id, dist] of levels) {
  assert.equal(dist.size, 3, String(id));
  assert([...dist.values()].reduce((a, b) => a + b) >= 10, String(id));
}
assert.deepEqual([...languages.keys()].sort(), ["en", "hi", "roman"]);
assert.equal(db.prepare("pragma quick_check").get().quick_check, "ok");
assert.equal(db.prepare("pragma foreign_key_check").all().length, 0);
assert.deepEqual(
  readFileSync("content/v2/LICENSE"),
  readFileSync("apps/web/public/wordnet-license.txt"),
);
const sample = packs[0];
for (const bad of [
  { ...sample, category: 999 },
  { ...sample, language: "invalid" },
  { ...sample, difficulty: "Unknown" },
  {
    ...sample,
    rows: [
      { ...sample.rows[0], doc: { ...sample.rows[0].doc, explanation: "ok" } },
    ],
  },
  {
    ...sample,
    rows: [
      {
        ...sample.rows[0],
        doc: {
          ...sample.rows[0].doc,
          type: "single",
          options: ["hot", "cold"],
          answers: ["neither"],
        },
      },
    ],
  },
])
  assert.throws(() => compile([bad]));
console.log(
  rows.length,
  "private packs,",
  ids.size,
  "distinct exercise records,",
  levels.size,
  "direct taxonomy nodes,",
  Object.fromEntries(languages),
  "five negative fixtures rejected",
);
if (process.argv.includes("--approval-report")) {
  const { approvalReport } =
    await import("../../../scripts/approval-report.mjs");
  approvalReport(rows, coverage);
}
db.close();
