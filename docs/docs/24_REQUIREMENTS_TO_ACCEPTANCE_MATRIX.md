# Implementation traceability matrix (extended)
Read with original doc13, domain invariants I01–I20 and T01–T50 in doc21. Each row is a required proof, not a passed result.
| Requirement/invariant | Phase | Implementation evidence | Acceptance tests |
|---|---|---|---|
| I01 adult host and frozen exact active size | 01/02/03 | DB membership and freeze | T01–04,T11,T14–15 |
| I02 one-use invites | 02 | transaction, token hash, expiry | T04,T06,T11 |
| I03 scoped independent actors | 02 | auth DAL and HttpOnly sessions | T05,T07–08,T49 |
| I04 no shared private values/counts | 02/05 | strict projection and no cache | T09–10,T33,T46 |
| I05 hard evidence and cost/time feasibility | 03 | deterministic pure solver | T16,T20–23,T41 |
| I06 unresolved evidence blocks proposals | 03/04 | status rules and evidence schema | T21,T23,T25,T36 |
| I07 current candidate scope | 03 | opaque handle + solve run/rev | T17,T25,T50 |
| I08 exact encrypted per-person plan | 02/03 | AEAD and HMAC | T12–13,T25 |
| I09 current unanimous consent only | 03 | approval and receipt lock | T24,T26–29 |
| I10 edits/expiry supersede | 03/05 | revision/repair/stale effective GET | T24,T26,T27,T34,T45,T50 |
| I11 idempotent simulated receipt only | 03 | receipt unique and local prefix | T28–30,T44 |
| I12 withdrawal/expiry deletion | 02 | purge and session revoke | T10,T31–32 |
| I13 no provider call fixture / host authorised only | 04 | adapter mode and allowlist | T35–39 |
| I14 bounded solver/rates | 02/03 | ledger and throttles | T17–19,T43 |
| I15 paid deal excluded | 03/04 | evidence rules and no mutation | T21,T35,T37 |
| I16 explicit no-plan/decline | 03/05 | generic state and UI | T21,T23,T27,T34 |
| I17 UTC minutes and IST display | 03/05 | pure time boundary + UI format | T22,T40 |
| I18 unknown distinct from zero | 03/04 | strict evidence types | T20,T21,T36 |
| I19 immutable mode, no silent fallback | 04 | server config, mode banner | T35–39,T48 |
| I20 fictional demo disclosure | 05/06/07 | source mode screen + recording | T34,T39,T48 |
| Reproducibility | 00/07 | version locks/migrations/README | T42,T47 |
| Accessibility/responsive | 05 | actual screenshot + keyboard evidence | T40 |
| Contract fidelity | 01–07 | request/response schema contract tests | T46 |
| Business evidence / campus permission | 06 | separate consented data and sources | actual research only; no invented results |
| Final team review | 07 | verified release record | all relevant T-IDs |
 
For each row, maintain actual status PASS/FAIL/BLOCKED and evidence path, commit, reviewer. Missing actual evidence cannot be marked PASS. Critical privacy/integrity or false real booking claim blocks release.
