# Phase 08 — Optional Enhancements (Post-P0)

**Branch:** `feat/08-optional-enhancements`
**Prerequisite:** Accepted Phase 05/07 core P0 gates (`G0–G7` passing; never blocks competition submission)

## Purpose
Keep optional and extra features cleanly isolated from P0 so they never violate core privacy invariants (zero registration wall on `/`, no public occasion list, no LLM arithmetic, no unapproved provider writes).

## Existing codebase items belonging here
These items were added in PRs #7 & #8 and must be audited/scoped so they stay strictly optional:
1. **Optional User Accounts & Saved Profile (`user_account`, `/login`, `/signup`, `/profile`, `/dashboard`):**
   - Must NEVER become a mandatory gate to create or join an occasion (`U01 /` and `U04 /join` must work with zero account signup).
   - Remove or strictly authenticate `/dashboard` and `GET /api/v1/occasions` so unauthenticated callers can NEVER list all active occasions (`I03`, `I04`, `T07`). If retained for signed-in users, scope strictly to occasions owned/joined by that verified `user_account` via an explicit opt-in link, without exposing private member budgets or counts.
2. **Optional Local Outing Intent Parser (`F16` — `POST /api/v1/ai/parse-outing`):**
   - Keep deterministic rule/schema parser (`{ title, areaLabel, targetSize, budgetRupees, dietaryTags }`) strictly as a pre-fill helper into `/new` (`U02`) or `/o/[id]/me` (`U05`) requiring explicit user confirmation.
   - Enforce `X-CSRF-Token` / `Origin` checks, `8 KiB` body cap, and ensure it never calls external LLMs or sends private budgets/provider payloads (`doc08`, `doc10`).
3. **Theme Toggle & Visual Polish (`src/components/ThemeToggle.tsx`):**
   - Ensure both light (warm ivory `#FAF7F2`) and optional dark mode meet WCAG 2.2 AA contrast (`N05`, `T40`) and preserve persistent `ModeBanner` & `EvidenceBadge` legibility.
4. **Authorized Swiggy OAuth 2.1 PKCE Live Discovery (`F17`, `D16`):**
   - Only enable if Swiggy developer portal approves redirect URI and `ALLOW_PROVIDER_READ=true` in a controlled host-only session.
   - Keep credentials memory-only (`<= 15m` TTL), enforce exact `tools/list` schema hash verification, and never mix `LIVE`/`STAGING` results with `FIXTURE` group proposals unless separately approved.

## Acceptance
- Removing or disabling Phase 08 features leaves all Phase 00–07 P0 flows and `T01–T50` tests 100% intact.
- When enabled, `/dashboard` exposes zero unauthenticated or cross-user occasions, `F16` has zero LLM/network side effects, and theme contrast passes `T40`.
