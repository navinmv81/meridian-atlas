# MA-DEC-DIFF.SWITCHON — set the measured limits and turn Changes/Overlap/Compare on in code (Exposure stays off) — build only, no D1, no deploy — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 07:55Z
EXECUTED BY:  Engineering Lead under ETF PL domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-DIFF.SWITCHON.REVIEW (independent, desk)
APPROVED BY:  Founder — "Let us go 700" (18 Dec 07:47, DML-1218-7); Start Approval in MA-DEC-DIFF.SWITCHON_Status.json
PACKET:       MA-DEC-DIFF.SWITCHON · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Measured figures:** `claude/packets/MA-DEC-DIFF.MEASURE_Report.md` (v8, sha prefix `f5f824378ccc4e04`) §5–§6. On IVV/VOO: Compare one fund 6,622/6,736; Compare pair 7,554; Overlap 21,060; Changes 22,287/16,547. Highest measured ratios: Changes 58.17 (ONEQ, `…_Report_v7stop.md`), Overlap 22.88, pair 8.10, one fund 13.40.
  - **Founder's limit:** **700 holdings per fund-month**, covering 179 of 245 series. Worst case per call (computed): Changes 81,438; Overlap 32,032; pair 11,340; one fund 9,380.
  - **Constants today** (`App/ETF Refresh/src/index.js` at `13d8ff5`):
    - `:24–27` the four `*_ENABLED = false`;
    - `:71` `DIFF_MAX_ROWS = 20000`;
    - `:79` `DIFF_MAX_PAIRS = 40000`;
    - `:252` `DIFF_DAILY_ROWS_BUDGET = 500000`;
    - `:256` `DIFF_CLAIM_RESERVE = 100000`;
    - `:259` `DIFF_DAILY_CALL_CAP = 250`;
    - `:261` `DIFF_MIN_CHARGE = 2000`;
    - `:250` `DIFF_CACHE_GEN = 'd2'`.
  - **Pre-switch-on items:** `MA-DEC-DIFF.HARDEN.REVIEW_Report.md` (sha prefix `594b4eeb9f4ed6ff`) §8 **W-1…W-4**.
- **C-2:** the suites that pin these constants or the switches (`kill-switch`, `etf-changes`, `etf-diff-cache-meter`, `d1-limits`, `measure-kit`) are updated **in this commit only to the new values**, with the reason stated in each test.
- **C-4 / C-17:** **no D1, no wrangler, no HTTP, no deploy.** Every value set comes from a measured figure in C-1, and the report shows the arithmetic, computed with a command.
- **C-5:**
  - The release (31 Dec) ships this code. Changes, Overlap and Compare are **on** for funds ≤ 700 holdings per month; larger funds get the existing `too_large` message.
  - **Exposure stays off** until its own measurement (DML-1215-6 rule: anything not proven by Mon 28 ships off).
  - Runbook v5 will hold the go-live smallest-first production check and the flip-off rollback.

## What (one commit on `13d8ff5`)
1. **Limits:**
   - `DIFF_MAX_ROWS = 700`;
   - `DIFF_MAX_PAIRS = 1400` (2 × limit). This still refuses EEM-type fan-out. Say whether any measured served fund ≤ 700 would hit it, using committed evidence only;
   - `DIFF_CLAIM_RESERVE = 165000` (≥ 2 × 81,438 = 162,876; ≤ budget ÷ 2 = 250,000);
   - keep `DIFF_DAILY_ROWS_BUDGET` 500,000, `DIFF_DAILY_CALL_CAP` 250 and `DIFF_MIN_CHARGE` 2,000. Re-check each against the measured calls and state the check;
   - bump `DIFF_CACHE_GEN` to `d3`.

   Remove every "PLACEHOLDER" marker on these constants, replacing it with the measured source.
2. **Switches:** `CHANGES_ENABLED`, `OVERLAP_ENABLED` and `COMPARE_ENABLED` become `true`. **`EXPOSURE_ENABLED` stays `false`.**
3. **W-1…W-4,** as worded in HARDEN.REVIEW §8:
   - **W-1:** the INSERT path honours admission and the call cap, **and** a module-load assertion `reserve ≤ budget ÷ 2`;
   - **W-2:** gate `pr` lazily in Compare-pair, as in Changes and Overlap, with a scan-stats test for all three;
   - **W-3:** the exposure meter gets the same call cap and minimum charge (exposure stays off);
   - **W-4:** `GROUP BY` subqueries in the lint, if not already present. State whether it is.
4. **Front end:** the `too_large` reason names the limit in plain words (e.g. "Funds with more than 700 holdings in a month can't be compared yet"). No other UI change.
5. **Tests:**
   - full suites;
   - equality with `1d58e8f` for every fixture call within the limit;
   - `too_large` for every call above it, with zero heavy statements;
   - the switches: three on, Exposure off with 0 D1;
   - the reserve assertion;
   - the W-items;
   - regenerate the measurement kit if any statement text changes, and say whether it did.
   - Mutation check against `13d8ff5`.

## Rules
- One commit on `13d8ff5`, then push.
- Allowed paths: `App/ETF Refresh/src/index.js`, `App/ma-etf.js`, `App/ETF Refresh/tests/`, `tools/d1-measure/` (only if a kit or statement must follow), this Control/Task/report, the pinned records.
- **No deploy, no `docs/`, no stamps, no D1, no wrangler.**
- No other Workers, no `holdings-pipeline.js`, no secrets, no `.env*`, no Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force, delete or subagents.
- **No in-session deviations.**
- **Stop gates:** lock present; HEAD ≠ `13d8ff5` or ≠ origin; pins differ; answers within the limit differ from `1d58e8f`; any suite red.
- Report to `claude/packets/MA-DEC-DIFF.SWITCHON_Report.md`:
  - the commit sha;
  - each constant: old → new, its source and the arithmetic;
  - the switches;
  - W-1…W-4, each with line and test;
  - the test counts.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
