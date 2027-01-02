# Architecture decision log

## Canopy admin workspace

Keep authorization and sensitive writes on existing Worker routes. Navigation reflects the signed-in staff member's permissions. The overview endpoint also supports narrow read-only summaries for alerts, practice and AI. Record search uses one destination at a time to bound database work and keeps the global search text out of shared links. List views use server paging where available. The publication review still loads staged inventory metadata for cross-pack validation and pages its display locally. Cloudflare usage is omitted pending an authorized source.

## Public hostname

Use Pages on the reserved quiztantra.pages.dev hostname. Keep the existing Worker as the only API and storage owner. Forward API requests unchanged over a service binding and reject noncanonical Pages hosts. Scope origin checks to each request, including WebSockets and passkeys. Keep the legacy Worker route available for existing API clients, without altering the account subdomain. Roll back a hostname change independently of the database.

## Initial free deployment

Use a single workers.dev origin for Vite assets and Worker API routes, preserving host-only cookies, passkeys, CSRF, room sockets and exact origin checks. The local configuration remains separate. D1 materializes official discovery labels at publication and invalidates them on revocation. Access, status and availability checks run at read time. Deployments do not replace databases or publish content. Missing Google Apps Script mail bindings disable delivery flows. Production uses email-bound verification codes and preserves separate staff MFA. Only the Worker signs mail requests. A private owner command checks the signed endpoint before configuring delivery. Initial owner identity requires independent verified GitHub email proof, local Cloudflare authorization, fresh password and the existing MFA invitation. Hosted AI requires opt-in to Workers AI, bounded input and output, atomic usage reservations and explicit account and global caps. No model training.

## Phase 11 · Private learning records

Derive learning evidence from the student's existing session snapshots and original marking rubric. Use the authenticated Worker to authorize each read and recheck release before grading an independent revision. Keep one revision reference per session and presentation position so shuffled responses and repeated questions retain their own context. Use conditional card versions and D1 batches for retry history. Keep gaming rewards separate from academic denominators. Calculate local calendar periods with IANA time zones and fixed elapsed intervals for revision. Reports are browser downloads with no public report endpoint. No additional provider, model or dependency.

## Phase 10 · Public test discovery

Discover official papers through the same live-release and time-window checks as the library. Group existing taxonomy IDs without rewriting bank records. Whole-test counts use immutable release items. Keep vocabulary separately accessible and link to the same instructions and attempt engine. Reuse compatible reviewed arithmetic questions for the UTC challenge when available.

## Phase 10 · Separate code release from bank publication

The owner accepts public Git history containing question sources and keys, including held material. Treat these items as open study material. They are unsuitable for exams requiring confidential answers. Worker restrictions on participant responses and editorial holds remain in force.

Require validation of the selected revisions before one bulk confirmation. Keep each paper individually audited and subject to server authorization. Pause shortly before the ten-minute MFA deadline or on a freshness rejection. Keep progress in the open tab only, check the same Super Admin on resume and revalidate each remaining revision. This preserves rate limits and avoids storing credentials or extending authentication.

## Phase 10.4 · Reuse eligible papers without copying questions

The owner replaced the volume goal with a minimum of 50 standalone questions per subject. Match the first tag for primary subject membership so secondary tags such as a programming language or award field cannot silently inflate a subject. The Worker also accepts a fixed list of supplementary pack IDs per subject via published test mappings. Category, level, language, publication and reviewer predicates apply to both sources. The coverage check counts only standalone families and deduplicates each pool by ID. Full-text vocabulary, generated drills, awards and shared recall do not contribute to the minimum.

Edition 5 appends eleven mixed-difficulty assessments using the existing applied format. The private compiler checks topic uniqueness and counts and calculates numeric answers independently. No migration or new execution service is needed. Maintain the normal explicit owner review path. Implementation completion is separate from the editorial and operational launch decision.

## Phase 10.3 · Private edition changes

Versioned replacement applies only to pending packs with a known predecessor digest. A database trigger archives each displaced payload and prevents revision changes on installed releases. An unexpected revision fails installation. Replays keep the same revision. Category 29 is reserved by migration 0016 for Vocabulary and Terminology. Default official discovery and practice exclude it. Saved and moderation views remain available. Older published material must be reviewed separately. No retroactive edits to attempts or release snapshots.

Use exact tag predicates for subject groups and a bounded list of related topics. The group selectors combine existing pools without additional question records. Approval stays per revision and per paper with an explicit owner confirmation, recent MFA and an audit record. Checked items in the UI are keyed by digest so a changed pack loses selection. No answer keys, source extracts or query results are embedded in the web bundle.

## Phase 10.2 · Applied assessments

Preserve immutable content IDs and use the existing 28 categories. Subject and subtopic tags distinguish courses. The Worker matches the complete subject tag with a bound argument. The applied pack family allows different item levels inside one test while legacy validation retains same-level enforcement. The release uses the paper level. Report question distributions from row metadata. Isolate ambiguous legacy packs with server-enforced editorial holds and retain their owner previews. The local compiler and runtime checks process only authored sources. No executable code is received from students.

## Phase 10 · Version 2 language, provenance and publication

Keep tag-compatible language metadata on the question, with an indexed generated column for official bank queries. Discovery matches a specific language only when all linked items match. Mixed means unrestricted, including legacy items with unknown language. Use the question category for direct counts even inside a cross-topic mock. Keep the pack category for publication and bulk selection.

The owner can select a whole category, run checks without changing state and confirm a batch once. The browser validates and publishes each exact pack revision through the existing Worker and audit gate. A pack is atomic. A multi-pack run is resumable and stops on failure. A retry never silently republishes a completed pack. The recall endpoint counts returned question IDs because D1 changes also include release-trigger writes. Keep history, snapshots and original publication references after recall.

Measure educational independence separately from record identity. The word-sense dataset is useful for terminology practice but subject labels do not imply syllabus equivalence. Enumerated logic and sampling questions are generated exercises, even when their truth tables or answer sets differ.

## Phase 10 · Staged content and learner selection

Keep versioned test packs in private D1 staging. A deterministic build validates the payload and assigns stable IDs. The Worker checks the digest, live taxonomy, existing bank overlap, explicit confirmation and current owner MFA before writing approvals, the audit and immutable release together. Preserve ordinary moderator separation. Treat public game inputs, generated trace variations and independently reviewed bank concepts as different measures. The [ledger](CONTENT.md) records limits and rollback.

Record exposure only when an official practice session starts. Draw without replacement, prioritize unseen items then oldest exposure and reject shortages. Return only identifiers for selection. Public pages receive bounded, sanitized prompts. The default arithmetic daily deck spreads five forms across a 365-day permutation while preserving the existing UTC and scoring rules.

## Phase 9.1 · Restricted enrollment and recovery

Separate invitations, authenticated rotation and lost-device recovery. Restrict setup to an authorized signed-in user. Bind short-lived setup tickets to purpose and, for enrollment and rotation, session identity. Require a current password and a fresh TOTP for rotation. Recovery requires the password plus independent email and backup-code proofs. Verify replacement before changing factors. Reuse existing credential epochs and audit tables, preserving passwords and active factors without a migration.

## Phase 9.1 · Owner-controlled staff access and publication

Supersedes the earlier staff passkey and independent official bank approval decisions. Separate password plus TOTP login from ordinary sessions. Permit a local operator to authorize one verified email before the first Super Admin exists. Require a new factor proof before activation, preserve identity and revoke previous sessions. Keep browser trust separate from session persistence and fresh authentication. TOTP supports common phone apps but has less phishing resistance than origin-bound passkeys.

Permit Super Admin self-review only in the official bank. Require explicit review and separate publication. Publish immutable snapshots through the existing examination engine, retain source mappings for withdrawal and reuse only published questions in practice and compatible game pools. Keep independent moderation for normal releases.

## Phase 9 · Administration

The approved sequence supersedes the old ML numbering. Keep first-admin setup local and reuse passkeys and session revocation. Moderators receive content.review without the user directory or operational data. Use explicit grants instead of numeric rank. Keep the shared editorial bank separate so staff can edit institutional content without impersonating a user. Require independent approval and explicit game tagging before distribution. Preserve activity and receipts when excluding leaderboard contributions. Never mutate snapshots during takedowns. Use batched daily aggregates because a single six-way union exceeded the local D1 compound-select limit. See [handbook](ADMIN.md).

## Phase 8.1 · Creator isolation

Keep imported material in private versioned designs until the owner explicitly hosts. Distinct moderator approval applies to each public version. Pinned sessions survive later edits. Score user-authored games and replays separately because creators know the answers. The first qualifying official result per mode per UTC day earns a bounded bonus in the D1 completion transaction. Preserve the original classic room rules and invitation format on input. Use eight unambiguous random characters for new invitations and reject collisions. ML and deployment remain deferred.

## Phase 8 · Casual competition

The approved sequence moves gaming ahead of postponed ML work. Use a separate room authority so casual play never inherits fullscreen, integrity events or formal results. Keep score changes hidden until a round closes. A dedicated original question bank keeps private material and exam keys out of shared games. Public aliases separate competition from profile names. UTC governs the daily deck and rankings, while the learner's time zone governs streaks. See [Arena](GAMING_ARENA.md) for policy and limitations. Approval is required before pushing this phase.

## Phase 7.1 · Private self-practice

Use [practice sessions](PRACTICE.md) with private snapshots independent of hosted quiz releases. Only active owned works and the author's AI drafts are eligible. The Worker reuses solo initialization and commands, option mapping, validation and decimal grading. A D1 revision guard serializes saves against the timer and competing tabs. A separate name on the existing Solo binding schedules each timed session without adding hosted attempts. Released learning responses remain locked even when revisited. Aggregate-only sharing uses a revocable digest. No hosted model, monitoring or new paid service.

## Phase 7 · Local inference and human review

The existing app had no active model binding. [Workers AI JSON mode](https://developers.cloudflare.com/workers-ai/features/json-mode/) and [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output) are hosted options requiring separate approval of data handling and costs. The [pilot](AI_STUDIO.md) uses a local Qwen3 4B GGUF via node-llama-cpp. The Worker owns the provider interface, validation, quotas and writes. Only the loopback development process imports native code. A service binding supplies synthetic test responses. The existing Studio owns publication and all downstream exam behavior. Reassess runtime isolation, throughput, retention, factual quality and costs before any hosted activation.

## Phase 6 · Disclosed integrity

The versioned quiz policy travels with the pinned release. Older snapshots omit the optional field and remain unrestricted. Keep ordered observations with each attempt inside its existing single writer. Use a separate event sequence so receipt of a warning cannot invalidate an answer save. Reuse the existing alarm, projection and grade calculation. Only counted observations can start the strict grace period. D1 migration 0007 stores categorized review requests separately to preserve sealed answers. See [incident drill and proposed retention](INTEGRITY.md). Production retention and monitoring require approval.

## Phase 5 follow-up · Authentication budgets

Retire shared signup and account POST buckets. Retain independent operation bursts and email, account or token protections. Reserve short and sustained failure budgets before password comparison and refund successful checks. This adds D1 writes and bounds concurrent guesses. The [incident report](AUTH_LIMITS.md) records the policy, evidence and remaining shared-network limits.

## Phase 5 live examinations

- Keep Solo independent. Bind one SQLite ExamRoom to one live sitting pinned to a release. The object serializes admission, answers and controls. D1 indexes history and receives verified results. A single writer and stable command IDs allow safe retries across connection changes.
- Use hibernating sockets for small invalidation signals and the existing authenticated HTTP channel for mutations and role-filtered snapshots. This preserves CSRF and session checks on every command. It costs an extra read on change. A socket never carries responses or keys.
- Let verified owners host their own releases without classroom roles. Guest practice is opt-in and limited to unlisted rooms. Keep live scores sealed until room closure and projection verification. Manual release adds a host gate.
- Enforce the [measured local pilot boundary](LIVE_CAPACITY.md) in admission and storage. Larger rooms and hosted validation require separate approval.

## Phase 4 solo examinations

- Keep admission, participant history and creator reporting in D1. Use a SQLite Durable Object per attempt for ordering, time, progress and submission. A release replacement gets a separate attempt allowance. Reuse an ordinal on a repeated start.
- Deliver one interactive question at a time. Shared quiz pages expose the instructions and marking policy before admission. Standalone questions retain preview. Check answer is an explicit, irreversible lock in instant mode. Use creator release for delayed feedback.
- Count time during disconnections. Apply unused question budgets across revisits. Use a 450 ms debounce, a revision check and a tab-scoped buffer for unsent responses. Avoid timer polling. The server ignores changes at or after expiry.
- Sum decimal marks using integer units. Allow negative totals. Percentage uses maximum marks and accuracy uses attempted items. See [scoring and recovery](EXAMINATIONS.md).

## Phase 3 publication reliability

Separate Studio routes by operation and apply network and account limits independently of login. A private preview may legitimately deny a guest. Refresh the session on a 401 only if the client had a signed-in account. Keep release replacement explicit and conditional on both draft version and latest release. Show links according to the live audience. Never store unlisted secrets for later retrieval.

## Phase 3 decisions

- Keep D1 as the only persistent application store. Use relational ownership, revision, release, report and audit boundaries around strict JSON documents. Ordered item references pin exact bank versions and per-quiz marks.
- Public publication requires another authenticated moderator. Official status needs explicit rights and quality confirmation. A new submission withdraws its predecessor immediately. Reported nonpublic content has a narrower staff review surface.
- Use a digest of a random 256-bit secret for unlisted previews, expiring 30 days after publication or scheduled opening, whichever is later. Use explicit account IDs for private access to avoid email lookup and enumeration.
- Keep compressed inline WebP media and immutable snapshots for the bounded local pilot. Profile D1 growth, deletion policy and browser decoding before scaling. No external image service is active.
- Rights and factual review of the legacy collection remain unresolved. Do not import it. See [legacy assessment](STUDIO.md).

## Phase 2 password usability follow-up

Apply the requested 8–128 character policy with digit, symbol and local guess checks only when setting a password. Share the validator to prevent browser and Worker drift. Retain exact matching, existing credentials, password hashing parameters, throttles and staff MFA. See [policy and trade-offs](AUTHENTICATION.md).

## Phase 2 decisions · 2026-12-23

These decisions supersede tentative identity choices below.

- Use versioned D1 SQL and bound queries for explicit control over conditional writes, triggers and migrations. Defer Drizzle until there is a concrete benefit. Keep one effective role per account to bound grant combinations. Super Administrators can change two admin-wide grants. Staff require WebAuthn with user verification.
- Choose Argon2id in a dedicated Durable Object after runtime evaluation. The foreground Worker has a much smaller CPU allowance. Revisit serialization and capacity after approved hosted measurements. See [measurements](CLOUDFLARE_FEASIBILITY.md).
- Serve same-origin browser and API traffic. Use revocable cookies, session-bound CSRF and D1 counters shared across instances. Keep only a local ephemeral inbox enabled. Brevo needs approval and validation. Defer Google until explicit client and linking setup.
- Deletion requests disable access immediately. Erasure, audit retention and backups require an operator policy and testing before onboarding real users.

2026-12-23 · Phase 0. Proposed decisions can be revised at their listed gates. Append superseding entries with rationale and impact.

|ID and status|Choice and rationale|Revisit trigger|
|---|---|---|
|01 recorded|Greenfield main with npm workspaces. Legacy assets stay outside the tree to keep solutions private and provenance clear|Phase 3 rights review|
|02 proposed|One static asset and Hono deployment minimizes cookie and routing complexity. Reserve quiztantra-api as deployable, quiztantra as site identity|Phase 1 routing spike or separate host requirement|
|03 proposed|D1 relational history and one SQLite writer per room avoid conflicting autosaves. Eventual reports require reconciliation|Phase 5 adversarial concurrency and cost tests|
|04 required|Immutable publication and server-only scoring protect assessment reproducibility|Any new question type must pass release tests|
|05 open|Dedicated hashing feasibility before password release. Managed provider needs approval if local runtime fails|Phase 2 CPU and memory evidence|
|06 proposed|25-seat controlled pilot, budget-aware admission and no storage subscription|Measured usage and owner review before expansion|
|07 required|Disclosed observation with human review. No covert monitoring, automatic guilt or adaptive official scoring|Institutional and accessibility review before real exams|
|08 proposed|Train locally, export small parameters and retain baselines. Avoid restricted data in production|Phase 8 rights review and Phase 10 parity|
|09 deferred|No email vendor activation, R2, paid services, production resources or external data acquisition in Phase 0|Obtain applicable owner approval at integration gate|

Phase 1 update · The owner approved the modular monolith and proposed stack. Phase 0 capacity estimates and AI quotas remain provisional. Target ordinary college classrooms of approximately 60–100 participants subject to free-tier profiling and load tests. This target is unverified.

10 · Approved. [Paper Lab](DESIGN_SYSTEM.md) is the primary identity. Sprint accents are optional in the arena. Retain the isolated design references. Prioritize verified functionality and reserve final visual polish for Phase 14.

11 · Implemented. Web-local shadcn-style source components use Radix primitives and custom tokens. No external React Bits implementation is needed for the short prompt transition. Motion loads on demand. Load Zod on validation. Keep six-digit syntax provisional until the live-room service owns the contract.

Open owner decisions include target learner ages and jurisdictions, retention and accommodation rules, legacy content rights, sender identity, provider approvals, dataset scope and eventual deployment domain. Resolve each before the affected feature handles real data.
