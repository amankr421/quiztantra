# QuizTantra

**Learn. Compete. Achieve.**

Intelligent Assessment, Adaptive Learning & Real-Time Examination Platform

Owner and developer • Aman Kumar · [GitHub](https://github.com/amankr421/quiztantra)

Phase 1 is the Paper Lab public frontend. Try three released examples, search ten planned categories and check a six-digit sample code locally. There is no authentication, live room, question database, AI service, trained model or production deployment yet.

## Run locally

Use Node 24 and npm 11 from the repository root. No credentials or environment variables are required.

```sh
npm ci --ignore-scripts
npm run dev
```

Open [QuizTantra](http://localhost:5173/). The dev server uses loopback only. The reference studies under design/concepts are independent of the web build.

## Verify changes

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run e2e
```

Playwright starts a temporary server on port 4181 for the production build and uses installed Chrome locally. For Firefox and WebKit, install them with `npx playwright install firefox webkit` and set CROSS_BROWSER=1 in the shell before running E2E. Keep PLAYWRIGHT_BROWSERS_PATH consistent if using a custom cache. Screenshots go to .cache/phase1 locally. CI uses Playwright Chromium. Run `npm run format` for Prettier.

## Public routes

- / includes the assessment preview, planned features, subject links, sample lobby, privacy information and FAQ.
- /tests supports a category query and local search. /join validates code format only. /privacy and /terms describe the preview.
- /login, /register, /forgot-password, /dashboard, /create, /ai-studio, /arena, /classrooms and /admin explain unavailable functionality. Unknown paths show a recovery link.

## Start here

1. Read [progress](docs/PROGRESS.md), [decisions](docs/DECISIONS.md) and the [phase gates](docs/DEVELOPMENT_ROADMAP.md). Follow [AGENTS.md](AGENTS.md).
2. Check [requirements](docs/PRODUCT_REQUIREMENTS.md), [feature priorities](docs/FEATURE_MATRIX.md) and [design direction](docs/DESIGN_SYSTEM.md).
3. Review the [system](docs/ARCHITECTURE.md), [schema](docs/DATABASE_DESIGN.md), [API](docs/API_DESIGN.md), [live protocol](docs/REALTIME_ARCHITECTURE.md) and [capacity model](docs/CLOUDFLARE_FEASIBILITY.md).
4. Check [security and privacy](docs/SECURITY_AND_PRIVACY.md), [threats](docs/THREAT_MODEL.md) and [verification strategy](docs/TESTING_STRATEGY.md).
5. Review [dataset eligibility](docs/ML_DATASET_RESEARCH.md) before the [ML pipeline](docs/ML_ARCHITECTURE.md).

## Repository boundaries

apps/web owns the browser and apps/api the Worker and room classes. packages/ui owns accessible primitives, packages/shared public contracts and packages/validation schemas. Keep grading logic private. database separates schema, migrations and reviewed seeds. machine-learning separates research, preparation, training, evaluation, local artifacts and inference validation. Cross-app tests live in tests, maintenance utilities in scripts and reviewed CI in .github/workflows.

The web app owns its current UI primitives. Extract shared packages when there is a second consumer. No legacy code or data has been imported. Functionality, security and mobile usability come first. A cross-product visual review follows the major modules.
