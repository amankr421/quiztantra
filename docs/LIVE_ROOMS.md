# Live exam rooms · local pilot

Use [local setup](LOCAL_DEVELOPMENT.md). Run `npm run dev` from the repository root and keep the server running. Use different Chrome profiles or a private window on the same machine. A QR containing localhost points at the scanning device itself. There is no external service or public link in this phase.

## Host

1. Sign in with the account that owns a quiz. Open [My quizzes](http://localhost:8787/create). Publish the desired revision and check the live version. Choose **Host live exam**. An unpublished draft cannot start a room.
2. Choose participant pacing to allow individual navigation under the published rules. Choose host pacing for one shared shuffled question order. In this mode only the host or the item deadline advances the room. Option order can still vary by seat.
3. Pick 1–25 seats. Late admission is off by default. An optional room password needs at least eight characters. Guest practice is opt-in on unlisted quizzes only. Open lobby creates a separate sitting. It consumes no solo attempt. Each identity can hold one seat per room.
4. Share the code, Copy invitation or use the QR. Communicate the optional password separately. Private participants must be signed in with an ID on the published invitation list. A room code grants scoped entry to an unlisted room without revealing the original unlisted quiz secret. Reviewed public rooms also require sign-in.
5. Check names and connection states. Lock the room to stop admission. Reconnecting seats can still return. Start exam requires at least one participant. Cancel lobby closes an unused room. Lobby admission expires after one hour or earlier at the publication cutoff.
6. Send announcements, sort participants and select a name to inspect progress. The host sees counts and submission status. A participant's answer choices remain private. The most recent announcement replaces the previous one. Removal requires a reason, seals saved work, and prevents re-entry with that identity. Removed seats still count against the reservation cap.
7. Pause freezes active timers and prevents edits and new admissions. Resume restores the remaining budgets. An unattended pause ends the room after five minutes. Publication closing time still applies. Leaving the host tab does not pause the clock. End exam submits all saved work immediately.
8. Wait for the report to sync. View individual marks, pass count, mean percentage and time taken. Download CSV for the full room. Manual feedback requires Release results. For other feedback policies, live scores and explanations become available only after closure and confirmed sync. This prevents participants who submit early from seeing the key while peers are still working.

## Participant

Open [Join Test](http://localhost:8787/join) and enter the six-digit code, including leading zeros. An invitation fills the code and removes it from the address bar. Use the invited account for private exams. On guest-enabled practice rooms, enter a display name while signed out. Guest identity uses a browser cookie, expires after 48 hours and does not grant account access. Guest names are self-reported and are unsuitable for strict identity checks.

Read the lobby instructions and wait for the synchronized start. Late entrants receive the same deadline and join the current item in host-paced mode. An expired item cannot be edited. A saved response counts even if flagged. Submitted work cannot be reopened for editing. The [solo grading rules](EXAMINATIONS.md) apply. Live results and hosted reports appear in [Live rooms](http://localhost:8787/rooms) for signed-in users. Guests should retain their room page URL and use the same browser.

## Recovery drill

- Wait for Saved. Refresh or disconnect a participant. Change the host's current question or pause the room. Reconnect. The participant should converge to the server's current state without an extra seat. A different device must explicitly take over. Only use the current device after takeover.
- Keep pending edits in the tab while offline. The server accepts a retry only with the right revision and before the applicable deadline. Unsent edits can be lost on tab closure or expiry. A sleeping client does not extend any clock.
- Close and reopen the host tab through Live rooms. Verify the original start and deadline. Sort by progress, inspect an individual seat, and export after closure. Keep downloaded results private.
- Avoid replacing a release with a room in progress. A withdrawn release blocks participation. Its host can still cancel or end the sitting. The prior record remains separate from the next release.

## Local verification and limits

Run `npm run build`, `npm run integration`, `npm run test:accounts` and `npm run e2e` sequentially. The account suite includes `npm run test:live`, which uses isolated workerd and Chrome contexts on port 8793. The separate localhost:8787 run used Wrangler with disposable local storage, a loopback mailbox and real registrations. Screenshots mask invitation credentials. See [capacity evidence](LIVE_CAPACITY.md) and [protocol](REALTIME_ARCHITECTURE.md).

This local pilot enforces one active room and at most eight created rooms per rolling 24 hours across the database, including cancelled rooms. Host controls require ownership, verified sign-in and normal staff MFA. When a release uses [integrity monitoring](INTEGRITY.md), acknowledge its rules before admission. Hosts can open each participant's timeline and export summary counts. There is no deployment or remote capacity guarantee.
