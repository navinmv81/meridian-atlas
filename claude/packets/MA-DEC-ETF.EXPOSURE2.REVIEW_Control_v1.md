# MA-DEC-ETF.EXPOSURE2.REVIEW — independent review of the exposure read budget, CUSIP bound and apostrophe fix — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Architect (REVIEW-A) with an ETF Product Lead sign-off section — fresh interactive Claude Code session via LANE_OPENER_v4.md; not session 88bc6aa3… (the build)
REVIEWED BY:  — (this is the review); Main Lane copies the verdict into ETF.EXPOSURE2
APPROVED BY:  Founder — Start Approval in MA-DEC-ETF.EXPOSURE2.REVIEW_Status.json. A PASS is not deploy permission
PACKET:       MA-DEC-ETF.EXPOSURE2.REVIEW · Control v1 · usage class light · write owner Architect (report only)
```

## Scope
`git diff 0d0ff32 1e966fe` against `MA-DEC-ETF.EXPOSURE2_Control_v1.md` items 1–4, its report (`22d58aee…`) and `MA-DEC-ETF.EXPOSURE.REVIEW_Report.md` §5 (b′), §8 F1–F3.

## Questions
1. **Budget (b′):** misses only; the counter read happens before any heavy SQL; at/over 1.5M → 503 + correct `Retry-After`, nothing computed or cached; under → compute then UPSERT of `meta.rows_read` (fallback 250k). **Fail closed** on counter read *and* write errors — prove by experiment. Cache hits never touch D1 and never get 503. Concurrency: N simultaneous misses can all pass the check before any UPSERT — bound the overshoot (≤ N × ≈0.25–0.72M) and say whether that is acceptable or needs a margin. Counter key format, UTC day rollover, invisibility to rollback R0, effect on `holdings_pipeline_state` consumers (holdings reads `IN (…)` keys only?). Writes per miss.
2. **F1:** is the CUSIP branch bounded for every input (placeholders, many distinct CUSIPs, the 1,000-hit cap interplay)? The `LIMIT cap+1` count — its own cost?
3. **F2:** normalisation before validation and keying; any other look-alike characters worth mapping (no scope creep: list only).
4. **Same answers:** golden 22/22 re-run; the `x-exposure-budget` header not stored in the cached copy; gen `x2`.
5. **Tests:** mutation check; nothing weakened (`holdings-proxy.test.mjs` change explained).
6. **ETF PL sign-off** and the go-live checks for this packet (e.g. one miss shows `x-exposure-budget`, a repeat shows `hit`, counter row visible, a forced 503 test is **not** run in production).

## Allowed / prohibited
Read-only git and file reads; suites and experiments in temp copies; `EXPLAIN QUERY PLAN` and system tables via `npx wrangler d1 execute meridian-etf --remote` (≤ 200 rows, no table rows; not on Sunday or in freeze windows); write `claude/packets/MA-DEC-ETF.EXPOSURE2.REVIEW_Report.md`; `dispatch.mjs end`. No D1 table reads/writes, live HTTP calls, deploys, commits, secrets, `.env*`, installs, subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings (must-fix / note, blocks go-live?); ETF PL sign-off; go-live checks. Then `end`.
