# ExamRoom pilot measurement

## Local run

Measured on 24 December 2026 in the repository's Windows environment using the local workerd runtime, SQLite Durable Objects, isolated D1 and Node. Run `node apps/api/tests/live.mjs` from the root. A verified owner published a two-question unlisted practice fixture. Twenty-five distinct guest identities joined together, established ticketed sockets, saved a response and submitted together. The script measures client wall time from dispatch to parsed acknowledgement. Each row covers 25 concurrent operations in one run. Socket timing includes ticket acquisition. Sockets remained active through the write bursts.

|Operation|p50 ms|p95 ms|Maximum ms|
|---|---:|---:|---:|
|Admission|270|272|272|
|Ticket and socket upgrade|351|354|354|
|Save|276|277|277|
|Submit|296|299|300|

All 25 joined. Seat 26 was denied. Replaying the same write preserved its revision. All 25 saved answers produced the expected one-mark score, with exactly 25 projected summaries. A synthetic D1 trigger rejected score writes. The object kept the room in closing state, held results and retried successfully after the trigger was dropped. The test waits at most 7.5 seconds after recovery for closure. Separate checks cover a stale host revision, altered command replay, ticket reuse, participant role filtering, suspension, takeover, a late participant sharing the original deadline, removal, cancellation, and two one-second host-paced items expiring without client traffic. A late answer earned zero.

## Operating boundary

Enforce 25 reserved seats including removed participants, one active sitting and eight created rooms in a rolling 24 hours across the local database. This follows the pilot budget in [feasibility](CLOUDFLARE_FEASIBILITY.md). No larger room is enabled. The p95 save time was below the provisional one-second local target. This is a small local sample, not a remote service-level guarantee. Separate Chrome contexts on localhost:8787 verified UI delivery. They did not simulate 25 full devices.

No hosted tests, paid services or 100/500-seat trials were run. Provider CPU, billable rows, hibernation duration and production memory were not measured. Before increasing the cap, measure long sessions, verified-account bursts, large media, downstream frames, memory and CPU, cold object recovery and repeated projection failure on an approved test environment. Keep retention, erasure and budget gates open.
