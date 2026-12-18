# MA-DEC-DIFF.MEASURE.EXPO — S&P 500 pairs counts + Exposure first rungs through tools/d1-measure (plans/expo.json), read-only D1 — Fri 18 Dec — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 13:00Z (new packet: MA-DEC-DIFF.MEASURE ended REVIEW_NEEDED at v8 and cannot be re-opened, C-13; DML-1218-11)
EXECUTED BY:  Independent Ops/Tech-Ops measurer (did not build the tool or the shipped SQL) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.MEASURE.EXPO_Status.json
PACKET:       MA-DEC-DIFF.MEASURE.EXPO · Control v1 · usage class heavy · write owner measurer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **HEAD and plan:** HEAD = origin = **`7f649e7`**. Plan `tools/d1-measure/plans/expo.json`, sha256 **`27d7468ec97888fc8955e1f23f8b273a80df2537dfff7bcbafe0c56e0acae0b8`**: 16 steps, budgets 159,100. Today's worst case is 365,433 (computed).
  - **Review:** `claude/packets/MA-DEC-D1TOOL.EXPO.REVIEW_Report.md` (sha prefix `edb68f3497f4f4c7`) §5 **PASS**. Its run facts R-1…R-5 are carried below as MV-1…MV-5.
  - **v8 report:** renamed `…_Report_v8.md`, content unchanged.
  - **This Control adds no gate in prose.**
- **C-2:** none (no commit).
- **C-4 / C-17:** read-only D1, only through the tool. **E1 (the full exposure call) is not in this plan.**
- **C-5:**
  - **Live crons today:** only entities-enrich, at 06:00 and 06:50 (`wrangler-entities-enrich.toml:36` at `7cdb345`).
  - **What the results decide:** whether `DIFF_MAX_PAIRS` 1,400 lets IVV/VOO/SPY Changes through (SWITCHON.REVIEW F-1), and the inputs for Mon 21's E1 plan.

## Run facts (MV-1…MV-5, from the review; none needs code)
- **MV-1 (VOO gate):**
  - `E-changes-pairs-VOO` runs only if `E-changes-pairs-IVV` reads ≤ 22,490.
  - Otherwise the tool stops before it. That is a safe stop: report it.
- **MV-2:** the Compare-pair count may read up to ≈ 1k over its 8,000 budget. That is not a stop below 16,000. Record it as it comes.
- **MV-3:** an M-S1 hit at `E-M0-E1` is a designed safe stop. Record which node hit.
- **MV-4 (sizes):**
  - Confirm `a_rows`/`b_rows` against the rows_in values: IVV 507/507, VOO 519/518, IVV vs VOO 507/519.
  - For SPY, record both the count rows and the header `holdings_count`.
- **MV-5 (before the first call):**
  - Ledger `ledger.jsonl` sha256 starts `f94a21fb`, 39 lines. If it doesn't, stop and report.
  - `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`. Set no `NODE_ENV` and no `D1M_TEST_*`.
  - The summary must show `"test_hooks": []` and `"node_env": null`, otherwise the run is void.
  - Window: until 17:30Z.

## What
1. **Preconditions:**
   - no lock;
   - branch `December-2026`;
   - HEAD = origin = `7f649e7`;
   - plan sha256 matches;
   - MV-5 holds;
   - `npx wrangler whoami` (no D1). If logged out, stop and report.
2. **Run once, from the repo root:**
   `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/expo.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`
   Whatever the exit code, **do not re-run.**
3. **Write `claude/packets/MA-DEC-DIFF.MEASURE.EXPO_Report.md`.** If the tool stopped, the first line is `STOPPED AT GATE: <reason>`. It covers:
   - the summary JSON and ledger lines;
   - **the pairs count for IVV, VOO and SPY (Changes), and for IVV vs VOO (Overlap, Compare-pair), each against the 1,400 cap: under or over;**
   - E0 sizes (|tc| for NVDA and for APPLE INC);
   - E1′ rows_read and ratio;
   - **a proposed E1 budget for Mon 21**, labelled *proposal*;
   - MV-4 and MV-5.

## Rules
- Writes only the report. **No commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes.**
- No HTTP to D1-backed routes; the tool's `d1-today` read is allowed.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations.**
