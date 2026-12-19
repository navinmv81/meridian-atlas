# MA-DEC-D1TOOL.CTRY2 — plans/ctry2.json: Exposure country search (US), served-set check + one series + full, for Mon 21 — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19 13:05Z
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.CTRY2.REVIEW (independent, desk) — then MEASURE.CTRY runs plans/ctry2.json Mon 21 from 07:10Z
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.CTRY2_Status.json
PACKET:       MA-DEC-D1TOOL.CTRY2 · Control v1 · usage class heavy · write owner Engineering Lead
```

## Goal
On **Mon 21** (a fresh day), measure one full Exposure **country** search for `US` on D1 through the tool. Limits:
- **Confirm first** that the served set is still the one the bound was built on. Sunday's 04:00Z holdings cron may change it.
- Then one series, then the full search.
- **Every step is bounded before it runs.** The full step's budget is **780,000**.
- **No tool code change.** If code is needed, stop.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Country bound and conditions:** `claude/packets/MA-DEC-D1TOOL.CTRY_Report.md` (sha prefix `6de62b498bad5e79`) §3–§4.
    - Bound ≈ 745,545 + 2,460 + 5·|g| ≤ 780,000. It rests on the measured stock full search of 248,515 (`MA-DEC-DIFF.MEASURE.E1D_Report.md`, sha prefix `69ede8a4d87e90e8`, §4).
    - Condition 1: re-confirm the served set after Sunday's cron, or re-derive the bound.
    - Condition 3: a clean one-series rung on the same day.
  - **Existing statements:** the committed `plans/ctry.json` (`2776da8`) holds the explains and `CT-p-US-IVV`. Those ids are **not** reused.
  - **Base:** `b6bec0a` (HEAD = origin).
- **C-2:** `App/ETF Refresh/src/`, `App/ma-etf.js` and `tools/d1-measure/*.mjs` stay **byte-identical to `b6bec0a`**.
- **C-4 / C-17:** no D1, no wrangler (except a local `--version`), no HTTP except `git ls-remote` to GitHub. Mon 21 starts at a tool day total of 0. The plan's worst case must be ≤ 1,000,000 (computed).
- **C-5:**
  - Live cron Mon 04:00Z: entities-seed (`wrangler-entities-seed.toml` `0 4 * * mon` at `7cdb345`). The run starts after 07:10Z.
  - If the served-set check shows the set changed enough to break the bound, the plan **stops before the full step**, by design.
  - The result decides whether the country switch (`src/index.js:35`) is turned on before release.

## What (one commit on `b6bec0a`)
1. **`plans/ctry2.json`**, runnable, using the shared ledger and new ids `CT2-`. In this order:
   - **a.** A cheap served-set check. You choose the statement, but it must read headers only. It must show whether the served months and Σ holdings differ from what E1D measured on 19 Dec. A material change stops the plan before (c), using the tool's existing features. State the threshold and why it keeps the bound valid.
   - **b.** One series: IVV, `US`, country statement.
   - **c.** The full country statement: `US`, the route's default `topN`, budget 780,000, per-step `d1-today` < 2,000,000, `require_rows` r ≥ 1.
   - Explains at 0 rows, if useful.
   - **No other step.** State the projection basis for each step in numbers.
2. **Tests:**
   - the full suites;
   - a `dry-run` against a fixture copy of the real ledger (as at `b6bec0a`'s tool state), showing no id collision and the worst case on a fresh day ≤ 1,000,000 (computed).

## Rules
- One commit on `b6bec0a`, then push.
- **Allowed paths:** `tools/d1-measure/plans/`, `tools/d1-measure/test/`, `tools/d1-measure/README.md`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, plus this Control/Task/report and the pinned records.
- **No D1, no wrangler** (except `--version`), **no deploy, no HTTP** except `git ls-remote` to GitHub.
- No change to `src/`, `ma-etf.js` or `tools/d1-measure/*.mjs`.
- No `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force, delete or subagents.
- **No in-session deviations.**
- **Report:** `claude/packets/MA-DEC-D1TOOL.CTRY2_Report.md`. Include the commit sha, the `ctry2.json` sha256, the threshold, the projection basis and the dry-run.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
