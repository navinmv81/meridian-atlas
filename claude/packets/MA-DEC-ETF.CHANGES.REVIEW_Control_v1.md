# MA-DEC-ETF.CHANGES.REVIEW — independent review of `a4a9087`, with measured live cost of the new SQL — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-12 (for Mon 14 Dec)
EXECUTED BY:  Independent reviewer, ETF PL + Ops/Tech-Ops view (did not build ETF.CHANGES) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-ETF.CHANGES.REVIEW_Status.json
PACKET:       MA-DEC-ETF.CHANGES.REVIEW · Control v1 · usage class medium · write owner reviewer (report only)
```

## Main Lane pre-issue check (DML-1212-6)
- **C-1:** `CHANGES_SQL` (`App/ETF Refresh/src/index.js:71`), `OVERLAP_SQL`, `compareSql`, `DIFF_MAX_ROWS = 20000` (`:47`) at `a4a9087`; report `MA-DEC-ETF.CHANGES_Report.md` (sha prefix `383170a82591ff87`) §3 table and §7 open items; live D1 limits hard since 1 Sep (CLAUDE.md); 12 Dec overrun evidence DML-1212-2.
- **C-2:** none — report only.
- **C-3:** none carried.
- **C-4 — the only live D1 in this packet**, each with an estimate first, `d1-today` read **before and after**, and **stop on the first error or on any reading > 2× estimate — never retry**:
  1. `EXPLAIN QUERY PLAN` of each new statement rendered for BND's two newest served months (0 rows).
  2. **Run the new `CHANGES_SQL` once via `wrangler d1 execute meridian-etf --remote --json --command`** (read-only SELECT; never the HTTP route) for a **small** fund first (estimate ≤ 200 rows), then **BND** (estimate ≈ 36k persistent; **stop if `rows_read` > 600k**). Record `meta.rows_read` and the `d1-today` delta: this settles whether temp B-tree rows are billed.
  3. The same for `OVERLAP_SQL` (BND vs AGG) only if step 2 shows `rows_read` ≤ 100k; otherwise stop and report.
  **Never call `/api/etf-changes`, `/api/etf-overlap` or `/api/etf-compare` over HTTP** (the live proxy is the old quadratic code). **Total live reads ≤ 1,000,000.**
- **C-5:** consequences go into the report for runbook v5 (call budgets, stop rule), the cache/meter question and the front-end `too_large` handling.

## Window
Mon 14 Dec, after 07:10Z; not 11:40–12:10 or 17:40–18:10Z. Not Sunday.

## Questions (PASS / NOTE / FAIL with evidence)
1. Equality: old vs new answers identical (re-run the fixture comparison); tie-order risk on D1's engine (NOTE with evidence).
2. Bounded reads: confirm from code, fixture **and** the live measurement; state the measured `rows_read` for BND Changes and Overlap, and whether temp rows are billed.
3. Guard correct at 20,000 / 20,001; plain reason; additive shapes.
4. CPU: Worker-side cost per call within the Free limit (method stated).
5. **Daily exposure without a cache/meter:** calls/day to reach 5M at the measured cost; recommend whether the release needs a cache or meter on these routes (like `/api/etf-exposure`) or a front-end limit, and its size — a recommendation, not a build.
6. Tests real (mutation reproduced); suites green.

## Rules
Report only (`claude/packets/MA-DEC-ETF.CHANGES.REVIEW_Report.md`); no code edits, deploys, commits; no D1 writes. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
