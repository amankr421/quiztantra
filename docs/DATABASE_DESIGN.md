# D1 logical design

## Migration 0013_staff_auth.sql

The staff_invites and staff_setup tables bind authorization and enrollment to the account's credential epoch. staff_factors stores authenticated ciphertext, the highest accepted TOTP step and one-way recovery digests. trusted_browsers stores revocable expiring digests. sessions.strong_at separates fresh TOTP from returning browser sessions. Replace the two legacy promotion triggers, expire old staff sessions and preserve passkey records. No enrolled staff existed in this local database.

official_bank.published starts at zero. official_tests maps managed exam snapshots to their source questions. Publication uses existing work revision and release machinery with hidden component rows. Source withdrawal recalls the associated live release without mutating past attempts. Approval and publication transactions record the selected versions in audit.

Migration 0012 adds the moderator grant and factor guard, operations and settings permissions, taxonomy descriptions and order, review and audit reasons, and indexed operational views over existing tables. The singleton platform row and notices use conditional versions. official_bank uses a unique normalized fingerprint independent of personal works. Edits clear approval. flags stores player reports. triage adds versioned case decisions to flags and existing reports. exclusions references the original activity key. There is no XP or result rewrite. Role rank is not an authorization comparator. Use explicit grants. See [preservation counts](ADMIN.md).

Migration 0011 adds owner-versioned blueprints, game_reviews keyed by version, optional gamer names and avatars, and records keyed by owner and game. Game scores and credits share the existing completion transaction. Official and custom bests use distinct partitions. Earlier battle results seed personal records without changing activity or awarding XP. No exam, identity or AI tables change. Existing empty and waiting lobbies still expire under the original room policy.

Migration 0010 adds games with an indexed lobby directory and pinned match JSON, game_members for active resume, players for unique public aliases, activity for results and XP keyed by owner and event, and practice_credit with unique owner and question fingerprint. Completion batches update snapshots and insert credit together. The room keeps private invitation material only while waiting. Completed snapshots remain for member review. No changes to existing rows or automatic historical awards. The GAMES Durable Object binding uses SQLite migration v4.

Migration 0009 adds practice for owner snapshots, progress, timestamps, summaries and unique share digests, plus ai_seen for per-owner generated prompt fingerprints with cascading draft deletion. Existing hosted releases, attempts, live seats, drafts and accounts are untouched.

Migration 0008 adds ai_drafts (owner, JSON settings and items, version, goal, status, lease, operation token and last quiz) and ai_usage (request UUID, UTC day, owner and outcome). A partial unique index serializes active reservations by account. Conditional D1 batches guard quota reservation and Studio transfers. Existing works and revision triggers store private content. [History policy](AI_STUDIO.md).

## Phase 6 observations

Migration 0007 adds integrity_reviews with one attempt or live seat reference, a fixed category, request time and optional decision and resolution time. Review changes leave scoring receipts intact. Optional integrity in revision JSON binds the examination policy. Acknowledgement and ordered observations sit in each monitored attempt's state in Solo or ExamRoom, projected at submission in attempts.responses or live_seats.responses. The parent record supplies the student or guest seat and room reference. Question position indexes the immutable attempt order. Older records need no backfill. See [retention proposal](INTEGRITY.md).

## Phase 5 local schema

Additive migration 0006 creates live_rooms and live_seats. A partial unique index admits one open sitting across the pilot. Each room references a host and pinned release. Each seat identifies exactly one account or scoped guest with uniqueness per room. The SQLite ExamRoom binding (Wrangler v3) owns mutable progress. D1 stores admission status, saved responses, summaries and fingerprints for reconciliation. Failed projection holds release and retries. Existing solo records remain independent. See [recovery](LIVE_ROOMS.md).

## Phase 4 attempt records

[Migration 0005](../database/migrations/0005_exams.sql) adds attempts and three indexes without modifying existing records. Each row references a release and a student. An INSERT with a conditional count enforces the next ordinal, a unique triple prevents duplicate reservations and a partial unique index allows one unfinished row per student and release. Timestamps are UTC milliseconds. Release schedules remain UTC seconds. The immutable quiz revision supplies the policy and ordered question references.

Wrangler migration v2 adds the SQLite Solo namespace. Its per-attempt storage transaction writes progress and alarm together. The object seals the revision before projecting summary and responses into D1 with a conditional update. Replays must match the stored receipt. Failed projections schedule another alarm. Manual release sets a timestamp once. Keep both local stores intact when restarting.

## Phase 3 content schema

Apply [0003_studio.sql](../database/migrations/0003_studio.sql) and [0004_library.sql](../database/migrations/0004_library.sql) in order with npm run db:migrate. Both extend the identity schema. Do not reset D1. Migration 3 grants content.review to admin and super_admin, seeds 22 categories and 6 descendants and installs the history and moderation triggers. Migration 4 adds official designations, their audit trigger, a release index and personal bookmarks. Neither seeds questions or changes user credentials.

```mermaid
erDiagram
  users ||--o{ works : owns
  taxonomy o|--o{ taxonomy : parent
  taxonomy ||--o{ works : classifies
  works ||--|{ revisions : snapshots
  revisions ||--o{ releases : publishes
  releases ||--o{ reports : receives
  users ||--o{ reports : submits
  users ||--o{ saved_releases : saves
  releases ||--o{ saved_releases : referenced
  users ||--o{ audit : moderates
```

- works stores the current question or quiz as validated JSON with an owner, version, timestamp and archive/deletion flags. A partial unique index covers active and archived owner fingerprints. Saving uses a version compare-and-swap. Triggers insert a new revisions row in the same transaction. Application routes never update historical documents.
- Taxonomy has four levels. Documents hold a stable numeric leaf or ancestor ID. The Worker validates JSON references, including all ordered quiz items (question UUID, immutable revision and assigned marks). A single join over json_each resolves the author-owned question snapshots. These JSON edges are application-validated, not SQL foreign keys. Release to revision uses a composite foreign key.
- A release pins a numbered revision. A trigger withdraws the previous live or pending release on replacement and invalidates its link digest. Archive and soft deletion withdraw releases of that work. Quiz snapshots retain referenced questions even if bank entries change. Unavailable bank entries prevent a new publication. Private grants are frozen in the revision. Unlisted link digests are distinct from account tokens.
- Reports address a release and zero-based question position. Review updates and report resolutions append audit records. A personal bookmark points to a release and grants no access. The public catalog always rechecks visibility and availability.
- A future live sitting can reference releases.id and bind a separate unique expiring join-code digest to the sitting. There is no live join-code endpoint or attempt implementation in this phase.

## Local identity schema

Apply [0001_identity.sql](../database/migrations/0001_identity.sql) then [0002_admin_grants.sql](../database/migrations/0002_admin_grants.sql) with npm run db:migrate. These migrations are authoritative. Only permission definitions and role mappings are seeded.

```mermaid
erDiagram
  users ||--|| profiles : owns
  users ||--|| preferences : chooses
  users ||--|| credentials : authenticates
  users ||--|| user_roles : holds
  roles ||--o{ user_roles : assigns
  roles ||--o{ role_permissions : grants
  permissions ||--o{ role_permissions : defines
  users ||--o| passkeys : enrolls
  users ||--o{ sessions : opens
  users ||--o{ tokens : requests
  users ||--o| deletion_requests : files
  users o|--o{ security_events : generates
  users o|--o{ audit : actor
  users o|--o{ audit : target
```

The normalized email is unique. Account UUIDs link separate profile, preference, credential and effective role records. Creation runs as a D1 batch. Session digests, expiry and account epochs bound access. Token purpose separates verification and reset. Indexes support expiry cleanup, membership, session lists, status and user history. Times use Unix seconds. Independent limits rows use opaque bucket keys and fixed windows.

Triggers consume verification links, invalidate sessions and apply audited actions atomically. Changes to admin-wide permissions revoke affected sessions. The last active Super Administrator cannot be suspended or demoted via these operations. Account deletion requests disable access. Security and audit references are nullable on physical deletion. Review retention before enabling erasure automation.

## Original logical model and future domains

Proposed schema, no migrations applied. Each singular table has an opaque text id primary key unless K(...) replaces it. A column named after a table references its primary key, owner/actor/learner/evaluator reference user, parent references the same table. ? means nullable. U is unique, I an additional index. Index child FKs used for lookup or deletion unless a leading key already covers them. Verify with query plans and write counters. Use UTC epoch milliseconds, integer scaled marks, explicit status checks and revision counters.

## Identity and content

```text
user(emailNormalized U, passwordHash?, status, sessionEpoch, verifiedAt?)
profile(user U, displayName, locale, preferences)
identity(user, provider, providerSubject, U(provider,providerSubject))
factor(user, credentialId U, publicKey, revokedAt?)
session(user, tokenDigest U, epoch, expiresAt, revokedAt?, I(user,expiresAt))
token(user, purpose, digest U, expiresAt, usedAt?, I(expiresAt))
role(name U)
permission(code U)
userRole(user, role, K(user,role))
rolePermission(role, permission, K(role,permission))
category(slug U, label, active)
subject(slug U, label)
topic(subject, slug, U(subject,slug))
tag(slug U)
bank(owner, name)
question(bank, status)
revision(question, number, kind, stem, difficulty, locale, fingerprint, U(question,number), I(fingerprint))
option(revision, position, body, U(revision,position))
solution(revision U, typedKey, rubric?, explanation)
revisionTopic(revision, topic, K(revision,topic))
revisionTag(revision, tag, K(revision,tag))
quiz(owner, visibility, status, slug U, I(owner,status))
quizCategory(quiz, category, K(quiz,category))
version(quiz, number, title, state, publishedAt?, U(quiz,number))
section(version, position, duration?, U(version,position))
item(section, revision, position, positiveUnits, penaltyUnits, U(section,position))
quizGrant(quiz, user, capability, K(quiz,user,capability))
invite(quiz, sitting?, digest U, expiresAt, revokedAt?, useLimit, passwordHash?)
```

Version starts as mutable draft. Publishing freezes its sections, items, referenced revisions, options and private solutions. Enforce with write guards and migration-tested triggers. A new edit appends a revision. Typed keys reference only option IDs of that revision, validated at publish. Store multi-select keys in a junction if queried by option. Keep solution inaccessible to catalog and delivery repositories.

## Assessment and reporting

```text
policy(version, duration, pace, shuffle, backtrack, lateJoin, seatCap, attemptCap, releaseRule, integrityRule)
sitting(policy, owner, state, deadline?, projectionSeq, I(state,deadline))
activeCode(sitting U, codeDigest U, expiresAt)
participant(sitting, user?, guestDigest?, epoch, status, U(sitting,user), U(sitting,guestDigest))
attempt(participant, ordinal, reservationKey U, state, sealedAt?, U(participant,ordinal))
delivery(attempt, item, position, optionOrder, K(attempt,item), U(attempt,position))
answer(attempt, item, response, flagged, revisionNo, savedAt, K(attempt,item))
integrityEvent(attempt, seq, kind, observedAt?, receivedAt, U(attempt,seq))
grade(attempt, item, evaluator, units, number, U(attempt,item,number))
result(attempt U, gradeVersion, units, state, releasedAt?)
receipt(attempt, operationKey, digest, outcome, U(attempt,operationKey))
projection(sitting, seq, digest, K(sitting,seq))
```

Require exactly one participant identity. Composite FK from answer and grade to delivery. Validate item belongs to the pinned version. Freeze policy on first reservation. Scope attempt caps to sitting and stable identity, disallow guests for strict caps. Active codes expire and are removed before reuse. Keep room SQLite tables for current participant epochs, timing, delivery, answers, command receipts, event sequence and outbox. Unique outbox sequence per room. See [sync protocol](REALTIME_ARCHITECTURE.md).

## Learning and operations

```text
classroom(owner, name)
membership(classroom, user, roleName, K(classroom,user))
assignment(classroom, sitting, opensAt, dueAt, U(classroom,sitting))
bookmark(user, quiz?, revision?, U(user,quiz), U(user,revision))
interaction(learner, attempt, item, correct, elapsedMs, at, U(attempt,item), I(learner,at))
recommendation(learner, version, model?, reason, expiresAt, I(learner,expiresAt))
achievement(code U, ruleVersion)
award(user, achievement, earnedAt, K(user,achievement))
gameSession(owner, version, mode, state)
gameMember(gameSession, user, team?, points, K(gameSession,user))
leaderboard(sitting?, gameSession?, ruleVersion)
entry(leaderboard, user, points, verifiedAt?, K(leaderboard,user), I(leaderboard,points))
notification(user, kind, readAt?, createdAt, I(user,createdAt))
report(actor, revision?, quiz?, reason, status, I(status,createdAt), createdAt)
audit(actor?, action, targetRef, reason, at, I(actor,at))
setting(key U, typedValue, revisionNo)
aiUsage(user, requestId U, modelName, reserved, consumed?, state, day, I(day,user))
dataset(source, license, checksum U, approvedAt?)
trainingRun(dataset, codeRef, seed, splitRef, status)
model(trainingRun, task, number, artifactDigest, metricsRef, U(task,number))
activation(task U, model, previousModelId?, actor, changedAt)
```

Exactly one nullable target must be set for bookmarks, reports and leaderboards. previousModelId references model. Enforce same-task promotion and append audit in one batch. Use bounded versioned JSON only for atomic type-specific payloads and policy values. Never store secrets in settings. Audit targetRef is an opaque historical identifier independent of deleted records.

```mermaid
erDiagram
  USER ||--o{ SESSION : authenticates
  USER ||--o{ QUIZ : owns
  QUIZ ||--o{ VERSION : publishes
  VERSION ||--o{ SECTION : groups
  SECTION ||--o{ ITEM : orders
  QUESTION ||--|{ REVISION : has
  REVISION ||--o{ ITEM : supplies
  REVISION ||--o{ OPTION : lists
  REVISION ||--|| SOLUTION : protects
  VERSION ||--o{ POLICY : configures
  POLICY ||--o{ SITTING : governs
  SITTING ||--o{ PARTICIPANT : admits
  USER o|--o{ PARTICIPANT : identifies
  PARTICIPANT ||--o{ ATTEMPT : starts
  ATTEMPT ||--o{ ANSWER : records
  ATTEMPT ||--o{ INTEGRITY_EVENT : logs
  ATTEMPT ||--o| RESULT : yields
  CLASSROOM ||--o{ MEMBERSHIP : scopes
  CLASSROOM ||--o{ ASSIGNMENT : schedules
  SITTING ||--o{ ASSIGNMENT : delivers
  DATASET ||--o{ TRAINING_RUN : supports
  TRAINING_RUN ||--o{ MODEL : produces
```

## Lifecycle

All access via scoped API repositories. Self owns profile and learning rows, editors own drafts, staff require explicit roster or platform permissions. Default FK RESTRICT on published content, results and model provenance. Cascade owned disposable tokens, sessions, joins and bookmarks on permitted purge. Transfer or archive owned resources before anonymizing an account. Purge dependent assessment rows in bounded child-first batches after holds expire. Remove actor links while retaining minimal audit evidence.

Generate numbered Drizzle SQL under database/migrations. Review SQL and checksums, run on empty and previous local D1 snapshots, check foreign keys and representative reads. Expand nullable columns first, backfill by cursor, verify counts, switch readers, then contract in a later release. Test object schema upgrades on wake. Take approved recovery point and rehearse rollback using compatible code or restore plus outbox reconciliation. Never edit applied migrations.
