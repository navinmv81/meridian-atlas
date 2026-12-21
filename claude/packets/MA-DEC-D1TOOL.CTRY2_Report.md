# MA-DEC-D1TOOL.CTRY2 — Report (Control v1)

```text
PACKET:     MA-DEC-D1TOOL.CTRY2 · Control v1 (sha256 bff7c56f…a211ea72) · Task v1 (sha256 3b32f5f7…76b9a2f2)
RUN:        dispatcher r-20261219T134001Z-cb8b
ROLE:       Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md (sha256 fc17f98b…b707, verified)
OUTCOME:    Built and pushed. ctry2.json is runnable on Mon 21 Dec from 07:10Z: (a) served-set check → (b) one series →
            (c) full country search, each bounded before it runs. No D1, no wrangler, no HTTP except git ls-remote.
COMMIT:     02ab5488400a09262023aa69a96957682726e68c on b6bec0a (pushed; ls-remote origin refs/heads/December-2026 = 02ab548…)
CTRY2.JSON: sha256 94c36c8718c0b37cd027b765ade054f3e43ce51acaba6bcaa609d41ad181edaa
KIT STMT:   statements/served-set-check.sql sha256 824311cf903f5e9af917ffd9dc884a120b7a4fb91c3eea0b832cd4c4b0fb1e80
```

## 1. Preconditions (Task step 1): all passed

| Check | Result |
|---|---|
| `.git/*.lock` | none (start and before commit) |
| Branch | `December-2026` |
| HEAD = `ls-remote origin refs/heads/December-2026` | both `b6bec0a636527d45b65a47747a9e357b3b1f1d6c` (start and before commit) |
| Control / Task sha256 | match the Status file and the Start Approval |
| Six pinned records | all six sha256 match the Task table (start and before commit); committed unedited |
| `dispatch.mjs check` | eligible = `[MA-DEC-D1TOOL.CTRY2]`, running = `[]` |
| Real ledger | `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger/ledger.jsonl`: 60 lines, sha256 `020bf443…` = `test/fixtures/ctry-ledger` (attempts `5e0d17e7…` = fixture). **ctry.json has not been run.** |

## 2. What was built

### 2.1 Kit statement `served-set-check` (Control 1a: "you choose the statement")
In `build-kit.mjs` (kit regenerated; only `README.md` and the new statement change, no rendered file or ladder rung).

- **`nh`** is size-distribution's `nh` CTE byte for byte, marked `MATERIALIZED`. It returns each series' newest **served** header. Its `FROM`, `EXISTS` probe on `idx_holdings_status_series_month` and `GROUP BY` are the shipped `lm` CTE's, so it is the set the country search reads. A test checks this.
- **`u` / `z`:** one pass over `nh` plus one plain read of every `fund_snapshot_monthly` row (the rows `lm` scans).
- **Output:**
  - one `z` row: served series, S (Σ `holdings_count` of the served headers), header rows, newest served month, newest header month, served headers with no `holdings_count`, Σ `holdings_count` of every header, and `delta = MAX(0, S − ?1) × ?3 + 2 × MAX(0, headers − ?2)`, ?4;
  - an **`ok`** row with the same columns, **only if** no served header lacks a `holdings_count` **and** `delta ≤ ?4`.
- **Headers only.** Local EXPLAIN on the live schema copy shows:
  - `SCAN s USING INDEX idx_snapshot_series`;
  - `SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month`;
  - `SCAN nh`, `SCAN fund_snapshot_monthly`, `SCAN u`, then `SCAN z` twice, with `nh` and `z` materialized once.
  - It never reads a holdings row or etf_master. It passes ctry2.json's M-S1 with no inner-scan exemption, is lint-clean and has 2 compound terms.

### 2.2 `tools/d1-measure/plans/ctry2.json` (runnable; ids `CT2-`)

| # | Step | Kind | Statement | Params | Budget | rows_in | Gates / stops |
|---|---|---|---|---|---|---|---|
| a | `CT2-M0-served` | explain | served-set-check | 231771, 744, 1.0513, 8968 | 0 | — | M-S1 |
| a | `CT2-served` | query | served-set-check | same | 5,000 | — | **`require_rows` ok ≥ 1** (stops the run after this call) |
| b | `CT2-M0-one-series` | explain | exposure-country-one-series | US, 50, S000004310 | 0 | — | M-S1 |
| c | `CT2-M0-full` | explain | exposure-country | US, 50 | 0 | — | M-S1 |
| b | `CT2-p-US-IVV` | query | exposure-country-one-series | US, 50, S000004310 | 2,000 | 507 | `stop_at_rows_read` 1,600; `require_rows` r ≥ 1 |
| c | `CT2-full-US` | query | exposure-country | US, 50 (route default `topN`) | 780,000 | 362,593 | `d1_today_max_rows_read` 2,000,000; `require_rows` r ≥ 1; 2 × budget = 1,560,000 |

- **M-S1:** the same as ctry.json. It forbids `SCAN fund_holdings_monthly` and `CORRELATED`, with the EXISTS probe on `idx_holdings_status_series_month` allowed, and has no inner-scan exemption.
- **Order:** all three explains come before any holdings read, and the check is the first read. A failed check stops (b) as well as (c), because the tool has no "skip" feature; (b) only serves (c) on the same day anyway.

## 3. The threshold, and why it keeps the bound valid

**The bound for (c)** (CTRY report §4, sha prefix `6de62b49`):
- rows_read ≤ X + M + 1.0099·M + 5·|g| ≤ **3.0099·X + 5·|g|**.
  - X = L + S′, where L is lm's header reads and S′ the served months' holdings rows.
  - M ≤ S′ ≤ X are the rows passing `UPPER(issuer_country) = 'US' AND weight_pct > 0`.
  - 3.0099·X covers §4's 3 × 248,515 + 2,460.
- On 19 Dec, X ≤ **248,515** (E1D-full-APPLE, E1D report §4, sha prefix `69ede8a4`: the same lm and per-series `SEARCH h`, plus stock-only stages).
- With **|g| ≤ 1,000**, 3.0099·X + 5,000 ≤ 780,000 holds while **X ≤ 257,483**. That is, X may have grown by at most **8,968** since 19 Dec.

**The threshold:** `CT2-served` returns `ok` only if

> **delta = MAX(0, S_now − 231,771) × 1.0513 + 2 × MAX(0, headers_now − 744) ≤ 8,968**, and every served header has a `holdings_count`.

**Why this is sufficient:**
1. **19 Dec reference.** R0 (17 Dec 07:17Z, ledger) read all **744** header rows (output `out/R0.json`; Σ of every header's `holdings_count` 740,009; newest header month 2026-09). D2-size (17 Dec) and D2c-coverage (18 Dec) show **245** served series.
   - The only writer of the header and holdings tables on a schedule is the Sunday 04:00Z holdings cron (Job Manifest). The cron before E1D ran on 13 Dec, before R0, so the 19 Dec header table is R0's.
   - On 19 Dec each served series served one of its own R0 headers. So S_19 lies between Σ per-series minimum = **231,771** and Σ per-series maximum = **239,541**. The exact S_19 is in no record: the served flag is not in R0.
2. **Holdings growth.** The served rows grew by at most MAX(0, S_now − 231,771). Each one costs ≤ **1.0513** reads: one `SEARCH h` row, and E-E1p-NVDA-IVV read 533 for 507 rows with its lm included.
3. **Header growth.** lm reads each header once and makes one status-index probe per header, so it costs ≤ 2 reads per header above 744.
4. **Conclusion.** X_now ≤ 248,515 + delta ≤ 257,483, so the bound is ≤ 3.0099 × 257,483 + 5,000 = **779,998 ≤ 780,000**.
5. **An unchanged set always passes**, whichever months were served on 19 Dec: delta ≤ 1.0513 × (239,541 − 231,771) = 8,169 ≤ 8,968.
   - The room left for real change is 8,968 − 1.0513 × (S_19 − 231,771). It is unknown, but at least 799 (≈ 760 holdings rows).
   - A change larger than that stops the run after (a), by design (C-5).

**Assumptions for the reviewer:**
- **(i) |g| ≤ 1,000.** etf_master is ≈ 264 rows in every record, so that is 3.8× margin; DAY2C.REVIEW O-2 contemplates > 760. The check reads headers only (Control 1a), so it does not count etf_master. The holdings cron also writes etf_master.
- **(ii)** `holdings_count` equals the rows of its month, as every earlier rows_in assumed.
- **(iii)** No manual write to the header or holdings tables happened between 17 and 19 Dec.

The tool's backstops are unchanged: 2 × budget, the d1-today gate and the day cap.

## 4. Projection basis per step (numbers)

| Step | Basis | Numbers |
|---|---|---|
| `CT2-served` | first rung of served-set-check: projection = budget | **5,000** ≥ estimate ≈ 3,500: nh as D2-size 1,740 for 744 headers, + 744-row header scan, + ≈ 989-row pass over `u`. Stop at > 10,000 |
| `CT2-p-US-IVV` | first rung of exposure-country-one-series: projection = budget | **2,000** ≥ bound 517 + 507 + 512 + 5 = 1,541 (ctry.json). If ctry.json's `CT-p-US-IVV` ran cleanly first, the tool projects its ratio × 507 instead (< 1,600 ≤ 2,000; tested: 1,540) |
| `CT2-full-US` | first rung of exposure-country: projection = budget | **780,000** ≥ bound ≤ 779,998 once (a) passed. Per-step d1-today < 2,000,000; stop at > 1,560,000 or no `r` row |
| explains | 0 rows | 0 |

**Worst case on Mon 21** (fresh day, tool day total 0): 0 + 5,000 + 2,000 + 780,000 = **787,000 ≤ 1,000,000**. If ctry.json's rung runs the same day first, it is 789,000.

## 5. Tests and dry-run (Control item 2)

### Dry-run
`node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/ctry2.json --ledger tools/d1-measure/test/fixtures/ctry-ledger` → **exit 0**.

```
d1m dry-run — plan ctry2 (sha256 94c36c8718c0b37cd027b765ade054f3e43ce51acaba6bcaa609d41ad181edaa)
kit App/ETF Refresh/tests/fixtures/measure-d1 · day cap 1,000,000 rows · d1-today must be < 2,500,000 · runnable: yes
ledger check (read only): tools/d1-measure/test/fixtures/ctry-ledger — 60 record(s); step-id collisions: none; after_stop: ok
CT2-M0-served  [explain] served-set-check.sql (sha256 824311cf903f5e9a…)  params (231771, 744, 1.0513, 8968)
    rendered: sha256 c5901334b3a90882bcba8204bfa182e7a4e102bb240a126051c2299587feb78b · 1458 bytes · no placeholder left · read-only, one statement
CT2-served  [query] served-set-check.sql (sha256 824311cf903f5e9a…)  params (231771, 744, 1.0513, 8968)
    rendered: sha256 5c5ffade46c6c13c3b2e1ca54e2e4d0eb0402800f89d3324bad857955f5f5380 · 1439 bytes · no placeholder left · read-only, one statement
    gates: budget 5,000 · rows_in — · require_rows ok ≥ 1 (stop after the call if short)
CT2-M0-one-series  [explain] exposure-country-one-series.sql (sha256 e9334679e602b343…)  params ("US", 50, "S000004310")
CT2-M0-full  [explain] exposure-country.sql (sha256 5af16436a4d15901…)  params ("US", 50)
CT2-p-US-IVV  [query] exposure-country-one-series.sql (sha256 e9334679e602b343…)  params ("US", 50, "S000004310")
    gates: budget 2,000 · rows_in 507 · … · require_rows r ≥ 1 (stop after the call if short) · stop if rows_read ≥ 1600
    projection: budget 2,000 (no previous rung in the ledger)
CT2-full-US  [query] exposure-country.sql (sha256 5af16436a4d15901…)  params ("US", 50)
    rendered: sha256 d40be5a7246e2482f7a4ba7a8f7927d9785e208b8abf073909e357a52e1d9aaa · 1238 bytes · no placeholder left · read-only, one statement
    gates: budget 780,000 · rows_in 362593 · … · require_rows r ≥ 1 (stop after the call if short) · d1-today < 2,000,000
    projection: budget 780,000 (no previous rung in the ledger)
planned maximum (every step at budget): 787,000 rows ≤ day cap 1,000,000
```

- **No id collision** against the ledger or the attempts file. The `CT2-` ids are also unused in every other plan (test).
- **Worst case on a fresh day (computed): 0 + 787,000 = 787,000 ≤ 1,000,000.**
- The fixture's ledger is byte-identical to the real ledger at b6bec0a's tool state (`020bf443…`, 60 lines), so no new fixture was needed.

### Suites
- **`node --test tools/d1-measure/test/*.test.mjs`: 95/95 pass** (91 + 4 new):
  - **Plan shape:** steps, params, budgets, stops, M-S1, the threshold and bound arithmetic, worst case, unused ids, `validatePlan`.
  - **Dry-run** against the fixture.
  - **Canned Monday run** (fake wrangler, Mon 21 07:30Z):
    - 6 calls, with the full step at projection 780,000 on a 0 day total and the exact kit statements sent;
    - no `ok` row stops after (a) after 2 calls, before any holdings read;
    - one-series ≥ 1,600 stops before (c);
    - no `r` row on (c) stops;
    - a check tree with `SCAN fund_holdings_monthly` stops at its explain.
  - **After ctry.json:**
    - a clean `CT-p-US-IVV` makes `CT2-p-US-IVV` project from its ratio (1,540);
    - a **stopped** `CT-p-US-IVV` makes the tool **refuse ctry2.json before any call** (exit 2, 0 calls): `CT2-p-US-IVV: the previous rung of exposure-country-one-series, CT-p-US-IVV, stopped (…) — a later rung needs "after_stop"`.
- **`App/ETF Refresh/tests` + `uit/tests`: 274/274 pass** (3 new kit tests):
  - nh = size-distribution's nh byte for byte, with lm's served rule;
  - the local plan reads headers only and passes M-S1;
  - on the exposure fixture, `z` equals a direct computation of the served set (and lm's series count). `ok` appears exactly at the threshold and not 0.01 above it. A stranded newest header moves the series to its older month, as lm does, and a served header with no `holdings_count` withholds `ok`.
- **Corporate Atlas (+ bonds) + Ops + factory: 440 tests, 413 pass, 26 skipped, 1 fail.** The failure is the known `App/Ops/tests/ops-a.test.mjs` "[REL.GO M-2] docs/ mirror → ["ma-etf.js"]", with the same counts as CTRY/E1D. It is not caused by this change: `docs/` and `App/ma-etf.js` are unchanged.
- **C-2:** `git diff b6bec0a -- "App/ETF Refresh/src" App/ma-etf.js tools/d1-measure/*.mjs` is **empty**.

## 6. For the Main Lane / Mon 21 run
1. **Run ctry2.json on Mon 21 after 07:10Z, on its own.**
   - If ctry.json is run first and `CT-p-US-IVV` stops, ctry2.json is refused before any call (tested) and needs a new plan with `after_stop`.
   - If ctry.json runs cleanly first, ctry2.json still runs, with `CT2-p-US-IVV` projected from it.
   - ctry2.json alone covers Condition 3, so running ctry.json is not needed.
2. **If `CT2-served` stops (no `ok`),** its `z` row in `out/CT2-served.json` gives S, header rows and delta. Those are the inputs for re-deriving the bound, or for holding the country switch (`src/index.js:35`) off for release.
3. **Assumption (i) |g| ≤ 1,000** is not measured by the plan (headers only). The reviewer may want it weighed.

## 7. Scope statement
- **Committed** (one commit `02ab548` on `b6bec0a`, files staged by name, pushed):
  - `tools/d1-measure/plans/ctry2.json`, `tools/d1-measure/README.md`, `tools/d1-measure/test/d1m.test.mjs`;
  - the kit's `build-kit.mjs`, `README.md` and `statements/served-set-check.sql`, and `App/ETF Refresh/tests/measure-kit.test.mjs`;
  - this packet's Control and Task;
  - the six pinned records, unedited.
- **This report** is written after the commit, because it carries the commit sha, so it is not in it.
- **Not done:**
  - no D1, wrangler, deploy, or HTTP other than `git ls-remote`;
  - no change to `src/`, `ma-etf.js`, `docs/` or the tool's `.mjs` files;
  - no edit to Status, board, Tower, LANE_OPENER, config, `CLAUDE.md` or the Decisions Log;
  - no amend, reset, rebase, pull, force, delete or subagents;
  - no in-session deviations.
