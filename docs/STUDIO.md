# Question bank and Quiz Studio

Start with [local setup](LOCAL_DEVELOPMENT.md). Use one root command, `npm run dev`. Sign in with your verified local account. The local database starts without questions. Temporary tests create and dispose of their own accounts and synthetic content. No real email, external image hosting or deployment is required.

## Author a question

Open [Question bank](http://localhost:8787/bank). Choose New question, then a category or descendant, difficulty, marks and prompt. Supply a solution and explanation. Use tags for search and a source citation for material requiring verification. Type-specific rules follow.

|Type|Author input|
|---|---|
|single|Two to eight distinct options and one correct choice|
|multiple|Two to eight distinct options and at least two correct choices|
|boolean|True and False in that order, with one correct choice|
|number|One finite decimal or scientific-notation answer|
|short|One to eight accepted answers, one per line|

Use Math, code or image for one LaTeX expression, a plain-text snippet and an image. KaTeX renders MathML with trust disabled. The browser decodes PNG, JPEG or WebP up to 2 MB and scales to at most 960 pixels on the long edge. WebP data URLs must fit 90,000 characters. Add descriptive alt text. The Worker restricts media fields to bounded WebP data URLs. It does not independently decode the pixels. Never embed the answer in a participant field, including filenames, alternative text, code or images.

Save writes a new immutable revision. History lists the most recent 100 revisions. Duplicate opens a copy with a changed title that you can edit before saving. Duplicate detection compares normalized prompt and math plus exact code and image per owner. It catches exact repetitions including archived items. It cannot establish semantic equivalence. Search prompts and tags, filter a category branch, type or level, and sort by title, oldest or most recent. Lists have ten entries per page.

Archive removes an item from active lists and withdraws its direct release. Restore does not republish it. Delete is a soft deletion without a restore control. Existing quiz snapshots retain pinned questions. Withdraw any published quizzes containing a question you no longer want to distribute.

## Bulk import

Use Import questions from the bank or editor. Download the CSV, XLSX, JSON or TXT template there. Select the destination category for the whole batch. CSV and Excel use the following exact columns in order.

```text
type,title,options,answers,explanation,marks,difficulty,tags,source,math,code
```

Use UTF-8 CSV with comma separators. Use a single plain-value Excel worksheet matching the template. Use | between options or answers, with full matching text rather than choice letters. Leave options empty for number or short. Difficulty is Easy, Medium or Hard. JSON uses an array of objects with arrays for options and answers. The selected destination overrides the category for all rows. The template contains a synthetic example.

For direct paste, separate questions with a blank line. Use consecutive lettered choices and one or more comma-separated keys.

```text
Which values are prime?
A. 2
B. 4
C. 5
Answer: A,C
Explanation: Two and five have only two positive divisors. Four also has two as a divisor.
```

Files are limited to 500,000 bytes and 50 questions. Excel parsing bounds the archive entry count and expanded worksheet and string data to 1.5 MB. Unsupported streamed ZIP entries, formulas, macros and external workbook links are rejected. Convert incompatible spreadsheets to plain CSV. Legacy binary .xls files are unsupported. The serialized preview must fit 250,000 bytes. Only the parsed documents travel to the Worker.

Preview first. A malformed file or invalid row blocks the batch. Correct the named rows and preview again. Duplicate findings also block confirmation. Confirm only after checking rights, answers, unique distractors, units, explanation accuracy, accessibility and reference dates. Validation runs again at confirmation. A D1 batch writes all questions together. From the editor, a successful import adds questions to the bank and tries to attach the entire set. If the quiz limit is exceeded, the questions remain available in the bank.

## Assemble and share

1. Open [Quiz Studio](http://localhost:8787/create), choose New quiz and give it a title. Add questions from the bank, write them manually or import them. Move questions up or down and set marks per occurrence. A quiz can contain up to 50 distinct questions.
2. Edit bank question creates another bank revision and updates the current draft reference. Other quizzes keep their original revisions. If you edited the source elsewhere, remove it from the draft and re-add the latest version.
3. Configure Settings. Duration is 1–1,440 minutes. Set an optional question timer in seconds, positive marks on each item, a nonnegative deduction, passing marks, maximum attempts, shuffling, navigation and result release. Schedules display in local time and are stored as UTC epoch seconds. The Worker enforces the release window on admission and caps the deadline at closing. See [examinations](EXAMINATIONS.md) for timing, grading and manual release.
4. Wait for Saved or choose Save now. Valid quiz draft changes save after 1.5 seconds of inactivity. Reverting an edit before that timer fires skips the save. A throttled draft retries after the countdown while the editor remains open. Retry publication manually once the countdown reaches zero. A stale version is rejected. Preserve your changes before reloading after a conflict. Question forms require explicit Save question. The editor has no offline queue.
5. Preview displays the participant rendition. Share publishes a snapshot. Subsequent draft edits remain private. Republish replaces the prior release immediately, including when the replacement must wait for review. Unpublish revokes access. Previously delivered previews cannot be recalled.
6. Check the live version and visibility before using Copy Link or Open Published Quiz. Both refer to the live snapshot even when the draft has changed. Copy an unlisted link before leaving Share. Its secret cannot be recovered from the database.
7. Available from and Available until use the device timezone shown beside each field. A blank start allows immediate access once live. A blank end imposes no scheduled close. Leaving both blank still enforces audience, review and unlisted expiry rules. Republish to apply schedule changes.

|Visibility|Who can open it|
|---|---|
|Private|The signed-in owner and listed verified account UUIDs copied from Settings. Leave blank for owner only. Republish after changing grants.|
|Unlisted|Anyone with the complete secret link until withdrawal, closing or 30 days after publication or scheduled opening, whichever begins later. Copy once and keep private. Republish if lost.|
|Public|After another moderator approves it, visitors can discover it in the [published library](http://localhost:8787/library) during availability.|

Only the unlisted digest is persisted. The browser consumes the fragment on first load. Reopen the original complete link after refreshing. Signed-in visitors may bookmark a public release. Bookmarks do not bypass moderation, suspension or expiry.

## Review and correct

Use a separate reviewer with [staff authenticator enrollment](ADMIN.md). After completing MFA, open Administration and [Review content and taxonomy](http://localhost:8787/moderation). Create or rename category, subject, topic and subtopic entries. Retire unused entries from the leaves up. Taxonomy IDs remain stable.

Reviewers can inspect submitted public snapshots. They cannot browse other users' private bank drafts. For a private or unlisted report, review is limited to the reported positions. Check the sources, independently solve the questions, inspect the answer key and accessibility and provide a decision reason. Designate official material only after checking rights, attribution and quality. Ordinary approvals are community publications. Authors cannot approve their own personal submissions. Only the separate official bank allows Super Admin self-review.

Signed-in readers can report individual questions from the shared preview. Review reported releases, dismiss unfounded reports or return the release with correction instructions. Returning it removes access. The owner sees the reason in their library, changes the draft and resubmits it. Moderation and taxonomy decisions are written to the existing admin audit log.

## Legacy review

Read-only review of Quiz_Tantra revision c7a0b37f5afd2ce7a17e6d73310aa51eaa97ff4b found 330 entries across 11 categories. There were 169 easy, 121 medium and 40 hard entries. Unicode normalization, whitespace folding and case-insensitive grouping yielded 329 distinct prompts. The structural scan found no out-of-range zero-based keys, missing explanations or repeated options within an item. This does not prove the selected answers are correct. Repository ownership alone cannot establish third-party distribution rights.

No content was copied or published. Before a future import, obtain rights evidence per source, record revision and original category/item IDs, reconcile duplicate prompts, independently verify each answer and time-sensitive claim, document citations and stage reviewed private drafts. Never ship the bank or its answer keys in the frontend bundle.
