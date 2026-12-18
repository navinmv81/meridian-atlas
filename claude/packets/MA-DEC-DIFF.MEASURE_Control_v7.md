# MA-DEC-DIFF.MEASURE — day 2 finish through tools/d1-measure (plans/day2b.json), read-only D1 — Fri 18 Dec — Control v7

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 06:40Z (supersedes v6, DML-1218-1)
EXECUTED BY:  Independent Ops/Tech-Ops measurer (did not build the tool or the shipped SQL) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.MEASURE_Status.json
PACKET:       MA-DEC-DIFF.MEASURE · Control v7 · usage class heavy · write owner measurer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Tool and plan:** HEAD = origin = **`c5e2f62`**. Plan `tools/d1-measure/plans/day2b.json`, sha256 **`182a8dfb7e1572add01298ec28226063da9d76d81e485a867f9f895b5e4edf8c`**.
  - **Review:** `claude/packets/MA-DEC-D1TOOL.DAY2B.REVIEW_Report.md` (sha prefix `ee812f3e22730274`), §5 **PASS**. Its run facts V-1…V-4 are carried below as MV-1…MV-4.
  - **Earlier reports (renamed, content unchanged):** day 1 is `…_Report_v4stop.md`; day 2 is `…_Report_v6stop.md`.
  - **This Control adds no gate in prose.** The tool enforces all gates and stops.
- **C-2:** none (no commit).
- **C-4 / C-17:** read-only D1, **only through the tool.** Planned maximum is 603,930 rows. The tool's day total starts at 0 for 2026-12-18. No C4, C5 or Exposure step.
- **C-5:**
  - **Live crons today:** only entities-enrich at 06:00 and 06:50 (`wrangler-entities-enrich.toml:36` at `7cdb345`). Holdings runs `0 4 * * sun` (`wrangler-holdings.toml:49` at `7cdb345`).
  - **What the results decide:** the Founder's size limit (DML-1217-4).

## Run facts (MV-1…MV-4, from the review; none needs code)
- **MV-1:**
  - Run commit `c5e2f62` and the plan above, unedited.
  - Use `--ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`.
  - **Before the run,** the ledger file must hash to the prefix `0903791915cb8343` (23 records) and attempts to `6f062231` (23 lines). If either differs, stop and report.
  - `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`. Set no `NODE_ENV` and no `D1M_TEST_*`. The summary must show `"test_hooks": []` and `"node_env": null`, **otherwise the run is void.**
- **MV-2:** start from 07:10:00Z, outside every blocked window.
- **MV-3:** the three safe early stops the review names are expected outcomes, not failures. Report the stop and end. **Finishing after one needs a new reviewed plan.**
- **MV-4:** record R-ONEQ's months and holdings, and C3s's `rows_in`.

## What
1. **Preconditions:**
   - no lock;
   - branch `December-2026`;
   - HEAD = origin = `c5e2f62`;
   - plan sha256 matches;
   - MV-1 ledger hashes match;
   - `npx wrangler whoami` (no D1). If wrangler is logged out, stop and report.
2. **Run once, from the repo root:** `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/day2b.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`. Whatever the exit code, **do not re-run.**
3. **Write `claude/packets/MA-DEC-DIFF.MEASURE_Report.md`.** If the tool stopped, the first line is `STOPPED AT GATE: <tool's stop reason>`. It must hold:
   - the summary JSON and ledger lines;
   - the composition counts for all 6 fund-months, EEM 2026-02 included, from day 2;
   - **the ONEQ Changes ratio vs EEM's 35.88 and C2's 21.19,** with a verdict: data-driven / size-driven / unclear;
   - the C3 ratios for overlap, compare-fund and compare-pair;
   - **a proposed size limit** using the day-2 size table, with the funds it covers and the worst-case rows per call for each route (labelled *proposal*);
   - MV-1 and MV-4.

## Rules
- Writes only the report. **No commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes.** No HTTP to D1-backed routes; the tool's `d1-today` read is allowed.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations;** never wait on a question while holding the lease.
- **Window:** Fri 18 Dec, 07:10–11:30Z, 12:10–17:30Z or 18:10–23:30Z.
