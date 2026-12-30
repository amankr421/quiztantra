// One-time content-only import. Never used by the deployment workflow.
import { bundle } from "../content/release.mjs";
import { DatabaseSync } from "node:sqlite";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { holds } from "../apps/api/src/pack-holds.ts";
const config = "wrangler.release.generated.json",
  name = "quiztantra-production";
const cfg = JSON.parse(readFileSync(config, "utf8"));
assert.equal(cfg.d1_databases[0].database_name, name);
assert.equal(cfg.vars.MODE, "production");
const statements = bundle();
const db = new DatabaseSync(":memory:");
db.exec(
  "CREATE TABLE content_packs(id TEXT PRIMARY KEY,title,category,difficulty,language,minutes,penalty,payload,revision,published_work)",
);
for (const sql of statements) db.exec(sql);
const manifest = db
  .prepare("SELECT id,revision,json_array_length(payload) n FROM content_packs")
  .all();
const sum = (rows) => rows.reduce((n, r) => n + r.n, 0);
const eligible = manifest.filter((r) => !holds.has(r.id));
assert.deepEqual(
  [
    manifest.length,
    eligible.length,
    sum(eligible),
    sum(manifest) - sum(eligible),
  ],
  [615, 607, 16454, 243],
);
const run = (...args) => {
  try {
    const output = execFileSync(
      process.execPath,
      [
        "node_modules/wrangler/bin/wrangler.js",
        "d1",
        "execute",
        name,
        "--remote",
        "--config",
        config,
        "--json",
        ...args,
      ],
      { maxBuffer: 4e6, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    return args.includes("--file") ? null : JSON.parse(output);
  } catch {
    throw Error(
      "Production D1 operation failed. Inspect the manifest before resuming.",
    );
  }
};
const existing = () =>
  run(
    "--command",
    "SELECT id,revision,published_work IS NOT NULL live FROM content_packs",
  )[0].results;
const prior = existing();
const installed = new Map(prior.map((r) => [r.id, r.revision]));
for (const r of prior)
  assert.equal(manifest.find((p) => p.id === r.id)?.revision, r.revision);
assert.ok(prior.every((r) => !holds.has(r.id) || !r.live));
const missing = statements
  .filter((sql, i) => !installed.has(manifest[i].id))
  .map(
    (sql) =>
      sql.split(" ON CONFLICT(id) DO UPDATE SET ")[0] +
      " ON CONFLICT(id) DO NOTHING;",
  );
console.log("Validated packs", manifest.length, "missing", missing.length);
if (process.argv[2] === "--stage" && missing.length) {
  mkdirSync(".cache/launch", { recursive: true });
  const path = ".cache/launch/approved.sql";
  writeFileSync(path, missing.join("\n"));
  run("--file", path, "--yes");
  const after = existing();
  assert.equal(after.length, manifest.length);
  for (const row of after)
    assert.equal(manifest.find((p) => p.id === row.id)?.revision, row.revision);
  assert.ok(after.every((r) => !holds.has(r.id) || !r.live));
  console.log(
    "Staged and verified",
    after.length,
    "packs. Publication unchanged.",
  );
}
