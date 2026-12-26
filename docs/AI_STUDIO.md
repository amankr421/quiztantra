# AI Studio · local pilot

[Practice Studio](PRACTICE.md) accepts complete or partial drafts with up to 100 questions, independently of the hosted quiz limit of 50. Generation checkpoints each item in groups of five. Continue retries the missing portion. Account generation limits are 240 requests per minute and 200 per day by default, independent from editing and practice saves. The daily and global limits still apply to failed outputs.

## Run locally

Use the root workspace, Node 24 and the [development runbook](LOCAL_DEVELOPMENT.md). Install locked dependencies with npm ci. Run `npm run ai:setup` once with network access to obtain the [Qwen3 4B Q4_K_M GGUF](https://huggingface.co/unsloth/Qwen3-4B-GGUF). The script checks SHA-256 before installing the 2.5 GB file in ignored .cache/local-ai. Repeating the command verifies the existing file. Leave several GB of RAM available. Use `npm run dev` and open [AI Studio](http://localhost:8787/ai-studio). The model loads on the first request. Other features work without it.

No new mandatory secrets. The launcher supplies the existing MAIL_KEY and RATE_SECRET. Optional .dev.vars settings take effect after restart.

| Variable | Default | Meaning |
|---|---|---|
| AI_MODEL | Qwen3-4B-Q4_K_M.gguf | Filename of a trusted, locally installed GGUF with compatible Qwen3 chat template |
| AI_DAILY | 200 | Model requests per account per UTC day |
| AI_GLOBAL | 1000 | Total model requests per UTC day |

Use integer limits from 0 through 999999. Zero stops new inference. Each attempted question consumes a reservation, including invalid, failed and interrupted calls. An invalid output gets at most one automatic retry. A request rejected before reservation costs nothing. Administrators with verified MFA see aggregate daily usage. No hosted endpoints, subscriptions or inference fees are enabled.

## Try a complete quiz

1. Sign in with a verified account. Pick a title, subject, category, count, difficulty, language, format and style. Start with five easy single-choice questions about network protocols. Choose local processing, then Generate questions.
2. Watch the saved count. Stop after a question or reopen History and continue. Each accepted question persists separately. A lost connection can leave a pending reservation for up to 130 seconds. Reopen the draft and check progress before retrying.
3. Check the question, distractors, answer and reasoning. Edit a question, save the edit, regenerate another, remove one and add a new one. Replacement requires confirmation and only succeeds after validation. Mixed settings rotate through choices. Multiple-answer generation asks for two correct choices. True/false uses the bank's canonical True and False labels.
4. Select items, confirm review, and save to Question Bank or create a private quiz. Creating a quiz also saves new bank items. Open saved quiz, preview, set the duration, penalty, release rules, integrity policy and access in Studio. Explicitly publish there. Try a second authorized account in a solo attempt or live room and inspect normal results. Public moderation rules still apply.
5. Reopen History. Saved copies are independent snapshots. Deleting the generation leaves bank, quiz, release and attempt records intact. Changes to a previously transferred item create a new candidate. For a correction to the same prompt, edit the existing bank item in Studio to avoid a duplicate.
6. Try Notes, Syllabus, Custom prompt and Document. Review extracted text and remove private content before generating. Re-enter source and extra instructions when reopening after navigation or refresh. Save edits before leaving.

## Data handling and constraints

- PDF.js extracts text in the browser, with a 60-page cap and 15-second timeout. No OCR, external links, embedded actions or attachments are used. DOCX reads only word/document.xml with a 500-entry limit and a 2 MB decompression cap on that part. Macro projects and DTDs are rejected. TXT must decode as UTF-8. Files must be nonempty and at most 5 MiB. Extraction can miss diagrams, tables, footnotes and unusual scripts.
- The file stays in the browser. Up to 24,000 characters of text and 600 extra instruction characters go to the local Worker. Each inference uses a section of up to 1,800 Unicode characters with limited prior prompt context. Longer sources are sampled across the requested count. References indicate input sections, not verified citations. Material can be omitted. Only settings, generated or edited questions, transfer references and usage metadata persist. Output may quote the input. Deleting a draft does not erase usage counters. No automated retention job runs locally.
- The browser never calls the model directly. The Worker checks the session, verified account, author permission, staff MFA, CSRF, ownership and version. It uses a domain-separated credential on the loopback bridge, rejects redirects and treats input as untrusted data. The model has no tools, network retrieval or publication privileges. Prompt instructions reduce injection risk but cannot guarantee relevance or truth.
- One local CPU inference runs at a time. Simultaneous callers may need to retry manually. Inference stops at 820 output tokens or 110 seconds, with a Worker deadline of 115 seconds and a 16,000-byte response cap. Shorten difficult inputs or restart after installing a missing model. Generation can take tens of seconds per item. Larger batches can take many minutes.
- Schema and bank checks reject invalid choices, indices, repetitions, missing explanations and normalized duplicate prompts. Semantic duplicates, wrong keys, translation mistakes, weak Roman Hindi and inappropriate difficulty can survive. Always verify generated material, especially calculations and language. No automatic publication or automatic factual verification.

## Verification

Build first. Run `npm run integration` and `npm run test:ai` from the root. The isolated Worker and Chrome suites use synthetic accounts, generated sample documents and an injected provider. They require no model or hosted account. Run the other [regressions](TESTING_STRATEGY.md) sequentially because browser tests share port 8793. Use the manual steps above for an actual CPU model check.
