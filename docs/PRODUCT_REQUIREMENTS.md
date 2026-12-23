# Product requirements

## Outcome and first release

A learner should be able to discover a trustworthy mock test, recover after a connection drop, submit once and understand mistakes after release. The same account can publish a version for invited classmates and run a timed room. A moderator can remove unsafe public material without changing an attempt already in progress.

The MVP is a controlled pilot through Phase 6. Include a curated official catalog, objective authoring, restricted sharing, individual mocks, small live rooms, basic reporting and transparent incident handling. Apply accessibility, security and deployment gates before any public launch. AI, trained recommendations, games, classroom scheduling and a full CMS are later increments.

## Journeys and invariants

- Learner filters the library by subject and difficulty, sees duration, scoring, attempts, access conditions, monitoring notice, accommodation route and release date before committing an attempt. Confirming submission shows unanswered count and yields a durable receipt. Pending manual grading stays visibly pending.
- Creator reuses a bank item, previews a participant-safe rendition, publishes a fixed version and selects an audience. Editing forks a draft. Archiving stops new starts. Deletion respects attempts and retention. Moderators approve public listings and handle reports with recorded reasons and appeals.
- Host configures mode, limits and late entry, opens a lobby, checks presence, locks admission and starts everyone on a shared server clock. A reconnect restores acknowledged work. Only authorized staff see identifiable progress and exports.
- A guest receives a scoped identity only where allowed. Official ranked attempts require a verified account, uniform rules and one eligible score per board policy. Never rank a practice adaptation against an official sitting.
- Teacher assigns a version to a roster and can inspect only that class. Learners see their own history and can export or request deletion. Administrative powers require specific grants.
- Success measures for later instrumentation include acknowledged answers recovered after reconnect, duplicate finalizations, completion by device class and accessible task completion. Define denominators from eligible attempts and suppress small cohorts. No measured outcomes exist.

## Initial taxonomy

Seed editable categories in Phase 3. Computer Science, Programming, Data Science, AI, Mathematics, Statistics, Science, English, General Knowledge, Aptitude, Reasoning, History, Geography, SSC, Banking, Railway, UPSC, GATE, CTET, STET, CUET and Placement Preparation. Separate exam collections from subject tags so Mathematics can serve multiple exams. Retire a category by redirecting its slug after reassignment.

## Legacy evidence and import boundary

Read-only inspection of [legacy tree](https://github.com/amankr421/Quiz_Tantra/tree/c7a0b37f5afd2ce7a17e6d73310aa51eaa97ff4b) and [bank](https://github.com/amankr421/Quiz_Tantra/blob/c7a0b37f5afd2ce7a17e6d73310aa51eaa97ff4b/public/data/questions.json) found 11 categories and 330 items. PowerShell Group-Object on question yielded 329 groups. No correctAnswer fell outside the options range in a zero-based bounds check. This does not establish answer accuracy. Category practice, timers, custom MCQs and reviewed AI drafts are useful ideas.

Phase 3 import candidate only. Verify ownership and third-party sources first. Use revision + category id + local id for provenance, reconcile GK overlaps, validate index semantics, map difficulty, normalize Unicode for duplicate review, check explanations and factual freshness, then stage drafts with a reject report. Review public JS separately for overlap if needed. Never ship that JSON or reuse the old frontend.
