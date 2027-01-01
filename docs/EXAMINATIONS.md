# Solo examinations · Phase 4

## Run a test

Use [local setup](LOCAL_DEVELOPMENT.md). Run `npm run dev` once at the repository root. The launcher applies pending local migrations. Keep the local Worker running for alarm delivery. Do not reset D1 or remove the local Durable Object state.

1. Sign in at [localhost:8787](http://localhost:8787/login). From [My quizzes](http://localhost:8787/create), open the editor and choose Share, then Open Published Quiz. A participant can follow an invitation or open a reviewed quiz in the [library](http://localhost:8787/library). Reopen the complete unlisted link after sign-in.
2. Read the instructions, time limit, pass threshold, penalty, feedback and attempt allowance. **Start Test consumes one attempt**, including for the owner. Use a separate private quiz for experiments. Public and unlisted visitors must sign in before starting. Private access requires ownership or an invitation on the published revision.
3. Choose an answer or type a response. Multiple selection allows more than one choice. Clear Response removes it. Mark for Review adds an asterisk independently of scoring. Green means answered, peach means visited without an answer and a dashed outline means unvisited. Amber and an asterisk identify flagged questions. The current question has a second outline. Each number has an accessible state label.
4. Previous, Next, Save and Next and palette navigation save the current answer and flag in the same command. Forward-only tests allow only the next question. A checked or expired item locks. Confirm Submit Test after checking the counts. A flag does not exclude an answer from grading.
5. Open [examination history](http://localhost:8787/history) to resume or review. The creator can open Participant results in My quizzes or Share. Results include the participant's profile name, publication version, marks, counts, elapsed time and outcome. The summary shows completed attempts, pass count and average percentage across releases. Manual results have a Release result action per submission. A participant can then reopen the result.

## Grading and release

Each item earns its pinned quiz marks for a match. An incorrect answer deducts the configured positive penalty once. Empty and whitespace-only answers earn zero. Multiple selection requires the exact set. Choice matching and short answers use the same NFKC, lowercase, trimmed and whitespace-folded comparison as the bank. Short answers accept any listed synonym. Numbers accept decimal and scientific notation. An invalid nonempty numeric entry is incorrect.

Marks are added using integer units scaled to the decimal precision of the authored numbers. Scores can be negative. Pass requires score at least the configured threshold. Percentage is 100 times score divided by possible marks. Accuracy is 100 times correct divided by attempted, or zero without responses. Percentages show up to two decimal places. Time taken rounds elapsed milliseconds up to seconds and includes disconnections.

For five one-mark items, a 0.25 deduction and a pass threshold of 3, the expected outcomes are

|Answers|Score|Percentage|Accuracy|Outcome|
|---|---:|---:|---:|---|
|Five correct|5|100%|100%|Pass|
|Five wrong|−1.25|−25%|0%|Below pass mark|
|One correct, one wrong, three blank|0.75|15%|50%|Below pass mark|
|All blank|0|0%|0%|Below pass mark|

Submission feedback gives review after sealing. Instant mode offers Lock response. The answer stays locked and the server withholds the solution until submission. Learning practice retains separate instant feedback. Manual feedback withholds the participant's score, key and explanations until the creator releases that receipt. Submitted history uses pinned snapshots. Releasing answers can inform later attempts. For repeated assessments, use manual release until the window ends.

## Recovery drill

- Wait for Saved. Refresh, close the tab and reopen from history. Check order, flags, current position and time. Open the same attempt in two tabs and submit both. The first accepted seal wins. A stale edit reloads server progress instead of overwriting a newer revision.
- In a test browser, simulate offline mode after loading a question. Edit the response, wait for the connection warning and reconnect. Keep the tab open until Saved. The browser debounces edits for 450 ms and keeps one pending response in tab session storage. Page exit attempts a keepalive save. Only changes received before the server deadline are guaranteed. Closing an offline tab can lose unacknowledged edits.
- Set a short question timer in a separate quiz. Leave the tab or close it. Expired items lock and advance. Reopening an unlocked item restores only its unused budget. The earliest of the total deadline, scheduled close or exhaustion of all timed questions seals the attempt. The whole test clock never pauses. A delayed alarm applies elapsed time from the original deadline. Reopen history if an alarm has just fired.
- Republish only after active participants finish. The new release has an independent attempt allowance. Withdrawal blocks further interactions with the old test. The original timer still seals its saved answers. Existing receipts stay in history.

## Local verification and limits

Run `npm run build`, `npm run integration` and `npm run test:accounts`. The last command includes `npm run test:exams` on isolated localhost:8793. The browser driver accepts authenticated synthetic Playwright contexts and a local origin. It does not require production accounts. Browser screenshots are ignored under .cache/phase4. Run `npm run e2e` with CROSS_BROWSER=1 and the Playwright browsers installed for the public suite.

This is a local pilot. Active progress and projection retries use the SQLite Solo binding. D1 holds reservations and completed records. No production bindings, live rooms, shared proctoring, or hosted capacity tests are involved. Real learner use still needs retention, deletion and export coverage for both stores, hosted alarm and recovery validation, and capacity measurements for image-heavy exams.

## Local examination interface review

The exam uses the active attempt's existing deadline, answered and marked counts, connection state and locked items. On narrow screens use Question palette to jump to the numbers, then Return to question. The confirmation dialog does not pause time. Escape or Keep working dismisses it. The released review includes outcome filters and numbered navigation. The deduction shown is the sum of negative points in the released review. Subject performance and practice suggestions link to the learner's own analytics and dashboard. These are account-wide views. No subject breakdown is inferred from a test title.

Practice history shows one compact result for a single completed session on the current page, or an accuracy chart for two or more. Timed attempts still use clock notation while result durations use hours, minutes and seconds.
