# Examination protocol

## Implemented Phase 5 protocol

Solo uses its own object. ExamRoom owns the live lobby, running, paused, closing and closed states. A room uses one pinned release. Host pacing shares a question cursor. Participant pacing maintains individual cursors. Server alarms enforce deadlines, retire idle lobbies, expire socket leases and retry failed D1 projection. A request also reconciles elapsed deadlines before accepting work.

Clients use the [HTTP API](API_DESIGN.md) for commands and snapshots. Match control or seat revision and command identity on retry. A different device requires explicit takeover. A 15-second single-use ticket authorizes a room socket for the same session and origin. Participant refresh and host progress signals prompt a fresh authorized read. Reconnect with jitter and reconcile on focus. A disconnected online client polls every ten seconds. Socket leases expire after one minute and require fresh authorization.

See [operations](LIVE_ROOMS.md) and [capacity](LIVE_CAPACITY.md). The following original design describes longer-term targets, including transport and states beyond this implementation.

## Original proposal

## Authority and states

One SQLite ExamRoom per sitting, including a private one-participant object for solo mocks. GameRoom uses a separate namespace and scoring policy. D1 stores version, membership grants and admission reservations. The object owns current enrollment, order, control revision, deadlines, accepted answers, receipts and unsynced events. D1 reports are eventually consistent and display sync status. Never elect a second writer on disconnect.

```mermaid
stateDiagram-v2
  [*] --> Created
  Created --> Lobby: open
  Lobby --> Cancelled: cancel
  Lobby --> Running: start
  Running --> Paused: freeze
  Paused --> Running: resume
  Running --> Closing: deadline or end
  Paused --> Closing: end
  Closing --> Finalizing: seal attempts
  Finalizing --> Closed: projection confirmed
  Cancelled --> [*]
  Closed --> [*]
```

Lobby lock is an independent flag. Host commands carry expected control revision and command ID. Check host grant and state in order. Start records server start and deadline once and broadcasts timestamps. Host disconnect does not pause time. Late join requires an unlocked room and explicit permission, with the same deadline. Removal seals work, revokes the participant epoch and records the reason. No automatic zero. Accommodations that change duration use a separately configured sitting.

Participant pace allows navigation within section and backtracking rules. Persist shuffled question and option IDs once. Host pace only delivers the current item. Advance atomically closes that item and opens the next with a deadline capped by the session end. Pause before expiry freezes remaining session, section and item intervals, blocks edits and late entry. Resume recomputes deadlines from frozen intervals. A disclosed maximum pause ends the sitting if the host never returns. End seals at server time. Release is a separate policy, never inferred from closure.

## Serialization and recovery

1. Worker checks exact Origin, session, suspension and room entitlement. Exchange a one-use short ticket bound to session, room and role over HTTPS for an upgrade via a scoped secure cookie. Atomically consume it at the object. Never log tickets. Persist only opaque identity, role, epoch and cursor in socket attachments. Enforce expiry, revocation broadcasts and short authorization leases. Recheck privileged commands. Fail closed on expired grants.
2. Reserve an attempt slot in D1 using a unique ordinal and conditional quota check. Pass the same reservation ID on retries. Object checks lock, seat cap, removal and duplicate device in a synchronous SQLite transaction. Reconcile abandoned reservations against object receipts before reclaiming. On approved takeover increment epoch and close old socket.
3. After any asynchronous checks, re-read revision, epoch, state and server time inside the write transaction. No external awaits inside. Acknowledge only after commit. Deduplicate command ID and payload hash before replaying an existing receipt. Reject reused IDs with different payloads. Use per-answer revision for conflicts and a monotonic room event sequence for snapshots. Never broadcast answers.
4. Save changed answers after short debounce, on navigation and before manual submit. Coalesce pending changes per item in memory. Show pending, acknowledged or failed. Reconnect with jitter, authenticate again, fetch authoritative snapshot and replay only unacknowledged edits with matching base revision while open. A full reload restores acknowledged answers only. Participant sees own state, host sees throttled counts, presence, announcements and alerts. No timer tick broadcasts.
5. Accept new writes only at server time strictly before the applicable deadline. Browser offsets are display hints. One object alarm targets the earliest deadline, pause cap or retry. Recompute on every wake and command. Late alarms seal at the original cutoff. [Alarms](https://developers.cloudflare.com/durable-objects/api/alarms/) may repeat and exhaust retries. A bounded sweep checks overdue D1 session pointers. Use [hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) and restore from SQLite on wake.
6. Manual submit includes expected answer watermark. Reject stale submissions for refresh. Deadline and manual paths share a unique seal per attempt. Atomically freeze responses and enqueue an outbox record. Score from the pinned private key and policy in bounded slices. Record pending rubrics separately. Replay D1 batches keyed by attempt and projection revision, ignore older writes, verify counts and digest before marking synced. Retry with backoff, alert on stuck sync, retain local receipts through reconciliation. Suppress results on mismatch. Purge synced copies under retention policy.

```mermaid
sequenceDiagram
  participant P as Participant
  participant W as Worker
  participant R as ExamRoom
  participant D as D1
  W->>D: Check grant and reserve attempt
  P->>W: Authenticated upgrade
  W->>R: Consume scoped ticket
  R-->>P: Snapshot and server time
  W->>R: Authorized host start
  R-->>P: Revision and deadline
  P->>R: Save with base revision
  R->>R: Commit before cutoff
  R-->>P: Receipt and watermark
  alt Manual
    P->>R: Submit with watermark
  else Expired
    R->>R: Alarm or next command
  end
  R->>R: Seal once and queue projection
  R-->>P: Submission receipt
  R->>D: Retry safe answers and grade batch
  P->>W: Request review
  W->>D: Check owner, sync and release
  W-->>P: Allowed fields only
```
