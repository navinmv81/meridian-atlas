# MA-DEC-DIFF.MEASURE.E1 — Exposure full search (APPLE INC) through tools/d1-measure (plans/e1.json), read-only D1 — Sat 19 Dec — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 15:35Z
EXECUTED BY:  Independent Ops/Tech-Ops measurer (did not build the tool or the shipped SQL) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.MEASURE.E1_Status.json
PACKET:       MA-DEC-DIFF.MEASURE.E1 · Control v1 · usage class heavy · write owner measurer (one report)
```

## Goal
Measure the cost of one full Exposure search (`APPLE INC`) on D1, through the tool, so that Exposure's reserve can be set for 31 Dec and its on/off decision made. **Run the reviewed plan once, unchanged.**

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Commit and plan:** HEAD = origin = **`ff3c3dd`**. Plan `tools/d1-measure/plans/e1.json`, sha256 **`26461e3c62a089e2a4cf82f2e1d55ef6ae894c3e4f1459662ae561b20a0d6b7a`**.
  - **Review:** `claude/packets/MA-DEC-D1TOOL.E1C.REVIEW_Report.md` (sha prefix `100ac391dc23e171`), **PASS for Sat 19 from 07:10Z**. Its run facts RF-1…RF-8 are carried below.
- **C-2:** none (no commit).
- **C-4 / C-17:** read-only D1, only through the tool.
  - Planned worst case: 820,000 on a fresh day.
  - Worst read before a stop could fire (RF-2): 1,640,000 (computed). With the tool's `d1-today` gate below 2,000,000, the account stays below 3,640,000 (computed), under the 5M daily limit.
- **C-5:** live crons on Saturday are only entities-enrich, at 06:00 and 06:50 (`wrangler-entities-enrich.toml:36` at `7cdb345`).

## Run facts (from the review; none needs code)
- **RF-1:** run Sat 19 from 07:10Z. The tool also blocks 05:50–07:10 and Sundays.
- **RF-2 and RF-4:** in the report, give the **rows_read** of `E1-full-APPLE`. Do not use its ratio × rows_in, because rows_in is an upper band.
- **RF-3:** the fixed part of the full search may exceed max(a, b). Record the projection beside the actual read.
- **RF-5:** there is no explain step. The 18 Dec `E-M0-E1` plan tree (`c08d14c0…`, M-S1 clean) stands for it.
- **RF-6 and RF-7:** any stop (including b's ratio > 1.5 × a) is safe. **Do not retry.** A retry needs a new plan.
- **RF-8:** the one pre-existing suite failure (`ops-a` docs mirror) is expected.
- **Session:**
  - `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`;
  - set no `NODE_ENV` and no `D1M_TEST_*`;
  - the summary must show `"test_hooks": []` and `"node_env": null`, or the run is void;
  - before the run, `ledger.jsonl` must start `e1fcf14c` (54 lines). If it does not, stop and report.

## What
1. **Preconditions:**
   - no lock;
   - branch `December-2026`;
   - HEAD = origin = `ff3c3dd`;
   - plan sha256 matches;
   - the ledger hash matches;
   - `npx wrangler whoami` (no D1). If logged out, stop and report.
2. **Run once, from the repo root:** `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/e1.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`. Whatever the exit code, **do not re-run.**
3. **Write `claude/packets/MA-DEC-DIFF.MEASURE.E1_Report.md`.** If the tool stopped, the first line is `STOPPED AT GATE: <reason>`. Include:
   - the summary JSON and ledger lines;
   - for each step: rows_read, hits, and t rows;
   - for the full search: projection vs actual;
   - **a proposed Exposure reserve**, at 2 × the measured full-search rows_read, compared with the current 750,000 (`src/index.js` `EXPOSURE_CLAIM_RESERVE`) and with the meter budget of 2,500,000 on Mon–Sat and 1,000,000 on Sundays. Label it *proposal*.

## Rules
- Writes only the report.
- **No commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes.**
- No HTTP to D1-backed routes; the tool's `d1-today` read is allowed.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations.**
- Window: Sat 19 Dec, 07:10–11:30Z, 12:10–17:30Z or 18:10–23:30Z.
