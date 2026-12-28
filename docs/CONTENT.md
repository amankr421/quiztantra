# Official content · Phase 10

## Pre-install coverage audit

Local D1 at migration 0013 had 219 pages of 4096 bytes (897,024 logical bytes), 30 personal question records, three quiz records and six release records (three live private, three withdrawn). No live public test or official bank record. Counts below exclude personal data, author drafts, examples and generated play. All 28 taxonomy nodes were active. These are direct official counts before staging.

|Root|Children in path order|Easy|Medium|Hard|
|---|---|---:|---:|---:|
|Computer Science|Algorithms|0|0|0|
|Programming|—|0|0|0|
|Data Science|—|0|0|0|
|AI|—|0|0|0|
|Mathematics|Algebra → Equations → Linear equations|0|0|0|
|Statistics|—|0|0|0|
|Science|Physics|0|0|0|
|English|Grammar|0|0|0|
|General Knowledge|—|0|0|0|
|Aptitude|—|0|0|0|
|Reasoning|—|0|0|0|
|History|—|0|0|0|
|Geography|—|0|0|0|
|SSC|—|0|0|0|
|Banking|—|0|0|0|
|Railway|—|0|0|0|
|UPSC|—|0|0|0|
|GATE|—|0|0|0|
|CTET|—|0|0|0|
|STET|—|0|0|0|
|CUET|—|0|0|0|
|Placement Preparation|—|0|0|0|

The landing catalog groups these into ten navigation labels. It is not a bank. All five scored formats (single, multiple, boolean, number and short) started at zero. Code and math are attachments. Blanks use short text. Matching belongs to games.

|Consumer|Material at audit|Gap|
|---|---|---|
|Discovery, saved tests, solo exams, live rooms, results and review|Versioned releases and immutable question snapshots|No official test. Public questions must pass explicit review.|
|Quiz Studio and administration|Owner-scoped revisions, CSV/XLSX/JSON and pasted import with validation, up to 50 rows. Separate official bank with ten-row review|Empty official collection. Preserve isolation and invitation links.|
|Practice Studio, mocks, bookmarks, retries and weak-topic review|Personal bank, quizzes, manual entry, AI drafts, previous sessions and published official prompts|No official material. Manual selection only at audit.|
|AI Studio|User material and generated drafts with separate validation|No dependency on seeded questions. Never count or publish private drafts.|
|Quiz Battle, Rapid Fire and Survival|Built-in Arithmetic, Equations, Binary, Arrays, Patterns and Rates plus compatible catalogs. Parameter pools up to 60 per topic per run|No reviewed official pools. Survival band labels alone do not certify difficulty.|
|Math Rush|Nine generated families of 60 inputs per level (add/subtract, multiply/divide, fractions, decimals, percentages, ratios, algebra, number systems, mental maths)|Averages and profit/loss absent at audit.|
|Memory Match and Word Scramble|Nine sets of eight pairs each across languages, structures, statistics, concepts, capitals, vocabulary, milestones, currencies and formulas|72 source pairs, fewer suitable as unambiguous scramble words.|
|True or False|Derived statements from non-code sources|No dedicated verified database pool.|
|Code Challenge|Six lessons per language for Python, C, C++, Java, JavaScript, SQL and HTML/CSS|42 built-ins, insufficient by level.|
|Daily and public matching|Deterministic UTC daily five from a single configured battle topic. Four match topics with 60 inputs per band.|Repeated inputs across days. No independent year-long inventory at audit.|
|Custom Game Creator, solo, duels and multiplayer|Versioned personal designs, private sources, built-in and reviewed libraries|Preserve custom rankings, mode compatibility and scoring. No official collection at audit.|

All categories and new subjects in the owner brief remain open until reviewed and measured. Staging is not publication. Count translations, variants and tests separately. No sign-off for public launch.

## Batch ledger · v1

Local D1 after migration 0014 and repeated staging has 28 private packs and 530 distinct item IDs. Active official questions, owner approvals and live official tests are all zero. Local logical size is 1,335,296 bytes. SQLite quick check returned ok and foreign key check returned no violations. Existing totals remained at two users, one staff factor, 33 works, 72 revisions, six releases, four attempts, one live room, one practice record and five games. These are aggregate comparisons, not a byte-level backup.

|Direct taxonomy node|Staged|Composition|
|---|---:|---|
|Linear equations|100|100 original modelling problems, 60 English and 40 Hindi|
|Algorithms|240|40 reasoning cases and 200 generated JavaScript traces from 20 procedures|
|Statistics|30|10 Hindi data summaries, 10 English application problems, 10 English finite sample spaces|
|English|120|56 English and 64 Hindi clues for English words|
|Grammar|8|Parts of speech|
|Computer Science|8|Data handling|
|Mathematics|16|Counting and geometry vocabulary|
|Programming|8|Control flow vocabulary|

All other 20 nodes have zero **direct** staged rows. Including descendants gives Computer Science 248, Mathematics 116, English 128, Statistics 30 and Programming 8. Algebra and Equations inherit the same 100 linear problems. Never sum nested totals. All published counts remain zero even for these nodes.

- Staged difficulty labels are 310 Easy, 130 Medium and 90 Hard. They require calibration. English 416 and Hindi 114 count prompt language. No translated copies added to totals, no Roman Hindi set. English spelling is intentional for bilingual vocabulary.
- Single 410, multiple 10, true/false 20, number 80, short 10. Of these, 170 cases have individually authored prompts, 160 reuse the original glossary and 200 are trace inputs. Distinct IDs do not establish distinct concepts.
- Test sizes × counts are 8 × 3, 10 × 7, 16 × 1, 20 × 11, 24 × 1, 30 × 1, 32 × 3 and 50 × 1. The short packs are topic drills. These are pending tests, not published releases.

### Arena inventory

These counts describe compatible built-in source capacity across topics for one difficulty selection. The integration suite requested all 1,294 entries across 53 topics. They share prompts and parameter families. They must never be added to bank totals or multiplied by difficulty. No reviewed D1 collection is live.

|Mode|Available inputs|Limits|
|---|---:|---|
|Quiz Battle|1,294|Includes code, math and converted glossary prompts|
|Rapid Fire|1,294|Same catalog, long code needs further suitability review|
|Survival|1,020|17 topics with 60 slots, levels progress in groups|
|Math Rush|660|11 families including averages and profit/loss|
|Memory Match|232|29 groups of eight, including 160 shared glossary entries|
|True or False|1,252|Non-code prompts, decisions split evenly with one extra true for odd rounds|
|Word Scramble|216|27 groups excluding milestones and formulas|
|Code Challenge|42|Six per language. Staged traces excluded|

The default UTC daily Arithmetic deck uses five expression families. A 365-day loop checked repeatable choices, 1,825 distinct prompt strings and arithmetic answers. This is generated variety. Other administrator-selected daily topics have no such guarantee.

## Build, check and stage locally

1. Use the locked dependencies and Node with native TypeScript stripping and node:sqlite. Run `npm ci` on a new checkout. Back up existing state before migration. Stop the local app, privately copy the entire .wrangler/state directory including SQLite sidecars, then verify a copy offline. Never commit backups.
2. Run `npm run db:migrate`, `npm run content:build` and `node apps/api/tests/content.mjs` from the repository root. The private SQL output is .cache/official-v1.sql. Treat it as answer material. A failed build invalidates any previous output for that run.
3. Run `npm run content:stage` then `npm run content:report`. Staging always targets the local binding. Reporting expects exactly one local SQLite file and returns aggregates only. Repeating this install preserves IDs, prior publications and row counts. Start the integrated app with `npm run dev`.
4. For small editorial updates use the existing official bank templates, CSV/XLSX/JSON import preview and row validation. Do not reuse a staged pack ID with revised content. Version new batches and check for overlap before staging. The SQL build uses trusted repository code only. Never run uploaded code or accept uploaded SQL.

### Validation and review

The compiler uses the shared question schema, category allowlist, stable IDs, normalized fingerprints and title word triples. Three or more shared triples with Jaccard similarity above 0.72 block the bundle. This heuristic misses short, cross-language and semantic duplicates. The Worker repeats schema, live taxonomy, digest and existing bank checks. Each statement is under 95,000 bytes with at most 50 items. A changed revision under an existing pack ID fails instead of overwriting the pack. Inspect partial staging after any failure before rerunning.

The algebra parser checks substitution and nonzero slope. Statistics uses independent calculations and finite enumeration. JavaScript uses closed, trusted functions against separate oracles. None proves matching prose, translation quality, natural distractors or appropriate difficulty. The final build reported zero unresolved validation errors. Six synthetic negative cases were rejected in tests, comprising one duplicate, one near match and four malformed records. Historical rejection counts were not persisted. Hold uncertain packs for editorial review.

### Manual verification

1. Open [Bank](http://localhost:8787/admin?view=bank) with the existing owner login. Expand **Official coverage** and choose **Staged test**. Previewing alone changes nothing. Verify every item, source, solution, duration, marks and language. Leave any uncertain pack pending.
2. Only after review, use **Approve and publish test** with recent MFA, a reason and explicit confirmation. One operation creates the reviewed bank rows and one immutable test. Check the audit and **Open published test**. Replaying the same pack must fail. An ordinary user must have no preview access.
3. In another browser find the test in Official discovery. Start it, refresh, submit and check the released explanations. Unreleased solutions must be absent from participant responses.
4. Open [New practice](http://localhost:8787/practice/new), select Official and filter by category, difficulty and search. Choose a fresh set and start. After all five linear packs are approved, two consecutive mixed draws of 50 with a session start between them should be disjoint for a new learner. A Hard request for 50 should explain the shortage. Verify a timed mock, marking, feedback, retries and bookmarks.
5. Try Averages and Profit and loss, a vocabulary pair set, a Hindi clue scramble, daily replay and a private two-user game. Repeat in both themes and on a phone.

### Future release procedure · gated

No remote configuration is authorized here. For a separately approved release, pin the reviewed commit and lockfile. Rehearse on an isolated clone, verify taxonomy IDs and names against this matrix and confirm the target account and database ID with the owner. Use a separate production config with its own migrations directory pointing to the reviewed migrations. Never use the repository's local Wrangler config remotely. Set the PowerShell variables below to the approved binding name, absolute production config path and a new private backup path outside the repository. Stop writes for backup and migration. Confirm restore on an isolated binding before proceeding.

```powershell
npm ci
npm run content:build
if ($LASTEXITCODE) { throw "Content validation failed" }
node apps/api/tests/content.mjs
if ($LASTEXITCODE) { throw "Pack checks failed" }
Get-FileHash .cache/official-v1.sql -Algorithm SHA256
npx --no-install wrangler d1 export $binding --config $productionConfig --remote --output $privateBackup
```

Stop on any error. Verify the artifact hash against the rehearsal and inspect the export. Only after a successful restore drill and operator sign-off, apply the approved schema and stage the same artifact.

```powershell
npx --no-install wrangler d1 migrations apply $binding --config $productionConfig --remote
if ($LASTEXITCODE) { throw "Migration failed" }
npx --no-install wrangler d1 execute $binding --config $productionConfig --remote --file .cache/official-v1.sql
if ($LASTEXITCODE) { throw "Inspect staging before retry" }
npx --no-install wrangler d1 execute $binding --config $productionConfig --remote --command "SELECT count(*) packs,sum(json_array_length(payload)) items FROM content_packs WHERE published_work IS NULL"
```

Compare against the pre-install manifest and existing publications. Verify the compatible Worker, inspect the owner queue and follow the manual checks on the approved environment before public access. Installation creates no automatic approval. This runbook has not been executed remotely.

**Rollback.** Before publication, leaving packs private is safe. If removal is necessary, review exact IDs and revisions from the install manifest against the backup and use a bound statement per newly added pack only, `DELETE FROM content_packs WHERE id=? AND revision=? AND published_work IS NULL`. After publication use the audited bank withdrawal for affected questions. Migration 0013 withdraws linked live releases. Keep mappings, attempts, snapshots and audit history. Roll the application back to a compatible build while retaining additive tables. For corruption, restore privately to a separate database, reconcile intervening records and secure owner approval before any switch. Never reset or overwrite the live database.

### Evidence and remaining work

On disposable workerd, all 28 staged tests were published and opened with synthetic identities. The suite checked conflicts, unauthorized preview, discovery, 50-question algorithms practice, a 50-question linear mock, disjoint subsequent draws and insufficient capacity. With 530 pack items and test fixtures, ten local requests each gave median / maximum times in milliseconds of 5.1 / 7.2 for page ten, 5.5 / 8.5 for filtered page two and 6.8 / 8.5 for a category draw of 50. Production latency and 10,000-row behavior are untested.

The 10,000 reviewed concepts, 4,000/4,000/2,000 distribution, 100 per topic and 150 live tests remain open. Next batches need distinct worked problems for sparse topics, broader Hindi and Roman Hindi, editorial verification of factual subjects with sources, competitive and mixed mocks, additional code languages and dedicated game content. Track rejected rows and game inventory in D1, improve queue pagination beyond 100, validate all supported filter combinations and run launch-scale tests before sign-off. Do not claim launch readiness.
