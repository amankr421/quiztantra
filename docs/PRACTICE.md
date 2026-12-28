# Private practice and mock tests

Under Official, filter by category or descendant topic, study subject, difficulty, language and search. A subject matches an entire tag, so C++ and C are distinct. Choose a fresh set of 10, 20, 30, 50 or 100 to replace the current selection. A session start records exposure. A shortage requires a smaller count or broader filter. Manually select individual items for shorter sessions. Only published questions are available. See [current coverage](CONTENT.md).

In New practice session, choose **Official** to search published official prompts and select up to 100 across pages. The server rechecks publication before copying the questions into private practice. See [publication rules](ADMIN.md).

Open [Practice Studio](http://localhost:8787/practice) after signing in. The local setup is unchanged. Run `npm run ai:setup` for the optional CPU model, then `npm run dev`. See [AI Studio](AI_STUDIO.md) for limits and document privacy.

## Manual drill

For variety, enter comma-separated subtopics such as `DNS, HTTP, DHCP, FTP, SMTP`. The Worker cycles through them, supplying one target per question and using it as the topic label. These labels represent intended coverage. Check that the generated text matches.

1. Choose **Generate with AI** to hide draft questions during generation. Choose a topic or supply a PDF, DOCX, TXT, notes, syllabus or prompt. Set a separate explanation language if useful. Try five conceptual questions on distinct networking protocols. For a larger set use 10, 15, 20, 25, 30, 40, 50, 75 or 100. Stop after a question, reopen History and continue. Re-enter material if needed.
2. Select **Start Practice** on the draft. By default it uses every saved question. If reviewing a draft, select specific items to use a subset. Creating or publishing a quiz is optional. AI Studio is an author workspace and its owner can see answers there. The practice screen only receives released solutions.
3. Alternatively select active questions from your bank, an active quiz you own with available question revisions, or write questions using the editor. Manual entries become durable when the session starts. Their prompts and solutions are copied into the session without adding works to the bank. Protected quizzes belonging to other authors are excluded.
4. Set the title, subject, topic, unit, subtopics and scoring. Enter deductions as positive amounts. Try +1 and 0.25 deducted, a blank pass threshold and zero minutes. Practice marks override bank marks. Choose order shuffles or forward-only navigation.
5. In Learning mode select a single choice to see immediate feedback. Use **Check answer** for a complete multi-select or typed response. Checked answers are final. Bookmark one, mark another for review, pause, refresh and resume. Disable instant reveal to save responses without feedback. Time runs until explicitly paused or submitted, including time away from the tab.
6. Try a timed Mock test. Confirm the score stays hidden until submission. Leave a one-minute session and return after expiry. No fullscreen or integrity observations apply to personal practice.
7. Inspect the report, filter by incorrect, skipped or bookmarked answers and retry a subset. A retry creates a separate session. Subsets clear the old pass threshold. The next-set and weak-topic actions prefill AI Studio. Verify the generated material before relying on it.
8. Download the PDF and image. Copy the summary or use the device share sheet where available. Enable a public link, open it in a separate signed-out browser, revoke it and open it again. Return to Practice Studio for history.

## Scoring and privacy

The Worker reuses the solo engine's ordering, validation, answer mapping and decimal grading. A session is an owner-only snapshot with a 1.5 MB encoded material limit. A revision comparison prevents simultaneous saves from overwriting each other. A dedicated alarm on the existing Solo binding seals timed sessions. Reads also reconcile overdue sessions. The server accumulates time on the current question across visits, excluding explicit pauses. It includes time reviewing feedback. The average divides active time by all session questions.

Accuracy is correct divided by attempted, with zero for no attempts. Percentage is the signed score divided by maximum marks. Skips earn zero. The dashboard averages completed session accuracy without weighting. Its trend shows completed sessions on the displayed page. Topic groups use the question's tags or the configured topic as a fallback. Strong means at least 80% correct and weak means below 50% across the group including skips. These are descriptive thresholds, not predictions. A small sample can mislead.

Results are private by default. Share links contain a random secret in the fragment. Only a digest is stored. Replacing or revoking the link invalidates future reads. Anyone with a valid link can see aggregate scores, counts and duration. Shared responses exclude identities, topics, question content, answers and explanations. Previously copied files or screenshots cannot be recalled. PDF pages are rendered locally to support non-Latin text and include the title, topics and per-question timing. Use the accessible HTML report for selectable text. PDF generation loads a separate browser bundle. The downloadable image and native share summary contain aggregates only.

Practice snapshots persist independently of AI history and bank changes. Deleting AI history does not remove a session. Duplicate checks use normalized fingerprints, existing bank prompts and retained AI and practice history. They cannot prove that paraphrases are distinct or that every distractor is factually incorrect. Format, script, duplicate-option and style checks are safeguards. No model-generated code is executed.

## Checks

Build first. Run `npm run integration` and `npm run test:practice`. The browser harness uses a synthetic provider and disposable D1. It measures full browser workflow times for 50 and 100 questions, injects a duplicate and a service failure, resumes from history and checks background expiry. These times measure application overhead with a test provider. Local CPU generation varies with the model, hardware, answer length and validation retries. Run browser suites sequentially on port 8793.
