# Free-plan feasibility

## Phase 5 evidence

The [local measurement](LIVE_CAPACITY.md) covers a single 25-seat room with real concurrent socket upgrades. The Worker enforces the pilot boundary. Local timings do not validate hosted costs or quotas.

## Phase 4 local scope

The SOLO binding uses SQLite Durable Objects with one object per reservation. Progress writes update the attempt and alarm together. API traffic follows edits, navigation, deadline transitions and deliberate reads. The browser countdown does not poll each second. D1 stores admission, rate counters and sealed receipts. Test hosted CPU, alarm retry, storage growth, request costs and the largest media-rich review before expanding beyond the local pilot. No external resource was provisioned.

## Phase 3 local capacity

No external media or storage binding was added. Existing Workers and D1 handle content alongside identity. Quiz drafts debounce saves for 1.5 seconds. Each successful revision writes the document twice across current and history tables, plus indexes and throttle counters. An image at the 90,000-character data URL limit repeated through 100 quiz revisions contributes roughly 9 MB of historical text before other content and indexes. Small images are a local pilot constraint. Measure hosted CPU, response sizes, catalog scans, storage growth and concurrent edits before scaling. Evaluate approved object storage and deduplication before raising limits. No remote performance claim.

## Phase 2 password and abuse-control gate · 2026-12-23

Cloudflare lists [Node crypto Argon2 as unsupported](https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/). The [Workers Free limit](https://developers.cloudflare.com/workers/platform/limits/) is 10 ms CPU per invocation and 100,000 dynamic requests per day. Avoid hashing in the entry Worker. Use @noble/hashes Argon2id v19 in a private named SQLite Durable Object with 19 MiB, two passes, parallelism one and a 32-byte output. This meets the [OWASP minimum](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). A PBKDF2 fallback was unnecessary. No lower-cost fallback is enabled.

Local workerd measurements in milliseconds, elapsed rather than hosted CPU. The initial feasibility probe with a 16-byte salt took 259 then 176, 188, 186, 186, 184. The final npm run benchmark with production derivation and 32 random salt bytes encoded as hex took 131 then 88, 86, 86, 87, 88 (warm median 87). Separate integration requests took 105 for standalone registration, 242 and 246 for concurrent same-address registrations, 89–120 for successful logins and 98 for password reset. A second run with the expanded policy tests took 260 and 340 ms for standalone registrations, 354 and 620 ms for concurrent registrations, 240–329 ms for logins and 309 ms for reset. Small samples on one machine cannot establish throughput.

[Durable Objects](https://developers.cloudflare.com/durable-objects/platform/limits/) default to 30 seconds CPU per invocation. [Free SQLite objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) have 100,000 requests and 13,000 GB-s per day. One serialized object avoids concurrent memory-heavy derivations but can queue under load. At 87 ms per hash, 1,000 isolated single-hash calls would use roughly 11 GB-s at 128 MiB if duration tracked local elapsed time. This excludes other work, idle duration and extra reauthentication calls.

[D1 Free](https://developers.cloudflare.com/d1/platform/pricing/) allows five million rows read and 100,000 rows written per day with 5 GB total storage. Atomic D1 window counters avoid the [location-specific behavior of Worker rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). Each login attempts up to two counter writes before session and event writes. Indexes, triggers and rejected traffic can exhaust the write budget. Admin substring search and counts may scan many rows.

Non-Studio POST limits per network are 100 per 15 minutes and 12 registrations per hour. Per normalized email allow four registrations, four reset requests and four resends per hour each, plus ten login attempts per 15 minutes. Verification allows six attempts per token and reauthentication eight per account per 15 minutes. Shared networks and targeted lockouts require monitoring.

Before launch measure hosted Worker CPU including WebAuthn, object memory, queue delay, D1 rows, cleanup, mail delivery and abuse overhead under representative concurrency. If budgets fail, gate traffic, reassess object distribution or request infrastructure approval. Never reduce password strength to meet quota.

## Planning estimates

Official public documentation checked 2026-12-23 using workspace date. These are published allowances, not remaining account balances. No dashboard or billing changes. Recheck before staging, including competing account usage, regional availability and product changes. All proposals assume zero paid overage.

|Service and evidence|Published Free allowance and charging boundary|
|---|---|
|[Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and [limits](https://developers.cloudflare.com/workers/platform/limits/)|100,000 dynamic requests/day, 10 ms CPU per HTTP or Cron invocation, 128 MB memory, 50 subrequests, 5 Cron triggers/account. WebSocket upgrade counts, subsequent Worker frames do not. Direct static requests free, 20,000 assets/version and 25 MiB each. Avoid wildcard Worker-first routing|
|[Pages](https://developers.cloudflare.com/pages/platform/limits/) and [Functions pricing](https://developers.cloudflare.com/workers/platform/pricing/)|500 builds/month, 20,000 files, 25 MiB each. Functions draw Workers allowance. Prefer Workers assets for same-origin routing|
|[D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) and [limits](https://developers.cloudflare.com/d1/platform/limits/)|5 million rows read and 100,000 written daily. 10 databases, 500 MB each, 5 GB total. 50 queries per Worker invocation, 7 days Time Travel. Index updates add writes. Daily exhaustion can stop queries|
|[Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) and [limits](https://developers.cloudflare.com/durable-objects/platform/limits/)|SQLite only on Free. 100,000 request units/day including RPC, upgrades and alarms, 13,000 GB-s/day, 128 MB billed per active object. Incoming application messages billed 20 to 1, outbound free. 5M row reads and 100k writes daily, 5 GB total. Default 30 s CPU per invocation, soft 1,000 requests/s per object. These are separate from front Worker limits|
|[Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/)|10,000 neurons/day, then failure on Free. Paid rate $0.011/1,000 neurons. Token conversion varies by model|
|[R2 Standard](https://developers.cloudflare.com/r2/pricing/)|10 GB-month, 1M Class A and 10M Class B monthly, direct egress free. Metered beyond grant. No activation. Confirm billing prerequisites and applicable storage rate before approval|

## Planning arithmetic, not measurements

One 60-minute room, 40 objective questions, N participants. Allow 8 dynamic requests per person plus 20 host operations, 3 object calls per person plus 60 inbound frames each and 30 fixed object calls. Assume a continuously active room costs 0.125 × 3,600 = 450 GB-s excluding setup and finalization. Hibernation can reduce idle cost. Assume 200 D1 reads/person plus 200 fixed, 150 D1 writes/person plus 20 fixed for delivery, final answers, indexes and results. Budget 250 object reads and 220 writes/person plus 100 each for state, revisions, receipts and cleanup. Assume 32 KiB D1 retention/person excluding shared content and temporary object copies.

|N|Worker|Object units|D1 read / write|Object read / write|D1 MiB|
|---:|---:|---:|---:|---:|---:|
|25|220|180|5,200 / 3,770|6,350 / 5,600|0.78|
|100|820|630|20,200 / 15,020|25,100 / 22,100|3.13|
|500|4,020|3,030|100,200 / 75,020|125,100 / 110,100|15.63|

500 exceeds the object write budget even before retries. 100 is a stress target. Pilot at 25 seats, one active live room and at most eight such sessions/day pending load tests. Eight consume an estimated 44,800 object writes. Each additional continuously awake solo object costs another 450 GB-s/hour. Budget solo usage independently within the same account totals. No large public cohort guarantee.

## Admission and degradation

- Track rolling reservations alongside actual provider counters. Include deletes, index amplification, login attempts, reconnect storms, HTTP fallback, grading, other projects and daily rollover. Verify whether any allowances are shared before relying on independent headroom. At 60% defer exports and analytics. At 75% projected usage refuse new starts, leaving room for existing exams. At hard failure show unsaved status, preserve acknowledged records, open incident review and never manufacture a receipt or extend one learner silently.
- Precompute delivery safely, page by indexed keys, batch bounded projections, debounce edits, throttle host updates, avoid heartbeat writes and use hibernation. One five-minute sweep would invoke 288 times/day. Check a bounded overdue index only. Alarms and server checks govern deadlines.
- Alert at 300 MB on quiztantra-db and block discretionary imports at 375 MB. Initial import cap 1 MiB and 100 rows, text only. R2 off. If approved, pilot with 1 MiB images and 100 MiB aggregate private storage with lifecycle deletion.
- AI starts disabled. After profiling, cap at two drafts per verified creator/day, five questions per draft, 2,000 input and 1,000 output tokens per request. Reserve worst-case neurons including any retry against 7,000/day globally. Reject unknown costs or insufficient budget. Manual editing remains available.
- Benchmark auth hashing, parsing, scoring, projection and inference separately. Split bounded work or defer unsupported capabilities for approval. Never lower security or purchase capacity automatically.
