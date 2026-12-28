# QuizTantra

Phase 10 is in progress. See the [official content audit and local installation guide](docs/CONTENT.md) for the private review queue, actual coverage and remaining launch work.

[Admin Login](http://localhost:8787/admin/login) brings content review, operations, user controls and audit records together. Follow the [administrator handbook](docs/ADMIN.md) to authorize your verified email with `npm run admin:bootstrap` and enroll a time-based authenticator. Run `npm run dev` from the repository root. No default staff credentials.

[Gaming Arena](http://localhost:8787/arena) now includes eight educational games, profile records, duels, groups of up to 25 and a Daily Challenge. [Create a custom game](http://localhost:8787/arena/creator) from your own content. Read [game modes, imports and testing](docs/ARCADE.md) and [classic battle rules](docs/GAMING_ARENA.md). Run `npm run dev` from the root for the integrated local app.

[Practice Studio](http://localhost:8787/practice) offers private learning sessions and timed mock tests. [Setup, scoring and sharing](docs/PRACTICE.md).

[AI Studio](http://localhost:8787/ai-studio) creates reviewable private drafts. See [local model setup and limitations](docs/AI_STUDIO.md).

[Examination integrity](docs/INTEGRITY.md) is optional for solo and live exams. Existing quizzes stay unrestricted. Review the local setup, monitoring limitations and release gates before testing.

**Learn. Compete. Achieve.**

Intelligent Assessment, Adaptive Learning & Real-Time Examination Platform

Owner and developer • Aman Kumar · [GitHub](https://github.com/amankr421/quiztantra)

Host a [live examination](docs/LIVE_ROOMS.md) from [Quiz Studio](http://localhost:8787/create), [join with a code](http://localhost:8787/join) or return to [Live rooms](http://localhost:8787/rooms). This local pilot supports [25 reserved seats](docs/LIVE_CAPACITY.md).

For [solo examinations](docs/EXAMINATIONS.md), [open a quiz](http://localhost:8787/library) or [review an attempt](http://localhost:8787/history). See the [author and reviewer guide](docs/STUDIO.md) for the [question bank](http://localhost:8787/bank) and [moderation](http://localhost:8787/moderation).

## Run locally

Use Node 24 and npm 11 from the repository root. The launcher generates ignored local secrets. Use synthetic account data only.

```sh
npm ci --ignore-scripts
npm run dev
```

Open [QuizTantra](http://localhost:8787/) and [register](http://localhost:8787/register). Check the [development inbox](http://127.0.0.1:8788/) in a separate tab. Use http://localhost:8787 for all app pages. Port 5173 was the standalone frontend and cannot authenticate. The integrated command builds the SPA, applies local D1 migrations and starts Wrangler and the inbox. See [local setup, reset and Super Admin bootstrap](docs/LOCAL_DEVELOPMENT.md) and [authentication and grants](docs/AUTHENTICATION.md).

## Verify changes

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm run benchmark
npm run integration
npm run test:accounts
npm run e2e
```

Playwright starts a temporary server on port 8793 for the production build and uses installed Chrome locally. For Firefox and WebKit, install them with `npx playwright install firefox webkit` and set CROSS_BROWSER=1 in the shell before running E2E. Keep PLAYWRIGHT_BROWSERS_PATH consistent if using a custom cache. Screenshots go to .cache/phase1 and .cache/phase3 locally. CI uses Playwright Chromium. Run `npm run format` for Prettier.

## Browser routes

- /share/:id shows quiz instructions or a standalone question. /exam/:id is the participant workspace and receipt. /history lists attempts. /results/:work shows creator results.

- / includes the assessment preview, planned features, subject links, sample lobby, privacy information and FAQ.
- /tests supports a category query and local search. /join admits eligible participants into live rooms.
- /register, /verify-email, /resend, /login, /forgot-password and /reset-password support identity workflows. /dashboard, /settings and /admin enforce access checks. /classrooms remains planned. Unknown paths show a recovery link.

## Start here

1. Read [progress](docs/PROGRESS.md), [decisions](docs/DECISIONS.md) and the [phase gates](docs/DEVELOPMENT_ROADMAP.md). Follow [AGENTS.md](AGENTS.md).
2. Check [requirements](docs/PRODUCT_REQUIREMENTS.md), [feature priorities](docs/FEATURE_MATRIX.md) and [design direction](docs/DESIGN_SYSTEM.md).
3. Review the [system](docs/ARCHITECTURE.md), [schema](docs/DATABASE_DESIGN.md), [API](docs/API_DESIGN.md), [live protocol](docs/REALTIME_ARCHITECTURE.md) and [capacity model](docs/CLOUDFLARE_FEASIBILITY.md).
4. Check [security and privacy](docs/SECURITY_AND_PRIVACY.md), [threats](docs/THREAT_MODEL.md) and [verification strategy](docs/TESTING_STRATEGY.md).
5. Review [dataset eligibility](docs/ML_DATASET_RESEARCH.md) before the [ML pipeline](docs/ML_ARCHITECTURE.md).

## Repository boundaries

apps/web owns the browser and apps/api the Worker and room classes. packages/ui owns accessible primitives, packages/shared public contracts and packages/validation schemas. Keep grading logic private. database separates schema, migrations and reviewed seeds. machine-learning separates research, preparation, training, evaluation, local artifacts and inference validation. Cross-app tests live in tests, maintenance utilities in scripts and reviewed CI in .github/workflows.

The web app owns its current UI primitives. Extract shared packages when there is a second consumer. No legacy code or data has been imported. Functionality, security and mobile usability come first. A cross-product visual review follows the major modules.
