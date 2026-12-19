# MA-DEC-D1TOOL.CTRY — plans/ctry.json: measure the Exposure country search on D1, smallest first — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19 09:10Z
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.CTRY.REVIEW (independent, desk) — then MEASURE.CTRY runs plans/ctry.json today
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.CTRY_Status.json
PACKET:       MA-DEC-D1TOOL.CTRY · Control v1 · usage class heavy · write owner Engineering Lead
```

## Goal
Measure one full Exposure **country** search on D1 for `US`, the broadest country, through the tool, before the release switches Exposure on. Limits:
- **smallest input first:** one series before all series;
- **every step bounded before it runs**, using measured figures and the statement's structure;
- the full step's budget is **780,000**, the Exposure reserve the Founder agreed;
- if the bound for the full step cannot be shown to be at most 780,000, **leave the full step out and say so**;
- **no tool code change**; if one is needed, stop.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - `App/ETF Refresh/src/index.js` at `9bc023d`:
    - `EXPOSURE_COUNTRY_SQL` (`:537–557`) is the same `lm` and hit scan over every served fund's newest month as the stock search, filtered by `UPPER(h.issuer_country) = ?1` and `h.weight_pct > 0`, with `GROUP BY h.ticker`. It has no tcn/cand/tr stage.
    - The route binds `(q.term, q.topN)` (`:643`).
    - It sits behind the same `EXPOSURE_ENABLED` switch (`:1410`).
  - `App/ma-etf.js:2697`: the UI calls `?country=`.
  - Evidence from `MA-DEC-DIFF.MEASURE.E1D_Report.md` (sha prefix `69ede8a4d87e90e8`) §4: the stock search read 248,515 over Σ 362,593 (0.685 per row).
  - Base: `9bc023d` (HEAD = origin).
- **C-2:** `App/ETF Refresh/src/` and `App/ma-etf.js` stay **byte-identical to `9bc023d`**. No tool `.mjs` change.
- **C-4 / C-17:** no D1, no wrangler (except a local `--version`), no HTTP.
- **C-5:**
  - Today's tool day total is everything in the ledger for 2026-12-19; read it from the ledger. The plan's worst case must stay at most 1,000,000 after that (computed). If it does not fit, leave the full step for another day and say so.
  - The result decides whether Exposure ships fully on, or with the country route held back, which would need a separate switch.

## What (one commit on `9bc023d`)
1. **`plans/ctry.json`**, runnable, using the shared ledger and new ids `CT-`. It contains:
   - an `explain` of the country statement in its one-series form and in its full form, with M-S1;
   - a one-series step (IVV `S000004310`, `US`);
   - the full step (`US`, the route's default `topN`), budget 780,000, with a per-step `d1-today` gate below 2,000,000.

   **You choose the projection basis.** It must use only the tool's existing features. State it, show it in numbers, and show why the full step cannot exceed its bound.
2. **Tests:** the full suites pass, and a `dry-run` against a fixture copy of the real ledger shows no id collision and a worst case today of at most 1,000,000 (computed).

## Rules
- One commit on `9bc023d`, then push.
- **Allowed paths:** `tools/d1-measure/plans/`, `tools/d1-measure/test/`, `tools/d1-measure/README.md`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, plus this Control, Task and report, and the pinned records.
- **No D1, wrangler (except `--version`), HTTP or deploy.**
- No `src/`, `ma-etf.js` or `tools/d1-measure/*.mjs` change.
- No `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force, delete or subagents.
- **No in-session deviations.**
- **Report:** `claude/packets/MA-DEC-D1TOOL.CTRY_Report.md`, with the commit sha, the `ctry.json` sha256, the projection basis and numbers, and the dry-run.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
