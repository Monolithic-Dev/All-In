# Final acceptance ledger

This ledger is deliberately conservative. `PASS` means the named evidence exists for the current branch; `NOT RUN` and `BLOCKED` are not release passes.

| ID | Gate | Status | Evidence / next action |
| --- | --- | --- | --- |
| T01 | Clean setup | PASS | CI run 50732587199: fresh GitHub checkout and `pnpm install --frozen-lockfile` |
| T02 | Environment validation | PASS | `tests/unit/env.test.ts` |
| T03 | Migration | PASS | CI run 50732587199: `pnpm db:migrate` against the isolated PostgreSQL service |
| T04 | Health/readiness | NOT RUN | Run `/healthz` and `/readyz` after migration |
| T05 | Password storage | PASS | `tests/unit/crypto.test.ts` and password module |
| T06 | Input validation | PASS | Unit route and schema tests |
| T07 | Origin/CSRF | PASS | `tests/unit/securityHeaders.test.ts` and occasion tests |
| T08 | Cookie flags | NOT RUN | Browser header inspection required |
| T09 | IDOR protection | PASS | CI run 50732587199: privacy integration and adversarial privacy E2E passed |
| T10 | Error envelopes | PASS | `tests/unit/httpResponse.test.ts` |
| T11 | Privacy canary | PASS | `tests/unit/privacyCanary.test.ts` |
| T12 | Encryption/AAD | PASS | `tests/unit/crypto.test.ts` |
| T13 | Private input isolation | PASS | `tests/unit/privateInputFreeze.test.ts` |
| T14 | Expiry boundary | PASS | `tests/unit/expiryBoundary.test.ts` |
| T15 | Session revocation | PASS | Occasion lifecycle tests; account-session tests added on this branch |
| T16 | Purge behavior | PASS | `tests/unit/purgeExpired.test.ts` |
| T17 | Primary research | BLOCKED | No consented research dataset is present |
| T18 | Survey reporting | BLOCKED | Templates are blank; collect and de-identify data |
| T19 | Paired concept tasks | BLOCKED | No recorded observations are present |
| T20 | Venue permission | BLOCKED | No permissioned venue evidence is present |
| T21 | Economics scenarios | PASS | `docs/verification/economics.py` is reproducible and hypothetical |
| T22 | Solver arithmetic | PASS | Solver and money/time unit suites |
| T23 | Unknown evidence | PASS | Feasibility and solver suites |
| T24 | Capacity constraint | PASS | Solver and vertical integration suites |
| T25 | Dietary constraint | PASS | Solver and feasibility suites |
| T26 | Time window | PASS | Money/time and solver suites |
| T27 | Deterministic ranking | PASS | Rank and solver suites |
| T28 | Quota/cooldown | PASS | `tests/unit/solveQuota.test.ts` |
| T29 | Stale revision | PASS | Repair and planning route suites |
| T30 | Changed-price repair | PASS | CI run 50732587199: `tests/integration/repair.test.ts` passed |
| T31 | Consent transition | PASS | CI run 50732587199: vertical and six-context journeys passed |
| T32 | Simulated receipt | PASS | CI run 50732587199: vertical and six-context receipt journeys passed |
| T33 | Host vertical journey | PASS | CI run 50732587199: `tests/e2e/vertical.spec.ts` passed |
| T34 | Six-context journey | PASS | CI run 50732587199: `tests/e2e/six-context-journey.spec.ts` passed |
| T35 | Fixture provider boundary | PASS | Adapter allowlist/unit evidence |
| T36 | MCP stub contract | NOT RUN | Start stub and record tools/list/tools/call |
| T37 | Live MCP authorization | BLOCKED | Requires official Swiggy authorization |
| T38 | Live MCP schema | BLOCKED | Requires authorized provider runtime |
| T39 | No provider writes | PASS | Fixture adapter and allowlist boundary |
| T40 | Responsive/accessibility | PASS | CI run 50732587199: 360/390/768/1440 viewports, 200% zoom, keyboard labels, and reduced motion passed |
| T41 | Solver performance | PASS | `pnpm benchmark:solver`: `30x7x12x20`, median `0.0042 ms`, p95 `0.0075 ms`, `n=50400` (i7-13620H, 16 cores, Node v26.5.0) |
| T42 | DB concurrency | NOT RUN | Run isolated PostgreSQL concurrency rehearsal |
| T43 | Restart persistence | NOT RUN | Stop/start app and verify saved synthetic state |
| T44 | Privacy browser audit | PASS | CI run 50732587199: `tests/e2e/privacy.spec.ts` passed |
| T45 | Fixture CLI price change | NOT RUN | Run guarded CLI rehearsal |
| T46 | OpenAPI runtime conformance | PARTIAL | `tests/contract/openapiRuntimeConformance.test.ts` verifies `/healthz` and `/readyz` runtime envelopes against `docs/contracts/openapi.json`; authenticated cookie-scoped routes still need runtime tests |
| T47 | Clean-clone release rehearsal | NOT RUN | Follow `RELEASE_RUNBOOK.md` |
| T48 | Repair browser journey | PASS | CI run 50732587199: six-context superseded-plan repair, re-consent, and receipt journey passed |
| T49 | Duplicate active session guard | PASS | CI run 50732587199: active-session guard unit coverage passed in the full unit suite |
| T50 | Final regression/submission bundle | BLOCKED | Requires T17, T33–T48 and real artifact verification |

## Current verdict

The fixture implementation has meaningful automated coverage, and CI now proves the core fixture journeys. The complete phasewise acceptance gate is still not satisfied: research, live provider authorization/schema, runtime OpenAPI conformance, clean-clone release rehearsal, and several operational measurements remain open. Do not convert this ledger to a full release claim while any `NOT RUN`, `UNPROVEN`, or `BLOCKED` status remains.

