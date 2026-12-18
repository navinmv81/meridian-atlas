# MA-DEC-DIFF.SWITCHON.REVIEW — independent review of f8471a7 (limits 700, three switches on, W-1…W-4) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 08:55Z
EXECUTED BY:  Independent reviewer (did not build f8471a7, d7cf151, 126d9e6 or b89317a) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.SWITCHON.REVIEW_Status.json
PACKET:       MA-DEC-DIFF.SWITCHON.REVIEW · Control v1 · usage class heavy · write owner reviewer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Build report:** `claude/packets/MA-DEC-DIFF.SWITCHON_Report.md` (sha prefix `fb74e76e6cc73c93`). Commit `f8471a7` on `13d8ff5`, with HEAD = origin.
  - **What was asked:** `MA-DEC-DIFF.SWITCHON_Control_v1.md` items 1–5.
  - **Measured figures:** `MA-DEC-DIFF.MEASURE_Report.md` (v8) and `…_Report_v7stop.md`.
  - **W-items:** `MA-DEC-DIFF.HARDEN.REVIEW_Report.md` §8.
- **Main Lane spot checks done** (`App/ETF Refresh/src/index.js` at `f8471a7`):
  - `:26–28` CHANGES/OVERLAP/COMPARE `= true`; `:29` `EXPOSURE_ENABLED = false`;
  - `:76` `DIFF_MAX_ROWS = 700`;
  - `:85` `DIFF_MAX_PAIRS = 1400`;
  - `:267` `DIFF_CLAIM_RESERVE = 165000`;
  - `:262` budget 500,000; `:272` call cap 250; `:276` min charge 2,000;
  - `:260` cache gen `d3`;
  - files are confined to `src/index.js`, `ma-etf.js`, tests, `tools/d1-measure` and packet records.

  **Re-check them; don't rely on these.**
- **C-4 / C-17:** **no D1, no wrangler** (except a local `--version`), **no HTTP, no deploy.**
- **C-5:**
  - this commit is what the 31 Dec release ships for these routes;
  - a PASS lets the Main Lane move on to Exposure's measurement and then runbook v5;
  - review this as release code.

## What — verify with quoted lines; try to break it
1. **Each constant** matches its measured source and the arithmetic. Re-compute each with a command:
   - the reserve is ≥ 2 × worst call and ≤ budget ÷ 2;
   - the call cap and minimum charge are consistent with measured calls;
   - the module-load assertion actually fires when the rule is broken.
2. **Switches:**
   - the three are on; Exposure off means 503 before any D1, cache or meter touch;
   - no route besides these three changed behaviour.
3. **Limit behaviour:**
   - equality with `1d58e8f` for every fixture call within 700;
   - `too_large` above 700 **with zero heavy statements**;
   - `DIFF_MAX_PAIRS` 1,400 still refuses EEM-type fan-out;
   - the plain message names the limit;
   - **an at-limit call (700 + 700) cannot exceed the reserve** on the highest measured ratio.
4. **W-1…W-4:** each with its line and test. Re-run the HARDEN review's probes (8 and A).
5. **Meter:**
   - the day's worst case stays within 500k and the call cap;
   - meter writes per day stay ≪ 100k;
   - fail-closed and concurrency behaviour are unchanged.
6. **Full suites,** a mutation check against `13d8ff5`, and the D1-limits harness with no known failures.
7. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL. **A condition that needs code means FAIL.** Conditions that need none go to runbook v5 as release facts.

## Rules
- Writes only `claude/packets/MA-DEC-DIFF.SWITCHON.REVIEW_Report.md`.
- **No commit**, no repo code edit. Temporary copies are allowed only outside the repo.
- No D1, HTTP, deploy, secrets, `.env*`, or Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
