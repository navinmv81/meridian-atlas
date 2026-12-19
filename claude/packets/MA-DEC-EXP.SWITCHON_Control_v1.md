# MA-DEC-EXP.SWITCHON — Exposure on (reserve 780,000) + DIFF_MAX_PAIRS 2,000 — build only, no D1, no deploy — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19 09:00Z
EXECUTED BY:  Engineering Lead under ETF PL domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-EXP.SWITCHON.REVIEW (independent, desk)
APPROVED BY:  Founder — "Agreed" (19 Dec 08:53: Exposure ON, reserve 780,000; DML-1219-5); Start Approval in MA-DEC-EXP.SWITCHON_Status.json
PACKET:       MA-DEC-EXP.SWITCHON · Control v1 · usage class heavy · write owner Engineering Lead
```

## Goal
The release code ships Exposure **on**. Its per-search reserve must cover the computed worst case. The Changes/Overlap/Compare match guard must leave IVV room to grow. **Nothing else changes.**

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1 (source at `9bc023d`, `App/ETF Refresh/src/index.js`):**
  - `:29` `EXPOSURE_ENABLED = false`
  - `:85` `DIFF_MAX_PAIRS = 1400`
  - `:449–450` exposure budgets 2,500,000 (Mon–Sat) / 1,000,000 (Sun)
  - `:451` `EXPOSURE_CLAIM_RESERVE = 750000`
  - `:454–455` exposure call cap and minimum charge, both equal to the diff values
  - `:278–279` the module-load assertion `DIFF_CLAIM_RESERVE ≤ DIFF_DAILY_ROWS_BUDGET / 2`, which applies to the diff meter only

  **Evidence:**
  - `MA-DEC-DIFF.MEASURE.E1D_Report.md` (sha prefix `69ede8a4d87e90e8`) §4: a full Exposure search read 248,515 rows. The computed bound is 771,186.
  - `MA-DEC-DIFF.MEASURE.EXPO_Report.md` (`a387755221209033`) §3: IVV Changes has 1,260 pairs against the 1,400 cap.
  - `MA-DEC-DIFF.SWITCHON.REVIEW_Report.md` (`f827028596dabd7b`) §8 F-1: at 2,800 pairs a call costs about 41k, far below the 165,000 diff reserve. 2,000 is less than that.

  **Founder decision (DML-1219-5):** Exposure **ON**, reserve **780,000**, `DIFF_MAX_PAIRS` **2,000**.
- **C-2:** the suites that pin these constants are updated **only to the new values**, with the reason given in each test.
- **C-4 / C-17:** no D1, no wrangler, no HTTP, no deploy. Every figure below was computed with a command.
  - **Exposure admission check (`committed + reserve ≤ budget`):** 780,000 ≤ 1,000,000 on Sunday and ≤ 2,500,000 on Mon–Sat.
  - At 248,515 per search, that admits 7 uncached searches a day Mon–Sat and 1 on Sunday.
  - **Do not** add a "reserve ≤ budget ÷ 2" rule to Exposure: 780,000 exceeds 1,000,000 ÷ 2. State in the report how the exposure admission handles this.
- **C-5:** this is release code. SWITCHON.REVIEW R-5 applies: Exposure is switched on at a day boundary, or that day's `exposure_meter_` key is cleared. Runbook v5 will carry this.

## What (one commit on `9bc023d`)
1. **Constants:**
   - `EXPOSURE_ENABLED = true`;
   - `EXPOSURE_CLAIM_RESERVE = 780000`, with a comment citing the measured 248,515 and the bound 771,186;
   - `DIFF_MAX_PAIRS = 2000`;
   - bump `DIFF_CACHE_GEN` and `EXPOSURE_CACHE_GEN`, but only if the cache key includes these caps.
   - Show each old → new value, with its source and the arithmetic.
2. **Tests:**
   - full suites green;
   - the Exposure golden set (`daae367`) still byte-identical;
   - the Exposure switch on makes the route answer;
   - the reserve admits and refuses at the right boundaries on Sunday and Mon–Sat;
   - pairs 2,000 vs 2,001 for Changes, Overlap and Compare-pair;
   - the D1-limits harness passes;
   - a mutation check against `9bc023d`.

## Rules
- One commit on `9bc023d`, then push.
- **Allowed paths:** `App/ETF Refresh/src/index.js`, `App/ETF Refresh/tests/`, this Control/Task/report, the pinned records.
- **No deploy, no `docs/`, no stamps, no D1, no wrangler.** No `App/ma-etf.js`, `tools/`, other Workers, `holdings-pipeline.js`, secrets or `.env*`. No Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force, delete or subagents.
- **No in-session deviations.**
- **Report:** `claude/packets/MA-DEC-EXP.SWITCHON_Report.md`, with the commit sha, each constant, the test counts and the admission arithmetic.
- **Stop reports:** first line exactly `STOPPED AT GATE: <reason>`.
