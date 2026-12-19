# MA-DEC-D1TOOL.E1D.REVIEW — independent review of 9bc023d (e1d.json) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19 08:50Z
EXECUTED BY:  Independent reviewer (did not build 9bc023d or earlier tool commits) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.E1D.REVIEW_Status.json
PACKET:       MA-DEC-D1TOOL.E1D.REVIEW · Control v1 · usage class light · write owner reviewer (one report)
```

## Goal
Decide whether `plans/e1d.json` at `9bc023d` is safe to run today (Sat 19). To be safe, it must:
- explain why IVV gave no hit, using cheap index-only diagnostics;
- then measure one full `APPLE INC` Exposure search, **bounded before it runs**;
- never exceed its budgets or the 1,000,000 day cap.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Build:** report `claude/packets/MA-DEC-D1TOOL.E1D_Report.md` (sha prefix `527e29b08d589748`). Commit `9bc023d` on `ff3c3dd`, with HEAD = origin.
  - **Plan:** `tools/d1-measure/plans/e1d.json`, sha256 `6f57d312093ead760c12bb9cde13a942f63e03ebc1b38a2aa0be176a7b5aa815`. Five steps: two M0 explains, two diagnostics at 2,000 each, and `E1D-full-APPLE` at 780,000. Budgets sum to 784,000. Today's worst case is 784,533 (computed, with 533 spent).
  - **The build ended BLOCKED** because it added 8 documentation lines to `tools/d1-measure/README.md`. That file was outside the run profile's allowed paths. This is a **Main Lane error (40):** the Control allowed `tools/d1-measure/`, but the run profile listed only `plans/` and `test/`.
  - The Main Lane checked `git diff ff3c3dd 9bc023d`. The README change is documentation only. `tools/d1-measure/*.mjs`, `App/ETF Refresh/src` and `App/ma-etf.js` are unchanged. There is no `--file`.
- **C-4 / C-17:** **no D1, no wrangler** (except a local `--version`), **no HTTP.**

## What
1. **The two diagnostic statements:**
   - are read-only and use index seeks only;
   - have budgets that cover their cost;
   - actually answer the question: whether IVV's holdings tickers match `etf_master`, and how Apple appears in IVV's newest served month.
2. **`E1D-full-APPLE`:**
   - is the shipped `EXPOSURE_STOCK_SQL`, unchanged;
   - its projection basis is stated and ≥ the bound of 771,186;
   - it has the `d1-today` gate (< 2,000,000) and `require_rows`.

   Try to break the bound. Is there any path by which this statement reads more than the bound? Quote the lines.
3. **The whole plan:**
   - no id collision with the real ledger;
   - worst case today ≤ 1,000,000;
   - the README change is documentation only.
4. **Full suites.**
5. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL. A condition that needs code or a plan edit means **FAIL for today**. Other conditions become run facts.

## Rules
- Writes only `claude/packets/MA-DEC-D1TOOL.E1D.REVIEW_Report.md`.
- **No commit**, no code or plan edit.
- No D1, HTTP, deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
