# Product design brief

Proposed visual language for Phase 1. Original mark concept uses an open Q counter with a short ascending check as its tail. Sketch on a 24-unit grid and test monochrome at 16 px, wordmark and Hindi adjacency. Review distinctiveness before release. Pair QuizTantra with “Learn. Compete. Achieve.” on marketing surfaces only.

|Token|Light|Dark|
|---|---|---|
|Canvas / surface|#F8FAFC / #FFFFFF|#0B1020 / #151C30|
|Ink / secondary|#111827 / #475569|#F8FAFC / #CBD5E1|
|Brand / strong action|#6757E8 / #5543CD|#A99BFF / #C4B5FD|
|Action text|#FFFFFF|#111827|

Use strong action for small labels, brand for illustration. Verify contrast in all states. Inter with system and Devanagari fallback, 16/24 body, 18/28 question, 24/32 section and fluid 32–52 marketing heading. Four-pixel spacing unit, gutters 16/24/32, 12 px card radius, hairline borders and restrained elevation. Use compact bento grids only for related summaries. Text and icons accompany success, warning and error colors. Keep focus ring distinct from selection.

|Experience|Primary composition and mobile behavior|
|---|---|
|Landing|Product illustration of a question flowing into review, one discovery action and a creator link. Optional subtle reveal, no fictional social proof|
|Discovery|Search first, filter chips collapse into a sheet. Cards show source, duration and rules|
|Student|Resume eligible work first, then revision queue and trends. Empty state links to discovery|
|Studio|Outline, editor and preview on desktop. One pane at a time on phone with draft status|
|Exam|Centered reading column, deadline and sync state, persistent next/review controls, numbered palette drawer with text legend and submit summary|
|Lobby|Readable code and copy link alongside QR, participant roster, lock and guarded start|
|Monitor|Submission counts, sortable progress and separate observation feed. Mobile detail drawer and confirmed end action|
|AI Studio|Source and language form followed by editable draft diff, usage ceiling and per-item approval|
|Arena|Mode selection, private invitation, visible rules and virtual score. No casino cues|
|Classroom|Roster, assignment calendar and submission list turn into labeled stacked rows|
|Admin|Permission-filtered navigation, searchable tables, reason and confirmation for consequential changes, audit link|

Mobile first from 320 CSS px. Bottom navigation for Home, Discover, Create and Profile disappears during exams. Respect safe areas and dynamic viewport height. Keep 44 px touch targets, zoom, visible labels and keyboard access. Avoid obscuring answers with the software keyboard. Android back and iOS suspension trigger recovery checks, never implied submission. Fullscreen is optional where unavailable.

Target [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). Check normal text 4.5:1, large text and meaningful controls 3:1, focus order, skip links, radio groups, drawer focus return, non-color palette states and accessible math. Announce important timer thresholds only. Provide chart tables. Respect reduced motion, remove decorative exam motion and use short opacity transitions on marketing pages. Test loading, empty, denied, offline, pending and retry states without fake numbers.
