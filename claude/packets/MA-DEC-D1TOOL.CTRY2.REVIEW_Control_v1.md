# MA-DEC-D1TOOL.CTRY2.REVIEW — independent review of 02ab548 (ctry2.json) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19 14:00Z
EXECUTED BY:  Independent reviewer (did not build 02ab548 or earlier tool commits) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.CTRY2.REVIEW_Status.json
PACKET:       MA-DEC-D1TOOL.CTRY2.REVIEW · Control v1 · usage class light · write owner reviewer (one report)
```

## Goal
Decide whether `plans/ctry2.json` at `02ab548` is safe to run on Mon 21 from 07:10Z. To pass, the plan must do all of the following:
- confirm the served set first, using headers only, and **stop before the full step if a change could break the bound**;
- then measure one series;
- then measure the full country search (`US`) within its 780,000 budget;
- never exceed its budgets or the 1,000,000 day cap.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Build:** `claude/packets/MA-DEC-D1TOOL.CTRY2_Report.md` (sha prefix `65cd233ac2561c1d`). Commit `02ab548` on `b6bec0a`, with HEAD = origin.
  - **Plan:** `tools/d1-measure/plans/ctry2.json`, sha256 `94c36c8718c0b37cd027b765ade054f3e43ce51acaba6bcaa609d41ad181edaa`. Six steps; budgets sum to 787,000, computed.
  - **The bound and its conditions:** `MA-DEC-D1TOOL.CTRY_Report.md` (`6de62b498bad5e79`) §4.
- **Main Lane spot checks done:**
  - `git diff b6bec0a 02ab548 -- "App/ETF Refresh/src" App/ma-etf.js tools/d1-measure/*.mjs` is empty;
  - the commit's files fall only under the allowed paths.

  **Re-check these; don't rely on them.**
- **C-4 / C-17:** **no D1, no wrangler** (except a local `--version`), **no deploy,** and no HTTP except `git ls-remote` to GitHub.

## What
1. **The served-set threshold** (report §3):
   - Is it computed from headers only, and is it read-only?
   - Does a value that passes the threshold **guarantee** that the full step stays within 780,000? Work through the arithmetic with a command.
   - Try to find a served-set change that passes the check but breaks the bound.
2. **The one-series and full steps:**
   - Each uses the shipped `EXPOSURE_COUNTRY_SQL` unchanged, apart from the one-series filter.
   - The projection basis is stated.
   - The full step has `d1-today` < 2,000,000 and `require_rows`.
3. **The whole plan:**
   - no id collision;
   - the worst case on a fresh day is ≤ 1,000,000;
   - Monday's 04:00Z entities-seed cron is accounted for. The run is after 07:10.
4. **Full suites.**
5. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL. A condition that needs code or a plan edit is a **FAIL for Monday**. Any other condition becomes a run fact.

## Rules
- Writes only `claude/packets/MA-DEC-D1TOOL.CTRY2.REVIEW_Report.md`.
- **No commit,** no code or plan edit.
- No D1; no HTTP except `git ls-remote` to GitHub; no deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER or Main Lane records. No subagents.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
