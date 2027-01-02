# Phase 2 identity service

See [authentication limits and recovery](AUTH_LIMITS.md) for the current localhost and production policies, shared-network investigation and Chrome regression procedure.

## Password policy for new credentials

Registration, reset and password change use packages/validation/password.ts in both React and the Worker. Require 8–128 Unicode code points, at least one digit from 0–9 and one punctuation mark or symbol. Uppercase is optional. Spaces are preserved, including at either end, and do not satisfy the symbol check. Pasting and password-manager autofill remain available. Confirmation compares the exact input.

A local common-word list and pattern checks reject predictable passwords, including common substitutions, repeated strings, keyboard walks and sequences. This is a limited local screen. It does not query a breach corpus. Comparison folding never changes the bytes supplied to Argon2id. Login, verification and current-password prompts accept previous credentials without applying new composition rules. There is no migration or automatic rewrite.

The shorter minimum is a usability decision. [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html) recommends avoiding composition rules and requires a longer minimum for single-factor passwords. Encourage longer unique manager-generated passwords. Staff have a separate password policy and mandatory authenticator enrollment.

## Request and session boundaries

The React shell uses TanStack Query for current-account data, React Hook Form and Zod for sign-in and registration, and explicit forms for account changes. Hono serves /api/v1 on the same origin. Only JSON POSTs with exact configured Origin and X-QuizTantra: web are accepted for mutations. An existing session additionally requires X-CSRF derived from the random cookie and returned by GET /me. CORS grants no external origin. Clients refresh session state after rotation. Error responses have a safe message and request ID. No body or raw credential logging. Identity requests retain a 16 KiB limit. Only Studio save and import allow up to 256 KiB. Static _headers restrict scripts to self and prevent framing. Inline styles remain available for the UI primitives.

Email normalization trims and lowercases without provider-specific folding. Strict object schemas reject unrecognized fields. Public registration always starts at student. Unique email and a D1 batch prevent duplicate partial accounts. Registration and recovery requests return generic accepted responses. Verification requires the password as well as the emailed token to discourage pre-registration of another person's address. Login hashes a dummy candidate on unknown email. Only verified active accounts receive a session.

The only password provider today is Argon2id v19 in a SQLite-backed Durable Object. The browser never computes or stores a password digest. The Worker routes password work to one named object, which executes synchronously one operation per turn without persisting inputs. See [feasibility](CLOUDFLARE_FEASIBILITY.md). A versioned credential string holds algorithm, parameters, a random 32-byte salt encoded as hex and the 32-byte output. Use a reviewed migration for future parameter upgrades.

The opaque cookie is random 256-bit material. D1 stores its SHA-256 digest and a separate public session UUID. Production uses __Host-qt, Secure, HttpOnly, SameSite=Lax, Path=/ and no Domain. Local HTTP uses qt-local without Secure, restricted to the configured localhost origins. Do not run untrusted localhost services alongside the development app. Browser storage holds only a local theme preference. Standard sessions expire after 30 minutes idle or 12 hours absolute. Remembered sessions expire after seven days idle or 30 days absolute. Last-seen writes are coalesced for five minutes. Reauthentication and role changes rotate or invalidate credentials. Session deletion and epoch changes take effect on subsequent checks. The SPA rechecks on focus and handles unauthorized protected requests.

## Role boundaries

|Grant|Student|Teacher|Admin|Super Admin|
|---|---|---|---|---|
|Own profile, preferences, sessions and export|Yes|Yes|After MFA|After MFA|
|quiz.private, private creation and sharing|Yes|Yes|Yes|Yes|
|content.review, independent moderation and taxonomy|No|No|After MFA|After MFA|
|class.host, future classroom use|No|Yes|Yes|Yes|
|users.read|No|No|Yes|Yes|
|users.manage|No|No|Configurable, students and teachers only|Yes|
|audit.read|No|No|Configurable|Yes|
|roles.grant, privileged promotions and admin permissions|No|No|No|Yes|

Staff must use [Admin Login](ADMIN.md). Ordinary login cannot authorize administrative actions. Optional nonstaff WebAuthn does not replace staff TOTP. The privileged password policy adds a 12-character minimum and uppercase and lowercase Latin letters to the normal policy. No change to Argon2id. Staff reset requires a valid emailed reset token and a new authenticator code.

TOTP uses [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238), a random 160-bit secret, SHA-1, six digits, 30 seconds and one adjacent step either side. D1 conditionally advances the last accepted step. An independent binding protects AES-GCM ciphertext with user ID as associated data. Only an authorized setup sees the new secret and eight single-use recovery codes. D1 keeps hashes of codes, tickets and trust tokens. Do not capture setup or recovery in traces, analytics or screenshots.

Staff sessions expire after at most seven days when remembered. A separate Strict HttpOnly browser cookie permits password-only return for seven days without extending trust. Production cookies use Secure and the __Host- prefix. Trust alone cannot create another trust grant or authorize sensitive changes. Staff administrative writes require a code-based sign-in within ten minutes, with password reconfirmation for roles, permission changes, platform settings and password changes. Revoking trust remains available. Factor rotation requires an authenticated staff session, password and unused TOTP. The lost-device path consumes an emailed token and recovery code together after password verification. Both paths require proof of the new authenticator, revoke sessions and trust, and preserve the password. The moderator role has scoped review access. Session revocation, suspension and final Super Admin guards remain enforced.

## Mail and provider readiness

Verification and recovery links carry random 32-byte values. D1 retains only a digest, purpose and expiry. A new issuance replaces its sibling after a 60-second cooldown. Conditional updates and triggers consume the token in the same database transaction. Password changes and resets invalidate all sessions and outstanding tokens, then attempt a notification. Delivery runs via waitUntil. On link delivery failure the failed token is revoked and mail_failed recorded. No durable retry queue is provisioned.

Local verification uses the authenticated loopback inbox and links. Production uses [Google Apps Script](PRODUCTION.md) over a timestamped HMAC-SHA256 envelope with single-use request IDs. A six-digit email code is stored as an email-bound keyed digest, expires in ten minutes and requires the registration password. Six attempts per email per ten minutes are allowed. Resends replace the prior code after a minute. Atomic verification consumes the token. Recovery uses a single-use 15-minute link, preserves staff MFA, invalidates sessions and sends a password-change notice. Never reuse a mail key for TOTP or rate limits.

Google sign-in remains disabled. No approved credentials were present. Future setup requires GOOGLE_CLIENT_ID, secret GOOGLE_CLIENT_SECRET, external identity uniqueness on issuer and subject, and exact callbacks http://localhost:8787/api/v1/auth/google/callback and https://APPROVED_HOST/api/v1/auth/google/callback. Store single-use state, nonce and PKCE S256 verifier server-side with expiry. Verify authorization response, issuer, signature, audience, expiry and nonce via a maintained [OpenID Connect implementation](https://developers.google.com/identity/openid-connect/openid-connect). Require reauthentication before linking. Never merge by email alone. Reuse the same account-status, MFA and session-issuance boundaries.

## Privacy and remaining gates

A password-confirmed export returns own profile, role, preference and security event history. A deletion request immediately disables a non-staff account, invalidates sessions and credentials for access, and enters the manual erasure queue. Transfer staff duties first. Operators must review holds, erase eligible records and confirm completion. The 30-day target, 180-day audit policy, backup tombstones and external notifications remain proposed operational work. No automatic deletion guarantee. Configure and test retention and recovery before real data. Event logs record security outcomes and minimal actor IDs. The cleanup handler removes bounded batches of expired sessions, tokens and rate counters when scheduled. No schedule has been activated.

References checked 2026-12-23 include OWASP [session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html), [recovery](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) and [SimpleWebAuthn](https://simplewebauthn.dev/docs/packages/server).

## Local investigation of a transient 401

The Canopy screenshot run recorded one more 401 outside the official content group. It reached the password reset confirmation and failed the accumulated console assertion. The account run without the optional screenshot tour passed with route-group diagnostics enabled. This leaves the cause unresolved. The browser test now reports only the method and an allowlisted route group for a 401 and retains its failure assertion.

The original account browser regression completed the password reset, then failed its console assertion with a single 401. That assertion collects errors over the whole run. It does not place the failure at reset. A repeat with response status and route-group instrumentation passed without the error.

In Chrome against a disposable Worker database, a newly registered and verified learner loaded the dashboard and reloaded it three times successfully. The client obtains the session before requesting learning data. To isolate timing, the test held an authenticated learning request before Worker dispatch, logged the learner out through the profile menu, and then delivered the old request. The Worker returned 401 on the learning route. There were zero session rows in that isolated database and a reload showed the guest login screen. This is a reproducible stale-request case and a possible explanation for the earlier event. Its cause remains unconfirmed without the original route and timing.

The exercise was shorter than either idle or absolute expiry. Normal and remembered sessions still check the active account, epoch, expiry and last activity on the server. No credentials, headers or request bodies belong in diagnostics. Preserve the 401 assertion and MFA requirements.
