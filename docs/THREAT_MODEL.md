# Threat register

Assets include credentials, unpublished keys, private cohorts, accepted answers, grades, service budgets and model artifacts. Assume hostile clients, malicious authors, stolen sessions, accidental staff misuse and unavailable dependencies. Trust transitions occur at browser → Worker, Worker → room/D1, upload → parser/provider and training → deployment. P0 blocks the affected release. P1 requires mitigation and a named operational owner before exposure.

|Priority and threat|Prevention and detection|Required regression or response|
|---|---|---|
|P0 authentication guessing and enumeration|Generic replies, layered throttle, bounded hashing and risk challenge|Compare known/unknown responses and assert throttle before expensive work|
|P0 reset abuse and account linking|Purpose-bound digest, short expiry, reauth and provider subject|Race two redemptions, reject replay and email-only linking|
|P0 hijacking and CSRF|Rotate cookies, origin plus token, session epochs|Old session and cross-site mutation denied after reset|
|P0 private access and broken object authorization|Scope reads, writes and exports to principal and resource|Swap IDs across owners, classes and guest contexts including nested routes|
|P0 privilege escalation and admin misuse|MFA, narrow grants, reasoned audit and independent review|Reject role injection, self-promotion and unauthorized audit access|
|P0 SQL injection|Bound parameters and allowlisted identifiers|Invalid filter never alters query structure|
|P0 stored XSS|Safe text render, sanitize math and markdown, CSP|Check author previews, host alerts and CMS render inert content|
|P1 code guessing and invitation replay|Random expiring codes, throttles, atomic seats and revoke|Concurrent last seat admits one, expired QR denied|
|P0 key leakage|Separate delivery and solution data, no-store and explicit release|Inspect HTML, assets, JSON, frames, logs, exports and early result errors|
|P0 forged scores and clocks|Pinned policy and server cutoff|Ignore client totals, clock changes and late offline edits|
|P0 socket impersonation|Scoped single-use ticket, origin and epoch checks|Reject replay, wrong room and removed member on reconnect|
|P0 duplicate submission and races|Atomic seal, revision comparison and idempotent projection|Race alarm, host end and retries. Assert one result|
|P0 hostile files|Quotas, isolated decoding, no active content|Reject oversized expansion and type mismatch, test CSV formula handling|
|P1 prompt injection or private disclosure|No tools, bounded redacted context, schema checks and review|Document instructions cannot retrieve another draft or auto-publish|
|P0 resource exhaustion|Reserve capacity, backpressure, bounded retries and alerts|Exhaust simulated quota, preserve receipts and block new starts|
|P0 sensitive data in telemetry or backups|Field allowlist, scoped storage and retention jobs|Inspect redaction and verify deleted accounts stay deleted after restore|
|P0 model substitution and unsafe inference|Review artifact digest, schema, parity and rollback|Reject mismatched version, fail to baseline and log incident|

Residual risks include authorized learners sharing visible content, stale grants during outages, false alerts and provider failure. Security operator triages exposure, revokes affected grants, preserves minimal evidence, coordinates notification review and verifies regression fixes. Exam operator pauses admission and reconciles receipts before deciding on a resit.
