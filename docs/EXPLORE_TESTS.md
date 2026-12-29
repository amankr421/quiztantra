# Phase 10 · Explore Tests integration

The old category links opened a component that read a category name and always rendered the same empty sample message. It never called the catalog. Published Library used a separate query with numeric taxonomy IDs. No questions needed republishing.

[Explore Tests](http://localhost:8787/tests) now groups official releases from `GET /api/v1/studio/discover` using the published taxonomy. The Worker checks public visibility, schedule, author status, review and publication. Counts come from the released version. Subject and topic choices come from reviewed pack metadata. No solution documents are returned. Filters identify whole papers containing a topic, so question counts describe full attempts. Level and language apply to the test.

[Published Library](http://localhost:8787/library) retains its community, saved and standalone content. Both pages link to the same release instructions and attempt engine. An ordinary public test can be reopened automatically after sign-in. Secret invitation fragments are excluded from this navigation.

## Local student verification

These are observed counts for this local edition, never application defaults. Chrome visited every category, paged through all results, counted unique release links, summed question counts and opened a test's instructions in every section.

| Category | Tests | Questions | Topics | Available subjects |
| --- | ---: | ---: | ---: | --- |
| [Computer Science](http://localhost:8787/tests?category=Computer%20Science) | 56 | 844 | 355 | Algorithms, Cloud Computing, Computer Networks, Computer Science Fundamentals, Computing recall, Cyber Security, Data handling, Data Structures and Algorithms, DBMS and SQL, IoT and Embedded Systems, JavaScript, Operating Systems |
| [Data Science and AI](http://localhost:8787/tests?category=Data%20Science%20and%20AI) | 24 | 290 | 110 | AI and ML theory, Data Mining and Warehousing, Data Science |
| [Programming](http://localhost:8787/tests?category=Programming) | 44 | 625 | 238 | C programming, C++ and OOP, Control flow, Java, JavaScript, Python, Web Development |
| [Mathematics and Statistics](http://localhost:8787/tests?category=Mathematics%20and%20Statistics) | 56 | 1,048 | 175 | Algebra, Arithmetic sprint, Counting vocabulary, Equations, Geometry vocabulary, Linear equations, Mathematics, Statistics |
| [Aptitude and Reasoning](http://localhost:8787/tests?category=Aptitude%20and%20Reasoning) | 36 | 840 | 53 | Logical Reasoning, Quantitative Aptitude |
| [General Knowledge](http://localhost:8787/tests?category=General%20Knowledge) | 27 | 723 | 112 | General Knowledge, Geography, History |
| [Science](http://localhost:8787/tests?category=Science) | 4 | 72 | 66 | General Science, Physics, Scientific reasoning |
| [English](http://localhost:8787/tests?category=English) | 10 | 238 | 24 | English and Verbal Ability, English vocabulary, Grammar |
| [Competitive Examinations](http://localhost:8787/tests?category=Competitive%20Examinations) | 20 | 200 | 77 | Banking, CTET, CUET, GATE, Railway, SSC, STET, UPSC |
| [Placement Preparation](http://localhost:8787/tests?category=Placement%20Preparation) | 10 | 212 | 59 | Placement Preparation |
| [Vocabulary and Terminology](http://localhost:8787/tests?category=Vocabulary%20and%20Terminology) | 320 | 11,362 | 33 | Vocabulary and Terminology |

Ten primary categories cover 287 tests with 5,092 questions. The separate terminology collection accounts for the remaining 320 tests and 11,362 questions. Combined totals match 607 distinct live releases and 16,454 reviewed items. The eight editorial holds and 243 pending questions stay excluded.

## Reproduce the learner workflow

1. Open Explore Tests on localhost port 8787 with a normal student account. Select Data Science and AI.
2. Select AI and ML theory, Classifying four-bit records, Easy and English. Expect one ten-question test. Open the test, read its instructions and start.
3. Answer each question using Save and Next. Submit and check the score, response counts and answer review. The local synthetic student completed this path with ten responses. The test has a configured pass threshold of zero.
4. In Practice Studio choose Official, Python and 50, then choose a fresh set. In the library select Official and Vocabulary and Terminology to check the dedicated collection.
5. Open Gaming Arena. The compatible reviewed sources depend on game format. Daily Challenge uses a UTC rotation of published English arithmetic choices for the Mathematics / Arithmetic configuration, with the original seeded deck for other configurations or insufficient compatible inventory. A change in the live pool can change the draw for subsequent starts. Existing rooms retain their original questions.

The local Chrome session used one newly registered synthetic student, verified through the development inbox. The run created a completed examination attempt and started a Daily Challenge. The database was neither reset nor restaged. Local screenshots remain outside Git.

## Audit scope

Removed stale sample-only navigation, planned-category and unavailable-exam messages in discovery, homepage copy, FAQ and information pages. The independent homepage warm-up remains ungraded. Author previews, moderation and pending classroom functionality retain their separate purposes. Practice Studio, all eight game selectors, catalog, open instructions and examination flows were checked within Phase 10. No production rollout.
