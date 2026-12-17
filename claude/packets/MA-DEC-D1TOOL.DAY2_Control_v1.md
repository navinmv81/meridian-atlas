# MA-DEC-D1TOOL.DAY2 — tool follow-ups N-1…N-5 + a runnable day-2 plan (diagnose EEM, finish C3, fund-size counts) — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-17 19:20Z
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.DAY2.REVIEW (independent, desk) — then MEASURE v5 runs plans/day2.json Fri 18 from 07:10Z
APPROVED BY:  Founder — "agree with your recommendation" (17 Dec 19:13, DML-1217-4); Start Approval in MA-DEC-D1TOOL.DAY2_Status.json
PACKET:       MA-DEC-D1TOOL.DAY2 · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Day-1 facts:** `claude/packets/MA-DEC-DIFF.MEASURE_Report.md` (sha prefix `edc35bd5a720a607`) §5, §6 and Appendix A.
    - Ratios (rows_read ÷ rows_in): changes 19.65 / 21.19 / **35.88 at EEM** (stop); overlap 20.43 / 22.88; compare-fund 13.40 / 13.10; compare-pair 7.00 / 8.10.
    - C2 = `S000004308`, 2026-06/2026-03, 248/247. EEM `S000004266`, 2026-02/2025-11, rows_in 2,475.
    - The ledger `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger` already holds these step ids.
  - **Tool follow-ups:** `MA-DEC-D1TOOL.FIX.REVIEW_Report.md` (`b418e97845b52078`) §5 **N-1…N-5**, each implemented exactly as worded there, with its test.
  - **Fan-out hypothesis:** `MA-DEC-DIFF.BUILD.REVIEW_Report.md` §3.6.2 — `pairs` multiplies on duplicate CUSIPs and on NULL/`000000000` CUSIP rows matched by name.
  - Base is `1f5e518` (HEAD = origin).
- **C-2:** `App/ETF Refresh/src/` and `App/ma-etf.js` stay **byte-identical to `d7cf151`**.
- **C-4 / C-17:** **no D1, no wrangler** (except a local `--version`), **no HTTP.** Tests use fakes. `day2.json` follows C-17. Changes gets **no larger rung** until the EEM jump is explained. The only Changes step allowed is one same-size comparison (item 3c).
- **C-5:** Founder decisions (DML-1217-4):
  - the three tabs ship on 31 Dec **for funds up to a size limit set from measurement**; larger funds show the existing `too_large` message;
  - large funds are covered by precompute at ingest in January.

  Day 2 therefore measures what sets that limit, and reports how many funds each candidate limit covers.

## What (one commit on `1f5e518`)
1. **N-1…N-5** in the tool, each with the test the FIX review names. N-1 must make the ledger record wrangler's real version, with its fake test.
2. **Resume after a stop.** A plan may contain later rungs of a statement whose previous rung stopped, **only** through an explicit plan field `after_stop: { "step": "<stopped step id>", "reason": "<text>" }` on each such step.
   - The tool refuses such a step if the field is missing.
   - It records the field in the ledger.
   - For that step it projects from the **stopped** rung's ratio, never a lower one.

   Write tests for each.
3. **`plans/day2.json`**, runnable, with the shared ledger and day cap 1,000,000. Steps in this order:
   - **a. Size distribution (one statement on `fund_snapshot_monthly`, ≈ 744 rows, budget 1,600).** For each series' newest served header, count the series with holdings ≤ 500, ≤ 1,000, ≤ 1,500, ≤ 2,500, ≤ 5,000, ≤ 10,000 and above. Also return the ≈ 5k candidate list (holdings 3,500–6,000) for later. This is a new statement in `measure-d1/statements/`, read-only.
   - **b. Composition diagnostics** for EEM 2026-02 and 2025-11, the C2 fund's two months and XLE's two months: one statement per fund-month, reading by `idx_holdings_series_month`. It returns:
     - total rows;
     - rows with NULL / `''` / `000000000` CUSIP;
     - distinct CUSIPs;
     - duplicate-CUSIP rows;
     - the largest same-name group among no-CUSIP rows.

     Budget for each: 2 × that month's holdings (≤ 3,000 for EEM). These are new statements; any GROUP BY must pass the harness lint (W-4/D lint gap: no subquery in GROUP BY).
   - **c. Same-size Changes comparison:** one rung of the shipped `changes` statement on a **US-equity fund of 1,000–1,500 holdings per month**, chosen from committed records and marked UNCONFIRMED, with its size confirmed by an R step. If the size is outside 1,000–1,500, stop. It carries `after_stop` on `C3-changes`. Budget is 150,000; the projection uses EEM's 35.88 × rows_in. It answers one question: data-driven or size-driven?
   - **d. C3 on EEM** for `overlap`, `compare-fund` and `compare-pair` (step ids `C3-overlap`, `C3-compare-fund`, `C3-compare-pair`). Budget 150,000 each; projections from the C2 ratios.
   - **No C4, C5 or Exposure step.** `exposure.json` stays a draft.
4. **Tests:** the full suites pass, plus a `dry-run` of `day2.json` against the **real ledger's step ids**. Use a fixture copy of the day-1 ledger lines from the report's Appendix B and A: the dry-run must show no id collision and the correct projections.

## Rules
- One commit on `1f5e518`, then push. Allowed paths: `tools/d1-measure/`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, this Control/Task/report, and the pinned records.
- **No D1, wrangler (except a local `--version`), HTTP or deploy.**
- No `src/` or `ma-etf.js` change; verify with `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js` (empty).
- No `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force or delete. No subagents.
- **No in-session deviations:** anything undecided → stop at once.
- Report to `claude/packets/MA-DEC-D1TOOL.DAY2_Report.md`:
  - the commit sha;
  - N-1…N-5 and `after_stop`, each with its line and test;
  - the `day2.json` sha256 and its dry-run;
  - the chosen same-size fund and its source;
  - every new statement's text.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
