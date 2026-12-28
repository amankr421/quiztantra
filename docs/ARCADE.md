# Educational games and Custom Game Creator

See [Phase 10 inventory](CONTENT.md) for the eleven Math Rush families, bilingual glossary, true/false distribution, default daily deck and remaining coverage gaps.

## Manual testing

Run `npm run dev` at the root, then sign into [Gaming Arena](http://localhost:8787/arena). Use independent Chrome profiles with different verified accounts. Expand Gaming profile for a name and avatar. Names use 3–20 ASCII letters, digits and underscores, starting with a letter. Reserved names and common variants are blocked. Keep the anonymous alias by leaving the profile unchanged.

Choose **Play** on a game. For multiplayer, set Players to 2–25, choose visibility and an optional temporary password, then host. Open the QR link, copy the invite or enter the eight-character code under Join room. Older 12-character invitations continue to work while the room is open. Everyone selects Ready up and the host starts. Existing public matchmaking, Daily Challenge and the original [battle settings](GAMING_ARENA.md) remain below the game cards.

|Game|Players|Play and scoring|
|---|---|---|
|Quiz Battle|1–25|Choose one answer before each deadline. The original duel and group matching tools are also available.|
|Rapid Fire|1–25|30, 60, 90 or 120 seconds for the entire pool. Each player advances independently. No repeated question within a run.|
|Survival|1–25|Three lives. Incorrect answers and timeouts cost one. Eliminated players wait for the final ranking. Built-in questions progress through three bands.|
|Math Rush|1–25|Choose one of nine calculation topics and a clock per round.|
|Memory Match|1|Flip two tiles with touch or keyboard. Four, six or eight pairs. Earn 100 points per pair minus five per mismatch and one per second, floored at zero.|
|True or False|1–25|Judge the proposed association or answer. Feedback follows a closed round.|
|Word Scramble|1|Tap letters or type a word. Hints are optional. Case and surrounding whitespace are ignored. A submitted guess locks that round.|
|Code Challenge|1|Read a highlighted program fragment and choose the answer. Code is plain text and never executed.|

Official card games give one point per hit except Memory Match. The first scoring run per game per UTC day grants 5 XP per hit up to 50. A simultaneous second finish cannot collect that award again. The existing Quiz Battle and Daily Challenge controls keep their [Phase 8 reward rules](GAMING_ARENA.md). Practice fingerprints, time-zone streaks and exam integrity policies continue unchanged. Per-game boards rank the highest final score, without normalizing for duration, question count or difficulty. Subject and period boards sum eligible XP. All custom games and snapshot retries are unranked for official awards. They have separate per-mode records and rankings and can still contribute a learning day. The result download contains aggregate performance only.

## Creator

1. Open [Custom Game Creator](http://localhost:8787/arena/creator). Enter a title and description. Choose the game type. Enter content or use a built-in set. Edit or remove items before saving.
2. For single-answer questions, enter choices on separate lines and copy the exact correct choice. Use the Question Bank CSV/XLSX columns for file imports, up to 500 KB and 50 rows per batch. Paste multiple blocks separated by blank lines using the format below. Review every answer and explanation.
3. For matching, use distinct terms and definitions. For word games, enter hints and 3–30 letter English words. Separate accepted anagrams with a vertical bar. Code questions require a code fragment, choices and an explanation. Use explicit boolean statements for True or False.
4. Choose the rules and select **Preview game**. Confirm review, save and choose **Play privately** or **Host game**. Private hosting needs no published quiz. A password applies only to the next hosted room. Public hosting requires a separate moderator with verified MFA and content review permission. Reviewers use the queue on the same creator page. Editing invalidates approval for the new version.
5. Use Saved games to edit, duplicate or archive a draft. Save the duplicate under a new title. Edits cannot affect active games. Reopen results from Activity & history. Replay, a private rematch or a missed-item retry uses the completed snapshot without additional official XP.

```text
Which number is even?
A. 11
B. 14
Answer: B
Explanation: 14 is divisible by two.
```

From [AI Studio](http://localhost:8787/ai-studio), select compatible questions, confirm review and choose **Play as game**. Use **Import selected content** in the creator. The same workflow accepts owner question bank entries, unpublished quizzes and completed personal practice. The creator also lists personal sources. It rejects multiple-correct items, incompatible short answers and embedded images. Large or mixed sets may require selecting a smaller compatible subset. Each game supports up to 60 items within the 256 KiB request limit.

## Bank and verification

At one selected difficulty, the catalog exposes 1,014 entries across 31 topics. Nine pair sets provide 72 associations in programming, computer science, statistics, science, geography, vocabulary, history, currencies and formulas. Seven language sets provide 42 authored code questions. Nine Math Rush generators supply 540 inputs. Arithmetic, equations, binary, array addressing, logical patterns and speed problems supply 360 more. These are finite parameterized pools. Do not add derived True or False variants, tile layouts or option permutations to the count. Difficulty affects operands and distractors where supported. Factual and language collections remain small and should receive further editorial review before production.

Run `npm run build`, `npm run integration`, `npm run test:arcade`, `npm run test:arena` and `npm run test:ai` sequentially. The integration harness uses disposable D1. Browser tests run independent Chrome contexts on port 8793. Local screenshot evidence lives under ignored `.cache/p81-*.png`. These checks do not establish global latency, accessibility certification, anti-collusion guarantees or production capacity.
