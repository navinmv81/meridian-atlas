# MA-DEC-DIFF.MEASURE — S&P 500 funds (IVV/VOO) on all four tabs + coverage, through tools/d1-measure (plans/day2c.json), read-only D1 — Fri 18 Dec — Control v8

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 07:48Z (supersedes v7, DML-1218-5)
EXECUTED BY:  Independent Ops/Tech-Ops measurer (did not build the tool or the shipped SQL) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.MEASURE_Status.json
PACKET:       MA-DEC-DIFF.MEASURE · Control v8 · usage class heavy · write owner measurer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - HEAD = origin = **`13d8ff5`**.
  - Plan `tools/d1-measure/plans/day2c.json`, sha256 **`607c3340609bac2856bec397174200fab6ef7f8bde3a14a2ff07a3765d831d3f`**: 9 steps, budget sum 422,700 (computed with a command).
  - Review: `claude/packets/MA-DEC-D1TOOL.DAY2C.REVIEW_Report.md` (sha prefix `bbb3d0c488097f45`) §5 **PASS**. Its run facts V-1…V-6 are carried below as MV-1…MV-6.
  - **This Control adds no gate in prose.** The tool enforces them all.
- **C-2:** none (no commit).
- **C-4 / C-17:**
  - read-only D1, only through the tool;
  - today's tool total so far is 122,782, so the worst case is 545,482 (computed), under the 1,000,000 cap.
- **C-5:**
  - Live crons today: only entities-enrich, at 06:00 and 06:50 (`wrangler-entities-enrich.toml:36` at `7cdb345`). Holdings runs `0 4 * * sun` (`wrangler-holdings.toml:49` at `7cdb345`).
  - The result decides the size limit (DML-1217-4, DML-1218-3).

## Run facts (MV-1…MV-6, from the review; none needs code)
- **MV-1:**
  - Run commit `13d8ff5` and the plan above, unedited.
  - `--ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`.
  - **Before the run,** `ledger.jsonl` must hash to the prefix `612d4552` (30 lines). If not, stop and report.
  - `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`.
  - Set no `NODE_ENV` and no `D1M_TEST_*`.
  - The summary must show `"test_hooks": []` and `"node_env": null`, otherwise the run is void.
- **MV-2:** window today, from now until 11:30Z. The tool refuses 11:40–12:10Z and the 180 s before it.
- **MV-3:** in the report, **recompute** the compare-fund ×2, compare-pair and overlap ratios from the R steps' newest-month holdings. The plan used literal November sizes; give both values.
- **MV-4:** a stop of Changes VOO **before** its call, because the projection exceeds the budget, is designed behaviour.
- **MV-5:** record the coverage step's actual rows_read.
- **MV-6:** a stop at R-IVV or R-VOO (newest month outside 450–750) is an answer, not a fault. Report the sizes.

## What
1. **Preconditions:**
   - no lock;
   - branch `December-2026`;
   - HEAD = origin = `13d8ff5`;
   - plan sha256 matches;
   - MV-1 ledger hash matches;
   - `npx wrangler whoami` (no D1). If logged out, stop and report.
2. **Run once, from the repo root:** `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/day2c.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`. Whatever the exit code, **do not re-run.**
3. **Write `claude/packets/MA-DEC-DIFF.MEASURE_Report.md`.** If the tool stopped, the first line is `STOPPED AT GATE: <reason>`. Include:
   - the summary JSON and ledger lines;
   - the **coverage table** (≤ 500/550/600/650/700/1,000) and the **450–750 list with tickers**;
   - IVV's and VOO's served months and holdings;
   - per tab: rows_read, the recomputed ratio (MV-3) and the cost per call;
   - **a proposed size limit that includes IVV and VOO**, with the funds it covers and the worst-case rows per call per tab (labelled *proposal*);
   - MV-1 and MV-5.

## Rules
- Writes only the report. **No commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes.**
- No HTTP to D1-backed routes; the tool's `d1-today` read is allowed.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations.**
