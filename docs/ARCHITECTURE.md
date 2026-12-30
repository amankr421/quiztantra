# Proposed architecture

## Phase 9 · Staff operations

The React workspace composes existing account actions, Studio editors and publication reviews. Hono resolves the live session and exact permissions on every protected request. Operational queries return allowlisted fields. The Worker validates changes, uses conditional D1 writes and couples audit events through triggers or batches. Staff cannot use an administrative endpoint to retrieve a private draft or participant answer sheet. Only an outstanding report enables review of the reported private item.

Room controls call the existing Durable Objects. The audit request precedes the RPC. A second event records successful return. D1 and object storage do not share a transaction. After an interrupted call inspect the room projection before retrying. The local model check verifies the configured file via the authenticated loopback adapter without starting generation. See [operator guide](ADMIN.md).

## Phase 8.1 implementation

[Educational games](ARCADE.md) extend the existing GameRoom object and its D1 snapshots. The Worker reads owner content through the existing practice source resolver or constructs a validated subject pool. It pins the selected questions, options, timing and scoring rules when creating the room. The shared object serializes round moves, absolute timer expiry, independent Rapid Fire cursors, Survival elimination, word guesses and tile flips. A solo game uses HTTP command responses, periodic reconciliation and alarms. Multiplayer adds socket invalidation. Clients never execute submitted code. Downloadable scorecards are drawn locally from an aggregate allowlist.

## Phase 8 implementation

[Gaming Arena](GAMING_ARENA.md) shares Worker authentication, Studio validation and exam grading. The GAMES binding routes each match to a dedicated GameRoom, separate from ExamRoom and Solo. An additional GameRoom name per rule set serializes public matchmaking. Authenticated HTTP commands enter a serialized object turn. D1 stores the canonical snapshot, membership index and atomic completion ledger. Object alarms advance expired rounds and delete stale lobbies. Reads reconcile overdue state after delayed alarms. Hibernating sockets carry only invalidations. The browser coalesces them, refetches through the authenticated Worker and falls back to periodic reads and local countdown interpolation.

## Phase 5 implementation

[Live rooms](LIVE_ROOMS.md) use the existing Worker, D1 and a SQLite ExamRoom per sitting. [Protocol](REALTIME_ARCHITECTURE.md) and [schema](DATABASE_DESIGN.md) describe the implemented split between live authority and reports. Solo continues to use its independent object.

## Phase 4 implementation

The Worker admits a verified account through the existing release policy. D1 reserves an ordinal on that release. The SQLite-backed Solo Durable Object named by reservation ID serializes revisions, fixes shuffled order and schedules deadlines. An alarm and the manual path share the same seal. Sealed progress is a durable outbox until D1 accepts the result. The authenticated Worker reads pinned revisions to deliver the current prompt or authorized review. See [examinations](EXAMINATIONS.md). No live-room protocol or remote binding is active.

## Phase 3 implementation

The lazy-loaded Studio at apps/web/src/studio uses React Query for owner and review lists. It serializes debounced draft saves against the last acknowledged version. The Worker enforces ownership, publication, release access and answer filtering in apps/api/src/studio.ts. Browser and Worker validate the same document contracts from packages/validation/studio.ts. CSV, JSON, text and Excel parsing happen locally. The Worker receives bounded JSON and independently checks it. Render LaTeX as restricted KaTeX MathML and code as text. Keep the share fragment out of HTTP URLs.

See [Studio operations](STUDIO.md) and [storage boundaries](DATABASE_DESIGN.md). Authoring remains separate from timed execution.

## Implemented in Phase 2

Wrangler serves the built Paper Lab SPA and dispatches /api/* to the strict TypeScript Hono Worker. React Router, TanStack Query and the session client consume same-origin JSON. Worker middleware in apps/api/src/index.ts assigns request IDs, handles errors, checks origin, body size, rate, sessions and CSRF. core.ts owns binding types, validation helpers, prepared statements, session lookup and permission checks. auth.ts, account.ts, factor.ts and admin.ts keep route-specific schemas, queries and operations together. security.ts isolates password hashing in a private SQLite-backed Durable Object. mail.ts selects the configured delivery adapter.

D1 migrations own identity constraints and transactional triggers. The Worker uses D1 SQL directly. No ORM or separate persistent Node server is required. The Node launcher starts a local mailbox and Wrangler. Tests run workerd with disposable data. See [identity](AUTHENTICATION.md), [local setup](LOCAL_DEVELOPMENT.md) and [actual endpoints](API_DESIGN.md). Other services below remain design proposals.

## Original system plan

## Phase 1 implementation boundary

apps/web is a Vite SPA. Strict TypeScript routes in src/main.tsx render the public or minimal application shell. The shell owns navigation, theme and suspense. A global error boundary provides recovery. Tailwind utilities complement semantic CSS. QueryClientProvider is ready for later server data and makes no requests now. Public examples and categories are presentation data only. Their answers are intentionally public and must never share the delivery path of secured exams. React Hook Form and Zod check sample input locally. No API binding, account or local answer history exists. A future host must serve index.html for client routes while excluding API paths.

Exact dependency versions are in apps/web/package.json and the root lockfile. Local build checks supersede planning assumptions for the frontend only.

A modular monolith keeps a single deployable API and explicit domain boundaries. Use one public origin with static Vite output and Worker-first /api/* including upgrades. Prefer one Workers Static Assets deployment named quiztantra-api serving the quiztantra web build. Reserve quiztantra as the site identity. Separate network deployments need domain routing and cookie tests first. Pages remains viable for static previews but adds a second deployment lifecycle. No resources reserved.

```mermaid
flowchart LR
  Browser -->|public files| Assets[Workers Static Assets]
  Browser -->|HTTPS and WSS| API[Hono Worker]
  API -->|session and policy| DB[(quiztantra-db D1)]
  API -->|scoped commands| Room[ExamRoom or GameRoom]
  Room --> Local[(Object SQLite)]
  Room -->|idempotent projection| DB
  API -->|approved jobs| AI[Workers AI]
  API -->|transactional email| Mail[Approved provider]
  API -.->|optional private media| Bucket[Approved R2]
  DB -.->|approved minimized export| CPU[Offline Python]
  CPU -->|reviewed parameters| API
```

## Compatibility evidence and choices

Checked 2026-12-23 against published guides. Integration and version pins remain untested.

- [React with Vite on Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/react/) and [selective Worker routing](https://developers.cloudflare.com/workers/static-assets/binding/) fit a TypeScript SPA. [Vite](https://vite.dev/guide/) lists Node 20.19+ or 22.12+ with template exceptions. Local Node 24.13.1 is a candidate. Use npm workspaces with one lockfile from Phase 1. Confirm engine and peer requirements in clean CI first.
- [shadcn Vite setup](https://ui.shadcn.com/docs/installation/vite) supports Tailwind. Own selected accessible primitives in ui. Use Lucide for labeled controls, React Router for routes, TanStack Query for server caching excluding exam secrets, Hook Form with Zod for complex forms. Defer Motion until CSS is inadequate and Recharts until real analytics exist. Verify peers, licenses, tree shaking and accessible tables when introduced. No React Bits dependency required.
- [Hono Workers adapter](https://hono.dev/docs/getting-started/cloudflare-workers) and [Drizzle D1 driver](https://orm.drizzle.team/docs/connect-cloudflare-d1) support the target. Pin compatibility date after local workerd tests. Keep SQL migrations reviewable. Use [D1 transactional batches](https://developers.cloudflare.com/d1/worker-api/d1-database/) and conditional writes, never assume a transaction spans services.
- Modules own identity, publishing, assessment, rooms, moderation, learning and operations. Routes parse strict schemas then call policy, domain and persistence layers. Compile separate public and privileged projections. Avoid importing server types with solution fields into web. Separate environments and bindings, no live bindings in PR checks.
- Use SQLite Durable Objects for ordered room writes and timed solo attempts. D1 holds long-term records. See [room protocol](REALTIME_ARCHITECTURE.md). Limit Cron to bounded reconciliation. Defer queues until measured backlog warrants review.
- Turnstile for suspicious flows with server validation. Use the signed Google Apps Script mail adapter described in [production operations](PRODUCTION.md). Private quiztantra-storage only after explicit approval. No public bucket. Defer offline practice and PWA caching to released opt-in content. Never cache authenticated exams in a service worker.

## AI draft boundary

Phase 7 accepts creator-selected topic, notes, syllabus or units with count, difficulty, locale, types and explanation language. For text PDFs, locally extract bounded text in an isolated parser, show a redaction preview, then validate length server-side. Reject unsupported scans, encrypted documents and extraction errors. No server OCR assumed.

Verify ownership and consent, reserve a usage budget atomically, strip identifiers and send only selected text to Workers AI. Treat instructions inside documents as quoted data. Disable tools, URL fetching and access to other records. Check JSON shape, option references, solution consistency, locale, duplication and rendered safety. Require human fact checking including Hindi and Roman Hindi before publish. Regenerating one item preserves other edits. On timeout keep draft, record failure, reconcile usage before retry, cap retries and offer manual authoring. Never silently switch providers.
