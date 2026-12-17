# UI/UX implementation detail
Premium, original responsive product rather than a generic admin dashboard. Use design tokens in doc09; do not copy Swiggy branding/layout. All text below is illustrative original copy. Default route is purposeful create/join, not chat. Use self-hosted assets, no unnecessary decorative text, no fabricated reviews.

## Layout and routes
Global shell: wordmark AllIn, optional event title and source label; no public analytics; navigation on host event only includes Plan, Evidence, Agreement, Privacy. Mobile 360–430 single column with safe-area sticky primary CTA, desktop centered max 1120 with contextual left card and main action. In private view center 480–640px and never host sidebar. Typography 16px base, 44px min target, keyboard visible focus, error labels tied to inputs. Use semantic headings, visually hidden labels if needed; mode persistent text not color alone. No external font requests. Test 200% zoom/reduced motion.

| Screen/route | Anatomy in visual order | Interaction / data contract |
|---|---|---|
| U01 / | wordmark; headline Keep the plan. Include everyone.; one illustration optional; Create an outing; Join from invite; prototype source | create -> /new; pasted link never log; join opens fragment path |
| U02 /new | step 1 original occasion title/area, date/time target size; step 2 approved context/adult; summary CTA | local form validation, POST occasions, HttpOnly cookie, then replace route; false permission stops; loading CTA disabled |
| U03 /o/id | date and original card, expiry, enrolled of target, single-use invite copy/revoke, own constraints CTA, freeze | GET shared & me; 201 link one time; freeze generic error; no per-person status |
| U04 /join | explains private planning, small-group inference, adult, auto-expiry; Join privately | POST redeem, remove fragment before navigation; invalid/redeemed identical message; no join if active other session until logout |
| U05 /o/id/me | complete meal type, optional tags, hard restrictions; private maximum total and cost bounds; day/time, transport and self-affirmed permission; review values and save | integer paise conversion from string (not parseFloat), display ₹; separate unknown from 0; GET own; PUT confirmed; unsaved edits preserved only in memory; generic update if stale |
| U06 /o/id/discover | fixture label, search query and chosen area; rough cost-for-two caption; result list; select then details then check slot | explicit one API per click, no hidden prefetch; disabled live until approved, 429 countdown; no raw provider markup |
| U07 /o/id/evidence | evidence cards by meal price/charges, time, capacity, route, diet, source, date; missing state not crossed out | select bounded known fixture reference, POST batch; show included vs missing, exact date and expiry; no actual user budget |
| U08 /o/id/plans | original card, change explanation; <=3 options with shared venue/time/source; propose CTA; next action | solve only frozen; display generic unknown/unresolved; proposal server recomputes; no private costs/scores/threshold count |
| U09 /o/id/review | own meal title, line items meal/tax/fee/travel/booking/total upper, own cap, shared timeline, evidence date, source; Accept / Decline | no others; own choice exact rev; clear old display on stale, read fresh with explicit review; no auto-accept |
| U10 /o/id/agreement | state card, waiting/ready/unresolved; own decision if own context, no list/status counts; host sole simulate CTA | polling shared 3s visible, ready only if server current; disable while submitting; others wait or exit |
| U11 /o/id/repair | superseded message, original vs new date/venue, no fault attribution, new evidence or reopen/review | explicit repair, reset and solve; cooldown action; no auto reapprove; close if no option |
| U12 /o/id/receipt | SIMULATED — No reservation made, venue/time, local SIM reference, superseded warning, Done/close | GET receipt restores on refresh; retry identical body/key; no booking ID/pay/deep link unsupported |
| U13 /o/id/closed | unavailable/expired/left generic, start over | clear memory and stop polling; no receipt or old budget on back |
| U14 /o/id/privacy | what group sees / what server holds / inference caveat / auto-expiry / withdraw or close confirm | member withdrawal scoped, host close destructive; no consent checkbox for research bundled with app |
| U15 CLI only | local fixture setup, controlled change and replay documented in terminal | no public debug control or real-data reset; explicit synthetic evidence |

## Component acceptance
ModeBanner: fixture = “Illustrative demo data — not live restaurant information”, staging = “Authorised test discovery only”, real = “Live discovery only — not a quote/confirmed table”. Label backed by server mode, not client toggle. EventSummary renders only shared DTO. EvidenceBadge states known, unknown, expired, contested with text/icon. PrivateBudgetInput converts exact string decimal to integer, no browser locale ambiguity, min 0 max ₹10,000, no cross-member comparisons. DateWindow displays IST (+05:30) and current date; no midnight crossing. PlanCard contains venue/time and change label; disclosure no all-group price. PersonalBreakdown sum by integer paise, line items and explicit included charges; “Estimated upper amount under current evidence”; ordinary acceptable meal, not dieting advice. ConsentActions both equally accessible, confirm decline/no pressure. ReceiptCard has prominent simulated text, no provider logo. Dialog trap focus and return focus, close by ESC except in-progress action. ErrorBanner safe error text+requestId; no payload. Skeleton preserves shape, doesn't mimic success.

## State copy and behaviors
- Loading: button “Creating…” or “Checking…” only while actual call; no fake artificial wait.
- Empty: “No options in this evidence batch” / “No confirmed price or capacity.” Explain what can be checked, not who caused it.
- Waiting: “Waiting for agreement. Each participant reviews privately.” No fraction/progress bar.
- Stale: “This plan has changed. Review the updated plan before accepting.” Disable old actions immediately.
- Unknown: “We cannot establish that this option works with the available evidence.” No checkmark implying confirmed purchase.
- Decline/withdraw: “You can decline or leave without sharing a reason.” Generic to rest.
- Receipt: “Simulation only. No table was booked and no payment was made.”
- Offline: retain unsent draft in memory, stop sensitive action; do not promise sync/deletion until server acknowledgment.

## Design verification
Build real wireflow first then visual refinement. Screenshots at 360×800, 390×844, 768×1024, 1440×900; zoom 200; reduced motion; keyboard-only, axe scan and manual contrast/focus. Verify no horizontal overflow, no clipped CTA, no private values in host screenshot or aria labels, no external script/network except approved host discovery. User test 5–8 adults if consented, use a synthetic scenario; report task success and observed confusion separately from aesthetic feedback. No invented usability findings. Optional original editorial food photos only if rights and fictional context clear; otherwise use original cards without imagery.
