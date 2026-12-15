# MA-DEC-DIFF.HARDEN — switch-on safeguards S-1…S-6 + Exposure F1, before measurement — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-15
EXECUTED BY:  Engineering Lead under ETF PL domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-DIFF.HARDEN.REVIEW (independent, desk) — then MA-DEC-DIFF.MEASURE (C-17, on D1) measures THIS commit's SQL
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.HARDEN_Status.json
PACKET:       MA-DEC-DIFF.HARDEN · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:** `claude/packets/MA-DEC-DIFF.BUILD.REVIEW_Report.md` (sha prefix `0e5764ee8144238b`):
  - §8 conditions S-1…S-6 and R-1;
  - §3.4 F1, with lines `src/index.js:410` (`EXPOSURE_STOCK_RE` 1–64 letters) and `:542` (binds `%${searchTerm}%`);
  - §3.6.2 `pairs` fan-out;
  - §4 meter writes are not counted in `writes_today_`;
  - §5 recommendations;
  - §6 G1–G5 kit gaps.

  Base `126d9e6` (= origin). The build report is `MA-DEC-DIFF.BUILD_Report.md`.
- **C-2 pins:**
  - the suites changed by DIFF.BUILD: `etf-changes`, `etf-exposure`, `etf-diff-cache-meter`, `kill-switch`, `d1-limits`, `measure-kit`, `etf-diff-ui`;
  - the pinned lines in `holdings-proxy.test.mjs` (P3 `:100–108`, P6 `:110–116`, P10–P13 `:118–`, `:148–149`) and `holdings-uit-routes.test.mjs:59`.

  There is no sha pin on `src/index.js` or `ma-etf.js`. `holdings-pipeline.js` stays untouched.
- **C-3:** R-1 is carried: switches stay **off**.
- **C-4 / C-17:** **no D1 call, no wrangler, no HTTP to D1-backed routes, no deploy.** No local figure may be presented as a D1 cost. Reserve and cap values stay **placeholders** until MEASURE sets them (M-4).
- **C-5:** the guard in S-4 changes the Changes and Overlap SQL. That is why this build comes **before** MEASURE, and why the kit is regenerated from this commit. Go-live is Thu 31 and the switch-on cut-off is Mon 28 (DML-1215-6).

## What (one commit on `126d9e6`)
1. **S-1:** a daily **call cap** on the diff meter, as a named constant marked `PLACEHOLDER`. Each uncached call also costs a minimum charge. State the meter writes per call and the daily worst case against the 100k/day write limit.
2. **S-2:** the admission rule `committed + live + reserve ≤ budget`. The reserve is a named placeholder, to become 2 × the measured worst call (M-4).
3. **S-3:** compute and reconcile run under `ctx.waitUntil`. The reserve of an expired claim is charged, not released. This applies to **both** the diff meter and the exposure meter (shared code); exposure stays off.
4. **S-4:** a `pairs` size guard: `LIMIT cap + 1` on `pairs`, with its count folded into `fits`, so answers stay byte-identical under the cap and the call is refused with a plain reason above it. The cap is a named placeholder.
5. **S-5:** cache `too_large` answers, with the cap in the cache key. Bump `DIFF_CACHE_GEN`.
6. **S-6:** extend the harness lint with:
   - `IN <table>`;
   - multi-row subqueries in the SELECT list, ORDER BY or HAVING;
   - window aggregates in the one-row test;
   - a **LIKE/GLOB pattern ≤ 50 bytes** check for every bound pattern a route can build.
7. **F1:** cap the exposure stock term **and** the alias `canonical_name` at ≤ 48 UTF-8 bytes before binding. A longer term gets a plain 400; the claim must not be taken. Add tests, including multi-byte letters.
8. **Kit:** regenerate `tests/fixtures/measure-d1/` from this commit's statements, and close the review's gaps:
   - **G2:** do not render the AVEM/BNDX C4 rungs; leave them for step R;
   - **G4:** a day-cap field of 1.0M in `ladder.json`;
   - **G5:** add the E0 index-seek sizing and the E1′ single-series exposure statements;
   - add the R0 statement.
   `measure-kit.test.mjs` must stay green.
9. **Tests:**
   - all existing suites green;
   - equality with `1d58e8f` / `daae367` unchanged on the full fixture;
   - new tests for S-1…S-5 and F1 (cap boundaries, admission, expired-claim charge, fan-out guard at cap and at cap + 1, `too_large` cached and keyed);
   - harness with no known failures;
   - mutation check against `126d9e6`.

## Rules
One commit on `126d9e6`, then push. **No deploy, no `docs/`, no stamps, no switch flipped.** **Prohibited:**
- D1, wrangler, other Workers, `holdings-pipeline.js`;
- secrets, `.env*`;
- Status, board, Tower, LANE_OPENER, config, `CLAUDE.md`, the Decisions Log;
- `git add -A`, `git add .`, or `git add <dir>`; stage every file by name;
- amend, reset, rebase, pull, force, delete;
- subagents.

**Stop gates:**
- lock present;
- HEAD ≠ `126d9e6` or ≠ origin;
- pins differ;
- answers change under the cap;
- any unexpected suite failure.

Write the report to `claude/packets/MA-DEC-DIFF.HARDEN_Report.md`, covering:
- the commit sha;
- each condition, with the lines that meet it;
- the placeholders list;
- meter writes per call;
- the kit index.

Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
