# Security and privacy decisions

[Practice](PRACTICE.md) is owner-only. Server-side scoring locks revealed answers. No monitoring or publication is involved. A separate, explicit opt-in creates a bearer link exposing only aggregate numbers. The fragment is removed on entry. Avoid logging or sharing it inadvertently. Revocation blocks future reads. Practice material is copied into personal history independently of the original draft.

[AI Studio](AI_STUDIO.md) is local-only. No production provider, document storage or inference telemetry is enabled. Treat generated answers, titles and subjects as private. Usage metadata survives draft deletion. Prompt separation, document bounds, schema validation and human review reduce risk. They cannot certify factual correctness.

## Phase 5 room boundaries

Treat codes, invitation fragments, guest cookies, socket tickets and exports as sensitive. The Worker checks publication access and seat or owner identity. Guest aliases are self-reported and confined to enabled unlisted practice. The host sees progress counts and final scores. Live answer choices stay private. No answer key is released while the room is open or score projection is pending. Keep test screenshots masked. See [admission](LIVE_ROOMS.md) and [socket authorization](REALTIME_ARCHITECTURE.md).

## Phase 4 attempt boundaries

Admission requires a verified session, a live release and its audience grant. The Worker verifies attempt ownership on every interaction. Only the quiz owner can read the creator report or release held scores. Active delivery excludes answer keys except after an irreversible check in instant feedback mode. Student history omits held scores. The creator receives participant names and performance summaries. Responses, status and timing persist in Solo storage and in D1 after submission. An unacknowledged edit may remain in tab session storage until replaced or the tab closes. Keep test records synthetic pending cross-store export, retention and erasure work.

## Phase 3 content boundaries

The Worker scopes draft queries and revision joins to the signed-in owner, checks staff MFA and uses explicit preview fields. Correct answers, explanations, sources, invitation IDs and solution tags remain on the author or moderation side. Treat every displayed prompt, option, code snippet, alt description and image as participant-visible. Authors must avoid putting solutions or sensitive data in these fields.

Access is checked per request. The server stores unlisted digests and expires access after 30 days from publication or opening. The interface consumes fragment secrets before routing. Treat shared links as credentials. Never enable analytics or request-body logging on those paths. Private audience IDs stay in historical version documents. Admin review covers public submissions and specifically reported private positions. Deletion requests disable access and suppress publications through the owner status check. Identity exports do not yet include content. Complete content export, historical grant retention and physical erasure procedures before accepting real personal data.

Studio uses separate counters by route. The network and signed-in account limits below are per minute unless stated otherwise. Guest previews count against the network. Exam writes use [separate account limits](API_DESIGN.md). [Authentication budgets](AUTH_LIMITS.md) separate network bursts, login failures and recovery.

|Operation|Network|Account|
|---|---|---|
|Save|600|90|
|Open preview|300|120|
|Actions combined|240|30 publications including republishes, 60 each for archive, restore, delete and withdraw|
|Import|100|20 per 15 minutes|
|Report|60|10 per 15 minutes|
|Bookmark|240|60|
|Term and review, each|120|40|

Local throttle warnings record request ID, scope, status and remaining seconds. Revisit shared-campus traffic, GET scan cost, file decoding, moderation operations and storage retention before production.

## Implemented scope

See [identity controls and role matrix](AUTHENTICATION.md) for the current trust boundaries, retention gaps and disabled providers. Use only synthetic data in local development. The public notices describe the local preview. Deletion requests disable access and require operator follow-up. Review sender reliability, MFA recovery, throttling under shared networks, backup erasure, retention jobs and hosted limits before processing real learner data. Later-phase controls below are targets.

## Planning baseline

Proposed controls. Verify in the target runtime before admitting real learners. See [threat tests](THREAT_MODEL.md).

## Identity boundary

- Prefer a maintained Argon2id implementation with a random per-password salt, versioned parameters and rehash on login. [OWASP guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) gives a floor of 19 MiB, two iterations and parallelism one. Benchmark isolated WASM in a dedicated SQLite identity object with bounded concurrency and no password persistence there. Keep plaintext only in transient processing. The front Worker CPU budget is too uncertain for inline hashing. [Workers Web Crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/) lists PBKDF2, which alone establishes neither adequate iteration support nor cost. If strong hashing fails memory, timing or abuse tests, block password launch and seek approval for managed identity. Never weaken the work factor to fit.
- Allow password managers and paste. Bound request bytes before hashing. Use generic responses, throttles by account and short-lived network bucket, progressive delays and server-verified Turnstile with accessible recovery. No permanent victim lockouts. Verify email before publishing or ranked play.
- Generate high-entropy verification and reset secrets, store only digests bound to purpose and user, expire after 24 hours and 15 minutes respectively. Consume via explicit POST once with conditional write and invalidate sibling tokens. Revoke sessions on reset. Scrub URL fragments after exchange. No third-party scripts on recovery pages.
- Google authorization code flow with PKCE, state, nonce, exact redirect and issuer/audience/expiry checks. Link by provider subject after reauthentication. Never auto-merge by email. Maintain [mandatory staff TOTP](ADMIN.md), protected recovery codes and audited recovery without a universal bypass.
- [Session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html). Opaque random 256-bit __Host-qt cookie with Secure, HttpOnly, SameSite=Lax, Path=/ and no Domain. Store digest, inactivity and absolute expiry. Pilot 30-minute idle and 12-hour maximum with authenticated activity refresh for long exams. Warn before expiry and recover via reauthentication. Rotate on login and role change. Revoke individual records or bump account epoch for logout-all and suspension. Restore requires fresh login.

## Authorization and data paths

Deny by default. Check permission, ownership or active membership, visibility, version, current status and release on every operation including exports and socket messages. Private requires explicit grants. Unlisted requires redeeming a revocable scoped invite or authorized lobby code. Public requires approval. QR encodes the same limited invitation. Guest session cannot access account APIs. Random short codes expire with the lobby, throttle guesses and require additional identity controls for private rooms.

Same-origin production with no wildcard CORS. Validate Origin and session-bound CSRF tokens for unsafe cookie requests. [WebSocket controls](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html) include exact origin, short-lived tickets, frame validation and message limits. Use prepared SQL and allowlisted sort keys. Strict CSP with self by default, narrow Turnstile exceptions, object-src and frame-ancestors none, base-uri none. Escape rich content, disable raw HTML and unsafe math macros. No execute-code feature. Use nosniff, no-referrer on sensitive pages and HTTPS only.

Validate upload signatures, sizes, decompression ratio, page and row counts. Disable macros, external links and active content. Reject unsafe formats until isolated scanning exists. Re-encode accepted images and strip metadata. Authorize each download and neutralize formula prefixes on spreadsheet export. AI input/output boundary is specified in [architecture](ARCHITECTURE.md).

Use per-environment secret bindings, scoped deploy credentials and short-lived CI access. No VITE secrets, credentials in URLs, request bodies in logs or production data in previews. Audit role, moderation, export, model, restoration and setting changes with actor, time, reason and outcome. Separate security reader, content moderator, support, evaluator, model operator and deployment grants. Require independent approval for bulk export and recovery. Never offer password retrieval or unrestricted impersonation.

## Integrity and consent

The [Phase 6 local policy](INTEGRITY.md) defines the implemented subset and incident drill. The broader design below remains a proposal. Resize, session-epoch analysis and device monitoring are excluded from the observation log. No automatic deletion policy is enabled.

Before joining, disclose each enabled rule, purpose, retention, possible consequence, access and appeal path. Record policy revision. Observe page visibility, possible tab changes, focus loss, fullscreen transitions, resize, restricted copy/paste actions, concurrent session epochs and network gaps. Collect event kind and times only. Deduplicate correlated signals and track server receipt separately. Never capture clipboard contents, camera, microphone, background screens or application names. Browsers cannot prove tab destination, prevent screenshots, detect second devices or guarantee honest behavior.

Propose warnings first, then host alert at a disclosed threshold. Automatic submission disabled by default. Only a separately disclosed deterministic eligible rule may seal work after warning and grace, with accessible exemption, reason, review and appeal. Exclude network loss, unsupported fullscreen, focus/resize alone and ML scores. Test mobile calls, virtual keyboards, screen readers and OS suspension. Reports show observations and uncertainty. No automatic guilt or grade penalty.

## Retention and continuity

Proposed pending jurisdiction, age, school agreements and owner review. Minimize to account contact, pseudonymous display and necessary assessment records. No location, birth date or device fingerprint by default. Resolve minor participation and consent before intake. Allow learning opt-out. Purge raw uploads after processing within 24 hours, expired tokens within a day, synced room copies after 7 days, integrity observations after 30 days, learning detail and results after 12 months and minimized admin audit after 180 days. Document separate official retention and holds before assigning exams.

Reauthenticate for structured personal export or deletion. Exclude other participants and restricted keys. Revoke immediately, erase or unlink within 30 days except documented holds, propagate to derived features and review retraining needs. Track deletion tombstones through backup expiry. Use D1 Time Travel plus approved encrypted isolated exports before risky migrations. Rehearse in staging with writes paused, verify schema, counts, grants and score digests, replay room outboxes and deletions before reopening. D1 recovery does not restore unsynced object state. Establish measured recovery objectives before launch.
