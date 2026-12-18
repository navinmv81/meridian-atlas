# MA-DEC-D1TOOL.DAY2C — plans/day2c.json: measure all four tabs on IVV/VOO (S&P 500) + coverage at 600 — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 07:30Z
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.DAY2C.REVIEW (independent, desk) — then MEASURE v8 runs plans/day2c.json today
APPROVED BY:  Founder — "yes … let us do it" (18 Dec 07:20, DML-1218-3); Start Approval in MA-DEC-D1TOOL.DAY2C_Status.json
PACKET:       MA-DEC-D1TOOL.DAY2C · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Measured so far:** `claude/packets/MA-DEC-DIFF.MEASURE_Report_v7stop.md` (sha prefix `a06e94d5dae2000b`), §4–§8.
    - Changes, full path: 19.65 (XLE), 21.19 (C2, 248 holdings), **58.17 (ONEQ, 1,025, data-driven)**.
    - Overlap 22.88, compare-fund 13.10 and compare-pair 8.10, all at C2 only.
    - Today's tool day total is **122,782**.
  - **IVV and VOO sizes:** `S000004310` and `S000002839` were 507 and 519 holdings, latest 2026-03 (`MA-NOV-DIAG.HEALTH_Report.md:19`, November). These are **UNCONFIRMED** for the served months; the R steps confirm them.
  - **The tool's ratio rule:** `RATIO_RISE_MAX = 1.5` (`tools/d1-measure/d1m.mjs:33`, applied at `:483` and `:511`). It compares a rung with the **previous rung of the same statement**, even when the two are **different funds**. v7 showed that the cost per row varies by fund's data up to 2.75× (C2 → ONEQ).
  - **Base:** `c5e2f62` (HEAD = origin).
- **C-2:** `App/ETF Refresh/src/` and `App/ma-etf.js` stay **byte-identical to `d7cf151`**.
- **C-4 / C-17:**
  - no D1, no wrangler (except a local `--version`), no HTTP;
  - in the plan: no rung larger than ≈ 1,100 rows per side, and no C4, C5 or Exposure step.
- **C-5:** the result decides the size limit (DML-1217-4). The target is a limit that **includes the S&P 500 funds** (≈ 600).

## What (one commit on `c5e2f62`)
1. **A plan-declared ratio tolerance, the only code change allowed.**
   - An optional per-step field `max_ratio_rise`: a number from 1.5 to **3.0**. It replaces `RATIO_RISE_MAX` for that step only. Default 1.5.
   - Recorded in the ledger. The tool refuses a value outside the range.
   - Tests for each of these.
   - **Every other stop stays unchanged:** rows_read > 2 × budget, errors, writes, M-S1, the projection check against the budget, and `after_stop`.
2. **`plans/day2c.json`,** runnable, shared ledger, day cap 1,000,000, new ids `D2c-`. In this order:
   - **a. Coverage count** (one new read-only statement on `fund_snapshot_monthly` joined to `etf_master` for the ticker). For each series' newest served month, return:
     - the count of series ≤ 500, ≤ 550, ≤ 600, ≤ 650, ≤ 700 and ≤ 1,000 holdings;
     - the list of every series between 450 and 750 holdings, with ticker and holdings.

     Budget **2,500** (D2-size read 1,740).
   - **b. `R-IVV` and `R-VOO`** (`resolve-size`): the two newest served months, window [450, 750], budget 100 each. Outside the window → stop.
   - **c. Compare-fund IVV, then VOO** (rows_in ≈ 510 each). Budget 30,000 each. `max_ratio_rise` 3.0.
   - **d. Compare-pair IVV vs VOO,** newest month of each. Budget 60,000. `max_ratio_rise` 3.0.
   - **e. Overlap IVV vs VOO,** newest months. Budget 100,000. `max_ratio_rise` 3.0.
   - **f. Changes IVV, then Changes VOO** (rows_in ≈ 1,014 / 1,038). Budget 100,000 each.
     - Changes' latest ledger rung stopped (`D2b-C3s-changes`), so each carries `after_stop` on it, as H-1 to H-4 require.
     - The projection floor is 58.17 → ≈ 60k each. That is inside the H-2 factor (rows_in below the stopped rung's 2,049).
     - `max_ratio_rise` 3.0.
   - **No other step.** Planned maximum ≈ 2.5k + 0.2k + 60k + 60k + 100k + 200k ≈ 423k. With today's 122,782, that is ≈ 546k against the 1.0M cap.
3. **Tests:**
   - full suites;
   - a `dry-run` of `day2c.json` against a fixture copy of the real ledger: day 1, day 2 and v7's lines, from the stop reports' appendices;
   - the dry-run must show no id collision, and every projection ≤ its budget.

## Rules
- One commit on `c5e2f62`, then push.
- Allowed paths: `tools/d1-measure/`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, this Control, Task and report, and the pinned records.
- **No D1, wrangler (except a local `--version`), HTTP or deploy.**
- No `src/` or `ma-etf.js` change. Check with `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js`, which must be empty.
- No `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force or delete. No subagents.
- **No in-session deviations:** anything undecided → stop at once.
- **Report** to `claude/packets/MA-DEC-D1TOOL.DAY2C_Report.md`, with:
  - the commit sha;
  - the `max_ratio_rise` change, with its line and tests;
  - `day2c.json`'s sha256, dry-run and projection table;
  - the new statement's text.
- Stop reports: the first line is exactly `STOPPED AT GATE: <reason>`.
