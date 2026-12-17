# AllIn 2.0 — Definitive enterprise-style engineering dossier
**Version 2.1 documentation baseline | 17 December 2026 | Private team | Food for Thought 2.0**

## Decision
AllIn remains the chosen competition product. Original 14 general documents and eight expanded phase prompts remain intact as the approved product history. This dossier resolves implementation ambiguities and adds precise, machine-readable contracts and executable task-level specifications. It is not an app repository and no feature is claimed implemented. Do not substitute a new idea or stack.

## How to use this package
1. Read this file and docs/15_IMPLEMENTATION_DECISION_REGISTER.md. Those are the only explicit refinements to the earlier product/design contracts. Security doc10 remains strict; official authorised MCP runtime overrides all public-doc examples. Never assume a real provider capability, real cost, or actual attendance.
2. Read docs/01–14 in the sequence from README.md; use the new docs/16–24 as the detailed implementation reference.
3. Load ALL files into a private repository's docs directory (or point coding agent to this folder). Do not overwrite existing code or documents. Use root AGENT_BUILD_INSTRUCTIONS.md and **one phase at a time** from build_runbooks/. Each runbook extends, not replaces, the original phase. Preserve accepted phase work and migrations. Ask before broad architecture changes.
4. Use contracts/openapi.json as the proposed internal HTTP schema and contracts/schema_reference.sql as the relational reference. Generate Drizzle migrations from actual tested code; SQL is reviewable reference, not an executed migration. Contract tests compare implementation to these files. The contracts are for AllIn, NOT Swiggy endpoint definitions.
5. Run reference checks from verification/ as documentation verification only. Application tests are required separately. Empty research templates stay blank until actual consented data; synthetic examples are never research.
6. Use engineering_templates/ to record task completion, decisions, tests, release and incidents. Teammate review before merging private commits.

## Reading order
| Document | Purpose |
|---|---|
| [15_IMPLEMENTATION_DECISION_REGISTER.md](docs/15_IMPLEMENTATION_DECISION_REGISTER.md) | Approvals, refinements, exact integration constraints, state and privacy decisions |
| [16_DOMAIN_STATE_AND_TRANSACTION_SPEC.md](docs/16_DOMAIN_STATE_AND_TRANSACTION_SPEC.md) | Every domain, transitions, concurrency and write sequencing |
| [17_HTTP_CONTRACT_AND_CLIENT_BEHAVIOUR.md](docs/17_HTTP_CONTRACT_AND_CLIENT_BEHAVIOUR.md) | API schemas, errors, idempotency, request/response, polling, exact privacy boundary |
| [18_DATABASE_AND_SECURITY_OPERATIONS.md](docs/18_DATABASE_AND_SECURITY_OPERATIONS.md) | DB constraints, encryption, migration, lifecycle, rate caps, operations |
| [19_SOLVER_EVIDENCE_AND_MCP_IMPLEMENTATION.md](docs/19_SOLVER_EVIDENCE_AND_MCP_IMPLEMENTATION.md) | exact math, fixture walk-through, MCP boundary and stub protocol |
| [20_SCREEN_BY_SCREEN_EXPERIENCE.md](docs/20_SCREEN_BY_SCREEN_EXPERIENCE.md) | complete screen anatomy, UI details, error and responsive states |
| [21_TEST_CASES_AND_RELEASE_EVIDENCE.md](docs/21_TEST_CASES_AND_RELEASE_EVIDENCE.md) | test catalogue with steps and expected results, gates and QA |
| [22_DEPLOYMENT_AND_ENTERPRISE_READINESS.md](docs/22_DEPLOYMENT_AND_ENTERPRISE_READINESS.md) | deployment, CI, launch, monitoring, incidents, future production gates |
| [23_FIELD_RESEARCH_AND_SUBMISSION_EXECUTION.md](docs/23_FIELD_RESEARCH_AND_SUBMISSION_EXECUTION.md) | research operations, analysis and final submission evidence |
| [24_REQUIREMENTS_TO_ACCEPTANCE_MATRIX.md](docs/24_REQUIREMENTS_TO_ACCEPTANCE_MATRIX.md) | Invariant-to-phase-to-test traceability |
| [Internal OpenAPI](contracts/openapi.json) | machine-readable API baseline, design only |
| [Relational schema](contracts/schema_reference.sql) | PostgreSQL reference DDL, not a tested migration |
| [Build instructions](AGENT_BUILD_INSTRUCTIONS.md) | master coding agent prompt |
| [Runbooks](build_runbooks/README.md) | eight detailed phases with microtasks and gates |

## Fixed boundaries
P0: fixture-first voluntary adult group, exact evidence-based individual feasibility, privacy-preserving redacted group status, version-bound unanimous consent, repair, local simulated receipt. No external writes, real reservations, payments, group packages, automated restaurant support, public deployment, scraped data or live integration without approval. Actual real-world data and authenticated access outstanding. No guaranteed winning claim. 70/30 official rubric and Dec22 proposed deadline verified in prior source register (recheck portal; Dec17 now).

## Work split (two people)
A: Phase 00 then 01 vertical slice in ~6 person-hours target, followed by transaction/solver/refinement. B: campus research consented today then review UI and test baseline. After core running, divide privacy and UI work with a shared schema contract. Estimated 33–40 person-hours engineering excluding fieldwork and final artefacts; not a promise. Cut optional LLM, remote hosting, unnecessary visual flair and live access before reducing consent, privacy, evidence, tests or the working path. Feature freeze Dec20, record by Dec21, submit early Dec22 if deadline confirmed. If schedule already changed, do not assume date.

## Definition of finished
All eight runbooks accepted with test outputs and private commit hashes; canonical six-role fixture with evidence and changed price repair; zero hard constraint violations or cross-role private disclosures in tested cases; no external mutation; actual research collected or candid blocker; commercial model hypotheses labelled; video and PDF produced later using actual results and organiser-confirmed format. Production rollout is separate (doc22).
