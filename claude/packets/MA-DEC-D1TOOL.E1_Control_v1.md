# MA-DEC-D1TOOL.E1 — plans/e1.json: Exposure full search (APPLE INC), with a one-fund pre-step — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 13:10Z
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.E1.REVIEW (independent, desk) — then MEASURE.E1 runs plans/e1.json Sat 19 from 07:10Z
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.E1_Status.json
PACKET:       MA-DEC-D1TOOL.E1 · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Day-1 Exposure results:** `claude/packets/MA-DEC-DIFF.MEASURE.EXPO_Report.md` (sha prefix `a387755221209033`), §4–§5.
    - M0 is clean, including the full `EXPOSURE_STOCK_SQL` plan.
    - E0: ticker `NVDA` matched 0 rows. Name `APPLE INC` matched 1,012 rows and 54 CUSIPs.
    - E1′ (IVV, NVDA) read 533 rows with no hits, so tcn/cand/tr are unmeasured.
    - Lane proposal: E1 ≈ 430k, conservative ≈ 771k (Σ holdings upper band 362,593 × 2 reads per row, plus lm 5,000, plus tcn/cand/tr ≈ 41,000).
  - **Base:** `7f649e7`, with HEAD = origin.
  - **Ledger:** `e1fcf14c…`, 54 lines.
- **C-2:** `App/ETF Refresh/src/` and `App/ma-etf.js` stay **byte-identical to `7f649e7`**.
- **C-4 / C-17:**
  - No D1, no wrangler (except a local `--version`), no HTTP.
  - In the plan: smallest first, a projection before each step, and **the full E1 call only after the one-fund step with real hits has run**.
- **C-5:**
  - Sat 19 is a fresh UTC day, so the 1,000,000 cap applies afresh.
  - Live crons on Saturday: only entities-enrich at 06:00 and 06:50 (`wrangler-entities-enrich.toml:36` at `7cdb345`).
  - The result sets Exposure's reserve and its on/off decision for 31 Dec.

## What (one commit on `7f649e7`)
1. **`plans/e1.json`,** runnable, using the shared ledger, new ids `E1-`, and the shipped `EXPOSURE_STOCK_SQL` as committed. In this order:
   - **a. `E1-p-APPLE-IVV`:** E1′ (`lm` limited to IVV `S000004310`), term `APPLE INC` with `%APPLE INC%`, budget 20,000. The step must show real hit rows, so that tcn/cand/tr are exercised. **If it returns no hit rows, stop.**
   - **b. `E1-p-APPLE-VOO`:** the same on VOO `S000002839`. This is a second one-fund point, so the ratio check has a previous rung.
   - **c. `E1-full-APPLE`:** the full `EXPOSURE_STOCK_SQL`, term `APPLE INC`, **budget 780,000**.
     - Before the call, the tool projects from the one-fund steps' measured cost per holding row × Σ holdings. Use the 362,593 band from the report, or a fresh sizing step if that is cheaper and more exact.
     - The projection must be ≤ the budget.
     - A per-step gate: `d1-today` < 2,000,000.
     - State the ratio-check basis and any `max_ratio_rise` used, with the reason.
   - **No other step:** no NVDA, no E2/E3.
2. **No code change.** If one is needed, **stop**.
3. **Tests:**
   - full suites;
   - a `dry-run` of `e1.json` against a fixture copy of the real ledger (`e1fcf14c…`, 54 lines). It must show no id collision, and that the worst case on a fresh day is ≤ 1,000,000.

## Rules
- One commit on `7f649e7`, then push.
- Allowed paths: `tools/d1-measure/`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, this Control/Task/report, and the pinned records.
- **No D1, wrangler (except `--version`), HTTP or deploy.**
- No `src/` or `ma-etf.js` change; check with `git diff 7f649e7 -- "App/ETF Refresh/src" App/ma-etf.js` (must be empty).
- No `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force, delete or subagents.
- **No in-session deviations.**
- Report to `claude/packets/MA-DEC-D1TOOL.E1_Report.md`, with the commit sha, the `e1.json` sha256, the dry-run and the projection table.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
