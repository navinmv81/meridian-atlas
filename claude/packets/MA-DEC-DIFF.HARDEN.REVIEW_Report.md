# MA-DEC-DIFF.HARDEN.REVIEW — Report (Control v1, Task v1)

```text
RUN:       r-20261215T183303Z-6f1d · interactive Claude Code via LANE_OPENER_v4 · Tue 15 Dec 2026, from 18:33Z
ROLE:      Independent reviewer (did not build d7cf151, 126d9e6, b89317a or a4a9087)
BASE:      d7cf151eb703813338d9cbae12090b66de1b27b5 (= HEAD = ls-remote origin refs/heads/December-2026)
VERDICT:   PASS WITH CONDITIONS — MA-DEC-DIFF.MEASURE may be issued on d7cf151 for Thu 17 Dec from 07:10Z (§6, §8)
```

## 0. Preconditions and what this run did not do
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `d7cf151e…27b5`; its parent is `126d9e67…4616`.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` ✓. Control v1 `f8ca4daf…5744` ✓, Task v1 `513a4695…fb22` ✓ (Status file).
  `dispatch.mjs check`: eligible = [MA-DEC-DIFF.HARDEN.REVIEW], running = []. `begin` → `BEGIN MA-DEC-DIFF.HARDEN.REVIEW run r-20261215T183303Z-6f1d`.
- C-1 inputs: `MA-DEC-DIFF.HARDEN_Report.md` sha `dd680c455c641df1…` ✓; `MA-DEC-DIFF.BUILD.REVIEW_Report.md` `0e5764ee8144238b…` ✓.
- **0 D1 calls, 0 `wrangler`, 0 HTTP to any route, no deploy, no Cloudflare API, no web page read** (D1's 50-byte LIKE limit
  is taken from BUILD.REVIEW §2.1, which read Cloudflare's page; this run re-proved the behaviour in local sqlite3 only).
- No repo file written except this report. No commit, no subagent, no `.env*`. Scratch work (switch-on copy, probe DBs,
  kit regeneration) was done in the session scratchpad outside the repo.
- **Every figure below is local and unmeasured on D1.**

## 1. Conditions S-1…S-6 and F1 — verified
Lines are `App/ETF Refresh/src/index.js` at `d7cf151`.

| Cond. | Met? | Evidence (quoted / probed) |
|---|---|---|
| **S-1** call cap + minimum charge | ✓ | `:259 const DIFF_DAILY_CALL_CAP = 250;` `:261 const DIFF_MIN_CHARGE = 2000;` The claim's WHERE ends `AND json_extract(${V}, '$.n') < ?7` (`meterClaimSql`, `:677–700`), and the reconcile charges `Math.max(rows, DIFF_MIN_CHARGE)` (`:331`). **Probe 10** (local node:sqlite, tiny reserve, huge budget): 300 attempts → **250 admitted**, `n = 250`, `c = 500,000` (= 250 × 2,000). |
| **S-2** `committed + claims + reserve ≤ budget` | ✓ | `:310 … budget - DIFF_CLAIM_RESERVE + 1` bound as `?6` against `… + (SELECT COALESCE(SUM(…)) … METER_ALL_CLAIMS) < ?6`. **Probe 3**: with `c = 2,000`, four 100k claims admitted, the fifth refused (2,000 + 5 × 100k > 500k), 0 rows written by the refusal. |
| **S-3** `waitUntil` + expired claims charged, **both meters** | ✓ | `meteredCompute` `:750–773`: `if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(work);` (`:772`), used by `diffServe` (`:329`) and `handleEtfExposure` (`:834`). The shared claim adds `METER_EXPIRED_CLAIMS` to `c` (`:684`); the shared reconcile adds `MAX(?3 − ?4, 0)` when its claim is gone. **Probes 5–7, 2b**: an expired claim is charged 100k by the next admitted claim; its late reconcile with 150k adds **50k** (no double charge); while no claim has been admitted since the expiry, the late reconcile finds its claim and charges the actual rows. Exposure uses the same SQL generator with `calls = false`; the S-3 exposure tests (×4) fail on `126d9e6` (§3). |
| **S-4** `pairs` guard | ✓ | `:102 LIMIT ${limit}` on the compound; `:88 CASE WHEN ${m} THEN (SELECT COUNT(*) FROM ${pairs}) <= ${pairsLimit} ELSE 0 END`. Under the cap: full fixture 13/13 byte-identical (§3) and `etf-diff-harden` "S-4 at the cap" (exactly 40,000 pairs) equals 1d58e8f. Above the cap: refused with the reason (`etf-diff-harden` "cap + 1"). **Scan-stats probe** (same-name NULL-CUSIP fan-out, months 10,700/10,300, unguarded \|pairs\| ≈ 1.1 × 10⁸): `SCAN pairs (loops=1 rows=40001)`, name branch `SCAN x (loops=1 rows=4)`, z row `d = 0`. **See finding A** (Compare-pair builds `pr` when a month is too large). |
| **S-5** `too_large` cached, caps in key | ✓ | `:1155`, `:1226`, `:1366` return `cacheable: true` for too_large; `:267 …/${DIFF_CACHE_GEN}/r${DIFF_MAX_ROWS}p${DIFF_MAX_PAIRS}/…`; `:250 DIFF_CACHE_GEN = 'd2'`. Test: four too_large answers (pairs ×3, month ×1) are a hit on the repeat, with no compute and no meter; a build with `DIFF_MAX_PAIRS = 50000` gets another key. |
| **S-6** lint + 50-byte LIKE | ✓ (one residual, finding D) | `tests/d1-limits.mjs:255` flags `IN <name>`; `:262` flags SELECT-list / ORDER BY / HAVING subqueries of multi-row SELECTs; window aggregates no longer count as one-row; `likeViolations` (`:306`) refuses literals > 50 bytes and bound patterns with no declared maximum ≤ 50. **My probes**: SELECT-list, PARTITION BY, CASE-in-WHERE, JOIN-ON, `IN cte`, a window-aggregate "one-row" CTE → all flagged. **GROUP BY (SELECT …)** → not flagged (D). sqlite3 3.51 with `.limit like_pattern_length 50`: 50-byte pattern runs, 51-byte → "LIKE or GLOB pattern too complex", `%` + 24 × `É` (50 bytes) runs. All 56 shipped/legacy statements pass; `KNOWN_FAILURES` empty. |
| **F1** 48-byte term and alias, before the claim | ✓ | `:447 EXPOSURE_TERM_MAX_BYTES = 48`; `:544 if (utf8Bytes(stock) > EXPOSURE_TERM_MAX_BYTES) return { error: … }` (on the upper-cased, bound form); `:799 const alias = await exposureResolveAlias(env, q);` comes **before** the claim (`:810`), and an over-long `canonical_name` returns 400 with no claim; last guard `:590`. Order in the handler: params → cache → down-flag → alias → claim. The tests cover ASCII 48/49, É 24/25, 日 16/17, 𝐀 12/13, ß→SS, and alias 49 bytes / 25 × É / exactly 48. They fail on `126d9e6`. |

## 2. Switches off (R-1) ✓
- `:24–27` are all `= false`. `git diff 126d9e6 d7cf151` touches no `_ENABLED` line.
- Each guard is the route's first statement: `:1084`, `:1160`, `:1247`, `:1380` ("no D1 call, no cache read, no meter touch").
  `kill-switch.test.mjs` is green in the 233.
- R-1 holds: no switch is on, and the code under the switches is commit 2 + HARDEN.

## 3. Super-linear constructs, plans, equality, mutation
**Plans (item 3).** I ran every rendered `.explain.sql` (C1/C3/C5 ×4, H1, H2, E0 ×2, E1′, E1–E3, R0) on the production-sized
fixture DB. I also ran an automated tree check for inner-loop `SCAN`, `CORRELATED` and `SCAN fund_holdings_monthly`:
- **No `SCAN fund_holdings_monthly`** anywhere. Every month read is `SEARCH … idx_holdings_series_month`.
- **No `CORRELATED`** in any C rung. The exposure E1/E1′/E2/E3 plans hold one `CORRELATED SCALAR SUBQUERY` → `SEARCH f USING
  COVERING INDEX idx_holdings_status_series_month`. That is the `lm` EXISTS probe, which is also at `126d9e6` and exempt (BUILD.REVIEW §2.3).
- **Every inner-loop `SCAN` follows a one-row gate:**
  - `fits` → `SCAN x` (Changes), `SCAN sh` / `SCAN ca` (Overlap), `SCAN h` (Compare fund) and `SCAN pr` (Compare pair);
  - `agg` / `tcn` → `SCAN hit` / `SCAN tc` (exposure).

  On the BND fixture each runs `loops=1`. This is the designed CROSS JOIN gate shape, and it is linear.
  **It would trip BUILD.REVIEW's M-S1 as worded** ("any inner loop is `SCAN <cte/table>`"), so the MEASURE step list carries an exact exemption (§6, M0).
- Joins between CTEs are `SEARCH … AUTOMATIC (PARTIAL) COVERING INDEX`, as before. H3, the dependence on automatic indexes, is unchanged.
- **The new gate adds no per-row work.** `(SELECT COUNT(*) FROM pairs)` sits in the one-row `fits` CTE, read by CROSS JOIN, and
  runs once: `SCAN pairs (loops=1 rows=26456)` on BND.
  - Temp rows on BND Changes go from **556,807 (`126d9e6`) to 583,264 (`d7cf151`)**: + 26,457 = \|pairs\| + 1.
  - Persistent rows are unchanged at **36,096** (= a + b).
- **Laziness, probed with `.scanstats`** (the builder's test asserts only time, which the LIMIT alone would also pass):
  - Changes, month 20,001 rows: `prv` count `loops=0`, the `pairs` branches `loops=0`. Never built ✓.
  - Overlap: `MATERIALIZE pairs` with `SCAN x (loops=0)`. Never built ✓.
  - Compare-pair: **`pr` is built** (`SCAN x loops=1 rows=20001`, `SEARCH y … rows=40001`). See finding A.

**Equality (item 4).**
- ETF + UIT suites: **233/233 pass**, 0 skipped.
- Full fixture (`tests/fixtures/etf-changes/measure.mjs` on a scratch copy with the four switches flipped): **13/13 route calls
  byte-identical to 1d58e8f**. That is Changes ×5, Overlap ×5 and Compare ×3, including BND 17,700/18,396 and BND/AGG/MBB.
- New-code persistent rows equal the month rows (+1 to +6 for the header look-ups).
- etf-changes "old vs new … (1d58e8f)" and the exposure daae367 golden set pass.
- Other suites (49 files): **413 pass, 26 skipped, 1 fail**. The failure is `ops-a` "[REL.GO M-2] docs/ mirror … → ["ma-etf.js"]",
  the pre-existing DIFF.BUILD difference (`App/ma-etf.js` vs `docs/ma-etf.js` differ at line 1734). HARDEN changes neither file
  (`git diff --quiet 126d9e6 d7cf151 -- App/ma-etf.js docs/` ✓).

**Mutation against `126d9e6`** (`PROXY_SRC` = its `src/index.js`) reproduces the build report exactly:

| Suite | Result on `126d9e6` |
|---|---|
| etf-diff-harden | 11/12 fail (only "S-4 at the cap" passes: equality) |
| etf-exposure | 12 fail |
| etf-diff-cache-meter | 6 fail |
| d1-limits | 3 fail |
| etf-changes | 7/7 pass (equality) |

## 4. Meter accounting (item 5)
- **Writes per uncached diff call: 2.** One claim UPDATE and one reconcile UPDATE on `holdings_pipeline_state` (`value` is not
  indexed). The day's first claim is an INSERT: 1 row plus 1 `sqlite_autoindex` entry, ≈ 2 as D1 counts index writes.
  - **A refusal writes 0.** Probe 4: `total_changes` delta 0.
  - **Daily worst case: 2 × 250 + 1 = 501 rows written**, 0.50 % of the 100,000/day account write limit.
  - These writes are still outside `writes_today_`; the call cap bounds them.
  - With the placeholders the row budget refuses first: (500,000 − 100,000) ÷ 2,000 + 1 = 201 calls.
- **Can a crash or retry loop leak budget or writes?**
  - **Isolate killed after the claim:** the reserve is charged (S-3). Rows read **above** the reserve are never charged, because no
    reconcile runs. This is bounded per call by the SQL caps, and MEASURE closes it by setting reserve = 2 × the measured worst call (M-4).
  - **Client disconnect:** `waitUntil` keeps compute + reconcile + put running. No leak.
  - **Retry storm:**
    - hits: 0 writes, 0 meter rows;
    - busy/exhausted refusals: 0 writes and ≈ 2 meter rows read (the refused upsert plus the classify read). Exposure also does
      the alias seek (≈ 1 row, now before the claim, F1);
    - admitted calls count against `n`.

    No write leak. The only unmetered reads are the pre-cache look-ups. Those are the etf_master row and the served-month look-up:
    ≈ 5 persistent rows per symbol per request on the fixture (BND Changes: 1 + 4), ≤ 3 symbols. They predate HARDEN (`126d9e6`),
    and the Workers Free 100k requests/day account limit bounds them.
  - **Day rollover:** a claim reconciles into the day key it claimed. Expired claims are charged within their own day.
  - **Repeated reconcile of one claim** (probe 2b) adds the excess again. That is an over-charge only, and nothing calls reconcile twice.
- **Latent: the INSERT path skips admission (finding B).** The day's first claim is admitted by
  `VALUES (?1, json_object('c', 0, 'n', 1, …))` (`:681`) without checking `?6`/`?7`.
  - Probe 8: a 600k reserve on a 500k budget → the first call of the day is admitted; the second is refused.
  - This is harmless at 100k. It matters only if M-4 sets the reserve above the budget.
- **Exposure meter (finding C).** It has no call cap or minimum charge: S-1 named the diff meter only. Its writes are bounded only by
  budget ÷ cheapest call (2.5M Mon–Sat; unmeasured). Exposure is off and has its own day.

## 5. Kit (item 6)
- **Regenerated from `d7cf151`.** I copied `src/` and `tests/` to scratch, deleted the generated files, and ran `build-kit.mjs`.
  `diff -r` against the committed kit: **byte-identical** (50 rendered files).
- **Statements equal the shipped SQL.** `statements/changes.sql` and `overlap.sql` equal `CHANGES_SQL` / `OVERLAP_SQL` exported
  independently through `load-proxy`, apart from the leading/trailing newline. The compare-pair statement ends with the same text.
  `measure-kit.test.mjs` passes.
- **G2 ✓:** `C4-*` are `unresolved` and have no rendered file; AVEM/BNDX months are `<served month (step R)>`; `hint_month` is kept.
- **G4 ✓:** `ladder.json` `"day_cap_rows": 1000000` with its `day_cap_rule`.
- **G5 ✓:** `exposure-sizing` is gone.
  - E0: `SELECT COUNT(*) AS n, COUNT(DISTINCT cusip) AS cusips FROM fund_holdings_monthly WHERE security_ticker = ?1`, plan
    `SEARCH … idx_holdings_security (security_ticker=?)`. The name form uses `idx_holdings_security_name (<expr>=?)`.
  - E1′ differs from `exposure-stock.sql` in one line: `AND s.series_id = ?6`. Its `lm` plan is `SEARCH s USING INDEX idx_snapshot_series (series_id=?)`.
  - Both are cheap index-seek forms. Note: E0 is not row-capped, so it reads every matching row of every month (its ≤ 20k budget is an estimate).
- **R0 ✓:** `statements/r0-pick.sql` / `rendered/R0.sql`, budget 1,600; plan `SCAN fund_snapshot_monthly` (a header-table scan, as intended).
- **G1 is not closed in the file itself.** `C2-*` still names IVV, with unresolved months. The fix is procedural: R0's ≈ 250 pick
  replaces it (§6, step R).

## 6. MEASURE step list — Thu 17 Dec, from 07:10Z (C1→C3 only; C4/C5 Mon 21; Exposure its own day)
All D1 access is read-only `wrangler d1 execute meridian-etf --remote --json --file <rendered>`, one statement per call.
Record `meta.rows_read`, `rows_written` and `duration` for each call, plus the running total.
**Day cap 1,000,000 measured rows.** Before every step, run it only if **spent + step budget ≤ 1,000,000** and the Ops `d1-today`
reading (0 D1) shows the account below 2.5M rows read. Never re-run a step. Stop on any error.

| # | Step | Budget (rows) | Stop / go rule |
|---|---|---|---|
| T0 | Pre-flight, 0 D1: no lock; HEAD = origin = `d7cf151`; `measure-kit.test.mjs` green; the four switches `false` | 0 | Any mismatch → stop |
| M0 | `EXPLAIN QUERY PLAN` (the `.explain.sql` files) for C1-changes, C1-changes-h1, C1-changes-h2, C1-overlap, C1-compare-fund, C1-compare-pair, C3 ×4 | 0 (record rows_read anyway) | **M-S1 as refined here.** Stop if any of: `SCAN fund_holdings_monthly`; any `CORRELATED`; a join between two CTEs that is not `SEARCH … (AUTOMATIC …) INDEX` / `BLOOM`; **an inner-loop `SCAN` other than the gate scans** `fits → SCAN x` (Changes ×2), `fits → SCAN sh`, `fits → SCAN ca` (Overlap), `fits → SCAN h` (Compare fund ×3), `fits → SCAN pr` (Compare pair). Any D1 plan that differs in shape from the local plan → stop and report |
| R0 | `rendered/R0.sql` | 1,600 | Pick a ≈ 250-row fund (for C2) and a ≈ 5k fund (for Mon 21 C4) |
| R | `R-XLE`, `R-EEM`, and the served-month look-up for the R0 ≈ 250 pick | ≤ 50 each (≤ 150) | M-2: stop if rows_read > 4 × that series' header count. If XLE's served months ≠ 2026-06/2026-03 or EEM's ≠ 2026-02/2025-11, re-render those rungs |
| R′ | Render the C2 rungs (changes, overlap = pick vs its previous month, compare-fund, compare-pair) **with the kit's renderer in a scratch copy outside the repo**; record each file's sha256 | 0 | Statement text must equal `statements/*.sql` with literals only |
| H | `C1-changes`, then `C1-changes-h1-inlined`, then `C1-changes-h2-notin` (XLE 25/26, a + b = 51) | ≤ 3,000 each | H variants at C1 only, never larger. Stop the Changes ladder if `C1-changes` ≥ ½(a + b)² ≈ 1,300 |
| C1 | `C1-overlap`, `C1-compare-fund`, `C1-compare-pair` | ≤ 3,000 each | Record the ratio rows_read ÷ (a + b) per statement, and temp vs persistent (M-3) |
| C2 | The R0 ≈ 250 pick, in order: changes, overlap, compare-fund, compare-pair (a + b ≈ 500, ≈ 10× C1, which closes G1) | ≤ 30,000 each | **Projection first:** C1 ratio of that statement × this rung's (a + b). Run only if the projection ≤ 30,000. Stop if the ratio rises > 1.5× from C1, or rows_read > 2 × budget |
| C3 | EEM 2026-02 vs 2025-11 (1,231/1,244), same order | ≤ 150,000 each | The same rules, with the C2 ratio |
| End | Report, then stop. **No C4, C5 or E step on Thu.** | — | — |

- **Planned maximum (all steps run, all at budget):** 1,600 + 150 + 9,000 + 9,000 + 120,000 + 600,000 = **739,750 ≤ 1,000,000**.
- **Expected (local ratio ≈ 1.0 persistent):** ≈ 10k, if D1 bills only persistent rows. Temp billing would show as rows_read ≫ a + b.
  The local Changes temp ratio on BND is ≈ 16×, which still projects C3 EEM below 150k. Unmeasured on D1.
- **Later days:**
  - **Mon 21:** C4 (the R0 ≈ 5k pick; budget 1.5 × C3 ratio × rows in) and C5 last (BND, BND/AGG). C5 runs only if the ratio held on two steps in a row.
  - **Exposure day:** E0 → E1′ → E1, then E2/E3, per BUILD.REVIEW §6.

## 7. Process (item 7) ✓
- `d7cf151` = 65 paths (16 A, 36 M, 11 D, 2 renames). **All are inside the HARDEN Status `allowed_write_paths`.**
  **0 paths** match `.env`, `gleif`, `docs/`, `_Status.json`, `STATUS_BOARD`, `factory/`, `LANE_OPENER`, `CLAUDE.md`, `Decisions_Log`,
  `wrangler`, `holdings-pipeline`, `ma-etf.js`, `holdings-proxy.test`, `holdings-uit-routes`.
- Pinned records in the commit match:
  - BUILD.REVIEW Control `92f73805…`, Report `0e5764ee…`, Task `c0f3d048…`;
  - HARDEN Control `b3e1d49d…`, Task `bdb5b28f…`.
- One parent (`126d9e6`), and origin = HEAD, so no amend or force. `App/` working tree clean.
- "Staged by name" cannot be proven from the commit object. The committed set is exactly the allowed set, so it made no difference.

## 8. Findings and verdict
**Findings** (none blocks MEASURE):

| # | Severity | Finding |
|---|---|---|
| A | Minor | **Compare-pair builds `pr` when a month is too large.** Changes and Overlap skip `pairs` (scan stats `loops=0`); Compare-pair does not (`SCAN x loops=1 rows=20001`, `SEARCH y … rows=40001` on a 20,001-row month). The cost is bounded and linear: ≤ a + b + (DIFF_MAX_PAIRS + 1) temp rows. The answer is correct (n2 = 0). But the build report's "a too-large month never builds the pairs" is untrue for this statement, and the test proves laziness only by time, for Changes only. |
| B | Minor, latent | The day's first claim (INSERT path, `:681`) skips the `?6`/`?7` checks. A reserve above the budget would admit one call a day against S-2 (probe 8). Harmless at 100k. |
| C | Minor (exposure only) | The exposure meter has no call cap or minimum charge. Its writes are bounded only by budget ÷ cheapest call (unmeasured). |
| D | Minor (harness) | A subquery in `GROUP BY` is not flagged by the lint. No shipped statement has one; all 56 pass. |
| E | Note | Applied as worded, BUILD.REVIEW's M-S1 would stop MEASURE at M0 on the designed `fits`/`agg`/`tcn` gate scans. §6 gives the exact exemption list. |

**Build notes §5 1–7:** all agreed.
- Items 2 (a crash costs one reserve) and 3 (a missing `n` fails closed) are confirmed by probes and code.
- Item 7's figure is that the gate adds \|pairs\| + 1 temp rows per Changes call (BND 556,807 → 583,264, local).

**Verdict: PASS WITH CONDITIONS.** MA-DEC-DIFF.MEASURE may be issued on `d7cf151` for Thu 17 Dec from 07:10Z.

**Conditions MEASURE must carry:**
- **MC-1:** Measure `d7cf151` only. At T0, HEAD = origin = `d7cf151` and the kit test is green. Any SQL change → stop.
- **MC-2:** §6 exactly:
  - day cap 1.0M and the `d1-today` gate;
  - M0 with the refined M-S1 (gate-scan exemption list);
  - R0/R/R′, with C2 = the R0 ≈ 250 pick (not IVV);
  - H variants at C1 only;
  - C1 → C3 with a projection before every step;
  - no C4, C5 or E on Thu 17.
- **MC-3:** Carry M-2 (EXISTS-probe rows at step R) and M-3 (the ratio per statement per rung; temp vs persistent at C1).
  Note that HARDEN's gate adds \|pairs\| + 1 temp rows.
- **MC-4 (M-4, when MEASURE sets the placeholders):** set `DIFF_CLAIM_RESERVE` = 2 × the measured worst call, and
  **never above `DIFF_DAILY_ROWS_BUDGET` ÷ 2** (finding B). If that cannot hold, lower `DIFF_MAX_ROWS` instead. The too_large
  cost of Compare-pair (≈ a + b + DIFF_MAX_PAIRS + 1, finding A) counts in the worst call. Set `DIFF_MAX_PAIRS` and
  `DIFF_MIN_CHARGE` from measured figures, and keep 2 × call cap + 1 well below the 100k write limit.
- **MC-5:** As M-5: no switch flip, no route HTTP, no `docs/`, no deploy, no repo write outside the MEASURE report. Re-rendered
  rungs go in scratch, recorded by sha256.

**Before any switch-on** (a small build plus review after MEASURE, carried to that packet, not blocking MEASURE):
- W-1 (B): make the INSERT path honour the admission bound and call cap, or assert `reserve ≤ budget ÷ 2` at module load.
- W-2 (A): correct the S-4 comment and report wording for Compare-pair. Add a scan-stats laziness test for all three statements,
  or gate `pr` like Changes and Overlap.
- W-3 (C): before **Exposure** switch-on, give the exposure meter the same call cap and minimum charge, or show from the E-day
  figures that its daily writes stay small.
- W-4 (D): add `GROUP BY` subqueries to the lint before the next SQL change.
