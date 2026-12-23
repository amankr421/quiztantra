# Free-plan feasibility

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
