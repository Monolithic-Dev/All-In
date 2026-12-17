# Premium product experience and design system
**Design direction:** warm, contemporary student lifestyle product, not a dashboard or a reproduction of Swiggy. Native-feeling responsive web product, mobile first. Use own logo/wordmark, factual Dineout integration disclosure, assets from permitted original/royalty-cleared sources; no public publication without approval. Every text serves a task; no decorative metrics or badges except source status.

## Experience principles
1. Lead with a plan at risk, not chatbot or search page. Users should know what the next action is.
2. Private by architecture and design: own financial fields visible only to user; no group graphs or fit counts, no "poorest person" language.
3. Evidence before promises: literal labels "Illustrative demo data", "Dated restaurant quote", "Needs confirmation", "Authorised staging data", "Live discovery only". A free slot is not a free meal or confirmed seats.
4. One action at a time, visible consequences, no forced spending. Decline and close easy. Show no feasible plan explicitly.
5. Design for actual hostel/day scholar conditions: permissions confirmed by user, no GPS or workarounds. Use time bounds, not false precision.
6. Memorable recovery interaction: show previous plan changed, version reset, new plan with reason. Avoid identifying whose constraints changed.

## Visual system (proposal)
Light warm ivory #FAF7F2, ink #18201E, surface #FFFFFF, deep teal #17615B, forest #0E5349, accent apricot #F4B36C (on dark text, not white on apricot), muted #5A6662, warning #8A4B0F on pale amber #FFF2DA, error #9B2931 on #FFF0F0, border #DDDCD3. Contrast test all actual combinations (not certified here). Hero editorial type e.g. Manrope or system sans; use self-hosted permitted fonts, no font network required. Heading 28–32 mobile/40–48 desktop, body 15–16, labels 13–14, display numeric tabular. 4px spacing base (8,12,16,24,32,48), cards radius 20, inputs 12, chips capsule, subtle shadow only when depth needed. Avoid excessive glass/gradient. Primary button at least 44px tall, visible keyboard outline. Mobile max line length 35–60 chars, desktop content max 1120px. Guest screen centred, private review narrow 480px. 
- Tokens: color surface, surfaceEmphasis, text, muted, accent, success, danger, evidenceUnknown; spacing, radius, type scale, motion; implement CSS variables and Tailwind config.
- Motion 120–220ms ease-out; subtle progress transition, plan-repair dissolve then new card, live status announces politely. Respects prefers-reduced-motion; no blocking animation or fake loading.
- Imagery: one editorial image optional on landing, original fictional restaurant placeholders in fixture; never imply actual venue photo if synthetic. No external assets required for demo. 
- Format INR paise consistently with 2 decimals if nonwhole; clock 12h IST and explicit date, upper bound label; no currency conversion.

## Screen map and routes (internal proposed)
| ID/screen | Route | Content and dominant action | Empty/loading/error |
|---|---|---|---|
| U01 landing | / | "Keep the plan. Include everyone." brief use-case, Create an outing / join via invite; private prototype disclosure; no registration wall | optional fixture replay only local |
| U02 occasion wizard | /new | Step 1 shared title, original plan, proposed date/time/area/size; Step 2 approved context + confirm; progress and validation | invalid dates, no permissions -> cannot proceed |
| U03 host lobby | /o/[id] | Event summary + invite controls; enrolled total (not completion/vote count), expiry, generic waiting/ready; freeze roster action | no invites, expired, member withdrawal |
| U04 invite redeem | /join (secret fragment exchange) | consent adult checkbox, expiry, "join privately"; no host-visible identity fields beyond enrollment | invalid/redeemed/revoked generic |
| U05 private constraints | /o/[id]/me | budget envelope, acceptable meal, preferences/restrictions, time/travel/permission; help explains cap and estimates, Save privately, decline | missing mandatory fields, stale edit resolve |
| U06 discovery | /o/[id]/discover | mode persistent strip, query/area, distinct result cards rough cost-for-two with explicit label; host chooses details then checks availability | no result, disconnected/429, unclear prices |
| U07 evidence review | /o/[id]/evidence | dated fact source, price and capacity state, missing facts action; mode. No member budgets. Select eligible bounded candidate batch | stale/conditional/no capacity; no fabricated info |
| U08 shortlist | /o/[id]/plans | original plan summary and shared alternative cards: venue, slot, change from original, generic status, provenance. Max 3; propose one | no plan, needs evidence, retry cooldown |
| U09 private review | /o/[id]/review | own meal, subtotal/mandatory charges/travel upper, own remaining cap (own screen only), shared timeline, evidence expiry, accept / decline | stale plan banner, declined, own info unavailable |
| U10 group agreement | /o/[id]/agreement | anonymous status "Waiting for agreement"/"Ready for simulated reservation"/"Plan needs review". Show no approval count/name. Host sees one action | changed plan, deadline expired, waiting, unresolved |
| U11 recovery | /o/[id]/repair | version was superseded banner, generic changed-fact reason, alternative proposal; no fault attribution; new consent | no alternative, rerun cooldown, close |
| U12 receipt | /o/[id]/receipt | big "SIMULATED — No reservation made"; event venue/time and local reference, superseded if changed; no real Swiggy logo/orderID; close event | duplicate response, superseded |
| U13 safe exit | /o/[id]/closed | closed/expired/withdrawn, no details; start new outing | no stale private info retained |
| U14 private settings | /o/[id]/privacy | what is private, inference caveat, leave/delete, local data expiry, source mode, research consent separate | deletion confirmation |
| U15 developer demo | local-only CLI/fixture controls | controlled scenario, visible synthetic labels, price change injection; not production feature | reset requires local operator, auth |

## Mobile wireflow
```text
Landing -> Create -> Host lobby -> Discover -> Evidence -> Plans -> Agreement -> Simulated receipt
                   |                           |            |          |
                   v                           v            v          v
                Invite -> Private constraints ----------------> Review -> Repair -> review again
                                                              |
                                                            Decline/Exit
```
Mobile bottom action bar only on focused form/review screens; prevent overlap with iOS safe inset; desktop two-column shared event/evidence and plan actions. On member screens there's no host rail. App header includes AllIn wordmark, small event context, visible current mode. Use activity status text and icons, not multi-person avatars that imply vote identity. 
## Key visual example (fictional)
Original lunch card: "Saturday lunch • 12:30 · A change is needed." Alternative card: "Bistro A (demo) • 12:30 • keeps lunch time" plus "Evidence: fictional complete menu + capacity". No aggregate price or group fit count. Member's own card: "Your lunch plan — INR 199 meal, INR 40 travel, INR 239 upper estimate. Within your private cap." Explicit consent button "Accept this plan" / secondary "Decline privately". Change banner: "Menu evidence changed. Previous agreement no longer applies." New plan Bistro B, new revision. 
## Component contracts
ModeBanner(mode); EvidenceLabel(kind,expiry,status); EventSummary(sharedDTO); InviteCard(one-use link, copy with copy confirmation); PrivateBudgetInput with INR keypad and validation (no suggestions based on others); MealPreferenceField; TimeWindow; PlanCard(redacted); PersonalBreakdown(privateDTO); ConsentActions(expectedRev); StatusPanel(generic); RecoveryNotice; ReceiptCard(sim flag explicit); ErrorBanner(code + safe action); Skeleton; EmptyState; ConfirmDialog; PrivacyDialog.
State variants: loading with skeleton, empty actionable, unknown amber text + icon, violation generic, eligible not guaranteed, accepted same revision, stale focus revalidation, rate limit countdown, expired/closed. Focus on invalid input, aria-live polite for changes, no flashing. Prevent disabled action without reason; keyboard tab order; modal trap and focus return. Test contrast, zoom 200%, reduced motion, 360x800, 390x844, 768, 1440; no horizontal overflow or clipping. All copy and illustrations original. Build functional wireflow before polish.
