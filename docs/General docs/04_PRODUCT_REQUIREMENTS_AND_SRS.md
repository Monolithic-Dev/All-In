# Product requirements and software requirements specification
**v2.0 | P0 | consenting adults, 2–12 per occasion**

## Goals and boundaries
Recover a voluntary at-risk group outing without disclosing private affordability or representing unverified offers as guarantees. P0 delivers one robust mobile-first end-to-end workflow, including safe no-plan outcome. Official minimum is prototype video; production system not required. Six friends with incompatible original plan; alternative with evidence; unanimous consent; changed fact revokes consent; new alternative recovered; simulated receipt. Do not promise price or seat inventory.

## Actors
| Actor | Can | Cannot |
|---|---|---|
| Host (also active member) | Create, issue/revoke invitations, edit shared event, freeze/reopen roster, choose search/result, propose candidate, see generic status, request local simulated receipt, close event | Read others' budget/preferences/meal/rejection, bypass consent, book externally |
| Member | Redeem own invite, submit/update private constraints, view own meal/cost, accept/decline current proposal, leave/delete | Edit others or host shared facts, infer who declined through API |
| System | Compute state, expire evidence, invalidate versions, enforce limits | Auto-accept or mutate provider |
| Researcher | Separately collect consented de-identified task outcomes | Access product budgets/provider raw data or link survey identity |
| Operator | Local fixture reset through dev-only CLI, redacted metrics | Public reset, raw logs, private read bypass |

## Functional requirements
Acceptance IDs match RTM. All writes require authorised active session except controlled create/redeem bootstrap, Origin+CSRF for authenticated writes, transactional validation/version checks.
| ID | Requirement | Acceptance |
|---|---|---|
| F01 | Create occasion: name max 80 chars, named area, date, original time/venue optional, 2–12 target size, approved context, expiry min(creation+24h,event start+2h), future start, date <=7 days for prototype | Host session established; invalid date/count/context errors; no GPS |
| F02 | Individual random one-use invite, expiry min(event expiry, issue+12h); freeze roster only 2–12 enrolled, target size matched, all submitted | Redeem exactly once; expired/revoked fail; token never logged or sent as referrer |
| F03 | Private input max total INR (0–10000 whole rupees UI, convert integer paise), acceptable meal, cuisine preferences, restrictions, local intervals, travel bounds, permission assertion | Own read/write only; missing unknown; decline allowed |
| F04 | Host freezes roster and bounded batch; private inputs become versioned snapshot; any material edit invalidates plan | Revision increments on changes not harmless UI; prior approvals ineffective |
| F05 | Adapter modes FIXTURE, STAGING, LIVE; explicit host search/details/check; normalized evidence separate from actual menu/capacity | Permanent mode label, no automatic external query; permission only |
| F06 | Dated permitted meal/charge/route/capacity evidence: amounts, taxes, fees, adequacy, restrictions, party size, validity and provenance | Unknown/stale/paid unclear -> conditional; cannot propose |
| F07 | Solver classify all active members' hard constraints, rank ≤3 feasible via minimal change and fairness. Never silently drop | Zero hard violations; robust no-plan/unknown |
| F08 | Propose feasible snapshot, each member private exact meal/cost and shared time, accepts/declines voluntarily | No others' budgets or reject counts, own plan only, stale version 409 |
| F09 | Atomic consensus on exact proposal hash, every active member accepted, unexpired facts | READY_SIM for fixture, REVIEW_NATIVE for approved nonfixture, not booked |
| F10 | Change repair price/availability/date/roster/input invalidates whole plan, generic status; bounded rerun only explicit host action | Reconfirm exact new version |
| F11 | Host creates local simulated receipt once per current READY_SIM proposal with idempotency | SIMULATED — no reservation made; duplicate same result |
| F12 | Withdraw/delete, event expiry, developer reset via local CLI, lifecycle | Remove private data, roster unfrozen, expiry purge |
| F13 | Safe explanations and next steps | Group generic status, own evidence only, no failing person |
| F14 | Separate consented outcome research outside product | Empty templates, no fake findings/provider analytics |
| F15 | Fixture replay + offline reliability, private sharing | Two browser contexts; no provider calls in fixture |
| F16 | Optional local intent parsing into explicitly confirmed fields | No LLM authority or dependency |
| F17 | Optional authorised read-only MCP path; host-only unless group display approved | Runtime discovery, schema/error checks, SDK security gate |
| F18 | Optional native handoff, user opens official app independently | No invented deep-link or booking outcome |

## State lifecycle
Single mutable occasion with monotonic revision and separate candidate/approval/receipt bindings. DRAFT is client-only; COLLECTING -> READY_TO_PLAN -> PLAN_PROPOSED -> READY_SIM -> SIMULATED. UNRESOLVED or NEEDS_EVIDENCE after solver; STALE after fact change. CLOSED/EXPIRED terminal. REPAIR user action, not hidden network. Nonfixture approved group flow uses REVIEW_NATIVE only when complete evidence and consent, otherwise conditional. Simulated receipt historical and superseded if plan changes. Declines generic UNRESOLVED, retry bounded. Roster change requires re-freeze.
```mermaid
stateDiagram-v2
 [*] --> COLLECTING
 COLLECTING --> READY_TO_PLAN: freeze
 READY_TO_PLAN --> NEEDS_EVIDENCE: unknown
 READY_TO_PLAN --> UNRESOLVED: no option
 READY_TO_PLAN --> PLAN_PROPOSED: propose
 PLAN_PROPOSED --> READY_SIM: unanimous fixture
 PLAN_PROPOSED --> REVIEW_NATIVE: unanimous approved
 PLAN_PROPOSED --> UNRESOLVED: decline
 READY_SIM --> SIMULATED: local receipt
 SIMULATED --> STALE: change
 PLAN_PROPOSED --> STALE: change
 READY_SIM --> STALE: change
 STALE --> COLLECTING: roster or input change
 STALE --> READY_TO_PLAN: evidence update
 NEEDS_EVIDENCE --> READY_TO_PLAN: new evidence
 UNRESOLVED --> READY_TO_PLAN: bounded retry
 REVIEW_NATIVE --> CLOSED
 SIMULATED --> CLOSED
```
All nonterminal states expire/close; transitions enforced server side. Exact expiry applies regardless of cleanup job.

## NFRs (targets, not measurements)
- N01 Integrity: integer paise; UTC instant/IST display; fail closed. Pure solver p95 <500ms for 30 venues×7 slots×12 members×20 bundles local synthetic benchmark.
- N02 Latency: fixture route p95 <1s; main page interactive target <2s local; provider timing separately measured if approved. Timeout 10s.
- N03 Correctness: zero hard constraint/consent violations in synthetic/property/E2E; version conflicts tested.
- N04 Security: object-level auth, safe DTOs, CSRF, hashed tokens, replay prevention, no provider writes or raw budget in other roles/logs. No critical/high exploitable known dependency issues on release.
- N05 Accessibility: WCAG 2.2 AA target where relevant; keyboard, visible focus/labels, contrast, reduced motion, screenreader announcements; 360px to 1440px.
- N06 Privacy: no third-party analytics, no public data, expiry/delete, no provider data retention/analytics outside permission. Inference bounded, not formal anonymity.
- N07 Recoverability: restart with durable fixture DB, dev reset; synthetic-only backup seeds; 15min fixture restore target, not production SLA.
- N08 Testability: fixed clock, deterministic seeds, isolated DB; unit/property/integration/E2E; private screenshots.
- N09 Maintainability: strict TS, lint, migrations, typed contracts, small modules; no premature microservices.
- N10 Cash target INR1500 excluding labour/devices; no paid API required.
- N11 Compliance: no public showcase without prior approval; no real booking/payment.

## Scope cut and done
Cut optional LLM, live/staging access (retain verified contract/stub), extra animations/images, merchant extension and analytics before cutting solver/consent/evidence/security. P0 done when fixture mode works in distinct sessions, price change, no plan, version conflict, safe receipt, accessibility and private walkthrough; test evidence captured. Potential research findings remain separate from software acceptance.
