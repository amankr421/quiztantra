# QuizTantra

**Learn. Compete. Achieve.**

Intelligent Assessment, Adaptive Learning & Real-Time Examination Platform

Owner and developer • Aman Kumar · [GitHub](https://github.com/amankr421/quiztantra)

Phase 0 contains planning and an empty npm workspace structure. There is no runnable app, test command, deployment or trained model yet. No install is needed to review the plan.

## Start here

1. Read [progress](docs/PROGRESS.md), [decisions](docs/DECISIONS.md) and the [phase gates](docs/DEVELOPMENT_ROADMAP.md). Follow [AGENTS.md](AGENTS.md).
2. Check [requirements](docs/PRODUCT_REQUIREMENTS.md), [feature priorities](docs/FEATURE_MATRIX.md) and [design direction](docs/DESIGN_SYSTEM.md).
3. Review the [system](docs/ARCHITECTURE.md), [schema](docs/DATABASE_DESIGN.md), [API](docs/API_DESIGN.md), [live protocol](docs/REALTIME_ARCHITECTURE.md) and [capacity model](docs/CLOUDFLARE_FEASIBILITY.md).
4. Check [security and privacy](docs/SECURITY_AND_PRIVACY.md), [threats](docs/THREAT_MODEL.md) and [verification strategy](docs/TESTING_STRATEGY.md).
5. Review [dataset eligibility](docs/ML_DATASET_RESEARCH.md) before the [ML pipeline](docs/ML_ARCHITECTURE.md).

## Repository boundaries

apps/web owns the browser and apps/api the Worker and room classes. packages/ui owns accessible primitives, packages/shared public contracts and packages/validation schemas. Keep grading logic private. database separates schema, migrations and reviewed seeds. machine-learning separates research, preparation, training, evaluation, local artifacts and inference validation. Cross-app tests live in tests, maintenance utilities in scripts and reviewed CI in .github/workflows.

Documentation describes proposals unless marked verified. No legacy code or data has been imported.
