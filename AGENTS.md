# QuizTantra working agreement

## Initial free production release

- The owner approved Phase 11, its GitHub push and initial free deployment. Read docs/PRODUCTION.md. Do not deploy the local Wrangler configuration. Never run production migrations, staging or owner provisioning in routine deployment jobs. Preserve staff MFA, approval gates, free limits and private data. Brevo remains deferred. Do not start Phase 12 or custom ML.

## Phase 11 learning workspace

- Owner approved Phase 11 implementation locally. Require owner-bound reads, released results and private revision notes. No ML, content expansion or Phase 12.
- Read docs/LEARNING.md. Keep practice suggestions optional and deterministic. Do not award new exam marks or XP for notebook retries. Keep analytics, exports and notes out of shared summaries. Regression-test unreleased and foreign attempts.

## Phase 10 content gate

- Phase 10 is approved and closed after manual verification. The owner subsequently approved Phase 11 and the limited production release. Custom ML remains deferred.
- Read docs/CONTENT.md. Keep deterministic exercises, authored concepts, translations and game variations separately counted. Preserve provenance, quarantine uncertain items and require explicit authenticated Super Admin review before publication. No private source material or keys in public assets.
- The revised initial scope is 50 meaningful standalone educational questions per subject, aiming for 20 Easy, 20 Medium and 10 Hard. Count suitable existing assessments and disclose shared pools. Do not count terminology, generated variations, repeated recall or game reuse toward the minimum. The former 10,100 target is retired.
- Keep edition 5 and earlier installed revisions stable. Larger expansion and ongoing editorial review are future work. Implementation closure does not authorize publishing, deployment, a GitHub push or starting another phase.

## Phase 3 content boundaries

- Phase 2 is approved. Stop after Phase 3 until the owner approves the examination engine. Keep authoring, public preview and future attempt execution separate.
- Read docs/STUDIO.md. Use versioned D1 migrations, immutable release references, conditional saves and Worker-enforced ownership. Never return solution fields in participant responses. Never publish unchecked imports, legacy material or unreviewed public drafts. Require a distinct moderator and record decisions. Only a Super Admin may self-review in the separate official bank, with explicit confirmation and an audit trail.
- Keep workbook parsing bounded and validate again on the Worker. Treat share links as credentials. Do not log link secrets, upload content or store real data in fixtures. Run the content and identity integration tests plus the browser suites.

## Phase 2 boundaries

- Use npm run dev from the root for the integrated app. Follow docs/LOCAL_DEVELOPMENT.md. Only use local QuizTantra D1 and isolated test bindings. Never deploy this local Wrangler configuration.
- Check sessions, roles, permissions, MFA and resource ownership on the Worker. Keep grants and invalidation atomic. Require verified TOTP enrollment before staff promotion. Keep owner setup local, time-limited and restricted to an existing verified email. Require recent password and TOTP authentication for sensitive changes. Preserve the password work factor and benchmark changes in workerd.
- Keep test inboxes loopback-only. Never log or commit passwords, tokens, cookies, secret bindings, local databases or browser traces. Run integration and account workflows alongside the public regression suite before accepting identity changes.

## Repository rules

- Work only inside the authorized QuizTantra workspace. Never modify the legacy repository, other projects or unrelated Cloudflare resources.
- Read docs/PROGRESS.md, docs/DEVELOPMENT_ROADMAP.md and docs/DECISIONS.md first. Follow the approved phase and stop at its gate. Never automatically begin another phase.
- Keep code typed, modular and maintainable. Prefer simple reliable designs. Deliver working behavior within scope. No decorative placeholders or fabricated users, data, metrics, tests or completion claims.
- Preserve privacy, security, mobile responsiveness and accessibility. Keep authorization, deadlines and scoring server-side. Never send unreleased keys to clients. Treat integrity and ML signals as advisory.
- Run appropriate tests before claiming completion, fix regressions, report skipped tests and blockers. Never silently downgrade a requirement.
- Update docs/PROGRESS.md after every phase and log architectural decisions in docs/DECISIONS.md. Distinguish proposals from observations.
- Never commit API keys, credentials, secrets, private datasets, node_modules, virtual environments, caches or unnecessary large artifacts. Clear notebook output of personal information. Commit reproducible ML training scripts and appropriate reviewed evaluation artifacts. Mark synthetic fixtures explicitly.
- Review staged paths and diff for unrelated files and secrets. Use meaningful commits. Verify origin is https://github.com/amankr421/quiztantra and push verified changes after each completed phase. Never force push, rewrite history or delete branches without explicit authorization.
- Never enable paid infrastructure without explicit authorization. Production deployment requires approval. Report inaccessible services and unresolved permissions.

## Permanent design requirements

- Paper Lab is approved. Follow docs/DESIGN_SYSTEM.md across modules. Reserve Sprint accents for optional games. Keep prototype controls out of production.
- Prioritize working features, question accuracy, security, reliability, privacy, accessibility, mobile usability and performance. Keep presentation independent of domain logic. Defer cosmetic refinement until the core modules work. Never defer usability or safety fixes.
- Create original typography, marks, illustrations, product previews and editorial compositions. Customize all reusable components including shadcn/ui. Study references for specific strengths without copying. Use React Bits selectively after license, accessibility and performance review.
- Avoid blue, indigo and violet branding, purple-pink gradients, glowing blobs, excessive glass, repeated three-card grids, unnecessary pills or rounding, emoji icons, generic marketing copy, decorative clutter and excessive animation. Never invent social proof or present planned functionality as live.
- Design mobile as a first-class composition. Review actual desktop and mobile screenshots, light and dark appearances, keyboard use, contrast, reduced motion and overflow. Keep marketing, student, exam, authoring, classroom, arena and admin experiences distinct. Prioritize clear navigation, accessibility, speed and distraction-free exams.
