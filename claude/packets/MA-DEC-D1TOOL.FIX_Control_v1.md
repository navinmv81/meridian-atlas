# MA-DEC-D1TOOL.FIX — close review holes D-1…D-8 in tools/d1-measure — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-16
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.FIX.REVIEW (independent, desk, this diff only)
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.FIX_Status.json
PACKET:       MA-DEC-D1TOOL.FIX · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:** `claude/packets/MA-DEC-D1TOOL.REVIEW_Report.md` (sha prefix `2ea926bc699fd5b7`) §8 **D-1…D-8**, with findings F-1…F-10 in §1–§6. **Each item is implemented exactly as worded there, with the test it names.** The base is `69014a0` (HEAD = origin).
- **Ledger path for D-3 (Main Lane decision):** `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`. It is absolute, outside the repo and durable, and `~/MeridianAtlas-work/` is already used for packet work files. The same value goes in `day1.json`, `day2.json` and `exposure.json`. The tool creates the folder if it is missing, and refuses any other `--ledger`.
- **C-2:** `App/ETF Refresh/src/` and `App/ma-etf.js` must be **byte-identical to `d7cf151`** at commit.
- **C-4 / C-17:** **no D1, no wrangler, no HTTP.** Tests use the fakes only.
- **C-5:** after a PASS of the FIX review, MEASURE v4 names this commit, `plans/day1.json` (with its sha256) and the ledger path. Day 2 and Exposure use the same tool, so D-5…D-7 are done now, not later. D-7's D1 baselines come from an Exposure-day M0 and are not part of this build.

## What
1. **D-1:** the test-hook all-or-none rule, plus `test_hooks` and `node_env` in every ledger line and in the summary.
2. **D-2:** `realpathSync.native` in `insideRepo`, with a case-variant test.
3. **D-3:** the plan field `ledger` (value above) in all three plans. `run` refuses a different `--ledger`. The re-run guard, day cap and projections all read this one ledger.
4. **D-4:**
   - `r0-pick.sql` returns every header;
   - `pickSeries` uses each series' two newest months overall;
   - add the test that the out-of-window-newest case is not picked;
   - re-render the kit; the no-leftover test stays green.
5. **D-5:** `lit` refuses negative numbers; `render` refuses a placeholder directly after an identifier character.
6. **D-6:**
   - `validatePlan` requires `rows_in` on every multi-rung query step;
   - refuse a call that starts within 3 minutes of a blocked window.
7. **D-7:** Exposure M-S1 catches aliased `fund_holdings_monthly` scans, through a statement-derived alias→table map in `tree.mjs`, with a test on the local exposure plan.
8. **D-8:**
   - M0 steps carry `baseline_tree` text from the canned v2 plans, so a sha stop shows whether it was Bloom-only;
   - the ledger records `wrangler --version` once per run. This is a local CLI call with no network access: if it needs the network, record "unknown" instead.
9. **Also fix the review's nits** F-9 (wrangler version, covered by D-8) and F-10 (refuse step ids that collide case-insensitively).
10. **Re-run the full suites.** Run a `dry-run` of `day1.json` and report its output and the plan's sha256.

## Rules
- One commit on `69014a0`, then push. Allowed paths: `tools/d1-measure/`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, this Control, Task and report, and the pinned records.
- **No D1, wrangler (except a local `--version`), HTTP or deploy.** No `src/` or `ma-etf.js` change; verify with `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js` (empty). No `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force or delete. No subagents.
- **No in-session deviations:** anything undecided → stop at once.
- Write the report to `claude/packets/MA-DEC-D1TOOL.FIX_Report.md`: each D-item with its line and test, the suite counts, the dry-run, and the sha256s of the three plans. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
