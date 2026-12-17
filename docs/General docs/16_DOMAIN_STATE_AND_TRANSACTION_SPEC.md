# Domain model, state machine and transaction contracts
## Module ownership
| Domain | Entities and services | Outputs and dependencies |
|---|---|---|
| auth | createSession, requireActor, logout, verifyOrigin, verifyCsrf, revokeExpired | Actor {sessionId,memberId,occasionId,role}; server only |
| occasions | create, readShared, patch, freeze, reopen, repair, close, expire | Shared DTO; uses participant completeness, invalidation service, repository |
| participants | issueInvite, revokeInvite, redeemInvite, readOwn, updateOwn, leave | invite URL returned once, own constraints; never list inputs |
| evidence | fixture catalog, search/details/slots, createBatch, validateFact, applySyntheticChange | source labels, immutable batch hash, no private member data |
| planning | snapshot, classify, solve, rank, storeSolveRun, propose | pure function for feasibility; server projection only; no I/O solver |
| consent | readOwnAssignment, decide, invalidate, checkUnanimity | own decision + shared state; no counts |
| receipts | simulate, readSharedReceipt | local SIM reference, no transaction |
| research | no app domain in P0 | separate consented CSV and analysis, never linked to app identity |

## State transition table
All mutation commands transactional, require active occasion and session except bootstrap. Test exact old rev except exact idempotent receipt duplicate (D13). Every material rev change invalidates active proposal and receipts if any. All nonterminal can close (host or host withdrawal); any event expires synchronously.
| Action | From | Preconditions | To | Revision |
|---|---|---|---|---|
| create | none | adult, approved, fixture, valid start and target | COLLECTING | 1 |
| issue/revoke invite | COLLECTING | host, outstanding+active <= target, valid expiry | COLLECTING | unchanged |
| redeem | COLLECTING | unused unexpired token, active count < target | COLLECTING | +1 |
| own update | any active P0 | actor member, strict own input, material diff | COLLECTING | +1; identical no change |
| patch shared | active | host, no shrink below active, valid final date/context | COLLECTING | +1; revoke pending invites on target/context material change |
| leave nonhost | active | actor, own | COLLECTING | +1; remove own data/session |
| freeze | COLLECTING | exact target, active 2–12, all confirmed, source-independent own assertions | READY_TO_PLAN | +1 |
| create batch | frozen planning, stale, unresolved or receipt history | host explicit vetted evidence, immutable new batch, no mixed source mode | READY_TO_PLAN | +1 |
| solve | READY_TO_PLAN (exact cache replay also NEEDS_EVIDENCE/UNRESOLVED if rev and batch unchanged and still valid) | frozen, scoped batch, valid snapshot, quota/cooldown | READY_TO_PLAN on pass; NEEDS_EVIDENCE or UNRESOLVED otherwise | unchanged |
| propose | READY_TO_PLAN | from current solve run, recompute PASS at now, valid | PLAN_PROPOSED | +1 |
| accept | PLAN_PROPOSED or READY_SIM duplicate | active exact plan rev/valid facts/assignment/server hmac verify | PLAN_PROPOSED or READY_SIM unanimously | unchanged |
| decline | PLAN_PROPOSED or READY_SIM | active exact current proposal; no decline after local SIM (edit/withdraw instead) | UNRESOLVED | +1 |
| simulate | READY_SIM; SIMULATED exact retry | host, fixture, exact proposal, unanimous, idempotency | SIMULATED | unchanged |
| evidence expires/changes | active with proposal/receipt | invalidated/clock | STALE | +1 materialised once on mutation/cleanup |
| reopen | frozen active | host explicit | COLLECTING | +1 |
| repair | STALE/UNRESOLVED/NEEDS_EVIDENCE | host, roster still frozen, eligible new evidence or reuse valid, no hidden network | READY_TO_PLAN (or generic unavailable if quota) | +1 only if material new state/snapshot; exact retries do not reset cooldown |
| close | active | host | CLOSED (purge) | terminal |
| expire | any | now >= expiry | EXPIRED (purge) | terminal |

State is not a permission. Check actor role/ownership before loading pointers or private rows. A member can withdraw even when planner exhausted. No state transition to BOOKED/PAID. REVIEW_NATIVE reserved for later approval, not exposed in fixture UI. Read-only discovery does not transition group state or invoke solve. Frozen roster doesn't mean participants can't leave.

## Transaction algorithm
Use DB transaction and one per-occasion row lock as serialization boundary. Avoid lock inversions: read session token hash (no lock), derive event ID; lock occasion; re-check session/member active, expiry, exact current rev; lock/update child rows in stable order. Invite redeem token lookup first, then lock event, recheck invite unused and lock invite. Close/purge job uses same event lock, never global delete without scope. Use parameterised query. SQL constraints catch duplicates; convert expected constraint conflict to generic 409, not stack/database details. Retry transient DB deadlock at most once only if operation idempotent or transaction proved rolled back; do not retry unknown external effects (none in P0). Rollback atomically on any error.

### Command pseudocode
```text
mutate(actor, id, expectedRev, operation):
  transaction:
    o = select occasion for update where id=actor.occasionId
    recheck actor session + member + role
    expire check at transaction decision time
    materialise expired plan if needed (supersede + rev)
    require expectedRev == o.rev else STALE_REV
    validate DTO and allowed state
    execute operation
    return projected response only
```
When expiry invalidation produces conflict, commit that invalidation and return 409 outside transaction rather than throwing and rolling back stale update; or avoid state update and use effective state, exact same safety. Choose one approach and test. Clock injected only for fixture test.
 
### Snapshot/solve/proposal
1. Under event lock check current rev, frozen and exact roster. Resolve eligible batch with expiry/source. Build sorted member ids/inputVersion, shared intent hash, batch hash/solver version; decrypt own inputs transiently. Acquire quota with unique fingerprint, pending run record. A repeated pending fingerprint returns retryable generic busy; persisted settled result reused until valid. New run consumes quota even if result no plan; failures do not replenish because oracle probing. No provider network.
2. Release lock, run pure solver within bounded workload. On finalize lock event, compare rev/roster/inputVersions/batch/expiry, discard stale results. Persist only redacted summaries (candidate handle→fixture candidate identity; no cost, score, count or private result). Pending run failure safe, quote expiry invalidates.
3. Propose accepts opaque candidateId from current settled run. Recompute same candidate from current snapshot; compare again after lock, reject stale/unknown. Sort canonical plan fields and version; bind exact plan via server HMAC, store per-participant encrypted assignment. New rev and active plan pointer in one transaction, no old approvals. No automatic acceptance by host.
4. Consent check all active members on exact plan & rev; compare against encrypted assignments/input versions; current evidence expiry; material changes cannot commit concurrently without same lock. Accept inserts unique member+plan. Decline sets generic state and supersedes. No partial ready status, no counts.
5. Simulate: host only, fixture mode, current ready and exact receipt request. Scope key hash + HMAC request digest, unique plan receipt; return existing valid receipt on retry, not new. Prior superseded receipt only from exact key or safe history GET (D13). UI no order ID. 
6. Withdrawal, close, purge: invalidate affected current plan, remove private input and assignment/approvals, revoke session and delete scoped rows. Close deletes event and related rows; after response show terminal local route. No actual reservation exists.

## Invariant list (testable)
I01 one active host also active roster participant; 2–12 when frozen; active count within target. I02 one-use invite. I03 independent session/actor; no user-supplied memberId. I04 every shared DTO allowlisted, no private data, scores or approval/input counts. I05 no PASS unless all hard constraints and evidenced fields. I06 no proposal if unknown/unresolved. I07 candidate handle belongs to exact current run. I08 each plan exactly one assignment per active member; immutable HMAC. I09 accept and release exact rev; no automatic acceptance. I10 edit or expiry invalidates approval; stale never becomes ready. I11 at most one simulated receipt per plan, no external effect. I12 after purge no private values in DB/logs/browser. I13 no provider calls in fixture; authorised reads host only. I14 bound solve quota + cooldown. I15 no paid/redeemable deals. I16 safe no-plan and explicit decline/withdraw allowed. I17 UTC instants, IST display, no midnight-crossing supported. I18 known zero distinct from missing. I19 source mode immutable, no silent fallback. I20 documented demo is fictional.
