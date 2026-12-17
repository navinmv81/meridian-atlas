# MA-DEC-D1TOOL.DAY2B — tool follow-ups H-1…H-6 + day2b.json (finish day 2 with corrected budgets) — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-17 21:55Z
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.DAY2B.REVIEW (independent, desk) — then MEASURE v7 runs plans/day2b.json
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.DAY2B_Status.json
PACKET:       MA-DEC-D1TOOL.DAY2B · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Day-2 stop:** `claude/packets/MA-DEC-DIFF.MEASURE_Report_v6stop.md`, sha prefix `a768cea900d83a67`.
    - §3: the composition budget was exactly 2 × holdings. The measured cost is 2 per row **+ 1** (EEM 2026-02: 2,463 for 1,231). The projection of 2,490 for 1,244 exceeded the budget of 2,488.
    - §4.1: D2-size read 1,740 against a budget of 1,600.
    - §4.2: EEM 2026-02 has **917 of 1,231 rows on one CUSIP key**.
  - **Tool follow-ups:** `MA-DEC-D1TOOL.DAY2.REVIEW_Report.md` (sha prefix `bb2b46d0f2c5976d`) §6, **H-1…H-6**, each implemented exactly as worded there, with its test.
    - That review requires these before any further plan uses `after_stop` or another `changes` rung.
    - Step 3c (C3s-changes) is such a step.
  - **Base:** `afa1cd1` (HEAD = origin). The plan being finished is `tools/d1-measure/plans/day2.json` (sha prefix `052d6fb5`), steps 3b–3d.
- **C-2:** `App/ETF Refresh/src/` and `App/ma-etf.js` stay **byte-identical to `d7cf151`**. `day2.json` stays unchanged as a record.
- **C-4 / C-17:**
  - no D1, no wrangler (except a local `--version`), no HTTP;
  - no new kind of step. `day2b.json` holds only the steps of `day2.json` that did not run.
- **C-5:**
  - `day2b` uses the shared ledger, the day cap of 1,000,000 and new step ids (`D2b-…`), so no day-2 id is reused.
  - Tonight's tool day total is 125,581 (report §2.3). If run tonight, the worst case is ≈ 125,581 + ≈ 606k ≈ 732k.

## What (one commit on `afa1cd1`)
1. **H-1…H-6 in the tool,** each with the test that review names. For H-2, the factor is plan-declared, with a default of 1.25.
2. **`plans/day2b.json`,** runnable, shared ledger, cap 1,000,000. Steps, in this order:
   - **Composition, the 5 that did not run:** EEM 2025-11; the C2 fund's 2026-06 and 2026-03; XLE's 2026-06 and 2026-03.
     - Budget per step = **2 × holdings + 50** (covers the measured +1 per call, with margin).
     - Each step's ratio check compares only like with like. Use one chain per fund, or state in the plan how the tool's 1.5× rule applies across funds of different size, so that a fixed +1 overhead on XLE's 25 rows cannot trip it falsely.
   - **R-ONEQ,** exactly as in `day2.json`. Budget **50 → 100**, with the same 1,000–1,500 size gate.
   - **C3s-changes,** exactly as in `day2.json`, with `after_stop` on `C3-changes`. The H-2 factor must allow this rung and nothing larger.
   - **C3-overlap, C3-compare-fund, C3-compare-pair** on EEM, exactly as in `day2.json`.
   - **No size step** (D2-size already ran). **No C4, C5 or Exposure step.**
3. **Tests:**
   - full suites;
   - a `dry-run` of `day2b.json` against a fixture copy of the real ledger: day-1 lines plus the two day-2 lines (from the v6 stop report §2.2 and the v4 stop report Appendices A/B);
   - the dry-run must show no id collision, correct projections, and that every step's projection ≤ its budget, given the measured ratios.

## Rules
- One commit on `afa1cd1`, then push. Allowed paths:
  - `tools/d1-measure/`;
  - `App/ETF Refresh/tests/fixtures/measure-d1/`;
  - `App/ETF Refresh/tests/measure-kit.test.mjs`;
  - this Control, Task and report;
  - the pinned records.
- **No D1, wrangler (except a local `--version`), HTTP or deploy.**
- No `src/` or `ma-etf.js` change; verify with `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js` (empty).
- No `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force or delete. No subagents.
- **No in-session deviations:** anything undecided → stop at once.
- Report to `claude/packets/MA-DEC-D1TOOL.DAY2B_Report.md`:
  - the commit sha;
  - H-1…H-6, each with its line and test;
  - the `day2b.json` sha256, its dry-run, and the projection-vs-budget table.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
