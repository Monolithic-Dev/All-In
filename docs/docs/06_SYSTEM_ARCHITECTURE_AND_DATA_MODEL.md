# System architecture (HLD, LLD and data model)
## Context
One Next.js Node process and Postgres; fixture-first. Host and participants each use independent browser sessions. Read-only Dineout access optional after allowlist; separate host OAuth session in memory. Research forms independent. No Swiggy writes. Architecture:
```mermaid
flowchart LR
 H[Host browser] --> W[Next.js web and API]
 M[Member browsers] --> W
 W --> A[Auth / CSRF / role-specific DAL]
 A --> E[Occasion and consent services]
 E --> D[(Postgres: versioned local data)]
 E --> S[Pure constrained planner]
 E --> V[Evidence validation]
 V --> F[Fixture / permitted manual evidence]
 V --> P[Session-scoped read adapter]
 P -. approved host read only .-> X[Swiggy Dineout MCP]
 S --> E
 E --> R[Simulated receipt / native handoff]
 Q[Separate consented research forms] --> Z[Anonymous aggregates]
```
No group cross-account provider credential sharing. Live result stays host-only unless specific permission permits group sharing. Group fixture flows do not depend on live data. Local DB only private app data, synthetic/manual allowed facts. Do not persist provider raw response or derived items without permission; memory-only live candidates, invalidate on restart. Approved real-data collaboration requires DPA/data residency and partner decision; not P0.

## Domains
| Module | Responsibility | No dependency on |
|---|---|---|
| occasions | host create/shared fields/roster freeze and event revision | provider / UI |
| participants | one-time invite redemption, private constraint CRUD, withdrawal | solver |
| evidence | validate/scoped fact sources and expiry; no "unknown -> zero" | LLM |
| planning | pure solve(), rank(), compare to original; no I/O | database / network |
| consent | proposed plan integrity, individual acceptance, invalidation | provider write |
| receipts | local idempotent receipt, no external order | external checkout |
| adapters | explicit host-only search/details/slots, schema normalization | private member data |
| auth | session lookup, role/occasion checks, Origin+CSRF | UI |
| telemetry | request IDs, counts/durations/errors only | raw input or provider body |

## Entity relationship (proposed relational schema)
```mermaid
erDiagram
 OCCASION ||--o{ MEMBER : includes
 OCCASION ||--o{ INVITE : issues
 MEMBER ||--o{ SESSION : owns
 MEMBER ||--o| PRIVATE_INPUT : provides
 OCCASION ||--o{ FACT_BATCH : freezes
 FACT_BATCH ||--o{ FACT : contains
 OCCASION ||--o{ PLAN : versions
 PLAN ||--o{ ASSIGNMENT : allocates
 MEMBER ||--o{ ASSIGNMENT : receives
 PLAN ||--o{ APPROVAL : receives
 MEMBER ||--o{ APPROVAL : signs
 PLAN ||--o| SIM_RECEIPT : records
 OCCASION ||--o{ IDEMPOTENCY : scopes
```
All primary IDs UUID generated server; timestamps timestamptz. Use bigint/integer paise with explicit bounds; integer serialization safe within validated ranges. Database enums state/mode/source; CHECK for valid fields, foreign keys + cascade. All table references scoped by occasion using composite FK or validated joins.

| Table | Fields and constraints |
|---|---|
| occasion | id PK, title, area_label, target_size check 2..12, original_label nullable, original_start nullable, planned_start, approved_context bool, mode enum FIXTURE/STAGING/LIVE, state enum, rev bigint default 1, locked_roster bool, batch_id nullable, current_plan_id nullable, repair_attempts int default 0, expires_at, created_at, updated_at; host member must belong to same occasion; no campus address |
| member | id, occasion_id, role HOST/MEMBER, status ACTIVE/WITHDRAWN, created_at; partial unique host per occasion; no public alias display needed; cap active count by event lock |
| invite | id, occasion_id, token_hash unique, expires_at, redeemed_at, revoked_at, created_at; one use, one member; target cap |
| session | id, member_id, token_hash unique, expires_at, last_seen, csrf_hash, revoked_at; cookie bearer token random; no email/OTP |
| private_input | member_id unique, occasion_id, encrypted_payload bytea, iv bytea, auth_tag bytea, key_id, input_version int, confirmed_at; cipher includes budgetPaise, meals tags, preferences, restrictions, time window, route bounds and permission; AES-GCM AAD member+occasion+version; never query on plaintext |
| fact_batch | id, occasion_id, rev_created, mode, source_set, created_at, expires_at, batch_hash; immutable bounded set; synthetic/manual scope only; provider memory-only |
| fact | id, batch_id, category MENU/CHARGE/ROUTE/SLOT/CAPACITY/DIET, evidence_ref non-sensitive, payload_json validated, provenance FIXTURE/MANUAL, observed_at, expires_at, contested flag; no raw MCP |
| plan | id, occasion_id, rev, batch_id, shared_plan_json (venue/time labels only; no private values), internal_hmac, valid_until, state ACTIVE/SUPERSEDED, created_at; exact proposal per revision, new proposal increments event rev |
| assignment | plan_id/member_id unique, encrypted_payload, iv, auth_tag, key_id; private bundle ID/total/time bounds/meal description and evidence refs; cascade delete member assignments on withdraw/delete |
| approval | plan_id/member_id unique, rev, decision ACCEPT/DECLINE, decided_at; only actor can access own value, deletion on member withdrawal; never expose count or statuses to host |
| sim_receipt | id, plan_id unique, occasion_id, rev, created_at, public_summary_json (fixture label, venue and time, not money/private count), superseded_at nullable; local reference prefix SIM-, never orderId |
| idempotency | actor_member_id, occasion_id, key_hash, action, request_digest (keyed HMAC), resulting_receipt_id nullable, created_at, expires_at; unique actor+action+key; no private request/response cache |
 
Actual provider session snapshots, adapter handles and OAuth credentials memory-only, TTL ≤ task duration (e.g. 15 minutes or provider expiry whichever earlier). Do not reuse across sessions; user may disconnect; memory lost -> invalidate current live plan and re-read with explicit action. Nonfixture P0 host-only discovery, no persistent group proposal unless authorised; optional native handoff is manual. For approved group mode, implement separate ephemeral plan storage before activation and review persistence restrictions; no production group mode implied by schema.
 
## Concurrency and revision rules
1. Every material write begins transaction, SELECT occasion FOR UPDATE, check session belongs to active member and expiry, check expectedRev. Validate DTO and constraints. Every action that changes roster, inputs, facts, original intent, batch, slot or proposed candidate increments rev, marks previous plan superseded and receipt superseded if any, clears current pointer before new state. Approval records may be deleted to minimise rather than kept; never reuse.
2. Freeze validates target size, active adults and submitted private inputs; membership immutable until explicit reopen or withdrawal (automatic unlock). Read solver snapshot with all private inputs decrypted only transiently server-side. Solve outside DB transaction; on proposal write, lock and check event rev and batch hash again. Rank and compare from fixed immutable snapshot; verify result server-side not client-provided costs. Store encrypted assignments; HMAC-SHA256 canonical plan facts, roster IDs sorted, solver version, revision, cost/timing evidence references and private assignments (not expose digest externally if not needed). Return opaque planId+rev. New proposal increments rev and binds new current plan.
3. Accept transaction: lock occasion, read current plan and membership; check planId, expectedRev, evidence valid_until, all active roster/input versions; actor own assignment only. Insert own decision idempotently (repeat same accepted rev returns success), don't increment rev. If all active accepted exact current proposal and no expiry, set READY_SIM/REVIEW_NATIVE. Decline sets UNRESOLVED, supersedes plan, increments rev and prevents reuse. Withdrawal/deletion purges encrypted row and assignments and changes event.
4. Sim receipt transaction: verify host, fixture mode, active current same rev, time and evidence valid, unanimous acceptance; same actor/key request returns existing valid receipt, mismatched digest -> 409; unique planId prevents races. If superseded, same key returns explicit superseded state, never fresh receipt. No external side effect.
5. Read status checks expiry/validity even if job hasn't run. Generic status does not report member input count, approval count or failed person's identity. Host may see number of enrolled members to manage roster but not which submitted/declined. Browser pages revalidate on focus; stop polling offscreen/terminal. No sensitive content cached.

```mermaid
sequenceDiagram
 participant H as Host
 participant S as API / transaction
 participant P as Planner
 participant D as Postgres
 participant M as Member
 H->>S: Freeze and solve(expectedRev)
 S->>D: Lock, verify roster, snapshot rev
 S->>P: Private snapshot, dated facts
 P-->>S: Feasible candidates or unknown
 S-->>H: Redacted candidate summaries
 H->>S: Propose(candidateId, expectedRev)
 S->>D: Lock, recompute, persist exact revision
 M->>S: GET own assignment
 S-->>M: Private cost and meal / shared timeline
 M->>S: Accept(planId, expectedRev)
 S->>D: Lock, own decision, unanimity
 S-->>H: Generic READY_SIM status on poll
 H->>S: Simulate with idempotency key
 S->>D: recheck, insert once
 S-->>H: SIM receipt (not booked)
```
Repair happens by same path. For synthetic demo, controlled scenario update endpoint only in fixture developer mode with auth, disabled outside local demo; normal input change is enough to demonstrate repair (avoid privileged hidden manipulation). Choose change injection via CLI or fixture-specific visible demo controls, never label live.

## Data lifecycle and migrations
Migrations: 0001 identity/occasion/roles, 0002 private input/encryption/constraints, 0003 evidence/plans/approvals/receipt, 0004 idempotency and indexes. Unique constraints enforce replay. Index membership occasion,status; plans occasion,rev; sessions hash/expiry; invites hash/expiry; events expiry. Scheduled purge every 15min and lazy expiry checks. Delete raw private values and dependent assignments at expiry or withdrawal; delete entire event at expiry (including receipts unless explicit local fixture replay necessary). Delete sessions/tokens, in-memory MCP connections, backups per retention. Never use production budgets in seed. Synthetic DB protected from mixing with real data; use separate env/config/DB. All event times UTC; local displayed Asia/Kolkata; validate ISO offsets on API; route durations integer minutes. Dates up to 7 days for prototype, no cross-day scheduling by default (reject/mark unsupported).
