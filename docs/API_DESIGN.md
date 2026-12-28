# Proposed HTTP and socket contracts

## Implemented in 9.1 under /api/v1

The same origin, request header, CSRF, no-store and session checks apply. GET staff/eligibility checks only the signed-in account. POST staff/begin requires the current session, active owner authorization and password. POST staff/rotate requires a staff MFA session, password and unused TOTP. POST staff/recover requires a reset email token, password and single-use recovery code. Ticket hashes separate purposes and bind enrollment and rotation to the initiating session. POST staff/finish consumes a ten-minute enrollment ticket after TOTP and password validation. Never capture enrollment payloads. POST staff/login sets independent session and optional trust cookies. GET staff/browsers and POST staff/forget manage the caller's trust records. POST auth/reset-policy uses a reset token to choose the correct password form.

GET official?page=1&q= lists up to ten published prompts without keys. POST official/review accepts an action (approve, publish or withdraw), a reason, explicit confirmation, one to ten distinct ID/version pairs and a title to publish. The release uses the existing public exam API. POST practice/start supports the Official source with published IDs. See [operator guide](ADMIN.md).

## Phase 9

All paths use `/api/v1/`. Existing session, origin, JSON, CSRF, body limits, no-store and response envelopes apply. See the [permission matrix](ADMIN.md).

- GET `admin/overview?days=7|30|90`, `admin/provider`, `admin/users?page=1&q=&role=&status=`, `admin/table?section=quizzes&q=&filter=&page=1`. Tables return ten rows and a more flag. Allowed sections are quizzes, categories, exams, seats, live, games, designs, rewards, ai, practice, moderation, reports, announcements and audit.
- GET and POST `admin/settings` use version and doc. Writes require reason and current password. POST `admin/notice` accepts title, message, kind, audience, starts and nullable expires in Unix seconds, published and dismissible flags, version and existing ID on update.
- POST `admin/action` requires reason on suspension. POST `admin/content` accepts kind, id, version, action and reason. POST `admin/close` accepts kind live or game, id and reason. POST `admin/exclude` takes owner, event and reason. POST `admin/triage` takes id, version, status, notes and reason. Existing `arena/decision` requires a reason.
- Studio works, save and import support `?bank=official` for authorized staff. Studio term accepts description and position. Existing release and report protections remain in effect.
- GET `community/announcements` filters by time and audience. POST `community/report` takes alias and reason from a signed-in player. Quiz reports still use `studio/report` with the original release credentials.

## Phase 8.1 · Educational games

Under the authenticated Arena prefix, GET catalog lists subjects and owner sources. POST import resolves an existing source or validated bank settings. POST design creates a UUID at version zero or conditionally updates the expected version. GET design/:id and POST archive require ownership. GET queue, GET queue/:id and POST decision require the existing verified moderator grant. Public versions require an independent decision. POST identity reserves a display name and avatar.

POST launch accepts official settings, an owned design version or a finished participant snapshot for retry. The original move endpoint also accepts flip with a turn number and card index, hint with a round, and guess with a round and text. A client cannot set the score. Profile accepts an optional event for the owner's best comparison. Board supports mode names and Custom-prefixed mode names. See [manual steps](ARCADE.md).

## Phase 8 · Gaming Arena

Under `/api/v1/arena`, existing session, permission, origin and CSRF checks apply. POST create accepts rules, optional password string and match flag. POST daily starts or resumes the day's ranked attempt and subsequently opens unranked replays. POST move accepts an id and a strict join, ready, remove, leave, start or answer command. Answers carry a zero-based round and option index. A stale command returns 409. GET game/:id returns a member projection. GET stream/:id upgrades for active members from the configured origin. WebSocket messages only request a refresh.

GET profile supports kind, offset and IANA zone. GET board takes type and offset. Per-account minute buckets allow 12 creations, 15 daily starts, 35 joins, 10 password attempts per room, 180 play commands, 600 state reads, 50 socket upgrades, 80 profile reads and 90 board reads. See [Arena](GAMING_ARENA.md) for ranking rules and disclosures.

## Phase 7.1 · Practice

Under /api/v1/practice, GET /?page=0 lists owner history, GET /:id returns a private session and POST /start accepts a client UUID, settings and an owned material selection or validated manual items. POST /save accepts id and a revisioned change including current answers, review and bookmark flags and at most one action. Re-read on 409. Only the current prompt, checked feedback or finished review is projected. POST /share accepts id and enable. POST /public resolves a capability from the JSON body into aggregate numbers only. See [practice rules](PRACTICE.md).

## Phase 7 · Local authenticated AI routes

Under /api/v1/ai, GET /?page=0 returns owner history and usage, GET /:id returns an owner draft. POST /new accepts a client UUID and settings. POST /generate, /edit, /save and /delete require id and current version. Generation accepts consent, source, instructions and optional add or replace. Responses include the persisted draft and accepted, invalid or failed outcome. Edit uses an index and optional question document, with omission meaning removal. Save requires selected indices, reviewed and a quiz flag. Reopen on 409 and respect Retry-After on 429. See [the local contract](AI_STUDIO.md).

## Phase 5 live HTTP contract

Under `/api/v1/rooms`, GET the collection for the latest 100 rooms associated with the signed-in account. POST `/create` as release owner, then POST `/join` as a participant with the invitation code and any required password or guest name. POST `/:id/state` with a device identity for an authorized snapshot, explicit takeover, host control or participant change. Use the same command ID and payload on retries. Refresh on revision conflicts. Host reports are restricted to the owner. Held participant snapshots omit solutions.

POST `/:id/ticket` issues a short-lived HttpOnly cookie scoped to GET `/:id/socket`. The socket accepts only a same-origin upgrade and consumes the ticket once. See [live protocol](REALTIME_ARCHITECTURE.md). Creation allows 12 requests per owner per 15 minutes subject to the tighter database pilot cap. Per minute, joins allow 100 per network and 15 per signed-in account, state allows 200 per actor and tickets allow 30 per actor.

## Phase 4 solo API

All routes under /api/v1/exams use the existing same-origin verified session and staff MFA rules. Mutations require JSON and CSRF. Save permits 180 requests per minute per account. Start and release allow 30 each. These counters are independent of login. See [exam semantics](EXAMINATIONS.md).

|Route|Contract|
|---|---|
|POST /start|Release ID, optional unlisted token and next ordinal. Repeated ordinal returns its own attempt. Admission checks schedule, visibility, permissions and allowance.|
|GET /attempt/:id|Participant-only progress, server clock and current prompt or authorized result. Refresh applies overdue deadlines.|
|POST /save|Attempt ID and change containing rev, marked, value and optional next, check or submit. Choices use zero-based displayed index strings. Text uses a single value. A conflict returns authoritative state. Timed-out and sealed attempts ignore late changes.|
|GET /history|Participant history, or creator results for an owned work query parameter. Page starts at zero. Each page holds up to 20 attempts.|
|POST /release|Creator-only release of a finished attempt by ID. Idempotent.|

## Phase 3 HTTP API

Prefix /api/v1/studio. Same-origin session, JSON, CSRF and request-ID conventions from Phase 2 apply. Author requests require quiz.private. Staff need verified MFA. Review operations require content.review. The Worker applies a 256 KiB request cap to save and import only. Other requests retain the 16 KiB cap.

|Method and path|Contract|
|---|---|
|GET /terms|Taxonomy tree as a flat ID and parent list|
|POST /term|Staff create, rename, retire or reactivate with name, parent, optional id, retired and confirm|
|GET /works|Owner page of ten with kind, q, category including descendants, difficulty, type, archived, sort and page|
|GET /works/:id|Owner document, most recent 100 version labels and ordered quiz questions|
|GET /works/:id/:version|Owner revision content|
|POST /save|Strict doc and optional target containing id and version. New work or compare-and-swap revision. Duplicate copies have no target|
|POST /import|1–50 question rows and confirm false for duplicate and schema preview. Confirm true repeats validation before atomic insert|
|POST /action|Owner id of work, version and action from publish, withdraw, archive, restore or delete. The editor sends expectedRelease (latest release ID or null). A changed ID or version returns 409. Unlisted secret returned only at publication|
|GET /catalog|Published page, search q, kind, category, level, collection and page. Staff may request review=1 and state including reported|
|POST /open|Release UUID and optional unlisted token in request body. Participant field allowlist excludes solutions and invitation list|
|POST /bookmark|Signed-in user saves or removes a public release with release and saved|
|POST /report|Allowed signed-in reader supplies release, token if needed, item and reason|
|GET /review/:id|Staff inspection of a submitted release. A nonpublic release requires an open report and only reported items are included|
|POST /review|Another moderator records approve, return or dismiss, reason and confirmation. Optional official designation on approval|

See [Studio operations](STUDIO.md) and [shared validation](../packages/validation/studio.ts) for field definitions. A stale save returns 409. Private or unavailable content uses 404. Anonymous private access requires sign-in. No grading endpoints exist.

## Phase 2 implemented HTTP API

Prefix /api/v1. Success carries data and requestId. Failure carries error and requestId. All responses use no-store. GET returns 200 on success. POST requires same-origin application/json, X-QuizTantra set to web and X-CSRF for existing sessions. Unlisted fields are rejected. Success defaults to 200. See [authentication](AUTHENTICATION.md).

|Method and route|Inputs and behavior|
|---|---|
|GET /health|Liveness only|
|GET /me|Current identity and CSRF value or null for guests|
|POST /auth/register|name, email, password, confirm, accepted true. Generic 202|
|POST /auth/login|email, password, optional remember. Fresh cookie, staff must complete MFA|
|POST /auth/verify|token, password|
|POST /auth/resend and /auth/reset-request|email. Generic 202|
|POST /auth/reset|token, password, confirm|
|POST /auth/logout|Empty object|
|GET /me/sessions|Own session metadata|
|POST /me/profile|name and theme (system, light or dark)|
|POST /me/password|current, password, confirm|
|POST /me/revoke|Own session id|
|POST /me/logout-all|Empty object|
|POST /me/export|current. Returns account data|
|POST /me/delete|current and confirm equal to DELETE. Requests erasure|
|POST /factor/options and /factor/finish|current to begin, WebAuthn response to finish|
|GET /admin/users|q and page, ten results per page plus counts and role permissions|
|GET /admin/users/:id|User details without secrets|
|GET /admin/audit|Latest 50 actions|
|POST /admin/action|id, action (suspend, restore, revoke or role), role only for role changes, current, confirm true|
|POST /admin/permission|permission (users.manage or audit.read), enabled, current, confirm true. Applies to the admin role|

Expect 400 for validation, 401 for authentication, 403 for policy refusal, 404 for missing resources, 409 for conflicts, 413 for oversized bodies, 415 for media type and 429 for throttling. Retry-After gives the remaining window in seconds. See [Studio limits](SECURITY_AND_PRIVACY.md). Unexpected errors use generic 500 or configuration 503. Never log request bodies, sensitive headers or account search terms.

## Future contracts and original proposals

Prefix /api/v1. JSON with opaque IDs, UTC ISO timestamps and integer score units. Strict request schemas reject extra fields. Errors return code, requestId and safe field issues. Cursor pagination uses stable sort plus ID, default 20 and maximum 100. All private responses use no-store. Never accept owner, score, role or timestamps from a learner as authoritative.

|Route family and method|Actor and semantics|
|---|---|
|POST /auth/register, /auth/verify, /auth/login, /auth/reset-request, /auth/reset|Anonymous with abuse controls. Generic 202 for email initiation. Rotate session on successful login|
|GET /auth/google/start and /auth/google/callback, POST /auth/mfa|State and PKCE bound callback, MFA step-up for staff|
|GET /me, PATCH /me, GET /me/sessions, DELETE /me/sessions/{id}, DELETE /me/sessions|Self only. Revoke one or all|
|POST /me/exports, DELETE /me|Reauthenticate, return 202 with scoped job receipt|
|GET /catalog and /categories, POST /bookmarks|Approved summaries with subject, category, difficulty and query filters. Saves require identity|
|POST /banks, /imports, /quizzes, PATCH /quizzes/{id}, POST /quizzes/{id}/versions|Editor grant. If-Match draft revision. Validate item weights and create immutable snapshot|
|POST /quizzes/{id}/invites, DELETE /invites/{id}, POST /access/redeem|Owner issues scoped invite. Exchange secret in body and enforce expiry, audience and caps|
|POST /sittings, POST /sittings/{id}/join, POST /socket-tickets|Host pins policy. Authorized participant reserves a seat. Ticket scope cannot exceed current grant|
|GET /attempts/{id}, PUT /attempts/{id}/answers/{item}, POST /attempts/{id}/submit|Self only. HTTP fallback uses identical room commands and dedupe keys|
|GET /attempts/{id}/result, POST /attempts/{id}/grades|Release-filtered score and review. Assigned evaluator grades rubric with audit revision|
|GET /sittings/{id}/report, POST /sittings/{id}/exports|Host within scope. Include projection status, sanitize CSV cells, expire download|
|POST /reports, PATCH /admin/reports/{id}, POST /admin/users/{id}/suspensions|Reporter, scoped moderator or account operator respectively. Record reason and before/after references|
|POST /ai/drafts, POST /ai/drafts/{id}/regenerate, GET /jobs/{id}|Owner only, quota reservation and job polling. No arbitrary provider options|
|GET /learning/me, POST /classes/{id}/assignments, POST /games/{id}/join|Self, roster manager and invited player respectively|
|POST /admin/models/{id}/activation, PATCH /admin/settings/{key}|MFA and exact grant. Require approved artifact or typed setting and rollback reference|

Mutation retries use Idempotency-Key scoped to principal, endpoint and resource. Persist request digest and original receipt through retry window. Different body with same key returns 409. Creates return 201, asynchronous requests 202. Use 401 for expired identity, 403 for denied actions, 404 for hidden objects, 409 for state conflict, 412 for stale edit, 422 for invalid answer, 429 with Retry-After for throttle and 503 for capacity failure.

GET /api/v1/live/{room} upgrades to WSS. Commands carry protocol version, type, commandId, epoch, expected revision and payload. Client types include join, save, reviewFlag, submit, integrity and resync. Host types include lock, start, advance, announce, pause, resume, remove and end. Responses include ack, conflict, snapshot, clock, progress, alert and sealed with role-filtered sequence and server time. Limit frames to 16 KiB initially, validate per type and close repeated policy violations. Re-snapshot on gaps. Never include keys, rubrics, hidden option flags or explanations in pre-release payloads, including errors.
## Phase 6 local integrity contract

For a monitored release, POST `exams/start` with the accepted release ID. A preliminary `rooms/join` returns rules and a challenge before reservation. Repeat with the accepted room ID. POST `exams/observe` with attempt and signal, or `rooms/:id/state` with device and signal. Each signal contains a UUID, sequence, zero-based displayed position and kind. See [integrity](INTEGRITY.md) for event grouping and limits. The participant can read only their own log. The live host receives roster updates through existing progress notifications. POST `exams/review` or `rooms/:id/review` with an attempt or seat ID to check status. A participant can add a reason after release and the owner can add one decision.
