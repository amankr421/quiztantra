# Running QuizTantra locally

For local [AI Studio](AI_STUDIO.md), run `npm run ai:setup` once, then use the normal `npm run dev`. The loopback mail process also serves authenticated model calls. Keep port 8788 private.

## One local application

Run `npm run dev` once from the repository root after installing dependencies. Keep that terminal open. If the app is already running, open [localhost:8787](http://localhost:8787/) directly. The same dev script from apps/web now delegates to the root. The integrated server owns the browser pages and /api/v1 under the same origin. Do not start standalone Vite. An old Vite server using the updated config redirects browser navigations from 5173 to 8787. A normal start does not require a listener on 5173.

### Existing account awaiting verification

1. Open the separate [development inbox](http://127.0.0.1:8788/) in a browser tab. Use the numeric host and trailing slash. No external email is sent.
2. If there is no verification message for your address, open [Resend verification](http://localhost:8787/resend), enter the same email and choose **Send verification link**. Allow at least 60 seconds between sends. Refresh the inbox.
3. Under **Verify your QuizTantra email**, check your address and choose **Open link** on the newest matching message. The page removes the secret fragment immediately. Enter the registration password and choose **Verify email**. If you refresh before submitting, reopen the link from the inbox.
4. After confirmation open [Sign in](http://localhost:8787/login). If you forgot the password, use [Forgot password](http://localhost:8787/forgot-password) and open the newest matching **Reset your QuizTantra password** email. After resetting an unverified account, request a new verification email and use the new password.
5. The mailbox lasts 15 minutes per message and clears on restart. The account stays in this repository's local D1. Do not re-register, reset D1 or manually change verification flags.

## First run

Use Node 24 and npm 11 from this repository root. No Docker, paid subscription, cloud login or external mail account is needed.

1. Run `npm ci --ignore-scripts` and `npm run dev`. This builds the SPA, runs `npm run db:migrate` against local quiztantra-db and starts Wrangler plus a separate in-memory inbox. Stop with Ctrl+C. Restart after frontend edits. Use the exact hostname [localhost:8787](http://localhost:8787/) to keep cookies, CSRF and WebAuthn origins consistent. Check [/api/v1/health](http://localhost:8787/api/v1/health). Vite alone does not run the API.
2. On first start the launcher writes random RATE_SECRET and MAIL_KEY to ignored .dev.vars. See [.dev.vars.example](../.dev.vars.example) for keys only. Do not overwrite real secrets. Keep the workspace private and never point this local config at a hosted database. The database ID is a local placeholder. Never use --remote with this configuration.
3. Register at [/register](http://localhost:8787/register) with a fictitious name, a unique address under example.test and a unique disposable password of 8–128 characters with a digit (0–9) and a special character. Avoid common words and sequences. Read the preview notices. Open the [test inbox](http://127.0.0.1:8788/) directly in a browser tab and refresh it. Open your verification link, enter the registration password and sign in. No password or token needs to be pasted into a shell. Use /resend after 60 seconds if necessary. On /forgot-password use the same inbox for reset. Unverified accounts still need verification after reset.
4. The inbox is **visible to local machine users**. Never use real learner information, forward the port or use a shared workstation. It holds at most 25 messages for 15 minutes or until restart. Links use fragments cleared by the SPA. Never share screenshots of the mailbox, links or browser traces. Server validity is 24 hours for verification and 15 minutes for recovery.
5. The migration seeds only role definitions and permissions. Run `npm run integration` or `npm run test:accounts` after building for temporary synthetic account seeding and teardown in isolated Miniflare D1. These commands never seed persistent student records. For a reusable local test account follow step 3.

## First Super Administrator

Only the operator with local database access can bootstrap. Use a verified disposable account on localhost, open Settings, enter its current password under Register a passkey and complete device verification. Copy its own account UUID. Run `npm run admin:bootstrap -- ACCOUNT_UUID` at the root, replacing ACCOUNT_UUID. The command validates UUID syntax and sends a conditional INSERT to local D1. An audit trigger promotes only an active verified account with a passkey when no super_admin exists. Check the returned target ID. No returned target means no promotion. Existing sessions are revoked. Sign in again, verify the passkey and open /admin.

Subsequent staff promotions require a Super Administrator and an enrolled target. Keep a second individually verified Super Administrator before relying on this workspace. Passkey replacement and recovery are not implemented. No admin password, recovery override or public bootstrap endpoint exists. Hosted bootstrap requires a separate approved operator process.

## Verification and reset

- Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run benchmark`, `npm run integration`, `npm run test:accounts` and `npm run e2e`. Build uses Wrangler dry-run only. Browser suites share temporary port 8793 and must run sequentially. Use installed Chrome locally. For the full regression matrix install the matching Playwright Firefox and WebKit builds, set CROSS_BROWSER=1 and keep PLAYWRIGHT_BROWSERS_PATH consistent. CI uses Chromium. Run `npm audit` with registry access.
- Development state belongs to this repository under .wrangler/state/v3/d1. **Resetting it removes access to all local QuizTantra accounts, grants, sessions and audit records.** Stop Wrangler, verify the absolute path, back up only if required, then rename this workspace's d1 folder to an unused private name inside ignored .wrangler. Restart with npm run dev to create fresh state. Remove stale localhost cookies and locally registered test passkeys. Do not reset shared state or other project directories.
- No real credentials are required for the test suite. Local SQL inspection and emails contain sensitive data. Never commit .wrangler, .dev.vars, .cache, exports, test results or screenshots.
