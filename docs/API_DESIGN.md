# Proposed HTTP and socket contracts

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
