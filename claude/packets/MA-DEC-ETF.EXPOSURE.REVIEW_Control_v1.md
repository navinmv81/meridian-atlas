# MA-DEC-ETF.EXPOSURE.REVIEW — independent review of the exposure cache/bound (X1) and the COST rollback R1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Architect (REVIEW-A) with an ETF Product Lead sign-off section — fresh interactive Claude Code session via LANE_OPENER_v4.md; not session 632f007a… (the build)
REVIEWED BY:  — (this is the review); Main Lane copies the verdict into ETF.EXPOSURE
APPROVED BY:  Founder — Start Approval in MA-DEC-ETF.EXPOSURE.REVIEW_Status.json. A PASS is not deploy permission
PACKET:       MA-DEC-ETF.EXPOSURE.REVIEW · Control v1 · usage class medium · write owner Architect (report only)
```

## Scope
`git diff daae367 0d0ff32` against `MA-DEC-ETF.EXPOSURE_Control_v1.md` (Part A, Part B), its report (`2da0c1d0…`), `MA-DEC-HLD.COST.REVIEW_Report.md` §8 R1 / §10.

## Questions
1. **Correctness of the merged statement:** same answers for complete data (re-run the golden comparison; read `gen-golden.mjs` — was the golden generated from `daae367` code, not the new code?); judgement calls D1–D9 — each acceptable, or must-fix? Any behaviour change the front end (`App/ma-etf.js` exposure view) would notice (D5 new 400s; D4 empty trend)?
2. **Bounds:** live EXPLAIN (≤ 20 statements, 0 rows) — no SCAN of `fund_holdings_monthly` or its indexes in any variant; is ≈ 0.25M per uncached call right? D1 temp-table reads (the report's open question) — find documentation or reason from the plan; worst case for a broad term (`A`, `INC`).
3. **Cache:** key normalisation and generation constant; TTLs; no caching of errors; per-colo behaviour; can the key space be blown up within the validation (64 chars, allowed set)? Is a cache poisoning path possible (e.g. a partial-month answer cached for 12 h during a holdings write — is that acceptable given the header rule)?
4. **Residual risk — decide a recommendation:** ≈ 20 distinct uncached searches/day can still reach the **hard** 5M reads/day (all D1 modules down until 00:00 UTC). Evaluate December options that need no index build and no new paid service, e.g. (a) accept and monitor; (b) a per-isolate/per-colo circuit breaker that refuses uncached exposure searches when the Ops `cf/d1-today` reading (or a cheap counter) shows the account above a threshold; (c) a minimum term length / ticker-only fast path for the stock search with contains-match only for ≥ N characters; (d) restrict uncached computation to a precomputed popular-term list. State cost, risk and which you recommend as a release condition or a follow-up.
5. **Part B:** R0b-C materialised correctly, live plan as the COST review's R0b-C, union R0 ∪ R0b in R1 and R2; runbook steps match COST.REVIEW §10 conditions 2–6 and M4; the new migration test proves the failed-first-chunk case.
6. **Tests:** mutation check (new tests fail on `daae367`); D7 floor change justified; nothing weakened.
7. **ETF PL sign-off** — SIGNED / SIGNED WITH CONDITIONS / NOT SIGNED; release conditions for meridian-proxy.

## Allowed / prohibited
Read-only git and file reads; suites and experiments in temp copies; `EXPLAIN QUERY PLAN` and system tables via `npx wrangler d1 execute meridian-etf --remote` (≤ 500 rows, no table rows); WebFetch of Cloudflare documentation (D1 `rows_read` semantics, Cache API); write `claude/packets/MA-DEC-ETF.EXPOSURE.REVIEW_Report.md`; `dispatch.mjs end`. No D1 table reads/writes, live HTTP calls to the Workers, deploys, commits, secrets, `.env*`, installs, subagents. Not in freeze windows. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings (must-fix / note, blocks the release?); the Q4 recommendation; ETF PL sign-off; release conditions. Then `end`.
