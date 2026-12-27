# Phase 9 operator handbook

## First Super Admin on localhost

1. Start the integrated application from the QuizTantra repository with `npm run dev` if it is stopped. Use [localhost](http://localhost:8787), including for passkey enrollment. Do not switch to a different hostname.
2. Sign in with the existing verified account. Open [Settings](http://localhost:8787/settings). Check the email, copy **Account ID** and select **Register passkey**. Provide the current password locally and complete device verification. Keep a working copy of the passkey available.
3. In a second PowerShell terminal at the repository root, run the following command. Replace YOUR-ACCOUNT-UUID with the exact Account ID. Do not use an email address, password or passkey value.

```powershell
npm.cmd run admin:bootstrap -- YOUR-ACCOUNT-UUID
```

4. A returned target UUID indicates success. The local-only script requires an active verified account with an enrolled passkey and no existing Super Admin. No matching row means no change. Never use a remote binding. Promotion ends existing sessions.
5. Sign in again, enter the current password at **Second factor required**, choose **Verify passkey** and complete device verification. Open [Administration](http://localhost:8787/admin). Future promotions use **Users** after the target has verified email and enrolled a passkey. Use a second trusted staff identity for independent reviews. There is no default password or online bootstrap endpoint.

## Access

|Operation|Student / teacher|Moderator|Admin|Super Admin|
|---|---|---|---|---|
|Private authoring and participant workflows|Own access|Own access|Own access|Own access|
|Report content or a player|Yes|Yes|Yes|Yes|
|Moderation and reports|No|Yes|Yes|Yes|
|Overview, official bank, taxonomy, notices, room closure, rank exclusions|No|No|Yes|Yes|
|Directory|No|No|Yes|Yes|
|Manage ordinary accounts and revoke sessions|No|No|If granted|Yes|
|Read and export audit pages|No|No|If granted|Yes|
|Staff roles, staff status, admin grants and platform settings|No|No|No|Yes|

All staff need passkey MFA. Role and status writes recheck actor and target and invalidate sessions. No self-management. D1 guards the final active Super Admin. One passkey per account is supported. Enroll a second trusted Super Admin before relying on one device. Treat exports as sensitive and keep reasons free of credentials and personal details.

## Navigation and manual verification

Open `/admin?view=KEY`. The sidebar only shows granted sections. Tests that create records should use disposable bindings. The steps below are for deliberate owner verification.

- **overview** compares activity across 7, 30 or 90 UTC days. Totals are current database counts. Creation uses the initial quiz revision. Practice counts starts and gaming counts player completions. Days with no activity are omitted. Popular topics count direct nondeleted works. Registrations include unverified users.
- **users** searches email, name or exact account ID. Filter role or verification/status. Select a user to see creation, recent session activity and participation totals. Choose an action, provide a reason for suspension, confirm and reauthenticate. Test only on a disposable account. Role permissions controls ordinary admin access. A user can sign in again after restoration.
- **quizzes** filters lifecycle or access. Inspect a release, return public content with a reason, or archive a previously submitted current version. Restoration returns a draft and never restores old links. Private drafts have operational metadata only. **exams** and **live** show configuration, result summaries and advisory integrity trails. Use **Participant results** for live seat information. Search by room ID. Closing a lobby cancels it. Closing a running exam seals existing responses using the normal grading and release rules. A projection may briefly be pending.
- **bank** is separate from personal works. Use New question or Import questions. Choose a term, preview CSV, XLSX, JSON or pasted MCQs and resolve duplicates and errors before confirming. Review source, rights, answer and explanation. Another administrator approves quality. Editing, archiving and restoring invalidate approval. The existing five formats and [import rules](STUDIO.md) apply. CSV exports the ten-row page in template columns, without embedded media. Spreadsheet formula prefixes are escaped. Category is chosen again on import.
- **categories** manages four levels. Select a parent at creation. Edit name, description and display order. Retire children and reassign active content first. Never delete or reparent historical terms. Taxonomy applies to authoring, discovery, AI, manual practice and reviewed Arena collections. Existing snapshots and built-in generator subjects remain fixed.
- **ai** shows the local provider, model file check, quotas, retained questions and daily outcomes. A file check cannot establish successful inference. Each accepted call generated one question, even if later replaced. No prompt inspection. **practice** shows completed item count, mean completed-session accuracy and topic totals only for three or more distinct learners. Weak means fewer than half correct. No adaptive model.
- **games** includes sessions, custom designs, reward history and leaderboards. Use the exact player alias or event ID to locate an entry. Excluding a contribution removes it from rankings across relevant boards. It does not edit scores, XP, personal bests or historical results. A closed unfinished game follows normal room cleanup without issuing rewards. Custom public hosting requires independent per-version approval. Withdrawing approval prevents future public hosting. Close any ongoing abusive room separately.
- To add an official game set, tag reviewed questions with the comma-separated tag `arena` before independent approval. This authorizes educational reuse including solutions in the creator. Use single choice for ordinary modes, boolean for True or False, single with code for Code Challenge, single with the additional `math` tag for Math Rush and short text for matching and scramble. Check mode compatibility and set size. Embedded images stay outside games. Select **Reviewed** in Arena. Existing generator libraries are unchanged.
- **moderation** combines pending publications, public games and open cases. Inspect, check and approve or return content with a reason. A submitter cannot approve their own work. **reports** handles individual cases with internal notes and decisions. Report a question on a shared release or use Report beside a player. Question reports identify the published item number. Only the reported item on private releases is reviewable while open. Avoid sharing the original invitation. A release review may resolve all associated open issues.
- **announcements** supports member, visitor or everyone audiences, local date inputs converted to Unix seconds and optional expiration. Uncheck Published to withdraw. Up to ten active notices display outside timed sessions. Dismissal lasts for the tab and notice version. Refresh interval is one minute.
- **settings** controls new registrations, publication, generation, daily AI budgets, live hosting, Arena starts, custom public hosting, modes, visible achievements and the five-question Daily Challenge. Confirm with reason and current password. Check the new version. Schedule challenge edits near a UTC day boundary for comparable conditions. Existing active rooms retain their rules. No setting disables verification or MFA.
- **audit** searches by ID, action, detail or reason and supports exact action filtering. Inspect an event or export the current filtered page. No administrative edit or delete endpoint exists. The local database operator remains trusted. Exports are generated in the browser.

## Local preservation check

Only migration `0012_operations.sql` was pending. The following local row counts matched immediately before and after application. No identity was promoted during implementation.

|Tables in order|Before|After|
|---|---|---|
|users, works, revisions, releases|2, 33, 72, 6|2, 33, 72, 6|
|attempts, live_rooms, live_seats|4, 1, 0|4, 1, 0|
|ai_drafts, ai_usage, practice|2, 12, 1|2, 12, 1|
|games, players, activity, game_members|5, 2, 6, 0|5, 2, 6, 0|
|blueprints, records, game_reviews, gamer|0, 4, 0, 0|0, 4, 0, 0|

## Verification scope

Run `npm run integration` for disposable workerd tests including operations and `npm run test:accounts` for Chrome with virtual WebAuthn, screenshots, solo and live tests. These use localhost port 8793 independently of the local development database. Screenshots under `.cache/phase3` are ignored by Git. Use [local development](LOCAL_DEVELOPMENT.md) for normal startup. Database counts demonstrate preservation, not production capacity. This phase does not deploy, seed a large bank, train models or redesign public pages.
