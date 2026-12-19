# MA-DEC-DIFF.MEASURE.E1D — IVV no-hit diagnosis + Exposure full search (APPLE INC) through tools/d1-measure (plans/e1d.json), read-only D1 — Sat 19 Dec — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19 08:55Z
EXECUTED BY:  Independent Ops/Tech-Ops measurer (did not build the tool or the shipped SQL) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.MEASURE.E1D_Status.json
PACKET:       MA-DEC-DIFF.MEASURE.E1D · Control v1 · usage class heavy · write owner measurer (one report)
```

## Goal
Run the reviewed plan **once, unchanged**. Report:
- why IVV gave no Apple hit;
- what one full Exposure search costs on D1.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - HEAD = origin = **`9bc023d`**.
  - Plan `tools/d1-measure/plans/e1d.json`, sha256 **`6f57d312093ead760c12bb9cde13a942f63e03ebc1b38a2aa0be176a7b5aa815`**.
  - Review `claude/packets/MA-DEC-D1TOOL.E1D.REVIEW_Report.md` (sha prefix `d1f49e0b95677b0c`), **PASS WITH CONDITIONS**. Its run facts R-1…R-4 are carried below.
  - Today's worst case: 784,533 (computed).
- **C-2:** none (no commit).
- **C-4 / C-17:** read-only D1, only through the tool. The tool gates the full step at `d1-today` < 2,000,000. The worst read before its after-call stop is 1,560,000, so the account stays under 3,560,000, below the 5M limit (computed).
- **C-5:** live crons on Saturday are only entities-enrich at 06:00 and 06:50 (`wrangler-entities-enrich.toml:36` at `7cdb345`).

## Run facts
- **R-1:**
  - Record `E1D-full-APPLE`'s rows_read against the bound **771,186**.
  - If the read is above the bound, report it as a likely plan change. **Do not** run any other `exposure-stock` call.
- **R-2:** report the measured fixed part, computed as rows_read − 1.0513 × 362,593. The Main Lane sets Exposure's reserve from this measured figure, not from an allowance.
- **R-3:**
  - The full step runs whatever the diagnostics show.
  - A full read with 0 hits is still a valid measurement.
  - If it stops on `require_rows`, that is a safe stop.
- **R-4:** confirm HEAD = `git ls-remote origin refs/heads/December-2026` = `9bc023d` before the run.
- **Session:**
  - `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`. Set no `NODE_ENV` and no `D1M_TEST_*`.
  - The summary must show `"test_hooks": []` and `"node_env": null`, otherwise the run is void.
  - `ledger.jsonl` must be at 55 lines before the run (after MEASURE.E1). If it is not, stop and report.

## What
1. **Preconditions:**
   - no lock;
   - branch `December-2026`;
   - R-4;
   - plan sha256 matches;
   - ledger line count matches;
   - `npx wrangler whoami` (no D1). If logged out, stop and report.
2. **Run once, from the repo root:** `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/e1d.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`. Whatever the exit code, **do not re-run.**
3. **Write `claude/packets/MA-DEC-DIFF.MEASURE.E1D_Report.md`.** If the tool stopped, the first line is `STOPPED AT GATE: <reason>`. Include:
   - the summary JSON and ledger lines;
   - **the IVV diagnosis in plain words:** what the diagnostics show about IVV's tickers against `etf_master`, and how Apple appears;
   - the full search: rows_read, hits, rows_read vs the bound, and the R-2 fixed part;
   - **a proposed Exposure reserve**, at 2 × the measured full-search rows_read, against the current 750,000 and the meter budgets (2.5M Mon–Sat, 1.0M Sun). Label it *proposal*.

## Rules
- Writes only the report.
- **No commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes.**
- No HTTP to D1-backed routes. The tool's `d1-today` read is allowed.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations.**
- **Window:** Sat 19 Dec, until 11:30Z, or 12:10–17:30Z.
