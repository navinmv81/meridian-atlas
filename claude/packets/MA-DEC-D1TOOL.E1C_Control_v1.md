# MA-DEC-D1TOOL.E1C — tool: project_from (per-row + fixed part) + require_rows; plans/e1.json (Exposure full search, APPLE INC) — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 14:05Z (replaces E1B v1, which stopped correctly on a Main Lane formula error — DML-1218-14)
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.E1C.REVIEW (independent, desk) — then MEASURE.E1 runs plans/e1.json Sat 19 from 07:10Z
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.E1C_Status.json
PACKET:       MA-DEC-D1TOOL.E1C · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - `claude/packets/MA-DEC-D1TOOL.E1B_Report.md` (sha prefix `41394a62e989420e`), §2 and §3. Each one-series step's rows_read is made of two parts:
    - a **per-row** hit scan, measured at 1.05 reads per row (`E-E1p-NVDA-IVV`: 533 for 507 rows);
    - a **fixed** tcn/cand/tr part F, ≈ 1,012–4,557 rows for APPLE INC.
  - Scaling the whole ratio would multiply F by about 715×. That is why E1B's formula always refused step c (§2 table).
  - The lane proposed a two-part formula (§3). The Main Lane adopts it as written.
  - Also relied on: `MA-DEC-D1TOOL.E1_Report.md` (`d193e5cf284191f3`) §2 (the tool's gaps) and `MA-DEC-DIFF.MEASURE.EXPO_Report.md` (`a387755221209033`) §4–§5 (APPLE INC: 1,012 rows / 54 CUSIPs; Σ holdings 362,593).
  - **Main Lane arithmetic, run with a command:** 2.0 × 362,593 + 4,557 + 5,000 = **734,743**, which is ≤ 780,000. Worst case on a fresh day: 20,000 + 20,000 + 780,000 = **820,000**.
  - Base: `7f649e7` (HEAD = origin).
- **C-2:** `App/ETF Refresh/src/` and `App/ma-etf.js` stay **byte-identical to `7f649e7`**.
- **C-4 / C-17:** no D1, no wrangler (except a local `--version`), no HTTP. Code is allowed for items 1–2 only.
- **C-5:** Sat 19 is a fresh UTC day. The result sets Exposure's reserve and the 31 Dec on/off decision.

## What (one commit on `7f649e7`)
1. **`project_from`**, an optional step field `{ "steps": [...], "per_row": <number ≥ 1>, "plus": <int ≥ 0> }`.
   - **Projection** = `per_row` × the step's `rows_in` + **max(rows_read of the named steps)** + `plus`. Refuse the call if the projection is over budget.
   - The named steps must have run **earlier in this same run** and be in the ledger. Refuse otherwise.
   - **Refuse the plan** if `per_row` is below the measured hit-scan ratio of any zero-hit one-series step in the ledger. Today that is `E-E1p-NVDA-IVV`, 533 / 507 = 1.0513.
   - This step is exempt from the 10× rows_in gate, and only this step.
   - Record the basis in the ledger.
   - **Every other gate and stop stays**, including the 2 × budget stop after the call and the day cap.
   - Write a test for each of these.
2. **`require_rows`** (as E1B item 2): `[{ "k": "<row kind>", "min": n }]`. Stop after the call if the result has fewer rows of a kind than required. Tests cover a zero-hit result (stop) and a hit result (pass).
3. **`plans/e1.json`**, runnable, shared ledger, new ids `E1-`, shipped `EXPOSURE_STOCK_SQL` as committed:
   - **a. `E1-p-APPLE-IVV`:** the one-series form on IVV `S000004310`, term `APPLE INC` / `%APPLE INC%`, budget 20,000. `require_rows`: `r` ≥ 1 and `t` ≥ 1.
   - **b. `E1-p-APPLE-VOO`:** the same on VOO `S000002839`.
   - **c. `E1-full-APPLE`:** the full statement, budget **780,000**, `rows_in` 362,593, `project_from` { a, b, `per_row` 2.0, `plus` 5,000 }, per-step `d1-today` < 2,000,000, `require_rows` `r` ≥ 1.
   - **No other step.**
4. **Tests:**
   - the full suites;
   - a `dry-run` of `e1.json` against a fixture copy of the real ledger (`e1fcf14c…`, 54 lines);
   - a **canned run** with a = 4,557 and b = 4,600 rows_read showing step c's projection ≤ 780,000 and running;
   - a canned run with a = 0 hit rows showing the stop at a.

## Rules
- One commit on `7f649e7`, then push.
- Allowed paths:
  - `tools/d1-measure/`;
  - `App/ETF Refresh/tests/fixtures/measure-d1/`;
  - `App/ETF Refresh/tests/measure-kit.test.mjs`;
  - this Control/Task/report;
  - the pinned records.
- **No D1, wrangler (except `--version`), HTTP or deploy.**
- No `src/` or `ma-etf.js` change: `git diff 7f649e7 -- "App/ETF Refresh/src" App/ma-etf.js` must be empty.
- No `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log, or `_to_delete/`.
- Stage files by name. No amend, reset, rebase, pull, force, delete or subagents.
- **No in-session deviations.**
- Report: `claude/packets/MA-DEC-D1TOOL.E1C_Report.md`.
- Stop reports: the first line is exactly `STOPPED AT GATE: <reason>`.
