# MA-DEC-D1TOOL.FIX.REVIEW — independent re-review of 1f5e518 (D-1…D-8 only) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-17
EXECUTED BY:  Independent reviewer (did not build 1f5e518 or 69014a0) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.FIX.REVIEW_Status.json
PACKET:       MA-DEC-D1TOOL.FIX.REVIEW · Control v1 · usage class light · write owner reviewer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - fix report: `claude/packets/MA-DEC-D1TOOL.FIX_Report.md` (sha prefix `c500144b12b4590b`);
  - the conditions: `MA-DEC-D1TOOL.REVIEW_Report.md` (`2ea926bc699fd5b7`) §8 D-1…D-8, F-9, F-10;
  - the commit: `1f5e518` on `69014a0`, with HEAD = origin.
- **Main Lane spot checks done:**
  - `git diff d7cf151 1f5e518 -- "App/ETF Refresh/src" App/ma-etf.js` is empty;
  - the commit's files are only under `tools/d1-measure/`, `measure-d1/`, `measure-kit.test.mjs` and `claude/packets/`;
  - there is no `--file` in the tool;
  - all three plans name the ledger `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`.

  **Re-check them; don't rely on these.**
- **C-4 / C-17:** **no D1, no wrangler** (except a local `--version` if needed), **no HTTP.** Tests and `dry-run` only, with fakes.
- **C-5:** a PASS lets MEASURE v4 run `plans/day1.json` through the tool today (Thu 17) from 07:10Z.

## What
1. **For each of D-1…D-8, F-9 and F-10:** quote the code line and the test, and **re-run the exact break attempt** from the first review that found the hole. Each must now refuse or stop.
2. **Check the fix introduced no new hole.** Re-run the first review's other break attempts, at least transport, read-only, one statement, re-run guard and day cap.
3. Run the full suites. Run `dry-run` of `plans/day1.json`: give its sha256 and confirm its steps, budgets and order still match HARDEN.REVIEW §6 + v3 amendments 1–4.
4. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL. **A condition that needs code means FAIL for today.** Conditions that need no code apply to MEASURE v4 and must be written as plan or Control facts.

## Rules
- Writes only `claude/packets/MA-DEC-D1TOOL.FIX.REVIEW_Report.md`. **No commit**, no code edit in the repo.
- No D1, HTTP, deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations:** anything undecided → stop at once.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
