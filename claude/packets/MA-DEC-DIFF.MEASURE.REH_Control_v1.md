# MA-DEC-DIFF.MEASURE.REH — the C-10 rehearsal measurement: run tools/d1-measure/plans/reh.json once, read-only D1 — Tue 22 Dec — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21 20:40Z (for Tue 22)
EXECUTED BY:  Independent Ops/Tech-Ops measurer (did not build the tool or the plan) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.MEASURE.REH_Status.json
PACKET:       MA-DEC-DIFF.MEASURE.REH · Control v1 · usage class medium · write owner measurer (one report)
```

## Goal
Run the reviewed plan **once, unchanged**. Record every figure the release packet needs: M-1…M-5 rows read and results; the 88 M-6 trees and their seek counts. Nothing else.

## Date: Tue 22, not Wed 23 (DML-1221-11)
The runbook v5.2, the plan note and the review's F-1 say "Wed 23". **That date was chosen only because of the Founder's usage limit**, which the Founder cleared on Mon 21 at 20:19. The Main Lane moves the run to **Tue 22 Dec, first call after 07:15Z, last call before 11:37Z**. Nothing else changes.
- Tue 22 has no live holdings cron: live holdings is `0 4 * * sun` until S10.
- Tue 22 is a fresh UTC day.
- The tool's 05:50–07:10Z block has passed by 07:15.

The release packet corrects the runbook's date text.

## Main Lane pre-issue check (C-17)
- **C-1:**
  - **Commit:** HEAD = origin = `f6b4ff7`.
  - **Review:** `MA-DEC-D1TOOL.REH.REVIEW_Report.md` (`9654b0b7543e3935`), PASS WITH CONDITIONS. Its run facts F-1…F-8 are below. F-1's date is replaced as stated above.
  - **This Control adds no gate in prose.**
- **C-4 / C-17:**
  - read-only D1, only through the tool;
  - plan worst case 70,760;
  - the plan's d1-today gate < 2,000,000 on every call.

## Run facts (review §6; the date as above)
- **F-1:**
  - `date -u` first. It must read **Tue 22 Dec 2026, ≥ 07:15Z**, and the last call must be before 11:37Z.
  - The plan note says Wed 23: this Control's date stands (DML-1221-11). Do not treat the note as a stop.
- **F-2:**
  - HEAD = origin.
  - **Plan sha256:** `8171706556ff57995ee6737152dcbbe54d3b0189289d8b1ecd2997319f25b252`.
  - **Tool files:** `d1m.mjs` `20a8ef34…`, `render.mjs` `e348ff58…`, `tree.mjs` `282310d0…`.
  - If HEAD is past `f6b4ff7`, `git diff f6b4ff7 HEAD -- tools/d1-measure` must be empty.
- **F-3:** before the run, `ledger.jsonl` has 66 lines, sha256 starting `c2688df4380b61b6`, and `attempts.jsonl` has 66 lines. Anything else → stop and report.
- **F-4:**
  - `npx wrangler whoami` shows a login with `d1` scope.
  - `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`.
  - Leave `NODE_ENV`, `D1M_TEST_*` and `CLOUDFLARE_API_TOKEN` unset.
  - The summary must show `"test_hooks": []` and `"node_env": null`, or the run is void.
- **F-5:** record `d1-today` before and after the run.
- **F-6:** run once:

  ```
  node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/reh.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger
  ```

  **No re-run**, whatever the exit code.
- **F-7:** read all 88 M-6 trees for `SCAN`. Expected only:
  - `SCAN n-ROW VALUES CLAUSE` (ptotal apply);
  - `SCAN fund_entity_link` (UIT apply).

  **Any `SCAN bond_offering_fact` in a ptotal tree fails M-6**, even though the tool does not stop on it.
- **F-8: record.**
  - **For each M-1…M-5 read:** rows_read, rows_written and result.
  - **For M-4:** also 1.2.0 = 171, 1.2.1 = 0, post-check n = 0.
  - **For M-6:** the tree and its sha256.
  - **The C-A table**, for every M-6 statement: seek count, rows each seek can read (from the tree and the PK), and any small scan. The release packet turns it into the per-apply stop.
  - **M-3:** 3b gets a plan only, not a measured figure. Say so.

## What
1. Preconditions F-1…F-4.
2. Run (F-5, F-6).
3. Write `claude/packets/MA-DEC-DIFF.MEASURE.REH_Report.md`. If the tool stopped, the first line is `STOPPED AT GATE: <reason>`. Include:
   - the summary JSON;
   - the ledger line counts before and after;
   - F-7 and F-8;
   - d1-today before and after;
   - a table of each measured figure against its §7.1 limit.

## Rules
- Writes only the report.
- **No commit**, no code or plan edit, no deploy, no `docs/`, no D1 writes, no route calls.
- No HTTP except the tool's `d1-today` read and `git ls-remote`.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations.**
- Window: Tue 22 Dec, 07:15Z to before 11:37Z.
