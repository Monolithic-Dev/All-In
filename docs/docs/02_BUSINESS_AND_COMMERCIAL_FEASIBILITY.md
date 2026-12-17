# Business, commercial viability and scale
**Hypothesis model — no claimed Swiggy commercial terms.** INR throughout.

## Strategic fit and value proposition
Swiggy's stated FY31 direction includes affordability-led Food growth and expansion of Dineout (source register E02). AllIn targets a lost occasion, not universal discounting. Students already coordinate via chats and restaurant discovery; research must establish the cost friction. Hosts receive fewer coordination loops; members can decline privately; merchants can gain incremental covers without unsustainable markdown; Swiggy may increase Dineout frequency and completed paid dining occasions. School/campus partner needs compliance and optionality, not gate privileges. Start with groups arranging voluntary occasional dining. Do not market towards students unable to afford necessary food; no pressure or claims that spending less is health-improving.

## Business model canvas
| Block | Proposed MVP / longer-term |
|---|---|
| Segments | Host groups, budget-sensitive adults, residents with permitted leave, day scholars; Dineout restaurant partners |
| Value | Recover cancelled/reduced plans while respecting individual caps, clear consent; additional covers |
| Channels | Private invite link, student clubs and existing Swiggy surfaces if approved; manual recruitment |
| Relationships | Self-service group; existing Swiggy support for bookings; merchant onboarding via existing channels if partnered |
| Revenue | Existing Dineout arrangements only if actual completed transactions; no new subscription/commission assumption |
| Resources | Dineout catalog/availability, verified menu evidence, solver, secure group session |
| Activities | Discovery, feasibility, repair, user research, outcomes, evidence updates |
| Partners | Existing Dineout restaurants, participating students, campus permission when required, Swiggy developer review |
| Costs | Engineering, research/consent, evidence maintenance, infrastructure/MCP obligations, support, potential merchant ops |

### Value proposition canvas
Jobs: plan a shared outing, fit own spend, get back in time. Pains: unreliable price estimates, back-and-forth, social discomfort, last-minute changes. Gains: everyone can privately choose, minimal plan disruption, cost transparency, easy decline. Test against real incidents; do not assume social exclusion prevalence. Restaurant jobs: fill existing seats, predict covers; pains: no-shows/cannibalisation; gains: additional profitable group. No reserved capacity until merchant/Swiggy confirms.

## Comparable economic model
Unit: N eligible group dining decisions (not unique people, not month, not total orders). a = adoption among eligible occasions; p0 = probability of actual completed Dineout occurrence without AllIn for comparable groups; p1 = with; G0/G1 = realised qualifying Dineout bill per completed group (exclude transport and non-Dineout portions); r0/r1 = effective contribution rate after ordinary variable costs, not take-rate, margin or disclosed EBITDA; c = incremental cost per assisted decision; k = incremental support/ops per completion; F = incremental fixed pilot cash cost allocation.
 
Delta contribution = N*a*(p1*G1*r1 - p0*G0*r0 - c - p1*k) - F.
Delta completed occasions = N*a*(p1-p0).
Delta qualifying GOV = N*a*(p1*G1-p0*G0).
For unequal margins, break-even p1 = (p0*G0*r0+c+F/(N*a))/(G1*r1-k) only if denominator positive (else no finite nonnegative threshold generally). Add incentive to k; include merchant/Swiggy-funded subsidy only where actually paid. Zero adoption yields -F. If only booked-to-visit metric available, cannot substitute bookings for completed outcomes. Avoid double counting existing transactions/cannibalisation: p0 measured with comparison, G0 measured. Selection bias is a threat.

| Scenario (hypothetical) | N | a | p0 | p1 | G0/G1 | r0=r1 | c/k | F | Delta contribution | Delta completions | Delta GOV |
|---|---:|---:|---:|---:|---|---:|---|---:|---:|---:|---:|
| Low | 1000 | .20 | .25 | .27 | 1500/1300 | .02 | 2/5 | 1000 | -1766 | 4 | -4800 |
| Base | 1000 | .35 | .25 | .38 | 1500/1450 | .04 | 1/3 | 1000 | 715 | 45.5 | 61600 |
| High | 1000 | .50 | .25 | .50 | 1500/1600 | .05 | 1/2 | 1000 | 8625 | 125 | 212500 |
| PassDay comparator | 1000 | .35 | .25 | .34 | 1500/1500 | .04 | 1/3 | 1000 | 183 | 31.5 | 47250 |

Fractional outcomes represent expected values, not real counts. Low delta GOV = 200*(351-375) = -4800. Base p1 break-even ~34.29%; if incremental subsidy INR5/completion, base reduces by 665 to 50; r=.02 instead -> negative. No commercial guarantee. Alternative p1 baseline 0.30 or low group-bill mix can reverse ranking. Pilot cost F is a sensitivity input not development cost. Use verification/economics.py and templates/economic_inputs.csv for checked results. Swiggy FY26 segment figures are not marginal economics and should not be used as r. Merchant separately estimate incremental food cost, labour, platform/payment fees, optional discount, no-show loss, and displacement:
incremental merchant contribution = incremental realised net food receipts - incremental food/labour/service costs - foregone contribution on displaced full-price groups.
No assumed merchant commitment; existing offers only, verify terms and eligibility. Do not optimise group to benefit Swiggy over private budgets.

## TAM/SAM/SOM and scaling
Estimate qualified groups/year via actual deduplicated group occasions, not multiply each student by group size. TAM annual GOV = eligible groups × occasions/group × adoption × completion × G1 (and delta vs baseline for incremental). SAM restrict Dineout city supply, venue/meal evidence coverage, permitted travel and adult opt-in. SOM pilot cohorts recruited × observed frequency and conversion. Example calculation with entirely illustrative counts: 100 student groups * 4 eligible occasions/year * .35 adoption * .38 completion * 1450 = INR 77,140 qualifying GOV; baseline exposed = 100*4*.35*.25*1500 = 52,500; delta 24,640, not revenue. Don't use this as Amrita population or actual forecast. Report interval and assumptions when measured.
 
## Go-to-market and pilot
Phase A (before contest): anonymous problem research and matched concept tasks. Phase B (4-week proposed after approval): one adult campus, existing Dineout venues with dated evidence, invite-only, no unauthorised provider calls. Recruit groups via two channels; no coercion by instructors. Compare cluster/randomised occasion-level AllIn vs anonymous private poll + Dineout if feasible; capture baseline behaviour and realised outcomes with consent independent of MCP data. Prevent same group in both arms across same incident, report small sample uncertainty; attrition and missing outcomes. Pilot expansion if no safety/privacy incidents, positive conservative contribution from actual partner terms and meaningful observed uplift. Need partner approval, venue coverage, consent and follow-up. 
| Metric | Definition / gate |
|---|---|
| Eligible incidents | Distinct documented voluntary outings affected by a constraint, including abandoned ones |
| Completed Dineout rate | Actual self-reported/consented verified Dineout completion ÷ eligible assigned occasions, ITT; missing separately |
| Participation | Attended ÷ intended roster before assignment; withdrawal is valid |
| Hard violations | Verified overspend of mandatory cap or plan time/diet/consent error; target zero in controlled tasks |
| Decision time | Start to stable consensual solution; report failure separately, not only successful tasks |
| Contribution | Realised group bill × actual applicable net contribution less incremental costs; compare arms |
| Trust | Refusal, private data incidents, perceived pressure; target zero exposures; report qualitative |
| Merchant | Actual incremental covers, no-shows, net contribution; avoid displaced full-price demand |

Future merchant package: only if merchant sets transparent dated complete meal cost, eligibility, available periods/capacity and can terminate; contract/terms and positive economics checked with partner. Manual proof, not invented API. Package creation, promo subsidies, corporate partnerships and paid marketing excluded from contest MVP. Expand by supply quality and repeatability, not blanket launch. Student affordability and merchant economics may conflict; abstain/offer alternatives instead of loss-making or unfair plans.
