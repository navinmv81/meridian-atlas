# MA-DEC-D1TOOL.DAY2C.REVIEW — independent review of 13d8ff5 (max_ratio_rise, day2c.json) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 07:40Z
EXECUTED BY:  Independent reviewer (did not build 13d8ff5 or earlier tool commits) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.DAY2C.REVIEW_Status.json
PACKET:       MA-DEC-D1TOOL.DAY2C.REVIEW · Control v1 · usage class light · write owner reviewer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - The build report is `claude/packets/MA-DEC-D1TOOL.DAY2C_Report.md` (sha prefix `38ef26507e31d08a`).
  - The commit is `13d8ff5` on `c5e2f62`, and HEAD = origin.
  - The plan is `tools/d1-measure/plans/day2c.json`, sha256 `607c3340609bac2856bec397174200fab6ef7f8bde3a14a2ff07a3765d831d3f`. It has 9 steps; budgets sum to 422,700.
  - What was asked: `MA-DEC-D1TOOL.DAY2C_Control_v1.md` items 1–3.
- **Main Lane spot checks done:**
  - `git diff d7cf151 13d8ff5 -- "App/ETF Refresh/src" App/ma-etf.js` is empty;
  - the commit's files are only tool, kit, kit test and packet records;
  - there is no `--file`;
  - the plan is runnable, uses the shared ledger, and sets `max_ratio_rise` 3 on the six route steps only.

  **Re-check them; don't rely on these.**
- **C-4 / C-17:** **no D1, no wrangler** (except a local `--version`), **no HTTP.** Tests and `dry-run` only, with fakes.
- **C-5:** a PASS lets MEASURE v8 run `day2c.json` today (Fri 18) from now until 11:30Z, or later windows.

## What
1. **`max_ratio_rise`:**
   - the range 1.5–3.0 is enforced, and the tool refuses anything outside it;
   - it applies only to the step that declares it;
   - it is recorded in the ledger;
   - **no other stop is weakened:** rows_read > 2 × budget, errors, writes, M-S1, projection ≤ budget, `after_stop` / H-1…H-4, the 10× rows-in rule and the day cap.

   Try to break each.
2. **`day2c.json`:**
   - every step is one of items 2a–2f, and there is no other step;
   - the new coverage statement is read-only, sized to its budget, and passes the lint;
   - the R steps' window is [450, 750];
   - the Changes steps carry `after_stop` on `D2b-C3s-changes`, with the 58.17 floor, inside the H-2 factor;
   - **every projection ≤ its budget**, checked by dry-run against the real-ledger fixture: day 1 + day 2 + v7;
   - no id collides;
   - today's worst case with 122,782 already spent is ≤ 1,000,000.

   Check `after_stop_max_factor` (FIX review O-1): it must allow these rungs and nothing larger.
3. Run the full suites. Confirm `src/` and `ma-etf.js` are unchanged.
4. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL. **A condition that needs code or a plan edit means FAIL for today.** Other conditions go to MEASURE v8 as run facts.

## Rules
Writes only `claude/packets/MA-DEC-D1TOOL.DAY2C.REVIEW_Report.md`. **No commit**, no code or plan edit. No D1, HTTP, deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents. **No in-session deviations:** anything undecided → stop at once. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
