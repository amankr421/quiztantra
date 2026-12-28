# Shared-network sign-in and registration

## Incident and diagnosis

The earlier Worker spent a shared 100 per network per 15 minutes on account, factor, admin and auth POSTs. It also spent 12 registrations per network per hour before validating the body. Studio, exams and live rooms already had separate budgets. GET session checks never spent the signup allowance. The register handler separately limited normalized addresses to four per hour. The login handler counted every attempt, including successes, against ten per address per 15 minutes.

Read-only inspection found the original localhost signup bucket saturated at 12 hits and expired. Phase 5 synthetic traffic had consumed this same allowance. The local launcher uses error-level Wrangler logging, so the exact historical request ID and timestamp were unavailable. In an isolated copy of the old Worker, twelve invalid registration bodies spent all twelve slots. Setting the remaining test window to 169 seconds reproduced one Chrome POST, the signup scope warning, HTTP 429, Retry-After 169 and the reported message for a fresh address. The evidence supports network exhaustion. The original response alone cannot distinguish which bucket fired.

## Current fixed windows

Each network row below is a separate budget per operation using the Worker connection IP. Email keys use trimmed, lowercase addresses. D1 stores keyed digests, counts and expiry. Only MODE=local with the configured HTTP localhost origin on 8787 or 8793 uses local thresholds. The request origin must also match. There is no unlimited path.

|Scope|Production|Local|
|---|---|---|
|Registration request burst per network|180/min|720/min|
|Validated registration per network|600/hour|2,400/hour|
|Registration per email|4/hour|8/15 min|
|Login requests per network|600/min|2,400/min|
|Failed login per normalized email|5/min and 10/15 min|10/min and 15/15 min|
|Failed login per network|120/min|480/min|
|Verify per network|300/min|1,200/min|
|Resend, request reset, finish reset and logout, each per network|180/min|720/min|
|Resend and request reset, each per email|4/hour|4/hour|
|Verification and reset, each per valid token|6/15 min|6/15 min|
|Settings, staff administration and passkey actions, each family per signed-in account|100/15 min|100/15 min|
|Password reconfirmation per account|8/15 min|8/15 min|
|Staff POST burst per network|180/min|720/min|
|Staff setup per account|10/10 min|10/10 min|
|Enrollment finish and login factor, separate per account|10/5 min|10/5 min|
|Staff recovery per account|6/10 min|6/10 min|
|Official review per operator|60/min|60/min|

Invalid bodies spend only the operation's request burst. Registration also checks the email before spending the hourly network budget. A repeated valid registration can count without creating a duplicate account. Existing expired network and signup buckets are ignored and eligible for routine cleanup. No counters or accounts need manual deletion.

Sign-in reserves three failure slots before comparing credentials. Each reservation uses an atomic bounded increment. Requests denied by a later limit refund earlier reservations. A successful password comparison also refunds the reservations, including for unverified accounts. A wrong password retains them. An expired reservation cannot decrement a later window. This bounds simultaneous guesses, though concurrent checks can briefly occupy slots and an interrupted Worker can leave a reservation until expiry. The short window slows bursts. Sustained failures reach the longer window. Recovery remains independently accessible. Correct credentials may need to wait during an active failure cooldown.

[Studio](SECURITY_AND_PRIVACY.md), [solo attempts and live rooms](API_DESIGN.md) retain their own counters. Session reads have no authentication write budget. Focus revalidates stale session data after 30 seconds. Concurrent explicit refreshes share one request. The server still checks every protected request.

## Browser behavior and operations

Use HTTP 429 and Retry-After in seconds. X-Retry-Scope is email only for address-specific cooldowns. The form lets a different address proceed, retains the entered fields, and re-enables the action at expiry without posting automatically. HTTP 429 does not indicate whether an account exists. Use the verification resend or password recovery page as appropriate. Do not log submitted credentials, addresses, cookies, fragments or raw bucket identifiers.

Run `npm run build`, `npm run integration`, `npm run test:accounts`, `npm run test:shared` and `npm run e2e` sequentially. The shared test uses a temporary regular Chrome profile and private contexts with an isolated Worker on port 8793. It registers thirteen synthetic identities, double-submits forms, runs a live exam before the final registration, exercises recovery and checks a real HTTP 429 with an accelerated fixture expiry. Integration tests exercise progressive windows, duplicate registration limits and concurrent production-mode login checks in a local runtime.

Limits are starting values for shared networks. They are independent of email delivery quotas and hosted CPU capacity. Measure NAT traffic, abuse rates and D1 writes before deployment. A sufficiently busy or abusive network can still exhaust a single operation's shared allowance.
