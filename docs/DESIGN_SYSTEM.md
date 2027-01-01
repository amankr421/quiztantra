# QuizTantra design system

## Phase 3 authoring

Use the shared Paper Lab type scale, accessible focus ring and lime primary controls. Keep the bank in a searchable list with wrapped actions on narrow screens. The editor groups building, adding items, settings, preview and sharing. Provide move buttons so ordering is independent of dragging. Use explicit answer controls and separate staff solutions from the participant view. Keep autosave and validation feedback visible.

## Account surfaces

Keep the approved Paper Lab navigation and type hierarchy. Use explicit form labels, accessible error and busy states, password-manager compatible inputs and reauthentication at sensitive actions. Keep signed-in navigation separate from guest entry. On small screens preserve readable user details, role controls and confirmation actions. Test registration, settings and administration in both themes from 320 to 1920 pixels.

## Approved identity

Aman approved C, Paper Lab, across public pages, dashboards, banks, exams, studios, classrooms and administration. Sprint may inform voluntary games. The standalone studies in design/concepts are historical references. No study switcher or prototype route ships in apps/web.

Production source of truth is apps/web/src/styles/main.css. Use charcoal #1B1B19 on white, warm #F6F6F0 panels, lime #C3FA38 with dark text for primary actions and selection. Dark mode uses #191918 canvas, #232421 panels and #FAFAF6 ink. Use --edge for inputs, --line for separators, --error with explicit text and --focus with an offset. Respect system theme until overridden. DM Sans is served locally with its license. Orbit (Concept A in design/identity-review) is the approved logo within Paper Lab. Keep the original horizontal SVG at 338:64, using the light-ink version on dark surfaces including the account cover. Use the shared Orbit component in the app, the symbol for compact loading states and orbit-favicon.svg for browser tabs. The legacy mark.svg URL serves the new artwork for existing links. The 180 px Apple icon is rendered from orbit-app.svg.

Use Button with primary, solid, ghost and outline variants, compact or icon sizing, and asChild for links. Use labeled Input, Card for substantial previews, Badge for context and Notice for live feedback. Radix handles drawer focus, menu keys and tooltip semantics. Keep at least 44 px targets, preserve a skip link, support reduced motion and avoid relying on color alone. Phone layouts put the diagram above answers and collapse navigation into a dialog.

## Reference archive

Run `python -m http.server 4173 --bind 127.0.0.1 --directory design/concepts` from the repository root if the local server is stopped. Open [Field Notes](http://localhost:4173/?design=forest), [Sprint](http://localhost:4173/?design=sprint) or [Paper Lab](http://localhost:4173/?design=paper). Each stores its own theme preference. Add &theme=light or &theme=dark for a specific initial appearance.

### Original study tokens

Pairs list light then dark. Use these roles consistently across custom components. Resolve muted text from 76% ink over canvas, dividers from 21% ink and focus from high-contrast ink with an offset. Selection uses accent with deep ink and a pressed state. Keep success, warning and error distinct with an icon and explicit wording.

|Role|A · Field Notes|B · Sprint|C · Paper Lab|
|---|---|---|---|
|Canvas|#FAF9F0 / #081F19|#F6F4EE / #161615|#FFFFFF / #191919|
|Panel|#FFFFF8 / #123C30|#FFFFFF / #212120|#FFFFFF / #202020|
|Ink|#103D2D / #F2F6DC|#171715 / #FAF8F1|#1B1B19 / #FAFAFA|
|Accent|#CDF66C|#FF6826|#C3FA38|
|Action|#103D2D / #CDF66C|#FF6826|#171715 / #C3FA38|
|On action|#FFFFFF / #103D2D|#141412|#FFFFFF / #171715|
|Display and UI|Fraunces with italic emphasis, Manrope|Anton for short display lines, Space Grotesk|DM Sans with marker emphasis|
|Logo|Leaf with a cut Q tail|Slanted racing Q|Answer bubble with a tick|
|Control radius|9 px|2 px|5 px|

- **Field Notes** pairs the question with its landscape. On phones, the illustration bridges the introduction and the answer choices. Keep the serif for editorial headings only.
- **Sprint** uses an instrument dial beside a condensed headline and a full-width answer strip. On phones the dial shrinks next to the title and four answers become a two-by-two pad. Reserve competitive intensity for voluntary game modes.
- **Paper Lab** treats the question as an illustrated workbook spread. On phones the diagram comes first and a single row of answers stays within thumb reach.

## Permanent visual standards

Design a recognizable educational product through original typography, custom illustrations, precise spacing and real subject matter. Use varied editorial compositions. Preserve the tagline “Learn. Compete. Achieve.” for appropriate marketing contexts. Never copy reference layouts, assets or branding. Use [Linear](https://linear.app/) for product detail, [Brilliant](https://brilliant.org/) for visual reasoning, [Notion](https://www.notion.com/) for hierarchy and [Wayground](https://wayground.com/) for classroom workflows. Evaluate [React Bits](https://reactbits.dev/) selectively for purposeful interaction after license and performance checks. No reference code is bundled in these studies.

Exclude blue, indigo or violet branding, purple-pink gradients, glowing blobs, excessive glass effects, generic repeated three-card grids, gratuitous pills or rounding, emoji icons and decorative motion. Customize every shared primitive including shadcn/ui. No filler marketing copy, fabricated usage, testimonials, logos, rankings or implied availability. Label illustrative content. Keep marketing effects out of operational screens.

Compose mobile independently. Test both themes and reduced motion at 320, 360, 390, 768, 1024, 1440 and 1920 CSS px. Start from 16/24 body and 18/28 question typography with a four-pixel spacing unit. Verify Devanagari fallback before Hindi release. Keep speed, usability and accessible information architecture ahead of decoration.

## Product surfaces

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
