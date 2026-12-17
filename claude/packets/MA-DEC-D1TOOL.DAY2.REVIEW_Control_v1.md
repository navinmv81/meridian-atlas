# MA-DEC-D1TOOL.DAY2.REVIEW — independent review of afa1cd1 (N-1…N-5, after_stop, day2.json) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-17
EXECUTED BY:  Independent reviewer (did not build afa1cd1, 1f5e518 or 69014a0) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.DAY2.REVIEW_Status.json
PACKET:       MA-DEC-D1TOOL.DAY2.REVIEW · Control v1 · usage class light · write owner reviewer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Build report:** `claude/packets/MA-DEC-D1TOOL.DAY2_Report.md` (sha prefix `9ecf53150b60efe9`). Commit `afa1cd1` on `1f5e518`, with HEAD = origin.
  - **Plan:** `tools/d1-measure/plans/day2.json`, sha256 `052d6fb5ace3f0cd5a6c5122a10f7041ccb399c942960d358332071c67313a29`. It has 12 steps, and its budgets sum to ≈ 607k against the 1,000,000 cap.
  - **What was asked:** `MA-DEC-D1TOOL.DAY2_Control_v1.md` items 1–4.
  - **Day-1 facts:** `MA-DEC-DIFF.MEASURE_Report.md` (`edc35bd5a720a607`).
- **Main Lane spot checks done:**
  - `git diff d7cf151 afa1cd1 -- "App/ETF Refresh/src" App/ma-etf.js` is empty;
  - the commit's files are only tool, kit, kit test and packet records;
  - there is no `--file`;
  - the plan is runnable and names the shared ledger.

  **Re-check them; don't rely on these.**
- **Note for the reviewer:** the same-size fund chosen is **ONEQ `S000006011` (UNCONFIRMED)**. ONEQ appears in the HLD.COST stranded-header list (`MA-DEC-HLD.COST.FIX.REVIEW_Report.md`). Check that the plan's R step resolves only **served (complete)** months, and that the 1,000–1,500 size gate stops the run if ONEQ's served months are outside that range.
- **C-4 / C-17:** **no D1, no wrangler** (except a local `--version`), **no HTTP.** Tests and `dry-run` only, with fakes.
- **C-5:** a PASS lets MEASURE v5 run `day2.json` on Fri 18 from 07:10Z.

## What
1. **N-1…N-5:** quote the code line and test for each, and re-run the FIX review's break attempt for each.
2. **`after_stop`:**
   - it is refused when missing;
   - it is recorded in the ledger;
   - it projects from the stopped rung's ratio, never a lower one;
   - it cannot be used to run a **larger** Changes rung, or to re-run the stopped step id.

   Try to break each.
3. **`day2.json`:**
   - each new statement is read-only, reads by index, has a budget that matches its rows, and passes the harness lint (including GROUP BY);
   - **every step is one of items 3a–3d of the DAY2 Control, and there is no other step**;
   - there is no C4, C5 or Exposure step;
   - the projections in the dry-run against the day-1 ledger fixture are correct;
   - there are no step-id collisions with the day-1 ledger.
4. Run the full suites. Confirm `src/` and `ma-etf.js` are unchanged.
5. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL. **A condition that needs code or a plan edit means FAIL for tomorrow.** Conditions that need neither go to MEASURE v5 as run facts.

## Rules
- Writes only `claude/packets/MA-DEC-D1TOOL.DAY2.REVIEW_Report.md`.
- **No commit**, no repo code or plan edit.
- No D1, HTTP, deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations:** anything undecided → stop at once.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
