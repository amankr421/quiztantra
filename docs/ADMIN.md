# QuizTantra operator handbook · Phase 9.1

## First Super Admin on localhost

1. Keep the integrated app running at [localhost:8787](http://localhost:8787). If stopped, run `npm.cmd run dev` at the repository root. Confirm your existing account is active and email-verified. Local verification and recovery messages arrive in the [loopback inbox](http://127.0.0.1:8788/).
2. From a second PowerShell terminal in the repository root run `npm.cmd run admin:bootstrap`. At the prompt type **only the existing verified email**. Look for “Authorized for 15 minutes”. No result means no matching eligible account or a Super Admin already exists. A new authorization replaces any pending first-owner authorization.
3. Choose **Admin Panel** in the public footer or open [Admin Login](http://localhost:8787/admin/login). Select **Set up administrator**, enter that email and the account's current password, then **Continue to enrollment**. Complete the next screen within ten minutes and before the authorization expires. If it expires, repeat from step 2.
4. In Google Authenticator choose **+ → Scan a QR code**. Alternatively choose **Enter a setup key**, enter the displayed key and select **Time based**. Use automatic time on the phone. The QR is rendered locally. Never send anyone the QR, setup key, one-time codes or recovery codes.
5. Set and confirm a new password for this same account. Use 12–128 characters with uppercase and lowercase Latin letters, a digit and a symbol. Common and predictable passwords are blocked. Enter the six digits from the app and select **Verify and activate**. Activation revokes previous sessions and disables first-owner setup. No new account is created.
6. Save all eight one-use recovery codes privately in a password manager, separately from the phone. They appear once. Continue to login and **wait for a new code**. Sign in with the same email, new password and new code. Verify **Platform totals** opens.

## Sessions and recovery

- **Keep me signed in** persists the administrative session for up to seven days. Otherwise it uses a session cookie, 30 minutes idle and 12 hours maximum. **Trust this browser** stores a separate revocable token for seven days only after a fresh code. On that device, leave both the code and trust checkbox empty to reuse trust. A password is still required. Do not enable either option on shared devices.
- [Settings](http://localhost:8787/settings) lists sessions and trusted browsers separately. Revoke a session to end it, or **Forget browser** to require a code at the next login. Ordinary logout keeps browser trust. Signing out everywhere, password changes, factor replacement and role changes invalidate sessions and trust.
- For role changes, permissions, platform settings or password changes, sign in through Admin Login with a fresh code within the preceding ten minutes and enter the current password when prompted. Browser trust alone is insufficient.
- **Forgot password?** Request a link, open the email on this machine, set a compliant new password and supply a current authenticator code. After reset, use Admin Login with the next code.
- **Lost or changing phones?** Choose **Replace authenticator** at Admin Login. Enter email, current password and either a fresh current code or one unused recovery code. The proof is consumed when setup starts. Enroll a new key, set your password and save the replacement codes. Old recovery codes stop working on completion. If interrupted, restart with a fresh proof.
- There is no self-service override for losing both the phone and all backup codes, or losing the password and phone together. Keep the ignored local `.dev.vars` private and backed up with the corresponding database. Losing or regenerating TOTP_KEY prevents decryption. Never commit either file.
- To add another verified operator, a Super Admin uses **Users → Invite** for a staff role. The invitee follows steps 3–6 within 24 hours. Revoke access via the account's revoke action. For a **pre-9.1 Super Admin only**, `npm.cmd run admin:migrate-owner` authorizes the same enrollment steps for a verified active existing Super Admin with a recorded passkey and no TOTP. It cannot promote anyone or replace an enrolled factor. A migrated Super Admin can return older unenrolled moderators and admins to a nonstaff role and invite them again.

## Official publication

Use [Official bank](http://localhost:8787/admin?view=bank). Create one question or preview and confirm an import. Review rights, correct answers, explanations, taxonomy and duplicates. The Super Admin can approve their own official questions. Other admins require an independent editor/reviewer pair. Personal submissions and custom games retain their separate moderation rules.

- Use **Approve quality** then **Publish test** for one question. For a batch, check up to ten rows or **Select page**, choose **Approve selected**, reselect the approved rows and choose **Publish selected**. Supply a public title, review reason and explicit confirmation. Each action records actor, versions, item IDs and reason in the audit trail. Stale, duplicate or mixed-status selections fail together.
- **Open official test** opens a normal public exam. A batch produces one immutable test. Approval alone keeps items private. Publication also makes them selectable under **Practice Studio → Official** and eligible for compatible **Reviewed** Arena collections. Image-free single-choice, short and true/false items qualify. Code and math collections use single choice with code or the math tag. Mode and minimum pool sizes still apply.
- Withdrawing, editing or archiving a source withdraws the linked exam from new starts. Other published questions in the batch remain in practice and compatible games. Withdraw them separately before republishing together. Completed results and previous snapshots remain. Changes and archives require renewed review. No production bootstrap or key rotation service is provided.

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

All staff need authenticator enrollment. D1 guards the final active Super Admin. Staff cannot administer their own account via Users. Protect exports and omit credentials and personal details from review reasons.

## Navigation and manual verification

Open `/admin?view=KEY`. The sidebar only shows granted sections. Tests that create records should use disposable bindings. The steps below are for deliberate owner verification.

- **overview** compares activity across 7, 30 or 90 UTC days. Totals are current database counts. Creation uses the initial quiz revision. Practice counts starts and gaming counts player completions. Days with no activity are omitted. Popular topics count direct nondeleted works. Registrations include unverified users.
- **users** searches email, name or exact account ID. Filter role or verification/status. Select a user to see creation, recent session activity and participation totals. Choose an action, provide a reason for suspension, confirm and reauthenticate. Test only on a disposable account. Role permissions controls ordinary admin access. A user can sign in again after restoration.
- **quizzes** filters lifecycle or access. Inspect a release, return public content with a reason, or archive a previously submitted current version. Restoration returns a draft and never restores old links. Private drafts have operational metadata only. **exams** and **live** show configuration, result summaries and advisory integrity trails. Use **Participant results** for live seat information. Search by room ID. Closing a lobby cancels it. Closing a running exam seals existing responses using the normal grading and release rules. A projection may briefly be pending.
- **bank** is separate from personal works. Use New question or Import questions. Choose a term, preview CSV, XLSX, JSON or pasted MCQs and resolve duplicates and errors before confirming. Review source, rights, answer and explanation. Follow the official publication steps above. Editing, archiving and restoring invalidate approval. The existing five formats and [import rules](STUDIO.md) apply. CSV exports the ten-row page in template columns, without embedded media. Spreadsheet formula prefixes are escaped. Category is chosen again on import.
- **categories** manages four levels. Select a parent at creation. Edit name, description and display order. Retire children and reassign active content first. Never delete or reparent historical terms. Taxonomy applies to authoring, discovery, AI, manual practice and reviewed Arena collections. Existing snapshots and built-in generator subjects remain fixed.
- **ai** shows the local provider, model file check, quotas, retained questions and daily outcomes. A file check cannot establish successful inference. Each accepted call generated one question, even if later replaced. No prompt inspection. **practice** shows completed item count, mean completed-session accuracy and topic totals only for three or more distinct learners. Weak means fewer than half correct. No adaptive model.
- **games** includes sessions, custom designs, reward history and leaderboards. Use the exact player alias or event ID to locate an entry. Excluding a contribution removes it from rankings across relevant boards. It does not edit scores, XP, personal bests or historical results. A closed unfinished game follows normal room cleanup without issuing rewards. Custom public hosting requires independent per-version approval. Withdrawing approval prevents future public hosting. Close any ongoing abusive room separately.
- **moderation** combines pending publications, public games and open cases. Inspect, check and approve or return content with a reason. A submitter cannot approve their own work. **reports** handles individual cases with internal notes and decisions. Report a question on a shared release or use Report beside a player. Question reports identify the published item number. Only the reported item on private releases is reviewable while open. Avoid sharing the original invitation. A release review may resolve all associated open issues.
- **announcements** supports member, visitor or everyone audiences, local date inputs converted to Unix seconds and optional expiration. Uncheck Published to withdraw. Up to ten active notices display outside timed sessions. Dismissal lasts for the tab and notice version. Refresh interval is one minute.
- **settings** controls new registrations, publication, generation, daily AI budgets, live hosting, Arena starts, custom public hosting, modes, visible achievements and the five-question Daily Challenge. Confirm with reason and current password. Check the new version. Schedule challenge edits near a UTC day boundary for comparable conditions. Existing active rooms retain their rules. No setting disables verification or MFA.
- **audit** searches by ID, action, detail or reason and supports exact action filtering. Inspect an event or export the current filtered page. No administrative edit or delete endpoint exists. The local database operator remains trusted. Exports are generated in the browser.

## Local preservation check

The Phase 9 check covered `0012_operations.sql`. Phase 9.1 applied `0013_staff_auth.sql` with the same counts and zero official bank or audit rows before and after. The following local row counts matched immediately before and after application. No identity was promoted during implementation.

|Tables in order|Before|After|
|---|---|---|
|users, works, revisions, releases|2, 33, 72, 6|2, 33, 72, 6|
|attempts, live_rooms, live_seats|4, 1, 0|4, 1, 0|
|ai_drafts, ai_usage, practice|2, 12, 1|2, 12, 1|
|games, players, activity, game_members|5, 2, 6, 0|5, 2, 6, 0|
|blueprints, records, game_reviews, gamer|0, 4, 0, 0|0, 4, 0, 0|

## Verification scope

Run `npm run integration` for disposable workerd tests including operations and `npm run test:accounts` for Chrome with synthetic TOTP enrollment, screenshots, solo and live tests. These use localhost port 8793 independently of the local development database. Screenshots under `.cache/phase3` are ignored by Git. Use [local development](LOCAL_DEVELOPMENT.md) for normal startup. Database counts demonstrate preservation, not production capacity. This phase does not deploy, seed a large bank, train models or redesign public pages.
