# Constrained planning, fairness, repair and AI methodology
## Scientific/engineering contribution
Group recommenders already use least misery, average, voting and consensus (E06/E07). We adopt them only after hard feasibility, and add a recovery-oriented objective tied to an original outing. Novelty is product mechanism, not mathematical invention. No trained model/dataset required; synthetic canonical cases + consented research outcomes. Treat food tags as declared, not medical verification. Exact candidate enumeration for independent per-person meal bundles, no sharing/discount complexity.

## Inputs
Active fixed participant set I, candidate venue-slot pairs C, per-person bundles B(i,c) that meet declared acceptable meal type and verified dietary requirements. Budget b_i integer paise, personal permission true, window [a_i,z_i], optional approved returnBy, outbound/return upper durations, transport upper cost. Original venue/time/occasion preferences O, evidence expiry/source. Each candidate has capacity for roster (independent confirmation; slot inventory cannot prove), slot start t_c, attendance duration upper d_c, buffer q_c; known date and evidence. Use timestamps UTC integer epoch minutes (reject non-minute intervals or round outward; IST display); no crossing midnight. Costs integer paise, no float discounts. Require non-negative capped inputs and safe integer math.

For each bundle m, total upper U(i,c,m) = meal subtotal upper + taxes upper + mandatory fee upper + allocated travel upper + nonredeemable booking cost upper. Redeemable or paid deals excluded from P0; separate named flags, if unknown fail conditional. All-inclusive quotes permit other components zero only with explicit evidence. Optional extras outside plan, no hidden mandatory amounts. No need to maximise savings, no unsafe meal advice; member accepts appropriate complete meal and can decline. No "small meal to fit budget" manipulation.

Time: departure earliest required from member availability a_i and confirmed outbound upper: t_c - outboundUpper >= a_i. Return upper R_i = t_c + d_c + returnUpper_i + q_c <= min(z_i,returnBy_i if set). If day scholar no campus return rule, use member-confirmed own window. Require permission explicitly for outing; no plan if prohibited. Route estimates manually provided with bounds and label; not navigation or actual guarantee.

## Three-valued feasibility
Facts evaluated as PASS, FAIL, UNKNOWN. Missing, expired, contested, paid unclear, invalid source, unsupported restriction, absent actual party capacity -> UNKNOWN; known infeasible -> FAIL. A bundle FAIL if any known hard violation, UNKNOWN if no FAIL but at least one unknown, PASS otherwise. Member PASS if at least one passing bundle; FAIL if every bundle known fails (empty adequate options proven), UNKNOWN otherwise. Candidate FAIL if any member known fails, any shared constraint fails, or permission false. Candidate UNKNOWN if none fails and at least one unknown. Candidate PASS iff all and shared facts pass. Never show conditional as bookable or ask for unanimous approval. Fixture PASS only means feasible under synthetic facts; UI must label. Explicit no-plan or incomplete-evidence status when no passing candidate. Don't publish individual counts/reasons. If facts expired, treat unknown and require fresh input; stale approval invalid.

## Ranking and deterministic tie-breaking
For each PASS candidate and member choose a PASS independent bundle by max preference satisfaction (integer score 0..100 from explicitly ranked cuisine/meal tags, neutral default 50), then smaller U, then stable bundle ID. Preference not a hard constraint unless confirmed. Because bundles independent and no shared coupling, per-person argmax maximises each individual score; no need for MIP. Candidate priority lexicographic:
1. minimal change to original: venueChange (0/1) then absolute start delta minutes, capped by acceptable windows. If no original venue/time, neutral. Weight order explicit team choice; user may prefer time preservation later; P0 fixed public policy.
2. maximise min_i score_i (least misery) then sum_i score_i.
3. prefer more reliable evidence (all PASS; non-expiring long enough), then stable venue/slot IDs. No score, per-person counts, budget slack, exact inferred threshold or rejection reason in group response. No ranking to increase spend. Candidate set fixed, ≤3 returned. Exposing results leaks some information inherently; cap 3 rounds per event, cooldown ≥60s on new solve batch, throttle invite + host actions; cached same rev/batch, same result. Participants can edit their own values but event rev reset and approval; no host filtering by arbitrary price or repeated threshold probing. Host sees generic "plan needs revision" not who rejected. Never show shared money totals/min budget for P0. Members only see own estimated costs. All actors may still infer affordability, disclose limitation.

Pseudocode:
```text
solve(snapshot, now):
  assert roster fixed and active size within [2,12]
  for candidate in bounded immutable batch:
    shared = verify permission, slot, capacity, evidence expiry
    for member:
      if own permission false: member FAIL
      else classify bundles using hard money, meal, time, evidence
      choose best PASS bundle by (score desc, upper asc, id asc)
    status = AND(shared, all member statuses)
    if PASS: privately construct assignments, compute rank
    else store safe aggregate class only (no actor detail in shared DTO)
  sort PASS lexicographically, return at most 3 redacted summaries + internal handles
  if no PASS: generic NEEDS_EVIDENCE when an UNKNOWN candidate, else UNRESOLVED
```
O(|C|*|I|*M + |C| log |C|) with per-member single scan argmax; O(|C|*|I|) assignments if store all, bounded size. Candidate cap fixture 30 venues×7 slots ×12 ×20 = 50,400 bundle checks. No mixing LIVE and FIXTURE. Strict runtime schema validation and deterministic canonical serialization.

## Repair
Changed input or facts invalidate exact original plan and approvals. Recompute candidate feasibility for new revision from immutable evidence batch revalidated/replaced only explicitly. Minimise distance from original occasion, not from unaffordable cap; if prior plan remains feasible after changed fact, must still reapprove exact new plan. If no PASS, choose no outing or independently propose different dates/venue only under group-approved new event revision. Do not split group automatically. Approval is consent not mere predicted satisfaction. Hash binds all resulting private amounts, validity, plan and revisions; HMAC server secret, don't expose digest as budget oracle.

```mermaid
flowchart TD
 A[Original occasion] --> B[Freeze roster and candidate evidence]
 B --> C[Hard feasibility]
 C --> D{All member and shared facts PASS?}
 D -- no, unknown --> E[Need evidence / unresolved]
 D -- yes --> F[Minimal change then worst-member fairness]
 F --> G[Individual private review]
 G --> H{Unanimous current version?}
 H -- no --> E
 H -- yes --> I[Local simulated receipt]
 J[Material change] --> K[Supersede plan / clear consent]
 K --> B
```
 
## Intent and explanation
"AI" = deterministic constrained recommendation/planning plus optional parser (not core). Natural language example "Saturday lunch, back by 3, vegetarian" -> local rules timezone/keywords output tentative fields with unknowns. Confirm explicit date/window and restriction; don't parse budget from other users, don't interpret provider text as instruction. No external LLM P0. Optional local constrained JSON parser with strict schema, human confirmation, confidence/ambiguity abstention, no ability to call actions. Explanations templated only from safe facts, e.g. "This option preserves the lunch window; your meal estimate includes travel." Never say "because someone can only afford X". Never claim guarantee; structure evidence. 
## Evaluation
Compare (a) host manual search (b) simple anonymous poll + same candidates, (c) robust solver with repair; equal info/available alternatives; compare all-group successful completion, hard violation rate, decision latency, failed tasks, satisfaction, privacy. Ablations budget-only vs full cost evidence, no versioning vs revision invalidation, average vs least misery tie-break; no exposing unsafe variants to real students as recommendations; offline cases. Stress boundary cents, missing data, expired evidence, time equality, zero budget, changed roster, group conflict. Reference Python tests in verification are synthetic planning arithmetic only; TS product tests required. No training claims or accuracy on real data.
