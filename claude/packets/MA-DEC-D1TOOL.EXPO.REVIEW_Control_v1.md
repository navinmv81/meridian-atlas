# MA-DEC-D1TOOL.EXPO.REVIEW — independent review of 7f649e7 (expo.json) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 12:45Z
EXECUTED BY:  Independent reviewer (did not build 7f649e7 or earlier tool commits) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.EXPO.REVIEW_Status.json
PACKET:       MA-DEC-D1TOOL.EXPO.REVIEW · Control v1 · usage class light · write owner reviewer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Build report:** `claude/packets/MA-DEC-D1TOOL.EXPO_Report.md` (sha prefix `d1c93354d17cefe2`). Commit `7f649e7` on `f8471a7`, with HEAD = origin.
  - **Plan:** `tools/d1-measure/plans/expo.json`, sha256 `27d7468ec97888fc8955e1f23f8b273a80df2537dfff7bcbafe0c56e0acae0b8`. It has 16 steps, and its budgets sum to 159,100 (computed). With 206,333 already spent today, the worst case is 365,433 (computed). **E1 is out**; only its explain is in.
  - **What was asked:** `MA-DEC-D1TOOL.EXPO_Control_v1.md` items 1–3.
- **Main Lane spot checks done:**
  - `git diff f8471a7 7f649e7 -- "App/ETF Refresh/src" App/ma-etf.js` is empty;
  - the commit touches only tool, kit, kit-test and packet-record files;
  - there is no `--file`.

  **Re-check these; don't rely on them.**
- **C-4 / C-17:** **no D1, no wrangler** (except a local `--version`), **no HTTP.** Tests and `dry-run` only, with fakes.
- **C-5:** a PASS lets MEASURE v9 run `expo.json` today (window 12:10–17:30Z).

## What
1. **Pairs statements:**
   - Each counts **exactly** the `pairs` set that the shipped Changes / Overlap / Compare-pair statement builds at `f8471a7`. Compare the join semantics line by line, including `''` CUSIP and zero-weight rows. Run them against the local fixture and check that the counts equal the shipped CTE's.
   - Each is read-only, passes the lint, and has a budget that matches its cost.
2. **Exposure steps:**
   - M0 with the alias-aware M-S1 check;
   - E0 uses index seeks only;
   - E1′ is the shipped `EXPOSURE_STOCK_SQL` limited to one series, **with nothing else changed**;
   - E1 is out, and nothing can run it today;
   - E0 and E1′ have evidence-based budgets.
3. **Whole plan:**
   - every projection ≤ its budget;
   - no id collides with the real-ledger fixture (`f94a21fb…`, 39 lines);
   - today's worst case ≤ 1,000,000;
   - the SPY R step's window is correct, and SPY being out of range stops before its pairs step.
4. Run the full suites. Confirm `src/` and `ma-etf.js` are unchanged.
5. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL. **A condition that needs code or a plan edit means FAIL for today.** Other conditions become MEASURE v9 run facts.

## Rules
- Writes only `claude/packets/MA-DEC-D1TOOL.EXPO.REVIEW_Report.md`. **No commit**, and no code or plan edit.
- No D1, HTTP, deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER or Main Lane records. No subagents.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
