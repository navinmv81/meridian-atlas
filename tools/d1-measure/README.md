# tools/d1-measure — the one tool for live D1 measurement calls (MA-DEC-D1TOOL)

Every live D1 measurement (MEASURE day 1, day 2, the Exposure day, runbook v5's live checks) runs through `d1m.mjs`
with a plan file, so a Control names the tool and a plan instead of describing commands in prose.

```
node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/day1.json [--show-sql]     # no D1, no HTTP
node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/day2.json --ledger <dir>   # + id collisions, after_stop and projections against <dir> (read only)
node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/day1.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger
```

Every plan names its ledger (`"ledger"`); `run` refuses any other `--ledger` and creates the folder if missing. Day 1, day 2
and the Exposure day share `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger` (MA-DEC-D1TOOL.FIX D-3), so the
re-run guard, the day cap and every projection see every earlier run.

`run` needs `CLOUDFLARE_ACCOUNT_ID` exported and a logged-in wrangler (`npx wrangler whoami`). Exit codes: 0 complete,
2 refused before any call (usage, plan, ledger path, draft plan), 3 stopped (ledger and summary written first).

## What it enforces (each has a test in `test/d1m.test.mjs`)
- **Transport:** the only command is `npx wrangler d1 execute meridian-etf --remote --json --command <sql>`; one statement
  per call; `SELECT`, `WITH` or `EXPLAIN QUERY PLAN` only. An explain step may carry one write statement, and only as
  `EXPLAIN QUERY PLAN INSERT|REPLACE|UPDATE|DELETE …` (MA-DEC-D1TOOL.REH v2, DML-1221-9): it is planned, never run; schema,
  transaction, PRAGMA, RETURNING words, `WITH … <write>` and a second statement stay refused; a query step never carries a
  write; an explain that reads or writes a row stops. Once per run it also reads `npx --no -- wrangler --version` (local,
  `npm_config_offline`; "unknown" if it cannot), recorded in the ledger and summary. The `--` matters: without it npx
  answers `--version` itself with npm's version (MA-DEC-D1TOOL.DAY2 N-1).
- **Rendering:** `render.mjs`, shared with the measurement kit (`App/ETF Refresh/tests/fixtures/measure-d1/build-kit.mjs`):
  `?N` and bare `?`, quoted literals, no negative numbers, no placeholder straight after an identifier character or
  touching a string, quoted identifier or another placeholder, or straight before a quote or identifier character (N-2),
  or touching a `.` on either side (`?1.5`, `1.?1`; DAY2B H-5),
  no leftover placeholder, output re-checked against the statement, sha256 recorded.
- **Gates before each call:** account id; window (not Sunday; not 04:00–05:00, 05:50–07:10, 11:40–12:10, 17:40–18:10,
  23:50–00:10Z, and not within 180 s — the wrangler timeout — before one; checked again right before the spawn, after the
  d1-today read, N-5); `d1-today` below the plan's threshold; spent today + budget ≤ day cap; projection (previous rung's ratio
  for the statement × rows_in, or the floor if higher — see below; a first rung uses its budget) ≤ budget; rows_in ≤ 10 ×
  previous rung; a `largest` rung only after the ratio held on two rungs in a row; a step id already in the ledger or
  attempts file is never run again (compared ignoring case, DAY2B H-3).
- **After a stop (DAY2):** a later rung of a statement whose latest ledger rung stopped runs only with
  `"after_stop": { "step": "<that rung>", "reason": "<text>" }` on the step (refused before any call otherwise, or if it
  names another rung, or follows nothing that stopped). It is recorded in the ledger line, and the projection uses the
  stopped rung's ratio (never an earlier, lower one); the 1.5× ratio rule and the 10 × rows_in rule apply against it.
  DAY2B: the rule covers every query step of the statement, with or without `rows_in` (H-1; a step without `rows_in`
  cannot carry `after_stop`, so it is refused). An `after_stop` rung's `rows_in` (a number, or the most its pick can
  give) may be at most the stopped rung's `rows_in` × `after_stop_max_factor` (plan field, default 1.25), else it is
  refused before any call (H-2). After a stop the stopped ratio is a **floor**: every later rung of the statement is
  projected from max(previous rung's ratio, floor) until a step's `"clear_floor": { "step": "<stopped rung>", "reason":
  "…" }` names that rung (H-4).
- **Stops after each call:** wrangler or D1 error; any write; rows_read > 2 × budget; ratio > 1.5 × previous rung (or the
  step's `max_ratio_rise`, see below); a step's
  `stop_at_rows_read`; M-S1 plan rules (plan's allowlist, Bloom notes ignored; a scan of an alias counts as a scan of the
  table the statement gives it, e.g. `SCAN h` = `SCAN fund_holdings_monthly` in Exposure; quoted, schema-qualified and
  comma-joined names are read too, N-3; forbid entries, aliases and their tables match ignoring case, H-6) and baseline trees (a sha stop
  says whether it was Bloom-only); months that moved.
- **Ratio tolerance (DAY2C):** a ladder rung (a query step with `rows_in`, not a pick or month look-up, not `largest`) may
  declare `"max_ratio_rise": <1.5…3.0>`; it replaces 1.5 in that step's ratio stop only, and is recorded in its ledger line
  and the summary (every line records the value used, 1.5 by default). A value outside 1.5–3.0 is refused before any call.
  Every other stop and gate is unchanged (rows_read > 2 × budget, errors, writes, M-S1, projection ≤ budget, after_stop and
  the floor, and the `largest` gate's 1.5× history check).
- **Two-part projection (E1C):** a query step with `rows_in` may declare
  `"project_from": { "steps": [<earlier query step ids>], "per_row": <number ≥ 1>, "plus": <int ≥ 0> }`. Its projection is
  ⌈`per_row` × `rows_in`⌉ + max(rows_read of the named steps) + `plus` (a per-row hit scan plus a fixed part that does not
  scale with rows_in), in place of the ratio projection. The named steps must be earlier steps of the plan, and at run time
  must have run earlier in this same run with a clean ledger line (else the call is refused). The plan is refused before any
  call (run and dry-run `--ledger`) if `per_row` is below the hit-scan ratio of any zero-hit `exposure-one-series` line in the
  ledger (zero hits = no `r` row in `row_kinds`, or one result row on an older line; its rows_in is the line's, or the newest
  served month's holdings from the latest earlier pick output for its series — e.g. `E-E1p-NVDA-IVV` 533 / 507 = 1.0513); the
  check is made again before the call. Only this step is exempt from the 10× rows_in gate; every other gate and stop stays.
  The ledger line records `projection_basis` and a `project_from` object (named steps' rows_read, the fixed part, per-row part).
- **Row assertions (E1C):** `"require_rows": [{ "k": "<row kind>", "min": n }]` on a query step stops the run after the call
  (the line is written first) if the result has fewer than `min` rows whose `k` column equals the kind. Every query line whose
  rows carry a text `k` column (the Exposure statements' `r` / `a` / `t`), and every line of a step with `require_rows`,
  records `row_kinds` (counts per kind).
- **Plan files** are strict: a field the tool does not know is refused; step ids must differ ignoring case; when a
  statement has more than one ladder rung (a query step that is not a pick or a month look-up), every rung needs `rows_in`.
- **Ledger** (`ledger.jsonl`, `attempts.jsonl`, `out/`, `summary-<run>.json`) must be outside the repo (checked on the
  on-disk path, so a case-variant path is caught, and by folder identity, so the `/System/Volumes/Data/…` firmlink is
  caught too, N-4); every line records `test_hooks`, `node_env`, `wrangler_version` and `after_stop`.
- **Test hooks** (`D1M_TEST_*`) need `NODE_ENV=test` and must be all set or none.

## Plans
- `plans/day1.json` — runnable: M0 (8 shipped explains, trees must equal the MEASURE v2 D1 trees; the tree text is carried
  too), R0 (every header row; the ≈ 250 pick uses each series' two newest months),
  R (XLE, EEM, the pick), C1 → C2 → C3 for changes, overlap, compare-fund, compare-pair.
- `plans/day2.json` — runnable (MA-DEC-D1TOOL.DAY2): served-size distribution (`size-distribution`), composition of six
  fund-months (`composition`: EEM, the C2 fund, XLE), one same-size Changes rung on ONEQ after `R-ONEQ` confirms 1,000–1,500
  holdings per month (`resolve-size` + pick; `after_stop` on C3-changes), then C3 for overlap, compare-fund, compare-pair.
- `plans/day2b.json` — runnable (MA-DEC-D1TOOL.DAY2B): the day2.json steps that did not run (the v6 stop), with new
  `D2b-` ids: five composition steps (budget 2 × holdings + 50; one ratio chain across EEM → C2 fund → XLE, explained in
  the plan note), `D2b-R-ONEQ` (budget 100), `D2b-C3s-changes` (`after_stop` on C3-changes, `after_stop_max_factor` 1.2122
  → rows_in ≤ 3,000), then C3 overlap, compare-fund, compare-pair on EEM. Dry-run it against
  `test/fixtures/day2-ledger` (day-1 + day-2 ledger lines, verbatim from the two reports).
- `plans/day2c.json` — runnable (MA-DEC-D1TOOL.DAY2C): all four tabs on IVV/VOO (S&P 500) plus coverage at 500–1,000.
  `D2c-coverage` (`coverage`: series ≤ 500/550/600/650/700/1,000 holdings and the 450–750 list with etf_master tickers),
  `D2c-R-IVV`/`D2c-R-VOO` (`resolve-size`, window 450–750), compare-fund IVV then VOO, compare-pair and overlap IVV vs VOO,
  Changes IVV (`after_stop` on `D2b-C3s-changes`) then VOO; `max_ratio_rise` 3.0 on every rung. Dry-run it against
  `test/fixtures/day2c-ledger` (day-1, day-2 and v7 ledger lines; byte-identical to the real ledger after v7).
- `plans/expo.json` — runnable (MA-DEC-D1TOOL.EXPO): the exact pairs counts of the shipped Changes statement for IVV, VOO and
  SPY (`E-R-SPY` resolves SPY's two newest served months; its rung runs last) and of Overlap and Compare pair for IVV vs VOO
  (kit statements `changes-pairs`, `overlap-pairs`, `compare-pair-pairs`: the shipped text up to the pairs CTE, then one
  count), then Exposure's first rungs: M0 explains, E0 (NVDA, APPLE INC), E1′ (IVV, NVDA). No E1 (it cannot fit the day cap
  beside today's spend at an evidence-based budget), no E2/E3. Dry-run it against `test/fixtures/expo-ledger` (the real
  ledger after MEASURE v8, 39 lines, sha256 `f94a21fb…`).
- `plans/e1.json` — runnable (MA-DEC-D1TOOL.E1C): Exposure E1, full search, term `APPLE INC`. `E1-p-APPLE-IVV` and
  `E1-p-APPLE-VOO` (the one-series form; rows_in 507 / 519, budget 20,000; `require_rows` r ≥ 1, t ≥ 1), then
  `E1-full-APPLE` (shipped `EXPOSURE_STOCK_SQL`, budget 780,000, rows_in 362,593, `project_from` a, b with per_row 2.0 and
  plus 5,000, d1-today < 2,000,000, `require_rows` r ≥ 1). Worst case 820,000. Dry-run it against `test/fixtures/e1-ledger`
  (the real ledger after the EXPO run, 54 lines, sha256 `e1fcf14c…`).
- `plans/e1d.json` — runnable (MA-DEC-D1TOOL.E1D): why `E1-p-APPLE-IVV` found no hit, then the full search bounded by
  construction. a: M0 explains, then `E1D-diag-tickers-IVV` (`exposure-diag-tickers`: IVV's newest served month grouped by
  fund ticker against etf_master — the hit CTE's join — plus etf_master's IVV row) and `E1D-diag-name-IVV`
  (`exposure-diag-name`: that month's rows named `%APPLE%` or with CUSIP 037833100, each with the shipped hit test and its
  etf_master match); index seeks only, budget 2,000 each, no `require_rows`. b: `E1D-full-APPLE` (shipped
  `EXPOSURE_STOCK_SQL`, `APPLE INC`, budget 780,000, rows_in 362,593, the first `exposure-stock` rung: projection = budget
  ≥ the 771,186 bound; d1-today < 2,000,000; `require_rows` r ≥ 1). Worst case today 533 + 784,000 = 784,533. Dry-run it
  against `test/fixtures/e1d-ledger` (the real ledger after MEASURE.E1, 55 lines, sha256 `321c57f1…`).
- `plans/ctry.json` — runnable (MA-DEC-D1TOOL.CTRY): the Exposure country search, smallest first. M0: `CT-M0-one-series`
  (`exposure-country-one-series`: the shipped `EXPOSURE_COUNTRY_SQL` with `lm` limited to one series, `?3`) and `CT-M0-full`
  (`exposure-country`, US, limit 50), both checked by M-S1 with no inner-scan exemption. Then `CT-p-US-IVV` (IVV S000004310,
  US, rows_in 507, budget 2,000 ≥ the bound 517 + 507 + 512 + 5 = 1,541; `stop_at_rows_read` 1,600; `require_rows` r ≥ 1).
  **No full step:** Sat 19 Dec already has 250,594 rows in the tool's day total, and 250,594 + 780,000 > the 1,000,000 day
  cap, so the full search (budget 780,000) is left for another day (Control C-5). Worst case today 252,594. Dry-run it
  against `test/fixtures/ctry-ledger` (the real ledger and attempts after MEASURE.E1D, 60 lines, sha256 `020bf443…`).
- `plans/ctry2.json` — runnable (MA-DEC-D1TOOL.CTRY2), for a fresh day (Mon 21 Dec): the Exposure country search for `US`,
  each statement explained first. (a) `CT2-served` (`served-set-check`: size-distribution's nh CTE — the shipped lm set —
  and a count of every header row; header rows only, budget 5,000) must return its `ok` row (`require_rows` ok ≥ 1): it
  does only if delta = MAX(0, S − 231,771) × 1.0513 + 2 × MAX(0, headers − 744) ≤ 8,968 (S = Σ served holdings_count;
  231,771 and 744 from R0, the 19 Dec state) and every served header has a holdings_count, which keeps the full step's
  bound 3.0099 × (248,515 + delta) + 5 × |g| ≤ 780,000 (|g| ≤ 1,000). No `ok` → the run stops before any holdings row.
  (b) `CT2-p-US-IVV` (as `CT-p-US-IVV`: budget 2,000, `stop_at_rows_read` 1,600, r ≥ 1). (c) `CT2-full-US` (shipped
  `EXPOSURE_COUNTRY_SQL`, US, limit 50, budget 780,000, first rung: projection = budget; d1-today < 2,000,000; r ≥ 1).
  Worst case on a fresh day 787,000. If ctry.json's `CT-p-US-IVV` runs first and stops, the tool refuses this plan before
  any call (no `after_stop`). Dry-run it against `test/fixtures/ctry-ledger` (the real ledger at b6bec0a, 60 lines).
- `plans/reh.json` — runnable (MA-DEC-D1TOOL.REH v2): the C-10 rehearsal measurement plan, runbook v5.2 §7.1 M-1…M-6,
  **to run once on Wed 23 Dec 2026 after 08:15Z and before 11:37Z — the tool has no date gate; check the date and time
  before `run`.** Its statements are a kit of its own, `kits/reh/` (`node tools/d1-measure/kits/reh/build-kit.mjs [--check]`):
  D1Q files from the release commit `c99256d`, comment lines dropped as D1Q does and split with wrangler 4.96.0's own splitter
  (vendored from the release build, `;` inside literals kept), and the D1R texts from the runbook lines (v5.1 G2 at
  `79bf174`, unchanged in v5.2; v4 S4.3 3b, S6b.2/S6b.4, S7.2 G3, which v5.x runs "as v4"); `manifest.json` names each source
  and sha256. M-1…M-5: each statement is explained (budget 0) right before its one read; groups in order, smallest first
  inside a group. Each read stops when rows_read > its budget (`stop_at_rows_read` = budget + 1), and a group's budgets add
  up to its §7.1 set limit: M-1 20, M-2 250 (each ≤ 100), M-3 10 (pair read; 3b explain only, option (b), rendered with the
  one 1a pair AVEM S000066454 2026-05 that `REH-M3-pair` reads), M-4 34,000 (1.2.0 4,000, 1.2.1 15,000, post-check 15,000),
  M-5 1,100. M-6 last: `EXPLAIN QUERY PLAN` of the 88 reproducible apply/rollback statements (`m6-*`, explain-only kit
  statements, budget 0); the 2 day-rendered ones (COST delete E4, R3) stay on the day (manifest `m6`). 127 steps;
  d1-today < 2,000,000; day cap 100,000; worst case 2 × 35,380 = 70,760. M-S1 (plan-wide) forbids a SCAN of
  fund_holdings_monthly, ops_case_event and fund_snapshot_monthly, and any skip-scan (`ANY(`); `SCAN bond_offering_fact` is
  allowed plan-wide (M-4's 1.2.1 and post-check scan it by design; the tool cannot scope M-S1 to a step), so the 10 ptotal
  M-6 trees are checked by reading them. Dry-run it against `test/fixtures/reh-ledger` (the real ledger after
  MEASURE.CTRY2, 66 lines, sha256 `c2688df4…`); tests in `test/reh.test.mjs`.
- `plans/exposure.json` — draft (`runnable: false`) with its inputs listed; not runnable until filled.

## Tests
`node --test --no-warnings tools/d1-measure/test/*.test.mjs` — uses `test/fake-wrangler.mjs` (only through the test-only
`D1M_TEST_*` variables, which the CLI refuses unless `NODE_ENV=test`), recorded D1 plan JSON in `test/fixtures/d1-plans/`,
and the day-1 ledger lines (MEASURE report Appendix B, verbatim) in `test/fixtures/day1-ledger/`.
