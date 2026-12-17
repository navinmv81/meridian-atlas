# MA-DEC-DIFF.MEASURE — day 2 through tools/d1-measure (plans/day2.json), read-only D1 — Thu 17 (evening) or Fri 18 Dec — Control v6

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-17 21:30Z (supersedes unapproved v5 — window only, DML-1217-7)
EXECUTED BY:  Independent Ops/Tech-Ops measurer (did not build the tool or the shipped SQL) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.MEASURE_Status.json
PACKET:       MA-DEC-DIFF.MEASURE · Control v6 · usage class heavy · write owner measurer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Tool and plan:**
    - HEAD = origin = **`afa1cd1`**.
    - Plan `tools/d1-measure/plans/day2.json`, sha256 **`052d6fb5ace3f0cd5a6c5122a10f7041ccb399c942960d358332071c67313a29`**.
    - 12 steps, total budget ≈ 607k, under the 1,000,000 cap.
  - **Review:** `claude/packets/MA-DEC-D1TOOL.DAY2.REVIEW_Report.md` (sha prefix `bb2b46d0f2c5976d`), §5 PASS WITH CONDITIONS. Its run facts R-1…R-4 are carried below as MV-1…MV-4.
  - **Day 1 (shared ledger):** `MA-DEC-DIFF.MEASURE_Report_v4stop.md` (renamed, content unchanged; sha prefix `edc35bd5a720a607`).
  - **This Control adds no gate in prose.** The tool enforces all gates and stops.
- **C-2:** none (no commit).
- **C-4 / C-17:**
  - **Read-only D1, only through the tool,** from the smallest step first, with a projection before each step.
  - **No C4, C5 or Exposure step.**
  - **If run Thu 17:** the tool's day cap counts today's ledger spend (`d1m.mjs:410`): day 1 used 121,378, so the worst case is 121,378 + ≈ 607k ≈ 729k, under the 1,000,000 cap. Account ≈ 167k today, under the 2.5M `d1-today` threshold. **If run Fri 18:** a fresh UTC day.
- **C-5:**
  - Live crons Thu evening and Fri: only entities-enrich, at 06:00 and 06:50 (`wrangler-entities-enrich.toml:36` at `7cdb345`). Holdings runs `0 4 * * sun` (`wrangler-holdings.toml:49` at `7cdb345`).
  - The results feed the Founder's size-limit decision (DML-1217-4) and the switch-on build.

## Run facts (MV-1…MV-4, from the review; none needs code)
- **MV-1:**
  - Run commit `afa1cd1` and the plan above, unedited, with no added step.
  - Use `--ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`, exactly that string.
  - `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`. Set no `NODE_ENV` and no `D1M_TEST_*`.
  - The run line must not print `TEST HOOKS`, and the summary must show `"test_hooks": []` and `"node_env": null`. **If not, the run is void.**
- **MV-2:** the ledger's `wrangler_version` should read 4.96.0. If it doesn't, record the value it shows, plus the result of a local `npx --no -- wrangler --version`.
- **MV-3:** any of the early stops the review names (ONEQ outside 1,000–1,500; either composition-chain stop) is a **safe stop.** Report it and end. **Finishing the rest needs a new reviewed plan, never an in-session edit.**
- **MV-4:** record the months and holdings that R-ONEQ returns. A rows_in of 2,000–3,000 is valid.

## What
1. **Preconditions:**
   - no lock;
   - branch `December-2026`;
   - HEAD = origin = `afa1cd1`;
   - plan sha256 matches;
   - `npx wrangler whoami` (no D1). If wrangler is logged out, stop and report.
2. **Run once, from the repo root:**

   `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/day2.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`

   Whatever the exit code, **do not re-run.**
3. **Write `claude/packets/MA-DEC-DIFF.MEASURE_Report.md`.** If the tool stopped, its first line is `STOPPED AT GATE: <tool's stop reason>`. Include:
   - the summary JSON and ledger lines;
   - **the size distribution:** the number of funds at ≤ 500, 1,000, 1,500, 2,500, 5,000, 10,000 and above;
   - the composition counts for EEM, C2 and XLE;
   - the C3s (ONEQ) Changes ratio, and whether it supports "data-driven" or "size-driven";
   - the C3 ratios for overlap, compare-fund and compare-pair;
   - a **proposed** size limit, with the funds it covers and the worst-case rows per call at that limit (labelled *proposal*);
   - MV-1, MV-2 and MV-4.

## Rules
- Writes only the report. **No commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes, no HTTP to D1-backed routes** (the tool's `d1-today` read is allowed).
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations;** never wait on a question while holding the lease.
- Window: **Thu 17 Dec 21:30–23:30Z**, or Fri 18 Dec 07:10–11:30Z, 12:10–17:30Z or 18:10–23:30Z. The tool enforces its own window check: 23:50–00:10 blocked, with a 3-minute look-ahead.
