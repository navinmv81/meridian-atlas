# MA-DEC-D1TOOL.E1D — plans/e1d.json: Exposure full search (APPLE INC) bounded by construction + why IVV had no hit — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19 08:35Z
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.E1D.REVIEW (independent, desk) — then MEASURE.E1D runs plans/e1d.json today
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.E1D_Status.json
PACKET:       MA-DEC-D1TOOL.E1D · Control v1 · usage class heavy · write owner Engineering Lead
```

## Goal
Measure one full Exposure search on D1 today, and find out why the one-fund step for IVV found no Apple row. Limits:
- **never risk more than a stated budget or the 1,000,000 day cap;**
- every step's cost must be bounded **before** it runs, from measured figures and the statement's own LIMITs;
- **no tool code change** (plan and statements only). If code is needed, stop.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **This morning's stop:** `claude/packets/MA-DEC-DIFF.MEASURE.E1_Report.md` (sha prefix `8a24b8362a2a578e`). Step a (IVV, `APPLE INC`) read **533** rows and returned 0 hit rows. That is identical to the NVDA zero-hit read on 18 Dec, so the premise that APPLE INC hits in IVV was **unverified, and false.**
  - **Likely cause, to be checked, not assumed:** the hit CTE joins `etf_master m ON m.ticker = h.ticker` (`App/ETF Refresh/src/index.js:499`). If IVV's holdings rows carry a `ticker` that does not match `etf_master`, IVV can never appear in any Exposure result. That would be a pre-existing product defect.
  - **Bounds:** `MA-DEC-DIFF.MEASURE.EXPO_Report.md` (sha prefix `a387755221209033`) §5.
    - The hit scan is measured twice at **1.0513** reads per holding row.
    - The rest is capped by the statement's binds: tcn ≤ 13,001, cusip candidates ≤ 13,000, and name candidates ≈ 1,012 for APPLE INC, so ≤ about 41,000.
    - Conservative bound for the full call, computed: 2.0 × 362,593 + 46,000 = **771,186** ≤ budget 780,000.
    - Worst read before the after-call stop fires (2 × budget): 1,560,000. With the account gate below 2,000,000, the account stays under 3,560,000, which is below the 5M limit.
  - **Base:** `ff3c3dd` (HEAD = origin). The ledger holds this morning's step a.
- **C-2:** `App/ETF Refresh/src/` and `App/ma-etf.js` stay **byte-identical to `ff3c3dd`**.
- **C-4 / C-17:** no D1, no wrangler (except a local `--version`), no HTTP. Smallest first: cheap diagnostics, then the full call.
- **C-5:**
  - **Today's budget:** Sat 19 has 533 already spent in the tool's day total. The plan's worst case must stay ≤ 1,000,000 after that (computed).
  - **What the result decides:** Exposure's reserve and its on/off for 31 Dec. If the diagnosis shows the IVV join defect, the Main Lane will record it for January, unless the review says it blocks the release.

## What (one commit on `ff3c3dd`)
1. **`plans/e1d.json`.** Runnable, uses the shared ledger, all ids new (`E1D-`). In this order:
   - **a. Diagnostics, cheap and index-only.** Statements of your choosing that show, for IVV `S000004310`'s newest served month:
     - how many holdings rows have no matching `etf_master` ticker, and what ticker they carry;
     - which rows name Apple (a pattern of your choosing), with their `ticker`, `security_name` and `weight_pct`.

     Each step gets a budget with margin.
   - **b. `E1D-full-APPLE`:** the shipped `EXPOSURE_STOCK_SQL`, unchanged, with term `APPLE INC`.
     - Budget 780,000.
     - Its projection must equal the bound above: a first rung with projection = budget, or an equivalent the tool supports. **State which.**
     - Per-step `d1-today` gate below 2,000,000.
     - `require_rows` `r` ≥ 1.
   - **No other step.**
2. **Tests:**
   - full suites;
   - a `dry-run` against a fixture copy of the real ledger;
   - no id collision;
   - the worst case today is ≤ 1,000,000 (computed).

## Rules
- One commit on `ff3c3dd`, then push.
- Allowed paths: `tools/d1-measure/`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, this Control/Task/report, and the pinned records.
- **No code change** to `tools/d1-measure/*.mjs`. **No D1, wrangler (except `--version`), HTTP or deploy.** No `src/` or `ma-etf.js` change.
- No `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force, delete or subagents.
- **No in-session deviations.**
- **Report** to `claude/packets/MA-DEC-D1TOOL.E1D_Report.md`: the commit sha, the new statements, the `e1d.json` sha256, the dry-run and the projection table.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
