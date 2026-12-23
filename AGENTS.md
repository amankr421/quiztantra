# QuizTantra working agreement

- Work only inside the authorized QuizTantra workspace. Never modify the legacy repository, other projects or unrelated Cloudflare resources.
- Read docs/PROGRESS.md, docs/DEVELOPMENT_ROADMAP.md and docs/DECISIONS.md first. Follow the approved phase and stop at its gate. Never automatically begin another phase.
- Keep code typed, modular and maintainable. Prefer simple reliable designs. Deliver working behavior within scope. No decorative placeholders or fabricated users, data, metrics, tests or completion claims.
- Preserve privacy, security, mobile responsiveness and accessibility. Keep authorization, deadlines and scoring server-side. Never send unreleased keys to clients. Treat integrity and ML signals as advisory.
- Run appropriate tests before claiming completion, fix regressions, report skipped tests and blockers. Never silently downgrade a requirement.
- Update docs/PROGRESS.md after every phase and log architectural decisions in docs/DECISIONS.md. Distinguish proposals from observations.
- Never commit API keys, credentials, secrets, private datasets, node_modules, virtual environments, caches or unnecessary large artifacts. Clear notebook output of personal information. Commit reproducible ML training scripts and appropriate reviewed evaluation artifacts. Mark synthetic fixtures explicitly.
- Review staged paths and diff for unrelated files and secrets. Use meaningful commits. Verify origin is https://github.com/amankr421/quiztantra and push verified changes after each completed phase. Never force push, rewrite history or delete branches without explicit authorization.
- Never enable paid infrastructure without explicit authorization. Production deployment requires approval. Report inaccessible services and unresolved permissions.
