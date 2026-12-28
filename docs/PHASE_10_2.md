# Phase 10.2 · Curriculum and quality audit

## Scope and decisions

This is a private review candidate. The 22 proposed subject targets add to 10,100. Use the subject list below for new standalone assessments. The broader [inventory](CONTENT_INVENTORY.md) lists all direct taxonomy nodes, first tags, languages, levels, game input pools and the complete test manifest. A pack heading describes the paper as a whole. The bank, practice and game selectors use the individual item's level. All 28 taxonomy nodes now receive new material directly, without adding or renaming taxonomy nodes.

Each subject below has ten new independently specified exercises. The gap compares that cohort with the suggestion and is conservative. Existing candidate material is retained separately until its syllabus fit and overlap have been reviewed. Extra mixed mocks and branch assessments are excluded from the credit below to avoid double counting. The approval count remains zero.

| Subject | Target | New standalone | Gap | Focus |
| --- | ---: | ---: | ---: | --- |
| Computer Science Fundamentals | 500 | 10 | 490 | Encoding, caches, speedup |
| C programming | 400 | 10 | 390 | Storage, addresses, integer conversion |
| C++ and OOP | 400 | 10 | 390 | References, dispatch, slicing, lifetime |
| Java | 400 | 10 | 390 | Promotion, evaluation, control flow |
| Python | 500 | 10 | 490 | Slices, aliasing, iterators, closures |
| Data Structures and Algorithms | 600 | 10 | 590 | Traversals, complexity, counterexamples |
| DBMS and SQL | 500 | 10 | 490 | SQLite aggregates, joins, NULL and ranking |
| Operating Systems | 400 | 10 | 390 | Scheduling, races, memory |
| Computer Networks | 400 | 10 | 390 | Delivery, routing, delay and throughput |
| Web Development | 600 | 10 | 590 | Semantic HTML, CSS, events and async order |
| Data Science | 400 | 10 | 390 | Sampling, measurement and inference |
| AI and ML theory | 400 | 10 | 390 | Leakage, evaluation and decision thresholds |
| Data Mining and Warehousing | 300 | 10 | 290 | Grain, historical dimensions and association rules |
| Cloud Computing | 300 | 10 | 290 | Elasticity, queues, recovery |
| Cyber Security | 300 | 10 | 290 | Defensive authorization and audit design |
| IoT and Embedded Systems | 300 | 10 | 290 | Sampling, buffering, power |
| Quantitative Aptitude | 700 | 10 | 690 | Roman Hindi rates and ratios |
| Logical Reasoning | 600 | 10 | 590 | Hindi deductions, ordering, sets |
| Mathematics | 600 | 10 | 590 | Coordinate geometry, counting and optimization |
| English and Verbal Ability | 500 | 10 | 490 | Editing, scope and inference |
| General Knowledge | 500 | 10 | 490 | Hindi civic and geographic reasoning |
| General Science | 500 | 10 | 490 | Roman Hindi physical science and experiments |
| Total | 10100 | 220 | 9880 | Standalone subject papers |

## Quality findings

- The v2 WordNet noun exercises use recurring recognition, spelling, definition selection and ordering prompts. Distinct senses do not demonstrate syllabus coverage or advanced difficulty. The earlier relation-based classifier confused the senses of program, law and measure. A bill for entertainment appeared in programming and Newton's laws appeared in civics. Other suspect groups included finance in measurement, calendars in data science, atomic models in reasoning, particle physics under people and environment, and family circumstances in workplace studies.
- Eight immutable WordNet packs covering 243 records are subject to a Worker editorial hold. Twelve flagged focal senses led to the holds. The count of affected records includes entire packs because publication is atomic per paper. Preview remains available to the owner. Validation and publication return 409. Review neighbouring definitions and distractors for the same ambiguity. Supply corrected content under new versioned IDs, check for overlap, and retain the originals privately. Other packs have not received a full human audit.
- The 613 Nobel metadata questions are narrow factual recall. The 160 shared vocabulary entries and 24 new computing pairs belong to recall practice. The 1,232 generated tasks use reusable code, logic or probability constructions. The 320 older authored candidates include repeated linear forms, two-option grammar decisions and related examples. All these families are excluded from the new subject counts.
- New papers use original prompts, worked explanations and distractors. No exam board questions or external question banks were imported. The earlier WordNet and Nobel attributions remain in [CONTENT.md](CONTENT.md). No new translation copies or parameter sweeps were used. The 42 packs contain 478 rows comprising 22 subject papers, 16 branch or examination papers, one 50-question placement mock and three specialist game sets. Of the 478, 24 are computing recall and 454 are authored candidates. No independent human certification is implied.
- The placement mock allows 75 minutes, +1 for correct and −0.25 for incorrect responses. Branch papers cover Banking, Railway, SSC, UPSC, GATE, CTET, STET, CUET, History, Geography, Physics, Statistics, Algebra, Equations, Linear equations and Grammar. These are focused exercises. Comprehensive BCA, MCA and competitive examination syllabi still need extended mocks and independent review.
- Technical subjects primarily use English. New Hindi and Roman Hindi each have 20 questions. Cross-language equivalence, distractor plausibility and actual item difficulty require editorial review and eventually learner evidence. Hard tags reflect multi-step work or more subtle distinctions and remain provisional. Do not interpret the total number of staged items as independent concepts.

## Verification and operation

Run `npm run content:verify` for release compilation, exact and near-duplicate checks, question schemas, two installs in memory, SQLite output checks and invalid fixtures. Run `node content/verify-code.mjs` locally with Python, GCC, G++ and a JDK supporting source-file execution. This optional checker accepts only the pinned original code file, creates isolated scratch files under .cache and compares the 40 programming traces with runtime output. Assume ordinary main-method context, standard headers and namespace std for C++ snippets. Never run untrusted input. SQLite executes the ten fixed queries against memory. Arithmetic checks in content/answers.mjs cover numeric responses and Arithmetic sprint. Other multiple-choice reasoning still needs expert review.

Use `npm run content:stage` only against the local binding. Then use `npm run content:ledger`. This is an additive install. Existing revisions must compare equal. A changed revision fails the import. Earlier public releases and personal questions are not edited.

In Bank → Official coverage, inspect the category breakdown and the separate editorial holds. Bulk review → Review collection → Applied papers and drills excludes computing pairs and earlier terminology packs. Filter category and language, validate the selection, then inspect previews including source, level and tags. Check failures are reported for the current session only. Approval requires a fresh authenticated Super Admin, explicit confirmation and reason. Avoid publishing unverified content. A withdrawal preserves history.

Practice → Official → Study subject matches a complete tag. Other filters intersect with the subject. A hidden pack cannot be drawn. Check the 10, 20, 30, 50 and 100 selectors using an approved pool of sufficient size. A single ten-item subject set cannot fill a 100-item draw. For new reviewed game material choose Reviewed and a compatible category, language, difficulty and size. Existing native, custom and multiplayer content remains separate.

## Evidence for the v3 batch

Local D1 reports 15,659,008 logical bytes, quick check ok and zero foreign-key violations. All 522 packs are private. The 14,408 distinct IDs and fingerprints include 774 authored candidates, 1,232 generated exercises, 11,605 WordNet exercises, 613 award records, 160 shared vocabulary items and 24 computing pairs. Published official items and tests both remain zero. Level counts are 5,762 easy, 5,020 medium and 3,626 hard. Language counts are 13,206 English, 658 Hindi and 544 Roman Hindi. The v3 release check rejected five malformed fixtures. Earlier duplicate and near-duplicate fixtures are separate.

The new batch has 190 Easy, 181 Medium and 107 Hard records. Formats include 334 single-choice, 89 numerical, five multiple-select, 26 true/false and 24 spelling pairs. The practice selector's 100-item option is intended for larger mixed selections. All 522 staging revisions matched the in-memory v3 build.

The new candidates add 360 compatible choice entries before mode checks, including 51 code snippets, 12 arithmetic choices and 26 true/false items. They add 24 pair and spelling candidates. Quiz Battle, Rapid Fire and Survival share choice inputs. Code Challenge requires single-choice snippets. Memory Match and Word Scramble share short answers. Math Rush and True or False require compatible tags and types. The [built-in game capacities](CONTENT.md) remain separate. No reviewed pools have been activated in the owner's database.

The isolated 14,248-record scale run before the final 16 papers and hold enforcement opened all 506 candidate papers. Ten requests each gave median / maximum milliseconds of 15.1 / 24.4 for page ten, 16.2 / 26.9 for search and 126.3 / 732.2 for a 50-item category draw while other tests were active. The final disposable test published and opened all 42 new papers alongside older fixtures (1,048 questions), verified hold enforcement, withdrawal, unseen draws, subject and language filters, all eight games and 10, 20, 30, 50 and 100 item sessions. These are separate runs. Production performance and final full-bank concurrent load are unmeasured.

The local build, lint, formatting, 35 web unit tests, 60 public browser checks, authentication and authorization, 13-account shared-network Chrome test, exams, live rooms, integrity, isolated AI, practice, arena and arcade suites passed. The integrity browser harness used its simulated visibility event when the headless tab did not trigger a native one. On port 8787 the guest could reach the login and Practice entry pages but could not access protected questions or owner controls. No owner credentials were used. The local public list was empty. In isolated Chrome the synthetic owner inspected a blocked pack, previewed Python, validated and published a Roman Hindi selection, and withdrew a release. The signed-in practice flow selected Python, switched back to all subjects, changed the count to 100 and then drew ten Roman Hindi questions. Layout and axe checks passed.

## Remaining work

Write deeper applied problems in controlled cohorts. Priorities include C and C++ debugging, Java collections and exceptions, relational design and transactions, indexed query plans, algorithm proofs, application security fundamentals, applied statistics, Indian history and scientific reasoning. Separate level-specific examinations, more Hindi and Roman Hindi and wider game-specific variation remain open. Do not clear editorial holds, publish, push or start Phase 11 based on this inventory.
