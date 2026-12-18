# MA-DEC-D1TOOL.E1B — tool: cross-statement projection + result assertion; plans/e1.json (Exposure full search, APPLE INC) — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 13:35Z (replaces MA-DEC-D1TOOL.E1 v1, which stopped correctly: its Control asked for things the tool cannot do — DML-1218-13)
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.E1B.REVIEW (independent, desk) — then MEASURE.E1 runs plans/e1.json Sat 19 from 07:10Z
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.E1B_Status.json
PACKET:       MA-DEC-D1TOOL.E1B · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Gaps:** `claude/packets/MA-DEC-D1TOOL.E1_Report.md` (sha prefix `d193e5cf284191f3`) §2 and §3.
    - **G-1:** `d1m` projects only from the same statement's previous rung (`d1m.mjs:476`, `:603`). The 10× rows_in gate (`:489`) blocks a one-fund → full jump.
    - **G-2:** no stop reads the result's content (`:517–565`).
    - §3 proposes `project_from` and `require_rows`.
  - **Exposure evidence:** `MA-DEC-DIFF.MEASURE.EXPO_Report.md` (`a387755221209033`) §4–§5.
    - APPLE INC: 1,012 rows, 54 CUSIPs.
    - Σ holdings upper band: 362,593.
    - The conservative bound for the full call is ≈ 771k.
  - **Base:** `7f649e7`, with HEAD = origin.
- **C-2:** `App/ETF Refresh/src/` and `App/ma-etf.js` stay **byte-identical to `7f649e7`**.
- **C-4 / C-17:** no D1, no wrangler (except a local `--version`), no HTTP. **Code change allowed, limited to items 1–2.**
- **C-5:** Sat 19 is a fresh UTC day. The result sets Exposure's reserve and decides on/off for 31 Dec.

## What (one commit on `7f649e7`)
1. **`project_from`** (optional step field), as in E1 report §3.1:
   - **Projection:** `max(rows_read ÷ rows_in)` over the named steps, which must have run earlier in the same run and be in the ledger, × the step's `rows_in` + `plus`. Refuse the call if this is over the budget.
   - **10× rows_in gate:** this one step is exempt from it. Every other gate and stop stays.
   - **Ledger:** record the basis.
   - **Plan errors to refuse:** a named step that is missing, unrun, or ran in another run.
   - Tests for each case.
2. **`require_rows`** (optional step field): `{ "k": "<row kind>", "min": n }`, one or more.
   - After the call, stop if the result has fewer than `min` rows of kind `k`.
   - Tests: the zero-hit case stops; the hit case passes.
3. **`plans/e1.json`,** runnable, shared ledger, new ids `E1-`, using the shipped `EXPOSURE_STOCK_SQL` as committed:
   - **a. `E1-p-APPLE-IVV`** — the one-series form on IVV `S000004310`, term `APPLE INC` / `%APPLE INC%`, budget 20,000. `require_rows`: at least 1 hit row, plus whichever row kinds show that tcn/cand/tr read something (name them).
   - **b. `E1-p-APPLE-VOO`** — the same on VOO `S000002839`.
   - **c. `E1-full-APPLE`** — the full statement, term `APPLE INC`, **budget 780,000**.
     - `project_from` a and b, with `rows_in` = 362,593 (or a cheaper, exact fresh sizing step placed first) and `plus` 46,000.
     - Per-step gate: `d1-today` < 2,000,000.
     - `require_rows`: at least 1 hit row.
   - **No other step.**
4. **Tests:**
   - full suites;
   - a `dry-run` of `e1.json` against a fixture copy of the real ledger (`e1fcf14c…`, 54 lines);
   - the worst case on a fresh day must be ≤ 1,000,000.

## Rules
- One commit on `7f649e7`, then push.
- **Allowed paths:** `tools/d1-measure/`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, this Control, Task and report, and the pinned records.
- **Prohibited:**
  - D1, wrangler (except `--version`), HTTP or deploy;
  - any `src/` or `ma-etf.js` change: `git diff 7f649e7 -- "App/ETF Refresh/src" App/ma-etf.js` must be empty;
  - `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log, `_to_delete/`;
  - amend, reset, rebase, pull, force, delete, subagents.
- Stage files by name.
- **No in-session deviations.**
- **Report** to `claude/packets/MA-DEC-D1TOOL.E1B_Report.md`: commit sha, both new fields with lines and tests, `e1.json` sha256, dry-run, projection table.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
