# Phase 10 local publication

The owner confirmed review of the selected tests, answers and distribution rights. The Super Admin workflow validated 607 packs without rejection and published them locally. It paused after 300 tests and resumed the remaining 307 after fresh MFA. This report covers local development only. Git does not distribute the local database or the administrative session.

| Check | Observed result |
| --- | --- |
| Public live official releases | 607 |
| Published, reviewed, active questions | 16,454 distinct IDs and fingerprints |
| Official question links | 16,454 |
| Approval records matching pack and revision | 607 |
| Remaining staged content | 8 editorial holds, 243 questions, none published |
| Languages | English 15,252 · Hindi 658 · Roman Hindi 544 |
| Database checks | Integrity passed, no foreign key violations |

## Access and verification

- In the [published library](http://localhost:8787/library), choose Official. The default category view contains 287 tests. Select Vocabulary and Terminology to find the other 320. The combined paginated catalog matched all 607 release IDs. Guest instructions for every test returned the expected title and question count. Question entries contained only marks.
- In [Practice Studio](http://localhost:8787/practice/new), choose Official, leave other filters unrestricted, select a study subject and choose a fresh set of 50. All 39 assessed subjects returned 50 in the authenticated browser. Separately, five public pages per subject returned 50 distinct IDs each. Subject pools overlap. Learning and Mock test controls were checked without starting attempts.
- Public filter checks covered all three languages, all three difficulty levels, the vocabulary category, Python with Function tracing, and that subject and topic combined with English.
- [Gaming Arena](http://localhost:8787/arena) displayed eight modes. Read-only tests used the application’s collection and compatibility functions on the published database. Quiz Battle, Rapid Fire, True or False, Math Rush, Memory Match, Word Scramble and Code Challenge each supplied four compatible items. Survival supplied twelve. No game sessions or scores were created by these checks.
- The original [validation snapshot](CONTENT_VALIDATION.md) lists the eight excluded packs and their reasons. The [inventory](CONTENT_INVENTORY.md) records pre-publication coverage. GitHub sources include answer keys, so use the collection for open study material.

## Regression coverage

The embedded browser did not support native text prompts. The bulk workflow now collects the audit reason and explicit rights declaration inline. The isolated Chrome suite verified that confirmation stays disabled without both inputs, then tested publication and MFA resumption. Build, type checking, lint, formatting and 35 unit tests passed.
