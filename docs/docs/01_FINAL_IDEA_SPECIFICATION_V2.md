# AllIn 2.0 — final direction and product specification
**Status:** recommended build direction, evidence-gated; v2.0, 16 December 2026.

## Executive proposition
**Everyone at the table.** AllIn helps friends recover a meal outing at risk of cancellation because an original plan doesn't meet individual budgets, meal needs or approved return windows. Unlike generic restaurant suggestions, it starts with an at-risk occasion, produces an alternative that preserves as much of the occasion as possible, shows each member a private costed meal plan with evidence, and obtains fresh consent when anything changes. Existing Dineout supply first; merchant-approved offers are a separately measured future extension. Student choice comes first, including no outing.

## Why freeze this direction
Prior team decision assessed AllIn existing supply 71/100, PassDay Resolve 67, MealPivot Lite 66, NightPledge Verified Window 64, ReturnTogether Repair and CartClinic 63, EventGap/ClubQuote and OccasionSwitch 61. These are historical desk scores (official 70 business/30 prototype split, internal weights 15/20/20/10/5 and 8/8/8/6), not measured judge scores. No new score inflation; v2 improves mechanisms and removes dependencies, not evidence of demand. Other team entries unknown. Campus Commons and student discount products need community/merchant operations; generic discovery or receipt repair has weaker incremental occasion narrative. NightPledge requires capacity and campus handover approvals; not an midnight workaround. MealPivot fits daily meals but campus permission concerns persist; PassDay remains a viable fallback if time dominates. See [evidence](14_EVIDENCE_REGISTER.md) for sources and limits.
 
### Improvements over V1 and the previous recommendation
| Previous weakness | Frozen improvement |
|---|---|
| Group preferences and voting overlap with Dineout Crew/Veto | Recovery-first: capture original event and failure before recommendations; minimal-change alternative + individually adequate meal bundles |
| City listing, cost for two and slot treated as near-bookable | Separate discovery from money/time/meal/party-capacity evidence. Evidence expiry, three-valued constraints; no availability guarantee |
| Price changes can silently violate consent | Exact plan hash and version; all approvals revoked when any material input changes |
| Anonymous budgeting could expose poorest member | No shared budget reports, exact fit counts or reasons; fixed candidate batch, rate-limited revisions, individual private preview, disclose inference risk |
| Generic AI demo | Deterministic constrained optimisation with auditable recovery and abstention; optional local intent parsing only |
| Custom offers and real bookings inflate scope | Existing supply, local stub first; safe simulation receipt, no actual external transaction |
| Growth inferred from attendance | Completed incremental Dineout occasions compared to simple poll baseline; separate group bill vs actual contribution |
| Docs risk duplicating code decisions | Stable contracts, traceability, early vertical slice and explicit cuts |

## Users and jobs
Host: wants a celebration or ordinary weekend meal with friends; no public negotiations about money. Member: decides a personally affordable acceptable meal and outing; may privately decline/withdraw. Merchant: potential incremental group demand during existing service, not forced discount. Swiggy: potential additional completed dining occasion, not more clicks. Campus: respect confirmed permission and return rules. No campus access/change required to demo.

## P0 journey (complete competition product)
1. Host creates occasion, records initial venue/time or original idea, group size 2–12, named city/area, meal occasion, date/time, invite expiry, user-confirmed permitted outing context. No campus geolocation or tracking; allow no fixed curfew for permitted day scholars.
2. Each participant redeems unique one-time link, consent + private alias (local only), max total INR, acceptable meal bundle type, food restrictions, private time windows, transport upper estimates. No income or bank data.
3. Host closes roster; original intent and private preferences become a versioned snapshot. The group outcome is generic: candidate(s) or unresolved, never counts or failing person.
4. Discover Dineout venues. Fixture demo can use bounded synthetic set. With approved MCP, host explicitly chooses a result for details, then explicitly checks slots, one venue at a time; don't automate city scans. Existing group sharing of provider data requires permission; otherwise host-only live read and fixture group flow separately.
5. Establish dated meal/charge/route/capacity evidence. Only candidate plans satisfying every hard constraint with sufficiently current evidence are evidence-feasible. Unknown is a separate conditional state; can't submit group confirmation for conditional plans. All demo plans explicitly FIXTURE.
6. Rank up to three feasible alternatives, minimising changes to the original occasion and using worst-member then aggregate satisfaction as secondary criteria. No member dropped. Host proposes one; members individually inspect their own meal, total and timeline. Each confirms exact revision or privately declines.
7. On price or availability change, member edit or roster changes, invalidate proposal atomically; recalculate within frozen candidate batch or explicitly open bounded new batch. Show safe generic reason; details only in one's own view where appropriate. Offer no plan/no booking as legitimate.
8. When every active member accepts the same current, unexpired plan, host can produce **local simulated reservation summary**. Label prominently as not booked, no external booking ID/payment. Native handoff optional: user opens official app themselves; no invented deep link or proof of actual success.
9. Optional consented outcome log (research store, separate from product): actual completed outing and spend, Dineout booking/payment yes/no/unknown, counterfactual, satisfaction. Do not turn simulation into a transaction metric.

## Realistic synthetic walkthrough
Six friends have planned Saturday lunch. Private ceilings INR 250/300/350/500/600/800; original meal at INR 510 + transport INR 40 = INR 550. The analysis display for teammates may show these fictional numbers, normal group UI must not. Fictional Bistro A meal INR 199 inclusive mandatory charges + INR 40 travel = INR 239; sufficient meal and dietary compatibility predeclared in fixture. 12:30 eating, 60m dining, 60m return upper bound and 15m buffer, 14:45 estimated latest return before user-provided 15:00 deadline. Slot at 12:30 with fictional confirmed six seats. All accept. Then fixture price changes to 259 all-inclusive (299 total); invalidate all approvals, repair to fictional Bistro B: meal INR 195, transport INR 45 = INR 240, 12:45 slot, 50m dining + 50m return + 15m buffer = 14:40. Group must reconfirm. Another case: missing taxes or capacity -> conditional, no confirmation; all venues over budget -> unresolved. None of these prices, route times, capacity or student budgets are observed facts.

## Primary innovation claim and comparative limits
The **proposed differentiated combination** is original occasion preservation + item-level meal feasibility and robust total costs + privacy-conscious group commitment + a version-aware rescue after changed facts. Prior art overlaps in every individual primitive (recommendations, anonymous veto, budget filters, reservations, group packages). Do not claim novel optimiser/math or global first. Validate against private budget poll + Dineout and ordinary host-planning. If feasible alternatives are rare, or the simple poll is equally effective, narrow or pivot.

## Scope and impact
P0: invite-only group, 2–12, local deterministic solver, evidence ledger, stable shortlist, individual review, repair, simulated reservation, accessible responsive UX, private fixture mode, MCP adapter/read-only authorised path. P1 only after core and research: optional read-only staging, off-peak alternative with real evidence, merchant package manual pilot, independent post-event evaluation; no autopay. P2: broader integration with eligible partners (not required to win). Explicitly out of scope: payments, automated real booking/cancellation, discount generation, bill splitting, parent financing, social feed, AI negotiation, delivery, web scraping, bypass of rules. No clinical dietary guarantees; allergies require direct restaurant verification and abstain when ambiguous.
 
## What success means
For users: all consenting active members get a workable option; no hard budget/time/diet violations; no unnecessary disclosure. For Swiggy: increment in actual completed Dineout occasions and positive conservative contribution, not simulated GOV. Merchant: adequate meals and positive incremental contribution after displacement. For the jury: genuine observed campus incidents, clear contrast with poll, reproducible repair demo, honest access state, credible pilot. Metric definitions, gates and financial sensitivity in docs 02–03. 
