# MA-DEC-D1TOOL — one committed, tested tool for every live D1 measurement call, plus the kit render fix — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-16
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.REVIEW (independent, desk, no D1)
APPROVED BY:  Founder — "approve B" (16 Dec 21:08, DML-1216-4); Start Approval in MA-DEC-D1TOOL_Status.json
PACKET:       MA-DEC-D1TOOL · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **The defect being fixed:** `MA-DEC-DIFF.MEASURE_Report.md` (v3 stop) §1. `render()` in `App/ETF Refresh/tests/fixtures/measure-d1/build-kit.mjs:148–150` replaces only `?N`. `COMPLETE_MONTHS_SQL` (`App/ETF Refresh/src/index.js:42–47`) uses bare `?`. All 8 `rendered/R-*.sql` files are identical (sha256 `1192aa92…745e`) and each has 2 unbound `?`. `tests/measure-kit.test.mjs` checks only freshness.
  - **The rules the tool must enforce** come from `MA-DEC-DIFF.HARDEN.REVIEW_Report.md` (sha prefix `594b4eeb9f4ed6ff`) §6 and §8 (MC-1…MC-5), as amended by `MA-DEC-DIFF.MEASURE_Control_v3.md` amendments 1–4:
    - `--command`, never `--file`;
    - no H step;
    - D1-only `BLOOM FILTER` notes are not a shape difference;
    - M0 runs at 0 rows.
  - **Transport fact:** with `--remote`, `--file` goes through D1's import API (`MA-DEC-DIFF.MEASURE_Report_v2stop.md` §1; GOLIVE.PLAN.REVIEW M1).
  - **`d1-today`:** the anonymous `GET /api/ops/cf/d1-today` on meridian-ops (`App/Ops/src/ops-api.js:392`, `:1310`). It costs 0 D1, as used in both MEASURE runs.
- **C-2:** none on `src/index.js`. **`App/ETF Refresh/src/index.js` and `App/ma-etf.js` must be byte-identical to `d7cf151` at commit**: the shipped SQL stays as measured.
- **C-4 / C-17:** **this build makes no D1 call, no wrangler call and no HTTP call.** Every test uses a fake wrangler executable and a fake `d1-today`.
- **C-5:** MEASURE v4 (Thu 17 from 07:10Z), day 2, the Exposure day and runbook v5's live checks will all run through this tool. Their Controls will then name the tool and a plan file instead of describing commands in prose.

## What
1. **`tools/d1-measure/d1m.mjs`:** plain Node, ES modules, no new dependencies. It takes `run <plan.json> --ledger <dir>` and `dry-run <plan.json>`. Enforced in code, each with a test:
   - **Transport:**
     - the only command it can run is `npx wrangler d1 execute meridian-etf --remote --json --command <sql>`;
     - the source contains no `--file`;
     - one statement per call: refuse more than one statement, or a `;` before the end;
     - refuse any statement that is not `SELECT`, `WITH` or `EXPLAIN QUERY PLAN` (read-only).
   - **Rendering:**
     - renders from `statements/*.sql` plus parameters, handling both `?N` and bare `?`;
     - quotes string literals;
     - **refuses any leftover placeholder**;
     - re-checks that the rendered text equals the statement with only the literals substituted;
     - records the sha256.
   - **Gates before each call:**
     - `CLOUDFLARE_ACCOUNT_ID` is set;
     - the window: not Sunday, not 04:00–05:00Z, not inside 05:50–07:10, 11:40–12:10, 17:40–18:10 or 23:50–00:10Z;
     - `d1-today` is below the plan's threshold;
     - `spent + budget ≤ day cap`;
     - **a projection exists:** the previous rung's measured ratio for the same statement × this rung's rows-in. A first rung uses its budget;
     - the projection is ≤ the budget;
     - rows-in is ≤ 10 × the previous rung;
     - a plan-marked "largest" rung runs only after the ratio held on two rungs in a row;
     - **never re-run a step id** that is already in the ledger, across runs too.
   - **Stops after each call:**
     - any wrangler or D1 error;
     - `rows_written` > 0;
     - `rows_read` > 2 × budget;
     - the ratio rises more than 1.5× from one rung to the next;
     - an M-S1 plan rule hit, with the plan file's allowlist, Bloom notes ignored, and a comparison against baseline trees when given;
     - any plan-file field it does not understand.

     **On a stop it exits non-zero at once.** It never asks a question and never waits.
   - **Ledger:** a JSONL line per call (time, step, file, sha256, projection, `rows_read`, `rows_written`, duration, running total, d1-today). **It refuses a ledger directory inside the repo.** It also writes a summary JSON for the report.
   - **Dependent steps:** an R0-style pick (choose a series by `holdings_count` window from a result) and an R-style month look-up. These feed later rungs' parameters automatically, and each picked value is recorded.
2. **Kit fix:**
   - `render()` handles bare `?`;
   - re-render the kit;
   - add a **no-leftover-placeholder test over every rendered file**;
   - the kit and the tool share one renderer, so they cannot drift.
3. **Plan files** in `tools/d1-measure/plans/`:
   - **`day1.json`:** M0 for the 8 shipped explains, with baseline trees from the v2 report's recorded plan shapes if available in the repo (otherwise no baseline, and the rules only); R0; R (XLE, EEM, the R0 ≈ 250 pick); C1 → C2 → C3 for changes, overlap, compare-fund and compare-pair; day cap 1,000,000; `d1-today` threshold 2.5M; budgets as in HARDEN.REVIEW §6.
   - **`day2.json` and `exposure.json`** drafts, with the parameters each needs from day 1's results listed as inputs. They are not runnable until those inputs are filled.
4. **Tests** (`node --test`), using a fake wrangler executable injected **only** through a test-only path. The shipped CLI must refuse that path unless `NODE_ENV=test`. Cover every enforcement above, with canned D1 JSON: linear, super-linear, error, write, plan-rule hit and Bloom-only difference. Also run a dry-run of `day1.json` showing every rendered statement and gate. Full existing suites stay green.

## Rules
- One commit on `d7cf151`, then push. Allowed paths:
  - `tools/d1-measure/`;
  - `App/ETF Refresh/tests/fixtures/measure-d1/`;
  - `App/ETF Refresh/tests/measure-kit.test.mjs`;
  - this Control, Task and report;
  - the pinned records.
- **No D1, wrangler, HTTP or deploy.** No `src/` change anywhere and no `ma-etf.js` change; verify with `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js` (empty). No `docs/`, secrets or `.env*`; no Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- No `git add -A`, `git add .` or `git add <dir>`; stage files by name. No amend, reset, rebase, pull, force or delete. No subagents.
- **No in-session deviations:** anything undecided → stop at once.
- **Stop gates:**
  - lock present;
  - HEAD ≠ `d7cf151` or ≠ origin;
  - pins differ;
  - `src/` or `ma-etf.js` changed;
  - any suite red.
- Write the report to `claude/packets/MA-DEC-D1TOOL_Report.md`: the commit sha, each enforcement with its line and test, the dry-run output of `day1.json`, and the kit re-render sha list. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
