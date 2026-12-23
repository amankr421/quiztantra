# QuizTantra working agreement

## Phase 2 boundaries

- Use npm run dev from the root for the integrated app. Follow docs/LOCAL_DEVELOPMENT.md. Only use local QuizTantra D1 and isolated test bindings. Never deploy this local Wrangler configuration.
- Check sessions, roles, permissions, MFA and resource ownership on the Worker. Keep grants and invalidation atomic. Require verified passkey enrollment before staff promotion. Preserve the password work factor and benchmark changes in workerd.
- Keep test inboxes loopback-only. Never log or commit passwords, tokens, cookies, secret bindings, local databases or browser traces. Run integration and account workflows alongside the public regression suite before accepting identity changes.
- Stop before Phase 3 until explicitly authorized.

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
