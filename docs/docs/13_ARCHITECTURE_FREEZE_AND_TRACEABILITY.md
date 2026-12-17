# Architecture freeze and adversarial review
**Freeze status:** design baseline ready for implementation; not deployed and not primary validated. No claim that AllIn wins. Earlier 71 vs 67/66 desk ranking is fragile; no new scores without evidence. Read latest source contracts before implementing optional live adapter.

## Mandatory gates
| Gate | Status now | Action / failure policy |
|---|---|---|
| Competition relevance and rubric | Pass desk | Official website confirms scope, 70/30, primary validation and simulated prototype |
| Registration / deadline | Pending team verification | Confirm actual team eligible, proposed 22 Dec deadline |
| Campus problem | Pending | Doc03 thresholds; if timing dominates revisit PassDay; if weak evidence say exploratory |
| Existing supply price/capacity | Conditional | Catalogue verified; no actual student-price/seat verified. Need manual quotes; fixture only otherwise |
| MCP contract | Public docs pass, runtime unresolved | Only approved reads, stub if no access; no external mutation |
| Novelty | Conditional | Known overlap; matched baseline test; avoid world-first |
| Economics | Hypothesis only | Base positive under inputs, low negative; need true p0/p1/margins |
| Operational safety | Design-gated | Permission/explicit opt-in, all-in evidence, no orders/payment, no workarounds |
| Privacy | Design-gated | role isolation, inference limits, no leak, implementation verification |
| Prototype | Design ready | P0 and test gates; no built app yet |

## Adversarial audit / decisions
| Risk | Mitigation | Remaining risk |
|---|---|---|
| Group recommendation not new | Start with failed occasion, preserve original, price-aware repair + exact consent | Actual value may equal simple poll |
| Cost-for-two false precision | Candidate discovery only; complete quote or conditional; no unverified price guarantee | Manual evidence operations may not scale |
| Merchant package invention | Not core, no MCP creation | Merchant willingness unknown |
| Dineout inventory != party seats | Require independent party evidence, conditional otherwise | Native user confirmation remains necessary |
| Affordability leaks via group output | No count/reason/slack, bounded batch, no arbitrary thresholds | Friends can infer constraint from outcome |
| Swiggy terms and data sharing | Host user task only, ephemeral, group live requires explicit approval; fixture core | Auth may be unavailable before deadline |
| Technology temptation | Single monolith, Postgres, deterministic solver, no paid APIs | Concurrency & state still need quality |
| Fake validation | Blank templates and hypothetical financial data labelled | Small convenience sample limited |
| Misleading "complete product" | Complete P0 simulation, real deployment/merchant/commercial policy later | Judge may value live evidence, be honest |

## Requirements traceability matrix
| FR/NFR | Implementation phase | Test |
|---|---|---|
| F01/F02/F03/N04 | 00,01,02 | T01,T02,T03,T10 |
| F04/F08/F09/F10/F11 | 01,03 | T06,T07,T08,T09,T12 |
| F05/F06/F17/F18 | 01,04 | T04,T11,T12,T15 |
| F07/F13/N01 | 01,03 | T03,T04,T05,T16 |
| F12/N06/N07 | 02,05 | T10,T14,T15 |
| F14 | 06 plus field lane | T17 |
| F15/F16 | 01,04 (optional F16) | T12,T11 |
| N02/N03/N08/N09 | 00–05 | T03–T16 |
| N05 | 05 | T13 |
| N10/N11 | 06,07 | T18, release checks |

## Cross-document invariants
Mode FIXTURE default everywhere. No external writes; source labels persistent. Roster 2–12, participant own input; host also member. Price in integer paise; time UTC/IST; constraints UNKNOWN separate; no party capacity inference; only three documented reads and no invented provider endpoints; runtime schemas may differ. Event expiry min(creation+24h,start+2h), solve cap 3 batches/event with 60s cooldown; proposal rev increments, approvals don't; stale receipt superseded. No approval counts in shared API. Fixture product demo uses fictional scenario; no real merchant price or student quote. Official 70/30; slide cap and publication restriction. Field survey separate. Costs illustrative. Do not silently widen scope. 
## Change governance
Use ADR for structural changes; record decision, affected FR/test and sources; review by teammate. If contradiction between docs, 04/06/07/08 authoritative per README; safety 10 overrides. Update contract/tests before implementation. Keep repo private. Final software freeze after all phase gates, actual tests, screenshots and evidence. No actual user tests or authenticated execution in this doc generation.
