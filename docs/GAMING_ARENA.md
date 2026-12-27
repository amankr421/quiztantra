# Gaming Arena

See [Phase 8.1 games and creator](ARCADE.md) for the expanded catalog and rules. The instructions below cover the original battle controls and Daily Challenge.

## Local walkthrough

1. Run `npm run dev` from the root. Open [Gaming Arena](http://localhost:8787/arena) in two browsers with different verified accounts. Use a third independent profile for a group. Incognito windows can share a session with each other. Use [local development](LOCAL_DEVELOPMENT.md) for registration and mail.
2. Select **1 vs 1**, choose a topic, level, length and clock, then create a private battle. Optionally set a room password. Send the invitation or enter the code under **Join room**. Sign in first or reopen the invite after login. Share the password separately. A copied match address alone cannot admit a new private guest.
3. Everyone selects **Ready up**. Only the creator can start, remove a guest or close the lobby. The host plays too. Multiplayer capacity includes the host, with a maximum of 25. Start with two or more ready participants. An unused lobby expires after 30 minutes. Leaving a lobby frees the seat. Removing a guest blocks re-entry to that lobby.
4. After the three-second countdown, select an answer once to lock it. Answers are final. Reload or return via **Back in play** to reconnect. The clock keeps running. Missing a deadline leaves the answer blank. A round closes early when everyone answers. Live scores count closed rounds only.
5. At the end, compare rankings, personal accuracy and answer explanations. **Copy result** copies a text summary with no name, ID, invitation or answer key. **Rematch** creates a fresh private lobby under the same rules without a password. Invite the other players again.
6. For public play choose **Multiplayer** and the same settings in three browsers. **Find public match** joins an available unlocked public room or opens one. The same selection can match a duel. Matching considers category, topic, difficulty, count, seconds and capacity. Password-protected public rooms are listed for manual entry. No bots fill empty seats.
7. **Play daily** starts the shared ranked set. Return to resume it, then try **Practise again**. Check **Activity & history**, filter by Battle, Daily or Practice and open a review. Choose a leaderboard to see your rank even when it falls outside the current page.

## Scoring, learning and privacy

The server awards one point per correct response, zero otherwise. Highest scores share first place. Equal scores share rank and use alias order for display. Accuracy is correct over answered. Time sums server response delays and the entire timer for each skipped question. Leaving during play does not pause or invalidate a match. Timers finish even when all players leave. An abandoned match may show a zero-point draw and earns no XP without participation.

The daily date is fixed at start and resets at 00:00 UTC. All users get the same ordered daily deck for the day. Starting consumes that day's ranked slot, even if the clock later expires. A repeat uses the same questions with zero XP and no ranking. Review is personal and available only when that attempt finishes. As with any shared daily quiz, someone who has completed it could tell another player the answers. This is casual play.

Edit the typed `daily` and `rewards` settings in [the shared contract](../packages/validation/arena.ts) for a subsequent build. Roll daily changes at the UTC boundary, preserving the single-player mode. Defaults are five medium arithmetic questions at 20 seconds each and 250 XP per level starting at level 1. Finalized XP entries keep their original value.

|Activity|Award|
|---|---|
|Private Practice Studio|5 XP per correct first attempt at a distinct question and 10 per finished session with at least one new attempted question. A wrong first attempt also consumes that question. Fingerprints cover normalized prompt, math, code and image.|
|Battle|25 XP when you and at least one opponent each answer at least half, plus 25 for a sole victory under those conditions.|
|Daily|100 XP for answering every question on the ranked attempt, regardless of score.|

Learning days require at least one answer. The Worker groups completion timestamps in the browser's IANA time zone. The current run may end today or yesterday. Changing zones recalculates displayed days. Missing a day keeps XP and the longest historical run. Badges derive from history for first practice, first battle, first and tenth wins, 100 and 500 practice responses including daily play, perfect score, and 3, 7 and 30 consecutive learning days. No historical XP backfill. Formal exams stay outside gaming rewards.

Daily, Monday-week, monthly and lifetime boards sum XP. Subject boards count battle XP. Battles rank by wins in XP-eligible matches. Daily Challenge ranks by correct responses on the ranked attempt. All ranking periods use UTC. Equal totals sort by earliest included activity, then random public alias. Ten rows per page. No public account IDs, private prompts or email addresses. Treat codes as sensitive and avoid copying them into logs or reports.

## Engineering and verification

See [architecture](ARCHITECTURE.md), [HTTP contracts](API_DESIGN.md) and [storage](DATABASE_DESIGN.md). The original server-only parameterized bank uses the Studio question schema, option validation, participant-safe projection and existing grading function. It covers arithmetic, equations, binary conversion and array offsets. Mixed mathematical operations have worked solutions. No private bank rows, AI drafts or exam keys are used. Extend only with reviewed material and independent answer checks.

Run `npm run build`, `npm run integration` and `npm run test:arena` from the root. Tests use Miniflare, synthetic identity fixtures and separate Chrome contexts on port 8793. Screenshots stay in ignored `.cache/p8-*.png`. Do not run other browser suites on that port concurrently.

Capacity is a local test bound. Before any production rollout, measure D1 read/write load, geographic latency and socket churn. The current design writes a bounded match snapshot per accepted action and recomputes rankings and streaks from history. The question pool is finite. Practice fingerprints, locked submissions and participation requirements reduce repeat rewards but cannot prevent collusion, scripted rematches or trivially modified user-authored questions. Assess these before using rankings for anything consequential. No paid infrastructure or monetary rewards.
