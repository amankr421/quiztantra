# Verification strategy

Run `npm run test:practice` after building. [Practice test notes](PRACTICE.md) cover isolated synthetic generation, real-clock expiry, private score export and sharing.

After building, run `npm run integration` and `npm run test:ai` for the [AI Studio lifecycle](AI_STUDIO.md). Use isolated bindings, mock responses and synthetic documents. A separate local model check is required to assess real output quality.

## Phase 6 verification

Follow the [incident drill](INTEGRITY.md). Exercise the warning-only and automatic paths alongside practice regressions. Run `npm run test:integrity` sequentially with other browser suites sharing port 8793. The live integration suite also checks simultaneous duplicate delivery, forged counts, an unacknowledged guest, held release and the server alarm without an active page.

## Phase 5 verification

Follow the [room drill](LIVE_ROOMS.md) and [load procedure](LIVE_CAPACITY.md). Run `npm run integration` for concurrency, ticket and failure paths and `npm run test:live` for the Chrome workflow after building. Use disposable local storage for repeated registrations. Keep invitations masked and test traces outside Git.

## Phase 4 verification

Run the [manual drill](EXAMINATIONS.md) against a synthetic local quiz. The integration suite tests concurrent reservations, stale versions, duplicate submissions, precise scoring, result authorization, unlisted and public admission, scheduled close and alarms. After building, npm run test:exams uses isolated Chrome contexts for the owner, participant and outsider. It covers all five types, rendered math, code and image, saved order, offline recovery, tab closure, review flags, limits, creator reports and held results. It runs inside test:accounts. The full one-minute deadline check is specific to the integrated localhost:8787 run.

## Phase 3 verification

Run npm test for the schema and import fixtures and npm run integration for the identity and Studio workerd suites. Build before npm run test:accounts. This Chrome run now includes an ordinary author's question bank and editor, a separate guest preview and a TOTP-authenticated Super Admin. It uses disposable D1, fixture emails, local enrollment authorization, synthetic TOTP codes, recovery, browser trust, moderation and bulk publication. Never capture setup material. Local screenshots are in ignored .cache/phase3. Run npm run e2e separately on the same test port. Keep share secrets and captured answers out of logs, traces and commits.

## Phase 2 local tests

Follow [setup](LOCAL_DEVELOPMENT.md). The integration harness bundles the Worker and applies both migrations in temporary Miniflare D1. A loopback bridge serves compiled browser assets and forwards API traffic to workerd. The account browser script uses a Chromium virtual authenticator. Run the public Playwright suite separately on the same port. Do not capture traces with credentials. These checks complement the real Wrangler smoke test. They do not validate live delivery, physical authenticator compatibility, hosted quotas or an independent security assessment.

Phase 0 checks documentation and repository state only. The following suites are planned. Keep tests beside modules where possible and cross-boundary scenarios under tests. Use labeled synthetic fixtures with deterministic clocks and seeded order. Never use real learners or production bindings in CI.

## Gates

- From Phase 1, GitHub Actions on PRs runs clean locked install, type checking, lint, Vitest, production build and Playwright smoke. Use read-only permissions, pinned actions, no deploy secrets in untrusted PRs. Add schema and workerd integration jobs in Phase 2. Keep reports sanitized and short-lived.
- Test Chromium, Firefox and WebKit at 320, 390, 768 and 1440 CSS px, zoom and reduced motion. Check keyboard order, focus return, screen reader names, contrast and Hindi text manually. Confirm actual Android Chrome and iOS Safari suspension on devices before live release. Emulation alone is insufficient.
- Run authorization tests for anonymous, guest, learner, creator, other owner, teacher, moderator, suspended user and MFA admin across own, invited, revoked and unrelated resources. Inspect response fields at draft, running, sealed, graded and released states.
- Test migrations from empty and previous schema, duplicate keys, interrupted backfill and restore. Compare query plans and rows touched. Record provider counters separately from local timing. No production load testing.

## Critical exam oracles

|Scenario|Expected invariant|
|---|---|
|Two starts claim the final seat or attempt|One reservation wins. Retry returns its existing receipt|
|Save arrives just before, exactly at and after cutoff|Only pre-cutoff commit eligible, independent of client clock|
|Pause twice, reconnect, resume, advance|No added duration from duplicate command. Prior item rejects edits|
|Kill room after durable save before ACK|Retry yields same revision and answer|
|Alarm, manual submit and host end race|One seal, one projection per revision and one scored result|
|D1 unavailable after seal|Pending sync visible. Replay catches up without double award|
|Released score with unreleased solution|No hidden fields in responses or export|
|Phone call, keyboard resize or screen reader navigation|No automatic misconduct finding|

Start load tests at 25 simulated participants, then 100 and isolated 500 stress only within approved environment limits. Measure p50/p95/p99 ACK, join success, deadline rejection accuracy, recovery time, CPU, rows, frame volume and memory. Provisional pilot target p95 ACK under one second on documented test network, zero lost acknowledged answers and zero duplicate seals. Stop on invariant failure. Recalculate admission using measured worst-case retries.

ML gates require rights manifest, split independence, train-only transforms, baseline comparison, reproducible metrics, parity and rollback. AI gates require bounded output, schema rejection, unsafe document handling and creator review. Record command, environment, commit, observed result and omissions per release. A skipped critical test blocks that feature.
