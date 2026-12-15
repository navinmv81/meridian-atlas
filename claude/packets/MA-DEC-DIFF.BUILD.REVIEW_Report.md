# MA-DEC-DIFF.BUILD.REVIEW — Report (Control v1, Task v1)

```text
RUN:       r-20261215T161117Z-215a · interactive Claude Code via LANE_OPENER_v4 · Tue 15 Dec 2026, from 16:11Z
ROLE:      Independent reviewer (did not build b89317a / 126d9e6, a4a9087 or 1d58e8f)
BASE:      126d9e672e63f4ad587cd87a34c0a5eaaa764616 = ls-remote origin refs/heads/December-2026
VERDICT:   commit 1 (b89317a) PASS · commit 2 (126d9e6) PASS WITH CONDITIONS (MEASURE may be issued on commit 2;
           no switch is turned on until the switch-on conditions in §8 are met)
```

## 0. Preconditions and what this run did not do
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `126d9e67…4616`.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` ✓. Control v1 `92f73805…a9c` ✓, Task v1 `c0f3d048…951` ✓ (Status file).
  `dispatch.mjs check`: eligible = [MA-DEC-DIFF.BUILD.REVIEW], running = []. `begin` → `BEGIN MA-DEC-DIFF.BUILD.REVIEW run r-20261215T161117Z-215a`.
- C-1 artefacts: BUILD report `30635551c91df33c…` ✓, BUILD Control `07fb34946378…` ✓, DIFF.EST `c0cb4de83cfbe947…` ✓, ROUTE.COST `3c763804be065e2e…` ✓.
- **0 D1 calls, 0 `wrangler`, 0 HTTP to any D1-backed route, no deploy, no Cloudflare API.** One public web page read in the
  app's built-in browser: Cloudflare *D1 Limits* (§2.1). No subagent. No `.env*` or secret read. No code edit in the repo.
- Code runs were done on `git archive` copies of `b89317a`, `126d9e6` and `a4a9087` in the session scratchpad, outside the
  repo. The one exception is `fi-009-worker.test.mjs`. It needs `git show`, so it was run in the repo, read-only. The repo's `App/` is clean.
- **Every figure from a local run is labelled *local, unmeasured on D1*.** Nothing in this report is a D1 cost.

## 1. Commit 1 (`b89317a`) is releasable alone — **verified**
- **All four switches are `false`** at `b89317a` and still at `126d9e6`: `src/index.js:24–27` `const CHANGES_ENABLED = false;` … `const EXPOSURE_ENABLED = false;`.
- **Off returns 503 before any D1 call, cache read or meter touch. I read the code, not only the tests.** Each check is the first
  statement inside its route branch. Examples: `if (!CHANGES_ENABLED) { … return routeUnavailable(…) }` (126d9e6
  `:970`, `:1043`, `:1124`, `:1255`). `routeUnavailable` builds the JSON and returns it, with nothing else in between. The code before
  the route dispatch in `fetch()` is CORS, the OPTIONS reply, URL parsing and `secUa`. It has no D1, cache or `ctx` access. Each route's
  SQL (`CHANGES_SQL`, `OVERLAP_SQL`, `compareSql`, `handleEtfExposure`) has exactly one call site, and it sits behind the switch.
  `kill-switch.test.mjs` adds a dynamic check: Proxy stubs on `env.DB`, `caches.default` and `ctx.waitUntil` throw on any access,
  across 15 calls. 4/4 pass.
- **The live November page shows a sentence** (`origin/November-2026:docs/ma-etf.js`, = live source):
  - Changes: `:1751` `if (!res.ok) throw …`, then the catch shows "Could not load changes data.".
  - Overlap `:2108`, Compare `:2322` and Exposure `:2584` print `data.error`, which is "temporarily unavailable".
  - The off-shape's `error` field is what makes the last three work (see §5.3).
- **The new page shows a sentence**: `etfDiffNotice()` is checked before any rendering on all four views, and the text is escaped.
  I checked that no prefetch existed. The three removed auto-run hooks needed prefill, and the only callers
  (`ma-etf.js:778/787/796/979/988`) pass none, or one ticker, which is below each hook's threshold.
- **Suites at `b89317a`** (local, clean copy): ETF + UIT **187 tests: 169 pass, 18 todo, 0 fail** (matches the build report).
  `ops-a` [REL.GO M-2] fails at commit 1 too, because `App/ma-etf.js` ≠ `docs/ma-etf.js` (expected, §5.4).
- **Caveat to carry:** commit 1 still contains `a4a9087`'s diff SQL behind the switches: quadratic on D1, and Compare is refused with 7500.
  **Never flip a switch on commit-1-only code.**

## 2. Harness
### 2.1 Limit values — confirmed on Cloudflare's page
`https://developers.cloudflare.com/d1/platform/limits/`, "Last updated Nov 30, 2026", read today:
"Maximum SQL statement length 100,000 bytes (100 KB)", "Maximum bound parameters per query 100", "Maximum SELECT terms in
a compound statement … 5". The page also says that individual-query limits "apply to each individual statement contained within a batch".
So the harness values (`d1-limits.mjs` `D1_LIMITS = { compoundTerms: 5, sqlBytes: 100000, boundParams: 100 }`) are right, and
Compare's per-statement split is the right reading of the limit.
**The page lists a limit the harness does not check: "Maximum characters (bytes) in a LIKE or GLOB pattern 50 bytes"** (finding F1, §3.4).

### 2.2 Does the lint catch every shape DIFF.EST names? — **yes, for the named shapes; it has gaps for unnamed ones**
- Named in EST §1/§6, all caught at `a4a9087`:
  - H1 `(SELECT ok FROM fits)` in WHERE;
  - H2 `NOT IN (SELECT …)`;
  - Compare `(SELECT COUNT(*) FROM h<i>)` per row;
  - exposure `IN (SELECT k FROM tc WHERE (SELECT n FROM tcn) <= ?5)` (both the IN and the nested scalar).
- My mutation: I put Overlap's country-list gate back to `(SELECT ok FROM fits)` in a copy of `126d9e6`. The harness then reports 2 failures.
- **Gaps** I probed directly against `lint()` (local):

| Construct | Caught? |
|---|---|
| `x.cusip NOT IN k` (IN with a **table or CTE name**, valid SQLite) | **no** |
| scalar subquery in the **SELECT list / ORDER BY / HAVING** of a multi-row SELECT | **no** |
| `MAX(w) OVER ()` CTE counted as "one-row" (window aggregate treated as aggregate) → its read is exempted | **wrongly exempt** |
| `CASE … (SELECT …)` in WHERE, `IN (SELECT)` in JOIN ON, row-value `IN (SELECT)` | yes |

  Mutations of `126d9e6`: the exposure z-branch rewritten as `z.cusip IN tc` → **harness passes (58/58)**. A multi-row SELECT-list
  `(SELECT COUNT(*) FROM prv)` added to Changes' `n` list → **passes (58/58)**.
- **The current statements do not use any of the gap shapes.** I listed every `(SELECT …)` in Changes, Overlap, both Compare
  statements and both exposure statements, with its clause. Each one is one of these:
  - a CTE body;
  - a FROM-clause subquery;
  - a scalar in a **FROM-less** one-row SELECT (`fits`, the `'z'` rows, Compare-pair `n1`, exposure-country `'a'`);
  - an `EXISTS` probe.

  So this is a guard gap for future edits, not a defect in the shipped SQL (condition S-6).

### 2.3 The two exemptions
- **`EXISTS` probes (`COMPLETE_MONTHS_SQL`, exposure `lm`): not the H1 risk class. Keep them exempt, but measure them (step R).**
  - H1's cost comes from an **uncorrelated** subquery whose body is O(n), re-run per outer row, so the total is O(n²).
  - The EXISTS here is a **correlated equality probe** with O(1) cost per row: it stops at the first match on
    `(snapshot_status, series_id, report_month)`. Its outer row count is bounded: ≤ the series' headers for
    `COMPLETE_MONTHS`, and ≈ 744–806 headers for `lm` (ROUTE.COST L2).
  - Evidence: the D1 live plan for `lm` is "SCAN s COVERING idx_snapshot_series · SEARCH f EXISTS COVERING status idx"
    (HLD.COST.BUILD §79). The local plan is the same (`SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month`).
  - Its known D1 weakness is F1 of HLD.COST.REVIEW: with no `sqlite_stat1`, D1 may pick the non-covering `idx_holdings_series_month`.
    That walks a month's rows until the first `'complete'` row, which is 1 row under the new writer. In the readers-first window,
    under the old writer, it can walk all rows of an in-progress month, bounded by the ≤ 20 funds a run touches.
  - **Not measured on D1 anywhere in the committed record** (I searched every report). Step R of MEASURE gives that figure cheaply (§6).
- **Meter upsert `DO UPDATE … WHERE (SELECT … json_each(value))`: exempt is correct.** It is evaluated on the one conflicting
  PK row, over a JSON object of live claims. With `DIFF_CLAIM_RESERVE` = budget that object holds ≤ 1 live claim; exposure's holds ≤ 4.

### 2.4 Mutation result against `a4a9087` — reproduced exactly
I ran `PROXY_SRC` / `ETF_SRC` = `a4a9087` files against the `126d9e6` suites (local):

| Suite | Result |
|---|---|
| d1-limits | 36 pass / **19 fail** |
| kill-switch | 1 / **3** |
| etf-diff-cache-meter | 0 / **12** |
| etf-changes | 5 / **2** |
| etf-exposure | 23 / **2** |
| etf-diff-ui | 0 / **5** |

All equality tests pass on both. These are the build report's figures.

## 3. Commit 2 SQL (`126d9e6`)
### 3.1 Gates — every gate is materialised and joined ✓
- `diffFits` builds `fits AS MATERIALIZED (SELECT (SELECT COUNT(*) FROM cur) <= ?5 AND … AS ok)`, a FROM-less one-row CTE.
- Every list reads it only as `FROM fits CROSS JOIN … WHERE fits.ok`:
  - Changes n/x/w;
  - Overlap s/c;
  - Compare t/c/k and pair.
- No `(SELECT ok FROM fits)` remains.
- Local plans show `MATERIALIZE fits` / `SCAN CONSTANT ROW` / `SCAN fits` as the outer loop.
- Local finding (unmeasured on D1): SQLite materialises `pairs`/`wc` lazily, **after** the gate.
  - BND Changes, fits: 141 ms. The same statement too-large (cap 17,000): 7 ms. Overlap: 93 ms vs 7 ms.
  - So a `too_large` answer costs about the two month reads (≤ 2 × (cap + 1) rows), not the full comparison.

### 3.2 Anti-joins and NULL semantics ✓
- `a4a9087` (`:64–66`) used `(x.cusip IS NULL OR x.cusip NOT IN (SELECT cusip FROM y WHERE cusip IS NOT NULL)) AND (x.security_name IS NULL OR
  x.security_name NOT IN (SELECT security_name FROM y WHERE cusip IS NULL AND security_name IS NOT NULL))`.
- `126d9e6` (`:92–97`) builds the key sets `y_c` = DISTINCT non-NULL CUSIPs and `y_n` = DISTINCT non-NULL names of NULL-CUSIP rows,
  then uses `LEFT JOIN … WHERE y_c.k IS NULL AND y_n.k IS NULL`.
- The two forms agree case by case:
  - a NULL `x.cusip` matches nothing, so the row is kept (old: `IS NULL OR`);
  - a NULL `x.security_name` matches nothing, so it is kept;
  - an empty key set keeps the row;
  - neither key set contains NULL, so the `NOT IN`-with-NULL trap cannot occur;
  - DISTINCT stops the anti-join from multiplying rows.
- The `'000000000'` CUSIP is still an ordinary key in the anti-join, as in `1d58e8f`'s `NOT EXISTS y.cusip = x.cusip OR (y.cusip IS NULL AND …)`.
- The fixture covers each of these cases (fixture header: duplicate CUSIPs, `'000000000'`, NULL and `''` CUSIPs, repeated and NULL
  names, the same name under a NULL and a real CUSIP).

### 3.3 Compare ✓
- `compareSql` returns one fund statement (4 terms, `?1–?4`) per fund and one pair statement per pair.
  The pair statement has 1 outer term; its `pr` CTE has its own 2-term compound, which is separate. It uses `?1–?6`.
- The route sends all of them in **one** `env.DB.batch(…)` (`:1190`).
- The 3-fund cap (`.slice(0, 3)`) is kept.
- Harness, run independently: every statement ≤ 5 terms, ≤ 1,475 bytes, ≤ 6 parameters, and it compiles under `.limit compound_select 5`.
- Fund statements for `i = 0` and `i = 1` differ only in the literal fund index.

### 3.4 Exposure rewrite ✓ — and one pre-existing defect in the same statement (F1)
- `tcn AS MATERIALIZED (SELECT COUNT(*) …)` (`:448`) is one row and read as `FROM tcn CROSS JOIN tc CROSS JOIN … z WHERE tcn.n <= ?5`.
- `cand`'s three branches change from `IN (SELECT k FROM tk/tn/tc)` to joins on the **DISTINCT**, non-NULL key CTEs. Each `z` row
  therefore matches exactly one key, and `UNION` removes duplicates as before, so the semantics are unchanged.
- The `tr` fix `cand CROSS JOIN fund_holdings_monthly t ON t.id = cand.id` (`:455`) is sound. In SQLite, CROSS JOIN fixes the
  loop order whatever the statistics are, which matters because D1 has no `sqlite_stat1`. The local plan is `SCAN cand · SEARCH t USING INTEGER
  PRIMARY KEY`.
- `daae367` golden set: 22 queries, byte-identical. `EXPOSURE_CACHE_GEN` x3 → x4 is correct.
- **F1 (Major for exposure switch-on, pre-existing since EXPOSURE x1, PLAUSIBLE: runtime limit not yet seen on D1).**
  - `EXPOSURE_STOCK_RE` allows **1–64** characters of `\p{L}` (`:410`), and the route binds `%${searchTerm}%` (`:542`).
    `searchTerm` may also be an alias's `canonical_name`.
  - D1 publishes a **50-byte** LIKE pattern limit. A term of ≥ 49 ASCII bytes, or fewer multi-byte letters, therefore makes the
    statement fail.
  - Local proof, sqlite3 3.51 with `.limit like_pattern_length 50`: a 50-byte pattern runs; a 51-byte pattern gives
    "Runtime error … LIKE or GLOB pattern too complex".
  - On a statement error, exposure keeps its **750,000-row reserve** (compute throws → `exposureReconcile(…, EXPOSURE_CLAIM_RESERVE)`)
    and returns 500, which is not cached.
  - **Three long searches would spend Mon–Sat's 2.5M exposure budget for the day; two would spend Sunday's 1.0M.** The rows
    actually read would be ≈ 0.
  - Fix (small, its own build): cap the term **and** the alias's `canonical_name` at ≤ 48 UTF-8 bytes before binding (refuse with
    400 or fall back), and add a LIKE-pattern check to the harness.

### 3.5 Equality — re-run ✓ (local)
- `126d9e6` ETF + UIT: **208/208 pass, 0 todo**. This includes "old vs new: byte-identical JSON for every route call on the fixture
  (1d58e8f is the reference)", the tie test, and "every golden query returns the daae367 body byte for byte".
- The reference file `tests/fixtures/etf-changes/index-1d58e8f.js` has sha256 `a0c1bc42…adea`, which equals `git show 1d58e8f:App/ETF Refresh/src/index.js`.
- The fixture data is unchanged since `a4a9087`. Only its D1 adapter gained batch numbering.
- Other suites (Ops, Corporate Atlas, factory): 263 pass, 26 skipped, 2 fail in the clean copy:
  - `ops-a` M-2 is expected (§5.4);
  - `fi-009-worker` fails there only because the copy has no `.git`. It passes 1/1 in the repo.

### 3.6 Remaining constructs that could become super-linear on D1 (the Control's bold question)
Local plans: every inner loop is a `SEARCH`:
- on a real index;
- on an `AUTOMATIC (PARTIAL) COVERING INDEX`: anti-joins, `pairs` y-side, Overlap's `nb`/`na` and `cb`;
- or via a `BLOOM FILTER`.

None is a `SCAN` of a CTE or table as an inner loop, and nothing is `CORRELATED` except the exempt EXISTS. Three residual risks remain:
1. **The plan depends on automatic indexes (H3).** Every join between two materialised CTEs is linear only while D1 builds an
   automatic index. If D1 ever plans `SCAN <cte>` as an inner loop, the cost becomes O(a·b), the same class as the measured failure.
   CHANGES.REVIEW §4 saw automatic indexes on D1, but plan text did not predict the EEM bill either. → MEASURE stop rule M-S1.
2. **`pairs` fan-out on duplicate keys (data-dependent, present since `1d58e8f`).** |pairs| = Σ over keys of count_x × count_y. This
   covers duplicate CUSIPs within a month (a known real-data hazard: HLD.COST.CR.REVIEW resume duplicates) and NULL / `'000000000'` /
   `''` CUSIP rows that join by **name** to every same-name row of the other month. Fixture (local): BND a = 18,396, pairs 26,456,
   largest name group 53. Real funds with hundreds of same-name NULL-CUSIP rows (derivatives, forwards, cash lines) would grow
   quadratically in that group. **`DIFF_MAX_ROWS` does not bound it, and no ladder rung can prove its absence for other funds.**
   → switch-on condition S-4.
3. **Temp B-trees** (DISTINCT keys, window sorts, Overlap's automatic index on each month for the country sums) are linear in
   rows, but D1 bills them (ROUTE.COST L1/L3). They set the ratio constant, not the curve.

## 4. Cache and meter
- **The key carries the resolved months** ✓. They are resolved before `diffServe`:
  - Changes `['changes', sym, current, previous, fc|plain]`;
  - Overlap `['overlap', A, B, monthA, monthB, fc|plain]`;
  - Compare `[…, symbols, served~header | 'nf' per symbol, fc|plain]`.

  A new served month gives a new key.
- **Accepted staleness ≤ 24 h** (TTL): `etf_master` name and coverage; a same-month re-fetch (same key); the `meta` freshness label.
- **Nothing wrong is cached** ✓. These return before `diffServe`, never cached: 400, 404, `insufficient_data`, Compare with no served month.
  `diffRefuse` responses (busy / exhausted / meter error) are `no-store` and never `put`. A compute throw → 500, not cached.
  `too_large` → `cacheable: false`. The kill-switch 503 never reaches the cache.
- **Fail closed** ✓:
  - a claim error or classify error → 503 before compute;
  - malformed meter JSON → the claim's guards refuse → classify throws → 503;
  - reconcile failure → this isolate refuses misses until 00:00 UTC (`:299`);
  - hits are still served throughout.
- **Concurrency** ✓. The claim is one atomic upsert on D1, which runs statements one at a time per database. It is admitted while
  `committed + live claims < budget`, and with reserve = budget, at most **one** uncached Changes, Overlap or Compare call is in flight
  account-wide. The concurrency tests (N = 2, 5, 12) pass (local).
- **Hole: unreconciled claims are never charged (inherited from exposure, PLAUSIBLE).** `EXPOSURE_LIVE_CLAIMS` (`:614`) prunes
  expired claims **without committing them**. If an invocation ends before `exposureReconcile` runs, its D1 rows are never
  charged, and the routes stay `busy` for 120 s. Two ways this can happen:
  - the Worker is killed for CPU;
  - the client disconnects, and the runtime cancels the request (not verified desk-only).

  A repeated call-and-abort would read without being metered. Fix (shared with exposure): run compute + reconcile under
  `ctx.waitUntil`, and charge an expired claim's reserve rather than dropping it. → S-3.
- **`DIFF_CLAIM_RESERVE = 500,000` (= budget) as a placeholder:**
  - *Safe for reads within its scope:* one call in flight, and the budget can be overrun by at most that one call.
  - **It does not bound a call's cost.** Admission tests `committed + live < budget`, not `+ reserve`. Only the SQL and `DIFF_MAX_ROWS` bound a call.
  - *Availability cost:* all three routes queue behind one call (`busy`). Any compute error, or a missing `meta.rows_read`, charges
    500k, so all three routes are `exhausted` until 00:00 UTC (`:292`, `:244`). That fails safe but is harsh.
  - *Exposure is separate:* one diff call and up to four exposure calls can be in flight together (Mon–Sat: 3 × 750k < 2.5M admits
    a fourth). Neither meter sees the other or the account total. Feature ceiling per day ≈ **0.5M + 2.5M (Mon–Sat) / 1.0M (Sun) +
    the in-flight overruns**. That shares 5M with the site and the holdings runs.
  - *After MEASURE:* set the reserve to 2 × the measured worst call at the chosen cap, and admit only if
    `committed + live + reserve ≤ budget`. This needs no SQL change: bind `budget − reserve` as `?6` in `diffServe`. → S-2.
- **Meter writes against 100k/day:**
  - `holdings_pipeline_state` is a rowid table with a TEXT PK. The day's first INSERT ≈ 2 rows written; each later claim or
    reconcile UPDATE ≈ 1 (non-indexed column). That is ≈ **2 per uncached call**; a refusal writes 0 (unmeasured on D1).
  - Uncached calls a day are bounded only by `budget ÷ cheapest call`: ≈ 1,700–5,000 calls if a small-fund call costs 100–300 rows
    → **≈ 3k–10k writes/day**. Distinct keys are plentiful (fund pairs × months × fc, and each colo misses on its own).
  - These writes are **not counted in `writes_today_`**, so the holdings write guard (80k/55k) cannot see them, and Sundays already
    carry ≈ 80.5k (DIFF.EST §2(b)).
  - Fix: a minimum charge per call (for example `max(rows, 2,000)`, so ≤ 250 calls/day, ≈ 500 writes) or a daily call cap. → S-1.

## 5. Build notes §7 — recommendations
1. **Cache `too_large`: yes.**
   - It is deterministic for the key, given the cap.
   - It still costs ≈ 2 × (cap + 1) rows per miss (local behaviour, §3.1), ≈ 40k at today's cap.
   - It is charged to the meter.
   - Put `DIFF_MAX_ROWS` in the key (or bump `DIFF_CACHE_GEN` whenever the cap changes) so that a lowered cap does not serve old answers. One line; fold it into the S-build.
2. **Compare: keep one statement per fund plus one per pair for now.**
   - Packing a pair into a fund statement (4 + 1 = 5 terms) saves ⅓ of month reads for 3 funds and ¼ for 2. The pair's temp work is unchanged.
   - The split lets MEASURE price the fund and pair statements separately.
   - Revisit in January only if Compare's measured reads dominate the budget.
3. **Off-shape `error` field: keep it.** The live November page's Overlap, Compare and Exposure views render `data.error` and would
   otherwise go on to render empty data (§1). The field is additive, and the new page checks `unavailable` first.
4. **`ops-a` docs-mirror failure:** expected at both commits (`App/ma-etf.js` changed, `docs/` forbidden here). The release packet
   clears it with `node generate-docs.mjs` plus the stamp bump. Its acceptance check is `ops-a` green after regeneration. MEASURE must not touch `docs/`.

## 6. Measurement kit — checked; proposed C-17 procedure for MEASURE
**Checks (local):**
- `statements/{changes, overlap, compare-fund, compare-pair, exposure-stock, resolve-months}.sql` are **identical** to the shipped
  strings, rebuilt independently through `load-proxy`.
- All **23** rendered rungs equal their statement with the ladder's parameters substituted. Every `.explain.sql` is `EXPLAIN QUERY PLAN` + the same text.
- 5 rungs (C2-changes/overlap/compare-fund/compare-pair, C4-changes) have no file until step R.
- **H1 variant** differs from `changes.sql` only in the gate: plain `fits`, with `(SELECT ok FROM fits)` in the n/x/w WHERE. **H2 variant**
  differs only in the n/x lists: `NOT IN (SELECT … FROM prv/cur)`, as in `a4a9087`. Both are clean isolations.

**Gaps:**
- **G1:** C1 (25 rows) → C2 IVV (≈ 507) is ≈ 20×, which breaks the 10× rule.
- **G2:** AVEM 2026-05 and BNDX 2026-07 may be stranded months, yet C4-overlap and C4-compare are **rendered** with them. They must be re-rendered after step R.
- **G3:** the rendered literals are not bound parameters. SQLite can plan literals differently (HLD.COST.REVIEW note N1, literal propagation
  into EXISTS), so a rung's D1 plan may differ from the route's.
- **G4:** the kit budgets sum to ≈ 3.1M before the C5 rungs, above DIFF.EST's "≤ 1.0M over all three routes". A day cap is needed.
- **G5:** `exposure-sizing` scans the same hit set as a full call (≈ 0.24–0.72M, unmeasured), so it is not a cheap first rung.

**Proposed C-17 steps (MEASURE runs nothing outside these; all read-only `wrangler d1 execute meridian-etf --remote --json`, one statement per call):**

| Step | What | Budget (rows) | Stop / go |
|---|---|---|---|
| Gate | Non-cron weekday after 07:10Z, outside freezes; `d1-today` (0 D1) < 2.5M; **packet day cap 1.0M measured rows** | — | Before each step: run it only if `spent + budget ≤ 1.0M` |
| M0 | All `.explain.sql` for C1, C3, C5 and E* | 0 | **M-S1:** stop if any inner loop is `SCAN <cte/table>` (not `SEARCH … INDEX` / `AUTOMATIC` / `BLOOM`), any `CORRELATED` subquery appears outside the EXISTS probes, or `SCAN fund_holdings_monthly` appears |
| R0 | `SELECT series_id, report_month, holdings_count FROM fund_snapshot_monthly WHERE holdings_count BETWEEN 150 AND 350 OR holdings_count BETWEEN 3500 AND 6000 ORDER BY holdings_count LIMIT 40`: pick the ≈ 250 and ≈ 5k funds | ≤ 1,600 (L2/L3: 744/1,488) | Fixes G1 and G2 |
| R | `R-<fund>.sql` (`COMPLETE_MONTHS_SQL`) for XLE, the R0 pick(s), EEM, AVEM/BNDX or the R0 5k pick, AGG, BND; re-render the C2/C4 rungs | ≤ 50 each | Also the **EXISTS-probe measurement** (§2.3): stop if rows_read > 4 × that series' header count |
| H | `C1-changes`, `C1-changes-h1-inlined`, `C1-changes-h2-notin` (XLE) | ≤ 3,000 each | **H variants only at C1, never larger.** Stop the whole Changes ladder if `C1-changes` ≥ ½ (a+b)² (the fix did not take) |
| L1 | C1 → C2 → C3 for changes, overlap, compare-fund, compare-pair (in that order) | C1 3k · C2 30k · C3 150k | **Before each step**, project = previous ratio (rows_read ÷ rows in) × this step's rows in. Run only if projection ≤ budget. Stop on: any error; a ratio rising > 1.5× step to step; a step > 2× its budget. Never re-run a step |
| L2 (2nd day) | C4 for the four statements | **1.5 × (C3 ratio × rows in)**, not the flat 600k | Same rules |
| L3 | C5 (BND, BND/AGG) | 1.5 × projection | Only after the ratio held on two steps in a row, and if the projection ≤ the per-call cap chosen for `DIFF_MAX_ROWS` |
| E0 (own day) | Cheap \|tc\| sizing by index seeks: `SELECT COUNT(*), COUNT(DISTINCT cusip) FROM fund_holdings_monthly WHERE security_ticker = 'NVDA'` (`idx_holdings_security`) and `… WHERE UPPER(TRIM(security_name)) = 'APPLE INC'` (expression index) | ≤ 20k each | Replaces `exposure-sizing.sql` as the first rung (fixes G5). It gives a lower bound of \|tc\| |
| E1′ | Shipped exposure statement with `lm` limited to **one** series (`AND s.series_id = '<IVV>'`), term `NVDA` | ≤ 20k | Isolates `tcn`/`cand`/`tr` (the H1 shape in exposure) at low cost |
| E1 | Full `E1-exposure` (NVDA), once | ≤ 750k; only if `d1-today` < 2.0M | Settles temp-row billing for the hit scan (EXPOSURE.REVIEW). E2/E3 only if E1 ≤ 1.2 × its scan share. Stop if rows_read ÷ \|tc\| grows |

- MEASURE never flips a switch and never calls a route over HTTP.
- After a switch-on (release packet), confirm one rung through production. Use the `x-diff-budget` response header: its delta across one
  uncached call is that call's bound-parameter `rows_read`. This closes G3.

## 7. Process — both commits hold only allowed files ✓
- `b89317a`: 28 files (22 A / 6 M). `126d9e6`: 75 files (69 A / 6 M).
  **0 files outside the BUILD Status `allowed_write_paths`.**
- **0** paths match `.env`, `gleif`, `docs/`, `_Status.json`, `STATUS_BOARD`, `factory/`, `LANE_OPENER`, `CLAUDE.md`,
  `Decisions_Log`, `wrangler`, `holdings-pipeline`.
- All **15 pinned records** in `b89317a` match the Task's sha256 table.
- The disclosed directory staging (kit `statements/`, `rendered/`):
  - The commit holds exactly the 9 + 54 = 63 generated files.
  - `measure-kit.test.mjs` "nothing else is in statements/ or rendered/" passes.
  - The working tree under `App/` is clean.
- "Staged by name" cannot be proven from commit objects. The outcome (the committed file set) is correct, so it had no effect.
- No amend or force: `a4a9087..126d9e6` is the two commits, in order, and origin = HEAD.

## 8. Verdict
- **Commit 1 `b89317a`: PASS.** Releasable alone with all four routes off. Condition R-1: never turn a switch on over commit-1-only code.
- **Commit 2 `126d9e6`: PASS WITH CONDITIONS.**
  - MEASURE may be issued on it now.
  - The release may carry it with all four switches **off**. It is at least as safe as commit 1, and the SQL behind the switches is the D1-safe form.
  - A switch turns on only after its route passes MEASURE **and** S-1…S-5.
  - Exposure stays off until F1 is fixed and E0–E1 pass.

**Conditions MEASURE must carry:**
- M-1: The §6 procedure: day cap 1.0M, the `d1-today` gate, M0 plan stop rule M-S1, steps R0/R, H variants only at C1, projection before each step, budgets re-derived after C3, C5 last, exposure on its own day starting with E0/E1′.
- M-2: Record `rows_read` for the step-R EXISTS probes. That settles the §2.3 exemption with data.
- M-3: Report per statement the ratio rows_read ÷ (a + b) at each rung, and the temp ÷ persistent split at C1 (this settles temp billing).
- M-4: Set `DIFF_MAX_ROWS` and `DIFF_CLAIM_RESERVE` from measured figures only. Re-render the kit if the cap changes.
- M-5: No switch flip, no route HTTP, no `docs/` and no deploy in MEASURE.

**Before any switch-on (a small build plus review after MEASURE, its own packet):**
- S-1: A minimum charge per call or a daily call cap on the diff meter. This bounds meter writes, which `writes_today_` does not count (§4).
- S-2: Reserve = 2 × measured worst call; admit only if `committed + live + reserve ≤ budget`.
- S-3: Run compute + reconcile under `ctx.waitUntil`, and charge expired claims' reserve. Shared with exposure.
- S-4: A `pairs` size guard (`LIMIT cap + 1` on `pairs`, with its count folded into `fits`, so answers are unchanged under the cap), or Founder acceptance of the fan-out as a residual risk (§3.6.2).
- S-5: Cache `too_large`, with the cap in the key (§5.1).
- S-6 (harness, before the next SQL change): add to the lint `IN <table>`, multi-row SELECT-list / ORDER BY / HAVING subqueries, and window aggregates in the one-row test; add the 50-byte LIKE/GLOB check.
- F1 (exposure only): cap the stock term and the alias `canonical_name` at ≤ 48 UTF-8 bytes.
