# Phase 11 · Student learning

Run the integrated local app with `npm run dev`. Migration `0017_learning.sql` adds preferences, goals, collections, versioned question cards, retry events and a nullable practice source. Existing practice records work without a source label. This increment does not import, publish or generate questions.

## Manual verification

1. Sign in as an ordinary verified student. Check the empty state on a new account. On /goals set a daily Questions target and a weekly Practice sessions target. Check edit, pause and resume.
2. Open /tests, choose an available official paper, start it and submit a mixture of answers. Check /history and /dashboard. A manual-release paper must stay pending until release. A private live participant should only see the result once the room closes and the host releases it.
3. On /dashboard follow a practice suggestion after five answers in a supported subject. Override subject or difficulty in Practice Studio. Start a session, bookmark an item, leave and return via the dashboard. Submit and compare the score, progress and active day.
4. On /analytics change range and module. Switch between accuracy and answer volume, select a day and compare the daily values. Open /analytics/subjects and choose a subject for its topic and difficulty tables.
5. On /revision filter incorrect or blank items and start a batch. Check a retry and inspect the next date. Postpone, mark understood, reopen or remove. Check that the original score is unchanged. Use All questions to revisit a correct item.
6. On /bookmarks create a collection. Open a question, check Bookmark question, select a collection and save a private note. Check after signing in again. Rename and delete the collection. Removing a folder keeps its items. Manage saved public tests through /library. Student review links also open the note editor.
7. On /goals inspect earlier calendar periods, change zone and disable suggestions. Return to the dashboard to confirm the opt-out. Switch to another account and verify isolation.
8. On /progress select a date range and download CSV and PDF. Check browser print preview. Keep the files private. They include session titles but exclude answer keys, revision notes, identities and credentials.

## Metric glossary

- One question observation per position in each finished released solo exam, released live seat or completed personal practice session. Repeated attempts count independently. Existing practice snapshots include official, AI, quiz, bank, manual and retry sources. Legacy sessions may lack source metadata.
- Correct divided by answered gives accuracy. Answered divided by all items gives answer rate. No denominator displays a dash. Marks lost are the absolute negative marks under the original rubric. Scores, pass flags and session duration come from the original result. Exam mean and best use exam percentages, including live, without weighting by test length. Practice has a separate session count.
- Completion uses finished divided by started sessions in the starting-date cohort. Submitted pending results contribute to completion only. Released metrics use the finishing date, inclusive in the selected zone. Practice time per item averages recorded milliseconds, including recorded zeroes. No exam time per item is inferred.
- Daily and Monday-based weekly goals count whole local periods. Questions means answered items. A subject-scoped session counts once if it contains the subject. Mistakes resolved counts distinct previously missed or blank positions marked understood during the period. Past periods compare up to twelve previous periods since goal creation with today's target. Editing or pausing does not archive historical target versions.
- A local day with a released finish, recorded game or notebook retry extends the study streak. Multiple events on one day count once. Current streak can run through yesterday. The game leaderboard retains its own rules. Game outcomes and XP never contribute to exam scores. Daily Challenge and Arena activity appear through recorded game events, without inferring subject marks from XP.
- The optional recommendation chooses the lowest accuracy among matched available subjects with five answered observations. Below 50% suggests Easy, 50–75% mixed, otherwise Hard. Students control filters, selection and session rules. A sparse pool may require relaxing a filter. This rule never changes an official test.
- Missed and blank items start due 24 hours after completion. Correct retries advance to 3, 7, 14 and 30 elapsed days, capped at 30. A miss resets to one day. Reopen makes a card due immediately. Postpone moves it 24 hours from now. Manual resolution and removal stop scheduling. Retries are ungraded study events outside original scores and rewards.

## Local verification record

Google Chrome 159 on localhost port 8787 completed two synthetic student walkthroughs. The final walkthrough used a 1440 × 1024 light viewport and 390 × 844 dark viewport. It started with no results, completed an existing ten-item exam, changed the suggested subject to Python, resumed practice from the dashboard, submitted it, saved notes, retried a mistake, changed review state and signed out and back in. It checked goal editing, recommendation opt-out, date and module controls, topic drill-down, print rendering and CSV and PDF downloads.

The final sample produced two correct answers, nine incorrect and nine blank across twenty positions. The dashboard and exported report showed 18.18% accuracy and a 55% answer rate. The original exam remained at two out of ten. Reports excluded the private note. D1 integrity and foreign-key checks passed with 607 published tests, 16,454 published questions and eight held packs containing 243 questions. The pre-migration comparison retained all completed scores and responses. One previously open attempt reached its deadline and closed through the existing timer.

The full integration suite includes unreleased exam and live review denial, cross-user checks, duplicate retry rejection and original score preservation. Unit tests cover date boundaries, streaks, denominator choice, recommendations, revision intervals and CSV escaping. The public browser suite passed 63 checks across Chromium, Firefox and WebKit. Existing account, room, examination, integrity, practice, AI, arena and arcade browser suites ran with isolated fixtures. A moderation timeout passed on rerun.

## Data and verification boundaries

The Worker binds every learning request to the current account. The client sends question references, never another student's ID. Review and retry recheck the underlying participant, finished state, release and availability. Live reviews also check the persisted fingerprint. Card updates require the current version. Public summaries never include private learning records.

The browser reads released history in pages of eight sessions and aggregates locally. Large histories cost more reads and memory. Older or untagged content can use broader subject and topic labels. No inferred mastery, external tracking, new claims of curriculum coverage or ML. PDF pages use browser-rendered text for multilingual display. Use CSV or browser print for selectable text.

Run `npm test`, `npm run integration`, `npm run typecheck`, `npm run lint` and `npm run build`. Use the existing browser suites against isolated bindings. The real local student walkthrough adds ordinary synthetic account and learning records. Never commit local databases, account details, inbox messages, browser profiles or screenshots with private data.
