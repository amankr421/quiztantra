# Architecture decision log

2026-12-23 · Phase 0. Proposed decisions can be revised at their listed gates. Append superseding entries with rationale and impact.

|ID and status|Choice and rationale|Revisit trigger|
|---|---|---|
|01 recorded|Greenfield main with npm workspaces. Legacy assets stay outside the tree to keep solutions private and provenance clear|Phase 3 rights review|
|02 proposed|One static asset and Hono deployment minimizes cookie and routing complexity. Reserve quiztantra-api as deployable, quiztantra as site identity|Phase 1 routing spike or separate host requirement|
|03 proposed|D1 relational history and one SQLite writer per room avoid conflicting autosaves. Eventual reports require reconciliation|Phase 5 adversarial concurrency and cost tests|
|04 required|Immutable publication and server-only scoring protect assessment reproducibility|Any new question type must pass release tests|
|05 open|Dedicated hashing feasibility before password release. Managed provider needs approval if local runtime fails|Phase 2 CPU and memory evidence|
|06 proposed|25-seat controlled pilot, budget-aware admission and no storage subscription|Measured usage and owner review before expansion|
|07 required|Disclosed observation with human review. No covert monitoring, automatic guilt or adaptive official scoring|Institutional and accessibility review before real exams|
|08 proposed|Train locally, export small parameters and retain baselines. Avoid restricted data in production|Phase 8 rights review and Phase 10 parity|
|09 deferred|No email vendor activation, R2, paid services, production resources or external data acquisition in Phase 0|Obtain applicable owner approval at integration gate|

Open owner decisions include Phase 1 authorization, target learner ages and jurisdictions, retention and accommodation rules, legacy content rights, sender identity, provider approvals, dataset scope and eventual deployment domain. Resolve each before the affected feature handles real data.
