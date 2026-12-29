# Phase 10.3 · Private curriculum review

Launch remains open. As staged locally, 604 packs contain 16,294 distinct prompt fingerprints. Eight packs containing 243 entries remain on editorial hold. Nothing in this installation publishes a question or makes a practice pool live.

## What counts

Edition 4 adds 82 papers with 1,886 new candidates, comprising 1,300 worked arithmetic problems, 355 adapted technical questions, 181 original compiled examples and 50 original SQLite cases. The [ledger](CONTENT_INVENTORY.md) gives per-node, subject, subtopic, format and language counts plus every paper's length, time and wrong-answer penalty. Some interview micro-sets have just 2–6 questions. Use them as short drills only.

Across all editions there are **2,660 problem candidates** including 1,005 in the authored family. The other families are 11,605 WordNet senses, 160 shared vocabulary clues, 24 computing recall prompts, 613 award records and 1,232 generated exercises. These five groups receive no independent curriculum credit. No extra credit is given for game reuse, study groups or wording changes. Legacy authored exercises also include recurring grammar and equation forms. Neither fingerprint uniqueness nor a different story establishes independent assessment of a concept. The exact independent total is unknown pending comparison and editorial review. Owner-approved count is zero.

| Scope | Easy | Medium | Hard | English | Hindi | Roman Hindi |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| All pending | 6479 | 5729 | 4086 | 15092 | 658 | 544 |
| Problem candidates | 1017 | 1002 | 641 | 2570 | 70 | 20 |
| Edition 4 additions | 717 | 709 | 460 | 1886 | 0 | 0 |

The full mix is 39.8%, 35.2%, 25.1% rounded. The problem subset is 38.2%, 37.7%, 24.1%. Difficulty uses heuristics such as the number of required arithmetic steps and program complexity. There is no student calibration. Roman Hindi text changed in 324 rule problems and 200 award questions. The existing 20 applied Roman Hindi questions were retained. A fluent reviewer still needs to assess clarity. No Hindi translation equivalents were added to the totals.

## Subject backlog

The gap below follows the [10.2 baseline](PHASE_10_2.md) of ten standalone questions per subject plus the new cohort. Counts are capped independently at each target. Other legacy papers still need mapping. The remaining gap on this basis is 8,014 of 10,100. Even the two arithmetic cohorts meeting volume targets need broader coverage, especially advanced mathematics.

| Subject | Target | Added | Remaining |
| --- | ---: | ---: | ---: |
| Computer Science Fundamentals | 500 | 0 | 490 |
| C programming | 400 | 60 | 330 |
| C++ and OOP | 400 | 60 | 330 |
| Java | 400 | 69 | 321 |
| Python | 500 | 151 | 339 |
| Data Structures and Algorithms | 600 | 49 | 541 |
| DBMS and SQL | 500 | 53 | 437 |
| Operating Systems | 400 | 0 | 390 |
| Computer Networks | 400 | 0 | 390 |
| Web Development | 600 | 137 | 453 |
| Data Science | 400 | 0 | 390 |
| AI and ML theory | 400 | 2 | 388 |
| Data Mining and Warehousing | 300 | 0 | 290 |
| Cloud Computing | 300 | 5 | 285 |
| Cyber Security | 300 | 0 | 290 |
| IoT and Embedded Systems | 300 | 0 | 290 |
| Quantitative Aptitude | 700 | 700 | 0 |
| Logical Reasoning | 600 | 0 | 590 |
| Mathematics | 600 | 600 | 0 |
| English and Verbal Ability | 500 | 0 | 490 |
| General Knowledge | 500 | 0 | 490 |
| General Science | 500 | 0 | 490 |

Prioritize the zero-addition rows next. Add original Hindi and Roman Hindi cases, full-stack debugging and dedicated BCA, MCA and competitive papers. Review SQL and programming distractors, imported examples for language version assumptions, regional currency and units, and near-overlap of word problems before approval. Some extracted explanations give comparative examples instead of full derivations. Thematic tags assigned from keywords need review. Existing WordNet pack labels retain the historical source group for traceability even where the original sense was questionable.

## Reproduction and provenance

The normal release is offline. Run the steps in [CONTENT.md](CONTENT.md). Never put SQL, keys or datasets into the web assets. See [public attributions](../apps/web/public/content-licenses.txt). Optional extractor replay uses Python 3.11+ without optimization and the following files in the ignored .cache/p103 folder. Keep upstream notices with the extracts. Reject source drift and review any changes before creating a new edition.

- [GSM8K](https://github.com/openai/grade-school-math), MIT. Save grade_school_math/data/train.jsonl as math.jsonl. Run `python content/v4/quant.py`. The extractor verifies the input hash, checks restricted arithmetic with rational values, compares the last result with the recorded key and deduplicates normalized stories. The build independently recomputes annotated expressions. This does not prove the narrative matches the equations.
- [CodePrep](https://github.com/codeprepdev/codeprep-questions), CC BY 4.0, data/questions.json as codeprep.json. [JavaScript Questions](https://github.com/lydiahallie/javascript-questions), MIT, README.md as js.md. [HumanEval](https://github.com/openai/human-eval), MIT, data/HumanEval.jsonl.gz as humaneval.gz. Run `python content/v4/tech.py`. The release uses 51 interview exercises, 102 JavaScript questions and 64 Python tasks. Three excluded JS entries stay outside release. Upstream keys and literal tests are evidence, with no execution of downloaded code.
- The Algorithms [Python](https://github.com/TheAlgorithms/Python/tree/9059f70e80e3be3c987b9e7c20d63f5053b0d440) and [Java](https://github.com/TheAlgorithms/Java/tree/b10048d32bc47571ad0b5231e71b2d245d90900b), MIT. Use the master archives Python.zip and Java.zip at those commits. Run `python content/v4/algorithms.py` for static extraction of 138 routines and literal example contracts. Rebuild notices with `python content/v4/notices.py` using those archives and the three MIT license texts as math.license, js.license and humaneval.license.
- Run `node content/v4/verify-native.mjs` with gcc, g++ and a JDK supporting Java source launch. Only the three pinned local files are compiled. Each trace has a separate scope. Check portability of integer and library behavior before release. SQLite cases use a read-only in-memory connection on every build.

Keep committed snapshots immutable for later releases. Create new pack IDs for additional cohorts. To correct pending content, pin the exact previous revision and use a new reviewed migration path. Do not silently regenerate existing identities with new data. The 365 archived revisions here are excluded from all coverage totals.

## Owner workflow

1. Open the local admin bank with recent password and MFA verification. Inspect Official coverage and review the category summaries. Filter by language, category and collection. The checkbox list shows 25 packs per page.
2. Preview stems, options, answers, rationales, classifications and distribution rights. Held packs stay inspectable. Select visible packs to add a page, or select all matching eligible packs across pages. Filter changes clear selection.
3. Validate the selection. Check failures in the status and coverage sections. Validation alone makes no release. Approve only after review, providing an audit reason and confirming the exact totals. Long runs can exceed the ten-minute freshness window. Sign in again and reselect the remaining pending papers if that happens. Earlier successful papers remain live.
4. After authorized publication, choose Official in Practice Studio. Select a subject and optional study topic, or a BCA, MCA or placement revision group. Groups pool tagged questions without guarantees of university alignment or balanced sampling. Small topics may need individual selection. Choose Vocabulary and Terminology explicitly for WordNet. Check both Learning and Mock test modes.

## Games and verification

The staged format counts overlap. There are 14,714 single-choice or Boolean candidates, including 1,061 single-choice code items, 702 tagged math choices and 1,004 Boolean items. The 604 short answers are potential sources for pairs and spelling. Holds, available levels, exact game rules and release state reduce these totals. Daily Challenge has its own configured source. Custom creation shares reviewed selection rules. These figures are upper bounds, with no new live inventory.

## Local validation record

- Local D1 used 30,543,872 logical bytes after staging, including the historical payloads. Quick check returned ok and foreign key checks returned no violations. A read-only comparison with the pre-migration backup found no missing or modified rows in users, staff factors, works, revisions, releases, attempts, practice, games, live rooms, official bank or audit. No local owner credentials were used.
- All 522 predecessor revisions matched. The in-memory upgrade replayed the new installation twice, archived 365 revisions, retained a simulated published predecessor and rejected an unrecognized predecessor and five invalid fixtures. The extractors and attribution generator reproduced the pinned files byte for byte. All 60 C, 60 C++, 61 Java and 50 SQLite outputs matched. The external technical solutions were screened statically. No human answer audit has been performed.
- A disposable Worker installed the inventory twice, rejected held content, then published and opened 596 papers representing 16,051 questions. Publication used paced requests and the synthetic owner fixture. For the long run the fixture refreshed its isolated authentication timestamp. This does not simulate a person reauthenticating every ten minutes. Account browser tests covered MFA separately. No credential freshness rule was changed in application code.
- The scale run exercised language and level filters, all eight compatible game imports, fresh sets, Learning, Mock test, withdrawal and access controls. A separate 1,286-question Worker run covered the added study groups, subject and topic restrictions and explicit vocabulary access. Chrome tested cross-page selection excluding all holds, single and bulk review, practice, mobile and desktop layouts and accessibility. A guest Chrome session on localhost:8787 saw empty public lists and HTTP 401 for the private endpoints.
- Build and Worker dry run, lint, formatting, 35 unit tests, integration, accounts, exams, live, practice, integrity, arena, arcade, AI regression and shared-network suites passed. The integrity harness dispatched a visibility transition because headless Chrome did not send a native hidden event. Public and admin suites must run sequentially on port 8793. Overlapping them exposed an undersized announcement control, now covered by an explicit narrow-screen test.

| Isolated single-client Worker request | Median ms | Maximum ms |
| --- | ---: | ---: |
| Official page 10 | 33.8 | 50.1 |
| Search for a, page 2 | 29.8 | 46.7 |
| Draw 50 in category 1 | 48.9 | 53.3 |

Each row represents ten local samples on the full eligible inventory. These figures do not predict production latency or concurrent capacity. No production environment was accessed.

The final public run passed 63 tests across Chromium, Firefox and WebKit including the announcement fixture. All 604 local pending digests were recomputed and matched the release build.
