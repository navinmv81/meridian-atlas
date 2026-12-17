# MA-DEC-D1TOOL.DAY2 — Report (Control v1, Task v1)

```text
RUN:       r-20261217T192415Z-a152 · interactive Claude Code via LANE_OPENER_v4 (sha256 fc17f98b…b707) · Thu 17 Dec 2026, from 19:24Z
ROLE:      Engineering Lead (tooling)
BASE:      1f5e51843d452adc94b14b9e4be0b0b7854065c2 (= HEAD = ls-remote origin refs/heads/December-2026 before the commit)
COMMIT:    afa1cd17b3a83170303e8773a7cfa62053068bc3 (one commit on 1f5e518), pushed; ls-remote origin refs/heads/December-2026 = afa1cd17…8bc3
OUTCOME:   Built. N-1…N-5 and after_stop done, each with tests; plans/day2.json runnable; suites green except the known
           ops-a docs-mirror failure. 0 D1, 0 HTTP, 0 deploy. One local offline `npx --no -- wrangler --version` (→ 4.96.0).
```

## 0. Preconditions and rules kept
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `1f5e5184…65c2`.
- Control v1 `0ab747a0…90c3` ✓ and Task v1 `3f2c3c04…f099` ✓ (= Status file). `dispatch.mjs check`: eligible = [MA-DEC-D1TOOL.DAY2], running = []. `begin` → `BEGIN MA-DEC-D1TOOL.DAY2 run r-20261217T192415Z-a152`.
- All 8 pins matched before the commit and were committed unedited (FIX.REVIEW Control/Report/Task, FIX Report, MEASURE Control v4/Report/Report_v3stop/Task v4).
- `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js` → **0 bytes**.
- 25 files committed, staged by name, all inside the allowed paths: 9 under `tools/d1-measure/`, 5 under `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, the DAY2 Control and Task, and the 8 pins.
- Not committed: this report (it carries the commit sha), `CLAUDE.md`, the Decisions Log, Status files, the board, the Tower, `claude/factory/*`.
- No D1, no wrangler except one local `--version`, no HTTP, no deploy. No subagents. No amend, reset, rebase, pull or force.
- **The local version read.** `npm_config_offline=true npx --no -- wrangler --version`, run in `App/ETF Refresh`, printed `4.96.0`. `npm --version` printed `11.11.0`.

## 1. N-1…N-5 (FIX.REVIEW §5), each as worded there
Line numbers refer to `afa1cd1`.

| Item | Code | Test |
|---|---|---|
| **N-1** (F-9) | `tools/d1-measure/d1m.mjs:46` `VERSION_ARGV = ['--no', '--', 'wrangler', '--version']`. Fake: `test/fake-wrangler.mjs:9–20` refuses the old argv `--no wrangler --version` (exit 1, "prints npm's version"), and answers only the new argv with `wrangler 9.99.0-test`. | `d1m.test.mjs:816` "N-1 (F-9) …": the fake fails the old argv and answers the new one. Through the tool, the version log shows only the new argv, and the ledger and summary record `9.99.0-test`. With the old argv they would record `unknown`. The existing D-8/F-9 test (`:505`) and the transport test (`:82`) now assert the new argv. **Real behaviour, read locally:** the new argv gives 4.96.0 (wrangler), not 11.11.0 (npm). The optional check "version ≠ `npm --version`" was **not** added: it would need a second executable at the single spawn site. |
| **N-2** (R-2) | `tools/d1-measure/render.mjs:86–92`: `render` refuses a placeholder in four cases:<br>• the previous token is a string, a quoted identifier or a placeholder;<br>• the next token is a string, a quoted identifier or a placeholder;<br>• the next code starts with a quote;<br>• the next code starts with an identifier character. | `d1m.test.mjs:834` "N-2 (R-2) …". These are refused: `?1?2` (both strings and numbers), `'x'?1`, `?1'x'`, `?1x`, `"a"?1`, `?1"a"`, `[a]?1`, `?1[a]`, `` `a`?1 ``, `?1_`, `?1$`, `??`. Ordinary forms still render, and no kit statement has such an adjacency (every placeholder in `statements/` was checked). |
| **N-3** (R-3) | `tools/d1-measure/tree.mjs:42–98` `aliasMap`. Quoted names are unquoted before matching (`"x"`, `` `x` ``, `[x]`). `schema.table` maps to its table part. Comma joins are read **only inside FROM clauses**: the clause is tracked per depth, and ends at WHERE, GROUP, ORDER, LIMIT, HAVING, WINDOW, a set operator, SELECT, VALUES or the closing `)`. | `d1m.test.mjs:851` "N-3 (R-3) …". Eight forms map `h → fund_holdings_monthly`, and M-S1 reports `SCAN h` as a forbidden scan for each: `"t" h`, `` `t` h ``, `[t] AS h`, `main.t h`, `"main"."t" AS "h"`, a comma join, a schema comma join, and a comma after a JOIN with a subquery. Commas in select lists, function arguments, GROUP BY and ORDER BY are not read as joins. `INDEXED BY` is not an alias. The exposure statement's map is unchanged (`c f h m s t x y z`). The D-7 test (`:429`) still passes. |
| **N-4** (R-4) | `tools/d1-measure/d1m.mjs:236–256` `insideRepo`. After the existing realpath comparison, it walks from the nearest existing ancestor up to `/` and compares each folder's `(dev, ino)` with the repo's. The `/System/Volumes/Data/…` firmlink, symlinks and case variants are all the same folder. | `d1m.test.mjs:872` "N-4 (R-4) …". It runs here: the firmlink exists on this Mac. A firmlink path under the repo, an existing folder inside it, and the repo itself are all inside; a sibling folder and `os.tmpdir()` are outside. `validatePlan` refuses a firmlink ledger. `run --ledger <firmlink path>` exits 2 with nothing created and 0 calls. |
| **N-5** (R-5) | `tools/d1-measure/d1m.mjs:435–438`: `blockedWindowAhead(now())` again, after the d1-today read and the projection gates, immediately before the attempts line and the spawn. Test clock: `D1M_TEST_NOW=<ISO>@<ms>` moves the clock on at every read (`:52–59`, still a test hook, still needs `NODE_ENV=test`). | `d1m.test.mjs:888` "N-5 (R-5) …". The first gate runs at 05:46 and passes. The re-check runs at 05:47 → STOP "window (re-checked right before the call) — …05:47:00.000Z is 180 s before a blocked window (05:50–07:10Z)", with 0 calls. With time to spare the step runs. A source-order assertion checks that the re-check sits between `await d1Today()` and `callWrangler(rs.sql)`. |

## 2. after_stop (Control item 2)
- **Plan field** (`d1m.mjs:88–90`, `:162–169`): `after_stop: { "step": "<stopped step id>", "reason": "<text ≥ 10 chars>" }`. It is strict, with no other key, and is allowed only on a ladder rung (a query step with `rows_in`, and no pick or months_as).
- **Rule** (`d1m.mjs:258–270` `afterStopProblem`): take the latest query record of the step's statement with an integer `rows_in`. If it has a `stop`, the step must carry `after_stop` naming exactly that rung, and that rung must have a ratio. A stop on an error leaves no ratio, so the step is refused: "nothing to project from". A step that carries `after_stop` is refused if the latest rung did not stop, or if it names another rung.
- **Refused before any call** (`d1m.mjs:360–374`, exit 2):
  - the first rung of each statement in the plan is checked against the ledger at start;
  - a later rung of the same statement may not carry `after_stop`, because it follows a rung of this run and a stop ends the run.

  The same check runs again before each call (`:418–419`).
- **Recorded:** every ledger line has `after_stop` (`d1m.mjs:449`; `null` when absent).
- **Projection** (`d1m.mjs:420–427`): the previous rung is the stopped rung, so the projection is the stopped ratio × rows_in, never an earlier, lower ratio. The basis reads `C3-changes ratio 35.8828 (the stopped rung; after_stop) × rows_in N`. The 1.5× ratio rule and the 10 × rows_in rule apply against the stopped rung.
- **Tests:**
  - `d1m.test.mjs:903` "after_stop: … refused unless …" runs on the day-1 ledger fixture. It refuses:
    - a missing `after_stop` (message quotes the C3 stop);
    - naming C2-changes;
    - `after_stop` where nothing stopped (overlap);
    - a second rung of the same statement carrying `after_stop`;
    - malformed fields (no reason, an extra key, not an object, a bad id);
    - `after_stop` on a month look-up;
    - an error-stopped rung, which has no ratio.

    All of these are refused with 0 calls.
  - `:935` "after_stop: the step runs, the ledger records the field, and the projection uses the stopped rung's ratio — never a lower one":
    - rows_in 2,500 with budget 60,000 → STOP "projection 89708 (C3-changes ratio 35.8828 (the stopped rung; after_stop) × rows_in 2500) > budget 60000". C2's ratio would have given 52,970 and passed.
    - At budget 150,000 the step runs, and the record carries `after_stop` and the basis.
    - A measured ratio of 60 stops on "rose > 1.5× from C3-changes (35.8828)".
    - A plain rung records `after_stop: null`.

## 3. `plans/day2.json` — sha256 `052d6fb5ace3f0cd5a6c5122a10f7041ccb399c942960d358332071c67313a29`
`runnable: true`, `inputs: {}`, the ledger is `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger` (shared), day cap 1,000,000, d1-today < 2,500,000, and `m_s1` is as on day 1. Twelve steps, in the Control's order:

| # | Step | Statement | Params | Budget | rows_in | Projection on the day-1 ledger |
|---|---|---|---|---:|---|---|
| a | `D2-size` | `size-distribution` | — | 1,600 | — | budget (single rung) |
| b | `D2-comp-EEM-2026-02` | `composition` | S000004266, 2026-02 | 2,462 | 1,231 | budget (first composition rung) |
| b | `D2-comp-EEM-2025-11` | `composition` | S000004266, 2025-11 | 2,488 | 1,244 | previous composition ratio × rows_in (run time) |
| b | `D2-comp-c2-2026-06` | `composition` | S000004308, 2026-06 | 496 | 248 | 〃 |
| b | `D2-comp-c2-2026-03` | `composition` | S000004308, 2026-03 | 494 | 247 | 〃 |
| b | `D2-comp-XLE-2026-06` | `composition` | S000006410, 2026-06 | 50 | 25 | 〃 |
| b | `D2-comp-XLE-2026-03` | `composition` | S000006410, 2026-03 | 52 | 26 | 〃 |
| c | `R-ONEQ` | `resolve-size` | S000006011, 2 | 50 | — | pick `same`: both newest served months in [1,000, 1,500], or STOP |
| c | `C3s-changes` | `changes` (shipped) | {same.series_id}, {same.months.0}, {same.months.1}, 20001, 20000, 40001, 40000 | 150,000 | {same.rows_in} (2,000–3,000) | **C3-changes 35.8828 (stopped rung) × 2,000…3,000 = 71,766…107,649** ≤ 150,000; `after_stop: C3-changes` |
| d | `C3-overlap` | `overlap` | EEM 2026-02 vs 2025-11 | 150,000 | 2,475 | C2-overlap 22.8848 × 2,475 = **56,641** |
| d | `C3-compare-fund` | `compare-fund` | EEM 2026-02 | 150,000 | 1,231 | C2-compare-fund 13.1008 × 1,231 = **16,128** |
| d | `C3-compare-pair` | `compare-pair` | EEM 2026-02 vs 2025-11 | 150,000 | 2,475 | C2-compare-pair 8.1030 × 2,475 = **20,055** |

- **Totals:** planned maximum **607,692 ≤ 1,000,000**. There is no C4, C5 or Exposure step, and `exposure.json` stays a draft.
- **Step ids:** none collides with the day-1 ledger.
- **Composition budgets:** each is 2 × holdings (EEM ≤ 3,000).
- **Holdings and months** are the day-1 readings: report §5 and §6, Appendix B `rows_in`, and kit `CANDIDATES`.
- **3d months** are literal, with no R step, because the Control names none for d. The statements read those two EEM months whether or not a newer month is served by then.
- **Rounding.** 56,641 is `Math.ceil(22.884848484848487 × 2,475)`; the floating-point product is 56,640.000…01. `run` uses the same formula, so the dry-run equals what `run` will compute.

**Dry-run against the real ledger's step ids (Control item 4).**
- Command: `node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/day2.json --ledger tools/d1-measure/test/fixtures/day1-ledger`, exit 0. The full output is in Appendix A.
- The new `--ledger` option of `dry-run` reads the ledger only. It reports:
  - step-id collisions (case ignored; `ledger.jsonl` and `attempts.jsonl`);
  - `after_stop` problems;
  - each rung's projection, as `run` computes it.

  It exits 2 on any problem.
- Result: `21 record(s); step-id collisions: none; after_stop: ok`, plus the projections in the table above.
- **Fixture** `tools/d1-measure/test/fixtures/day1-ledger/`:
  - `ledger.jsonl` (sha256 `ba71ee50…efbe`) holds the 21 lines of MEASURE report Appendix B, extracted programmatically and verbatim.
  - `summary-d1m-20261217T071748Z-0caf.json` (`2a8b05ce…d24a`) is Appendix A, verbatim.
  - There is no `attempts.jsonl`: the report does not reproduce it. Per report §2 MV-3 it holds the same 21 step ids.
- **Tests:**
  - `d1m.test.mjs:964`: the plan's shape, order, budgets and `after_stop`.
  - `:987`: the dry-run on the fixture checks:
    - no collision, and the exact projection lines;
    - planned maximum 607,692;
    - a renamed id `r-eem` is caught as a collision, exit 2;
    - removing `after_stop` is caught, exit 2.
  - `:1027`: end to end on canned answers over the fixture ledger. The run completes with 12 calls, and the recorded projections equal the table. With ONEQ at 1,030 / 998 it STOPs at `R-ONEQ` ("pick same: no series in [1000,1500] with two months"), and `C3s-changes` is never called.

## 4. The same-size fund (item 3c) — ONEQ `S000006011`, UNCONFIRMED
- **Fund:** Fidelity Nasdaq Composite Index ETF. Its asset class is `US Equity` (`App/ETF Refresh/seed-data-clean.sql:154`, `seed-etf-master.js:436`, `App/ma-etf.js:176`).
- **Size.** It is the only US-equity fund with a 1,000–1,500 holdings count in the committed records:
  - `claude/packets/MA-DEC-HLD.COST.FIX.REVIEW_Report.md:137`: header `holdings_count` **1,030** for 2026-08. That month is stranded (800 rows stored), so it is not served.
  - `claude/packets/MA-DEC-ASSESS.DATA2_Report.md:121`: its newest complete served month is **2026-05**.
- **Not confirmed:** the served months' sizes are not in any committed record. `R-ONEQ` (`resolve-size`, the route's own month pick plus `series_id` and `holdings_count`) reads both newest served months. The tool's pick takes them only if **both** are 1,000–1,500 holdings; otherwise the run **stops at R-ONEQ** and no Changes step runs (Control: "If the size is outside 1,000–1,500, stop").
- **Risk:** 1,030 sits near the lower bound. A served month just under 1,000 stops day 2 at step 8, before 3d.

## 5. New statements (`App/ETF Refresh/tests/fixtures/measure-d1/statements/`)
They are generated by `build-kit.mjs`, so `measure-kit.test.mjs` fails if a file is stale. All three are read-only and lint-clean, with no subquery in any GROUP BY. The GROUP BY check is written into the test, because the harness lint does not look there (W-4/D gap). All three compile under D1's limits, and the README indexes them.

**Kit tests** (`measure-kit.test.mjs`):
- `:182`: lint, the GROUP BY check, read-only, and `resolve-size` equal to `COMPLETE_MONTHS_SQL` with one substitution.
- `:197`: local plans:
  - composition = `SEARCH fund_holdings_monthly USING INDEX idx_holdings_series_month`, with no table scan and no MATERIALIZE;
  - size-distribution = a header scan plus `SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month`, all co-routines.
- `:211`: composition counts are exact:
  - on a hand-built fund-month, 15 rows covering every no-CUSIP kind, duplicates and NULL names;
  - on the Changes fixture, against a direct count for every fund-month.
- `:238`: size-distribution uses the newest **served** header (a newer header without complete rows is skipped, NULL-status rows are not served), gives the right bands and running totals, and lists the 3,500–6,000 candidates. resolve-size returns served months only.

### 5.1 `size-distribution.sql` (sha256 `d790ffcf…8b67`) — step a
"Served" follows the route's own rule (`COMPLETE_MONTHS_SQL`): a header with `'complete'` rows. It costs one read per header (≈ 744) plus one covering-index probe per header, so **≈ 1.5k rows are expected against the 1,600 budget**. The tool stops only above 2 × budget (3,200). Bands are disjoint, and `series_at_or_below` gives the Control's cumulative counts: ≤ 500, ≤ 1,000, ≤ 1,500, ≤ 2,500, ≤ 5,000, ≤ 10,000. Band 7 is "above".
```sql
WITH nh AS (
  SELECT s.series_id, MAX(s.report_month) AS report_month, s.holdings_count
  FROM fund_snapshot_monthly s
  WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
  GROUP BY s.series_id),
b AS (
  SELECT series_id, report_month, holdings_count,
         CASE WHEN holdings_count IS NULL THEN 0 WHEN holdings_count <= 500 THEN 1 WHEN holdings_count <= 1000 THEN 2
              WHEN holdings_count <= 1500 THEN 3 WHEN holdings_count <= 2500 THEN 4 WHEN holdings_count <= 5000 THEN 5
              WHEN holdings_count <= 10000 THEN 6 ELSE 7 END AS band
  FROM nh)
SELECT band,
       CASE band WHEN 0 THEN 'unknown' WHEN 1 THEN '<=500' WHEN 2 THEN '501-1000' WHEN 3 THEN '1001-1500' WHEN 4 THEN '1501-2500'
                 WHEN 5 THEN '2501-5000' WHEN 6 THEN '5001-10000' ELSE '>10000' END AS holdings,
       COUNT(*) AS series,
       SUM(COUNT(*)) OVER (ORDER BY band) AS series_at_or_below,
       MIN(holdings_count) AS min_holdings,
       MAX(holdings_count) AS max_holdings,
       GROUP_CONCAT(CASE WHEN holdings_count BETWEEN 3500 AND 6000 THEN series_id || ' ' || report_month || ' ' || holdings_count END, ';') AS candidates_3500_6000
FROM b
GROUP BY band
ORDER BY band
```

### 5.2 `composition.sql` (sha256 `541b7973…317b`) — step b, bind (series, month)
`INDEXED BY idx_holdings_series_month` turns a missing index into an error instead of a table scan. Each row is grouped by CUSIP, or by `security_name` when it is a no-CUSIP row (NULL, `''` or `'000000000'`). Output columns:
- `total_rows`;
- `null_cusip_rows`, `blank_cusip_rows` and `zero_cusip_rows` (each kind apart);
- `no_cusip_rows`;
- `distinct_cusips`;
- `dup_cusip_rows` (rows whose CUSIP occurs more than once) and `dup_cusip_keys`;
- `largest_cusip_group`;
- `largest_no_cusip_name_group` (NULL names excluded, since they never match by name);
- `no_cusip_null_name_rows`.
```sql
SELECT SUM(n) AS total_rows,
       SUM(n_null) AS null_cusip_rows,
       SUM(n_blank) AS blank_cusip_rows,
       SUM(n_zero) AS zero_cusip_rows,
       SUM(CASE WHEN nc = 1 THEN n ELSE 0 END) AS no_cusip_rows,
       SUM(CASE WHEN nc = 0 THEN 1 ELSE 0 END) AS distinct_cusips,
       SUM(CASE WHEN nc = 0 AND n > 1 THEN n ELSE 0 END) AS dup_cusip_rows,
       SUM(CASE WHEN nc = 0 AND n > 1 THEN 1 ELSE 0 END) AS dup_cusip_keys,
       MAX(CASE WHEN nc = 0 THEN n END) AS largest_cusip_group,
       MAX(CASE WHEN nc = 1 AND k IS NOT NULL THEN n END) AS largest_no_cusip_name_group,
       SUM(CASE WHEN nc = 1 AND k IS NULL THEN n ELSE 0 END) AS no_cusip_null_name_rows
FROM (SELECT CASE WHEN cusip IS NULL OR cusip IN ('', '000000000') THEN 1 ELSE 0 END AS nc,
             CASE WHEN cusip IS NULL OR cusip IN ('', '000000000') THEN security_name ELSE cusip END AS k,
             COUNT(*) AS n,
             SUM(CASE WHEN cusip IS NULL THEN 1 ELSE 0 END) AS n_null,
             SUM(CASE WHEN cusip = '' THEN 1 ELSE 0 END) AS n_blank,
             SUM(CASE WHEN cusip = '000000000' THEN 1 ELSE 0 END) AS n_zero
      FROM fund_holdings_monthly INDEXED BY idx_holdings_series_month
      WHERE series_id = ?1 AND report_month = ?2
      GROUP BY nc, k)
```

### 5.3 `resolve-size.sql` (sha256 `bbca6c6d…2160`) — step c's R step, bind (series, 2)
This is `COMPLETE_MONTHS_SQL` with `SELECT s.report_month` replaced by `SELECT s.series_id, s.report_month, s.holdings_count`, as one checked substitution.
```sql
SELECT s.series_id, s.report_month, s.holdings_count FROM fund_snapshot_monthly s
  WHERE s.series_id = ?
    AND EXISTS (SELECT 1 FROM fund_holdings_monthly f
                WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
  ORDER BY s.report_month DESC LIMIT ?
```

## 6. Suites
- `node --test tools/d1-measure/test/*.test.mjs`: **52/52 pass** (42 before, plus 10 new).
- `node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs`: **240/240 pass** (236 before, plus 4 new kit tests).
- Corporate Atlas, Ops and factory (49 `*.test.mjs` files): **440 tests, 413 pass, 26 skipped, 1 fail.** The one failure is the known `App/Ops/tests/ops-a.test.mjs` "[REL.GO M-2] docs/ mirror … → ["ma-etf.js"]": `App/ma-etf.js` and `docs/ma-etf.js` differ at line 1734, and neither file changed here. The counts equal the FIX.REVIEW report.

## 7. Notes for the reviewer and for MEASURE v5 (no decision taken here)
1. **The composition ratio chain.** The six composition steps are rungs of one statement, so after the first, each projection is the previous composition ratio × rows_in against a 2 × holdings budget.
   - If D1 counts more than about 2 rows read per holding (the index range plus the GROUP BY temp B-tree), the second step stops **before its call**, and the rest of day 2 does not run. The stop is safe.
   - The fund-months run in the Control's listing order: EEM, then the C2 fund, then XLE (25–26 rows). A fixed per-call overhead lifts the ratio most on the smallest fund, so a > 1.5× rise is most likely at the XLE steps.
   - Locally, the plan is one index SEARCH and co-routines only.
2. **`''` CUSIPs.** `changes` treats `''` as an ordinary CUSIP key: only `'000000000'` and NULL are matched by name there. `overlap` and `compare-pair` treat `''` as no-CUSIP. `composition` follows the Control's grouping (NULL, `''` and `'000000000'` all count as no-CUSIP), but reports `blank_cusip_rows` separately, so a `''` group's share of a Changes fan-out can still be read.
3. **ONEQ** may fail the 1,000–1,500 pick (see §4). Day 2 then stops at step 8, and the C3 finish (3d) is not reached that run.
4. **`size-distribution` may read a little over 1,600** (≈ 744 + ≈ 744 probes). It stops only above 3,200.
5. **N-1:** the ledger field `wrangler_version` will now record wrangler's version (4.96.0 here), not npm's.

## Appendix A — dry-run output (`--ledger tools/d1-measure/test/fixtures/day1-ledger`, exit 0)
```text
d1m dry-run — plan day2 (sha256 052d6fb5ace3f0cd5a6c5122a10f7041ccb399c942960d358332071c67313a29)
ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger (run refuses any other --ledger)
kit App/ETF Refresh/tests/fixtures/measure-d1 · day cap 1,000,000 rows · d1-today must be < 2,500,000 · runnable: yes
command per call: npx wrangler d1 execute meridian-etf --remote --json --command <sql>
gates before every call: CLOUDFLARE_ACCOUNT_ID set · window (not Sunday; not 04:00–05:00, 05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z; not within 180 s before one) · step id not in the ledger · d1-today below the threshold · spent today + budget ≤ day cap · projection ≤ budget · rows_in ≤ 10 × previous rung · largest rung only after two held rungs
once per run: wrangler --version (npx --no -- wrangler --version, local; "unknown" if it cannot be read) · test hooks all or none, recorded with NODE_ENV in every ledger line
ledger check (read only): tools/d1-measure/test/fixtures/day1-ledger — 21 record(s); step-id collisions: none; after_stop: ok
stops after every call: wrangler/D1 error · rows_written > 0 · rows_read > 2 × budget · ratio > 1.5 × previous rung · M-S1 hit (explain; forbid ["SCAN fund_holdings_monthly","CORRELATED"], aliases resolved from the statement; inner-SCAN allow ["fits -> x","fits -> sh","fits -> ca","fits -> h","fits -> pr"]; Bloom notes ignored) · baseline tree differs · step stop rules

D2-size  [query] size-distribution.sql (sha256 d790ffcf6a55c0ec…)  params ()
    rendered: sha256 b5306fbc04fca33be32bd8dec72e005ce5bbee346f73cf0aa22aa494f27521f5 · 1311 bytes · no placeholder left · read-only, one statement
    gates: budget 1,600 · rows_in —
D2-comp-EEM-2026-02  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000004266", "2026-02")
    rendered: sha256 e6165e39e4ae770fea144283ab0a63335ca56db4ad717edb08a1df7cdd831c44 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 2,462 · rows_in 1231 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: budget 2,462 (no previous rung in the ledger)
D2-comp-EEM-2025-11  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000004266", "2025-11")
    rendered: sha256 5d66dc52bbff7acb1e53c6ff8231f48ec84466cfdd67ed45b0d9d0f44feaec71 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 2,488 · rows_in 1244 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: ratio of D2-comp-EEM-2026-02 (measured earlier in this run) × rows_in — known at run time; budget 2,488
D2-comp-c2-2026-06  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000004308", "2026-06")
    rendered: sha256 cde184e499f70b6b6c4fdde1a37775484dceae42aa2c180123771357d7a7e8a7 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 496 · rows_in 248 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: ratio of D2-comp-EEM-2025-11 (measured earlier in this run) × rows_in — known at run time; budget 496
D2-comp-c2-2026-03  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000004308", "2026-03")
    rendered: sha256 4974fc58cab8dc40c3e8a46314a401e84413981ad84232d8ab5695336b68dbd5 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 494 · rows_in 247 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: ratio of D2-comp-c2-2026-06 (measured earlier in this run) × rows_in — known at run time; budget 494
D2-comp-XLE-2026-06  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000006410", "2026-06")
    rendered: sha256 c63dcee1e28b3708656c42fbadd694fd69fcf49397a0b235b02e0c5d048d0821 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 50 · rows_in 25 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: ratio of D2-comp-c2-2026-03 (measured earlier in this run) × rows_in — known at run time; budget 50
D2-comp-XLE-2026-03  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000006410", "2026-03")
    rendered: sha256 e308a0301924571e38e60cae72486dae91e2687d421783d9a6448ff1337777d7 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 52 · rows_in 26 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: ratio of D2-comp-XLE-2026-06 (measured earlier in this run) × rows_in — known at run time; budget 52
R-ONEQ  [query] resolve-size.sql (sha256 bbca6c6d54ed3dae…)  params ("S000006011", 2)
    rendered: sha256 715366e52fc3c2bcdaff7c902edc29cd4a5eaadf1c3b34838745a4eb26afa6b6 · 329 bytes · no placeholder left · read-only, one statement
    gates: budget 50 · rows_in — · pick same: series whose two newest months are both in [1000,1500], rows_in nearest 2500
C3s-changes  [query] changes.sql (sha256 933ce915c0b89b32…)  params ({same.series_id}, {same.months.0}, {same.months.1}, 20001, 20000, 40001, 40000)
    rendered: DEFERRED — params[0] = {"$":"same.series_id"} is not known yet; rendered and checked at run time
    gates: budget 150,000 · rows_in {same.rows_in} · projection = previous rung ratio × rows_in (first rung: budget) · after_stop C3-changes ("DML-1217-4 / DAY2 Control item 3c: one same-size Changes rung (1,000–1,500 holdings per month, as EEM) to tell a data-driven from a size-driven ratio rise; projection from the stopped rung’s ratio 35.88")
    projection: C3-changes ratio 35.8828 (stopped rung) × rows_in 2000…3000 = 71,766…107,649 ≤ budget 150,000; rows_in ≤ 10 × 2475 ok → runs
C3-overlap  [query] overlap.sql (sha256 df01f12a0a39585c…)  params ("S000004266", "2026-02", "S000004266", "2025-11", 20001, 20000, 40001, 40000)
    rendered: sha256 73eefdee9697344a36d29eba7a3b88d7efdac10202c80b399de2f3890a83aa8a · 3206 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-overlap.sql (+ ";\n")
    gates: budget 150,000 · rows_in 2475 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: C2-overlap ratio 22.8848 × rows_in 2475 = 56,641 ≤ budget 150,000; rows_in ≤ 10 × 495 ok → runs
C3-compare-fund  [query] compare-fund.sql (sha256 4f170d5e295aedc4…)  params ("S000004266", "2026-02", 20001, 20000)
    rendered: sha256 eb439ec79439fc08db9567734dfaf6d973afed3433ebb6fc1acc8848cdbbebc3 · 1266 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-compare-fund.sql (+ ";\n")
    gates: budget 150,000 · rows_in 1231 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: C2-compare-fund ratio 13.1008 × rows_in 1231 = 16,128 ≤ budget 150,000; rows_in ≤ 10 × 248 ok → runs
C3-compare-pair  [query] compare-pair.sql (sha256 b731bc7947fa09ba…)  params ("S000004266", "2026-02", "S000004266", "2025-11", 20001, 20000, 40001, 40000)
    rendered: sha256 36506e2b1fe6a59da4e8b2b57b9727cf09154365f48190069da627501d15d4e8 · 1612 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-compare-pair.sql (+ ";\n")
    gates: budget 150,000 · rows_in 2475 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: C2-compare-pair ratio 8.1030 × rows_in 2475 = 20,055 ≤ budget 150,000; rows_in ≤ 10 × 495 ok → runs

planned maximum (every step at budget): 607,692 rows ≤ day cap 1,000,000
```
