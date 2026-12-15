# MA-DEC-DIFF.EST — Report (Control v1, Task v1)

Run `r-20261215T121018Z-b7e0` · independent Engineering/Tech-Ops estimator (did not build `a4a9087`) · interactive Claude Code via LANE_OPENER_v4 · Tue 15 Dec 2026, from 12:10Z · **desk only**.

## 0. Preconditions and what this run did not do

- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = `a4a9087b5b48…` (`git rev-parse HEAD`, no fetch).
- LANE_OPENER_v4 sha256 `fc17f98b…b707` matches the fixed line. Control v1 `4ea0c518…a557` and Task v1 `77009c4e…c501` match the Status file. `dispatch.mjs check`: eligible = [MA-DEC-DIFF.EST], running = []. `begin` → `BEGIN MA-DEC-DIFF.EST run r-20261215T121018Z-b7e0`.
- C-1 artefacts: `MA-DEC-ROUTE.COST_Report.md` sha256 `3c763804be065e2e…` ✓; `MA-DEC-ETF.CHANGES.REVIEW_Report.md` sha256 `2275fd2a01cfa20e…` ✓.
- **0 D1 calls, 0 `wrangler`, 0 HTTP calls** of any kind. No local SQLite run either (not needed). No code edit, commit, deploy, secret or `.env*` read. Only this report was written.
- **Every cost below is *unmeasured on D1*.** Where a number comes from somewhere, the source is named. Each design has a C-17 measurement plan that would confirm or reject its figures.

## 1. Why the current designs fail on D1

**Measured facts (artefacts).** Release `CHANGES_SQL` on EEM (1,231 × 1,244) read **5,946,020 rows** in one statement on D1 (ROUTE.COST §0). That is ≈ 97% of 4·a·b, so the cost grows with the square of the fund size. Projected for BND (17.4k × 17.5k): ≈ 1.2 billion rows, far beyond D1's 30 s limit. `compareSql` is refused on D1 with error 7500, because it builds 4 compound terms per fund + 1 per pair and D1 allows 5 (CHANGES.REVIEW §1). D1 also bills rows that pass through temp sort B-trees (ROUTE.COST L1/L3). Locally on SQLite 3.51 the same Changes statement reads ≈ 2 × rows. **A local figure therefore says nothing about D1 cost.**

**Changes (hypothesis, not proven).** The D1 plan looked bounded: two index seeks, automatic indexes, no `SCAN`, and `NOT IN` lists marked as uncorrelated `LIST SUBQUERY` (CHANGES.REVIEW §4). Yet D1 billed the square of the size. Two mechanisms each give ≈ 4·a·b when a ≈ b:
- **H1, the leading one.** The row-level gate `(SELECT ok FROM fits)` (`src/index.js:78`, used in each branch `:81/:85/:89`) is re-run for every outer row. `fits` is a plain, non-materialised CTE that counts both months (`COUNT(*) FROM cur` + `COUNT(*) FROM prv` = a + b rows). It is referenced from the WHERE of the new-position list (a rows) and the exited-position list (b rows), so the cost is ≈ (a + b)² = 6.13M for EEM, against 5.95M measured. This project has seen the same behaviour before. MA-NOV-EXP.W1R3 §1 items 4–5 found that a scalar-subquery predicate was tested per row, and that a non-materialised CTE was inlined into each reader and re-run. Its fix was to make the one-row CTE `MATERIALIZED` and join it.
- **H2.** Each `NOT IN (SELECT … FROM <materialised CTE>)` in `diffOnlyIn` (`:63–65`) is evaluated as a linear scan per outer row instead of a probe of an ephemeral index. Cost ≈ 2·b per new-list row + 2·a per exited-list row = 4·a·b.

The two cannot be told apart without a D1 measurement at XLE size (§3, plan C). Both share one root cause: **any subquery used as a per-row filter on D1 may be re-run per row, and the plan text does not show it.**

**Overlap (unmeasured; presumed at risk).** `OVERLAP_SQL` has no `NOT IN`, but it has the same `(SELECT ok FROM fits)` gate on the shared list (pairs, ≈ min(a, b) rows) and on the country list (`:121`, `:124`). Under H1 it costs ≈ |pairs| × (a + b), i.e. quadratic in fund size: BND/AGG ≈ 13k × 31k ≈ 0.4 billion. Under H2 it would be near-linear. The temp rows from automatic indexes and window sorts come on top (fixture: 620,668 temp rows for BND/AGG).

**Compare (measured refusal).** The compound-SELECT limit fails first (9 terms for 2 funds, 15 for 3). Behind it sit the same `fits(f)` scalar gates (`:135`), placed in each fund's three per-row branches and in every pair, so H1 would apply here too.

**The old live routes (`1d58e8f`) are worse.** They use a correlated `NOT EXISTS` / `OR` self-join, estimated at ≥ 78M rows for BND (inventory row `/api/etf-changes`). They stay live until 26 Dec under DML-1212-7's accepted risk.

## 2. Candidate designs

Sizes used: largest served month BND 17,489, AGG 13,269, MBB ≈ 11.1k (CHANGES.REVIEW L1, W1R3 table). Σ served holdings 740,009 over 744 headers and 245 series (ROUTE.COST §3), i.e. ≈ 995 rows per fund-month on average. Compare is capped at **3** funds in code (`src/index.js:953`, `.slice(0, 3)`). A 5-fund figure is given as the Control asks, and would need that cap raised.

### (a) Bounded reads + diff in the Worker

**Design.** One plain statement per fund-month with no CTE, subquery, window function or `ORDER BY`: `SELECT id, cusip, security_name, weight_pct FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ? LIMIT 20001`. Rows arrive in index order. Changes, Overlap and Compare are then computed in JavaScript: maps by CUSIP and by name, the three ranked lists, country sums, top 10 and concentration. A second statement fetches the display columns for the ≤ 120 result rows by `id IN (…)` (primary-key seeks). The three routes' statements go out as one `db.batch()`. The existing 1d58e8f fixture test re-proves equality, but JavaScript must now reproduce SQLite's tie rules, NULL ordering, bare-column picks and the KBN `SUM` that gives exact country totals (`src/index.js:38–43`, `:94–104`). **That is the hardest part of the build.**

**D1 rows per uncached call (unmeasured).** Method: index seek reads ≈ 1 index entry + 1 table row per returned row. The bill is assumed to be 1–2 × rows returned, with no temp B-tree because there is no `ORDER BY`.
- Changes BND: 34,857 returned → **≈ 35k–70k**.
- Overlap BND/AGG: 30,758 → **≈ 31k–62k**.
- Compare, 3 largest (BND + AGG + MBB): ≈ 41.9k → **≈ 42k–84k**. With 5 funds: ≈ 65k–130k.
- Cost is linear by construction (no per-row subquery), so H1 and H2 cannot occur.

**Writes per week:** 0. The cache and meter add 1–2 meter writes per uncached call, as in the exposure meter pattern.

**Workers CPU risk: HIGH for large funds.** The precedent is in this repo. MA-NOV-EXP.W1R3 §1 fitted the account's real `cpuTime` at **≈ 5.3 ms + 1.85 ms per 100 KB** of D1 response. VXUS at 369 KB took 12 ms, and MA-NOV-EXP.C1 was rolled back for "cpuTime > 10 ms". At ≈ 70 bytes per row (id, cusip, a 30-character name, weight) the responses would be:
- BND Changes: ≈ 2.4 MB → **≈ 50 ms**.
- AGG-size fund: ≈ 40 ms.
- Both are ≈ 4–5 × the 10 ms Free limit. This is derived, not measured.

The 10 ms line falls at ≈ 250 KB of response, i.e. **≈ 1,800 rows per month per side for Changes**. That is around EEM's size. Design (a) therefore ships only with a row cap of about that size: every bond fund and large index fund would return `too_large`. **CPU cannot be measured before go-live.** `meridian-proxy` has no `[observability]` (`App/ETF Refresh/wrangler.toml`), and W1R3 §2 found that `wrangler tail` receives no events for preview-version requests. CPU can only be read from production `wrangler tail`, on go-live day.

**Response size:** unchanged from today, a few KB, because the lists are capped at 50/50/20 and 100/10.

**Files touched:** `App/ETF Refresh/src/index.js` (the three handlers, a diff helper inside the same file, a kill switch, edge cache and a shared daily meter on the exposure pattern); `App/ETF Refresh/tests/etf-changes.test.mjs` plus a new D1-limits test; `App/ma-etf.js` (show `too_large`/`reason` and the "off" message on Changes and Compare, which today ignore them, per CHANGES.REVIEW §9.4); at release, `App/index.html` stamp and `docs/`.

**Tests:**
- Equality against `index-1d58e8f.js` on the full fixture (13 calls) and the tie test.
- A KBN-exactness test for the country sums.
- Cap boundary tests (cap and cap + 1).
- Kill switch (no D1 call when off).
- Cache key and meter (refuse when spent, no D1 call).
- **D1-limits harness:** run every route statement through `sqlite3` with `.limit compound_select 5`; assert SQL ≤ 100 KB and ≤ 100 bound parameters; and a lint that refuses any scalar or `IN`-subquery inside a row-level `WHERE` unless it reads a `MATERIALIZED` one-row CTE that is joined in.
- A local JS timing check, labelled local, never a Workers figure.

### (b) Precomputed diffs at ingest

**Design.** When `holdings-pipeline.js` marks a fund-month complete, it computes that fund's Changes against the previous served month. It stores the finished answer as **one JSON row** in a new ETF-domain table, `etf_changes_result(series_id, report_month, prev_month, body, computed_at)`, primary key `(series_id, report_month)`. `/api/etf-changes` then reads that one row. The table is new, so **`/change-request` is needed**, plus a DDL apply and its rollback (DROP TABLE).

**Overlap and Compare: pair explosion.** 245 series give 245 × 244 / 2 = **29,890 pairs**, and a pair goes stale whenever either fund updates. Precomputing pairs is not viable. Only the **per-fund half of Compare** can be stored the same way (top 10, top 5 countries, concentration, row count: one JSON row per fund-month). The pair overlap and all of Overlap stay live, so they need (a) or (c).

**Writes (unmeasured).** Per completed fund-month ≈ 1 row + 1 primary-key index entry ≈ **2–3 `rows_written`**, or ≈ 4–6 with the Compare per-fund row. A run completes ≤ 20 funds (`PIPELINE_BATCH_SIZE`), so ≤ 120 writes a run and ≤ 360 a week (Sun/Wed/Fri). That is against the 80,000 / 55,000 guard (`holdings-pipeline.js:37`) with ≈ 80.5k already used on Sundays. It is small, but it **must** be counted in `writes_today_`, or the guard undercounts again (Known Issue 22.19 history).

**Reads at ingest.** At mark-complete time the new month may have been written over several runs (BND takes ≥ 2 runs at 88 batches of 100 rows), so the computation reads both months back by index: ≈ 35k–70k for BND, ≈ 2k for an average fund.

**Backfill, latest pair per series.** 245 results ≈ 0.75k writes. Reads ≈ Σ of the two newest months per series ≈ 2/3 × 740k ≈ **0.5M–1.0M**. Spread it over 2–3 days at ≤ 400k reads per day, smallest fund first, outside cron days.

**Route reads per call:** ≈ 1–3 rows (primary-key seek), the best of any design.

**CPU risk: HIGH, moved into the cron.** The diff reads the same 35k rows into the Worker as (a), inside the Sun/Wed/Fri `meridian-holdings` invocation, which already parses whole N-PORT XML files. Its CPU has never been measured (HLD.DAYS.REVIEW Q3; go-live gate G-CPU). The account's practical ceiling is uncertain: FIRDS invocations costing 30–70 ms CPU succeeded, then failed with 1102 further in (MA-SEP-003 escalation). A failed computation is retried rather than shown to users, but **it puts the go-live's holdings run at risk**. That run already carries the HLD.COST migration.

**Files touched:**
- `src/holdings-pipeline.js` (hook at mark-complete; guard accounting).
- A new migration plus rollback under `App/ETF Refresh/migrations/`.
- `src/index.js` (routes).
- A backfill script or a `/run` mode.
- `tests/holdings-*.test.mjs` and the route tests.
- `App/ma-etf.js` ("not computed yet" state).
- `CLAUDE.md`/schema notes.

**Tests:** everything in (a), plus guard accounting with the extra writes, the mark-complete hook under partial and stalled funds, idempotent backfill, and migration and rollback.

### (c) D1-safe SQL rewrite of `a4a9087`

**Design.** Keep the work inside D1, where it does not count against Worker CPU, and return ≤ ≈ 250 rows. Remove every construct that can be re-run per row:
- `fits` becomes a `MATERIALIZED` one-row CTE that is **joined** (`CROSS JOIN fits … WHERE fits.ok`), as `agg` is in exposure (`:280–289`) and as W1R3 fixed its gate.
- `diffOnlyIn`'s `NOT IN` lists become anti-joins (`LEFT JOIN <materialised CTE> y ON … WHERE y.id IS NULL`) on automatic indexes, the same access path D1 already plans for `pairs` with Bloom filters.
- Compare is split into ≤ 5-term statements: one statement per fund plus one per pair, sent together in a single `db.batch()` (one D1 call, ≤ 6 statements for 3 funds).

The equality proof and fixture from `a4a9087` mostly carry over, because the SQL semantics stay the same.

**D1 rows per uncached call (unmeasured).** Persistent rows ≈ a + b, as on the fixture (36,101 for BND Changes, CHANGES.REVIEW §4). Temp rows are billed (ROUTE.COST), and the fixture's temp counts are **477k** (BND Changes), **621k** (Overlap BND/AGG) and **1.03M** (Compare, 3 funds). So the range is ≈ **36k–0.5M** for BND Changes, ≈ 33k–0.65M for Overlap and ≈ 45k–1.1M for Compare with 3 funds. Even the low end is not proven. **This is the same class of construct that has already failed twice on D1**, so it is accepted only after the ladder in §3 shows a constant rows_read/(a + b) ratio. At the top of the range, the 500k/day meter (DML-1214-4) allows about **1 uncached BND Changes call a day**. Large funds would then need a lower cap, for example ≤ 5k rows per month. The ladder sets the actual figure.

**Writes:** 0 apart from the meter.

**CPU risk: LOW.** CHANGES.REVIEW §6 measured 0.2–2.0 ms of Worker JavaScript per call on the full fixture. Using W1R3's model, add ≈ 3–5 ms fixed per D1 call for a response of a few KB. Expect ≈ 4–7 ms with one D1 call per route: inside 10 ms, but with little margin. The route must stay at one D1 call or one batch. **Rows read can be fully measured before go-live** with read-only `wrangler d1 execute`. CPU, as in (a), is only readable in production.

**Files touched:** `src/index.js` (SQL plus the Compare batch, kill switch, cache and meter), `tests/etf-changes.test.mjs` plus the D1-limits harness, `App/ma-etf.js` (`too_large`/off message).

**Tests:** (a)'s list, minus the JavaScript tie and KBN re-implementation.

### (d) Hybrid, as the January target

Use (c) for all three routes. Where the ladder shows BND Changes above the meter's per-call share, move **Changes only** to (b)'s one-row result, written at ingest, and keep Overlap and Compare on (c) with a measured cap. Compare's per-fund panels may join (b) later. This gives the lowest steady read cost on the most-used route without pair explosion. It inherits (b)'s change request, backfill and cron-CPU work, so it is January work only.

### Baseline: ship the three routes OFF (kill switch)

The handlers return 503 with "temporarily unavailable" **before any D1 call**, and `ma-etf.js` shows a plain message. D1 reads and writes: 0. CPU ≈ 1 ms (the W1R3 `invalid_symbol` precedent).

**Side benefit:** the go-live **removes the old unbounded routes** (≥ 78M rows per BND call) from the public site. Without the switch they would stay live for as long as the release keeps the a4a9087 handlers.

**Files:** `src/index.js` handlers, one test (no D1 call when off), `App/ma-etf.js`.

## 3. Per design: cost summary and C-17 measurement plans

| Design | Worst uncached D1 rows (BND / 3-fund Compare) — *unmeasured* | Writes / week | Workers CPU risk | Measurable before 26 Dec? |
|---|---|---|---|---|
| Off | 0 | 0 | none (≈ 1 ms) | yes (0-D1 unit test + post-deploy GET) |
| (a) | ≈ 35–70k / ≈ 42–84k (5 funds ≈ 65–130k) | meter only | **high** (≈ 50 ms derived at BND) → cap ≈ 1.8k rows/month | rows yes; **CPU no** |
| (b) | route ≈ 1–3; ingest ≈ 35–70k per BND completion; backfill 0.5–1.0M once | ≈ 120 / run, ≤ 360 / week; backfill ≈ 0.75–1.5k once | **high, in the cron** | partly (needs DDL + backfill first) |
| (c) | ≈ 36k–0.5M / ≈ 45k–1.1M | meter only | low (≈ 4–7 ms est.) | rows yes; CPU no |
| (d) | Changes ≈ 1–3; Overlap/Compare as (c) | as (b) | cron as (b) | no (January) |

**Rules shared by every plan (C-17):**
- Run on a non-cron weekday after 07:10Z, outside the freeze windows. Read `d1-today` first; do not start if the day is already above 3.0M reads.
- One statement per call, read-only `wrangler d1 execute meridian-etf --remote --json`. Take `meta.rows_read` from every call.
- **Begin with `EXPLAIN QUERY PLAN`** (0 rows), then the smallest served fund that exercises the plan: XLE `S000006410`, 25/26 rows a month.
- Each step at most 10 × larger than the one before.
- **Stop on the first error, or when rows_read ÷ (rows in) grows by > 1.5 × from one step to the next** (a superlinear curve), or when one step exceeds 2 × its budget. Never re-run a step.
- **The largest input runs only after the ratio has held steady on two steps in a row.**

**Plan A, for (a): reads.** One statement (the plain month `SELECT`).

| Step | Input | Budget (rows) |
|---|---|---|
| A0 | EXPLAIN | 0 |
| A1 | XLE 2026-06 (25) | ≤ 100 |
| A2 | ≈ 250-row month | ≤ 1,000 |
| A3 | EEM 1,231 | ≤ 5,000 |
| A4 | AGG 13,269 | ≤ 40,000 |
| A5 | BND 17,489 | ≤ 50,000 |

Total ≤ 0.1M. Expected ratio 1–2 (stop above 2.5).

**Plan A, for (a): CPU.** Production only, on go-live day, behind the kill switch. One uncached call per step: XLE, then ≈ 250 rows, then EEM, then the cap. Trigger: any `cpuTime` > 10 ms or `exceededCpu` → lower the cap or switch off. Then never call above the cap.

**Plan B, for (b).**
1. B0: DDL in the CR, then EXPLAIN of the result read.
2. B1: backfill one XLE result. Measure `rows_written`, expected ≤ 3.
3. B2: route read of that row, ≤ 5 rows.
4. B3: backfill ladder ≈ 250, then EEM, then AGG, then BND, as plan A for the reads (≤ 0.15M).
5. B4: the remaining backfill in chunks of ≤ 400k reads a day.

Cron CPU is measured on the first Sun/Wed/Fri run by `wrangler tail` on `meridian-holdings` (G-CPU). The hook needs its own off switch.

**Plan C, for (c).** Three statements, each run as below and **Changes first**.

| Step | Input | Budget (rows) |
|---|---|---|
| C0 | EXPLAIN | 0 |
| C1 | XLE vs XLE (≤ 30 per side) | ≤ 3,000 (this settles temp billing: the ratio of temp rows to persistent rows) |
| C2 | ≈ 250 per side | ≤ 30,000 |
| C3 | EEM-size (≈ 1.2k per side) | ≤ 150,000 |
| C4 | ≈ 5k per side | ≤ 600,000 |
| C5 | BND/AGG | **only if C2–C4 hold the ratio and the projection is ≤ the per-call cap**; otherwise the cap is set at the last passing size |

Total ≤ 1.0M over all three routes, taken over two mornings if needed. C1 run with the `fits` CTE inlined, compared with C1 with it materialised (two XLE runs, ≤ 3k each), also tells H1 from H2. That is useful for exposure (§6).

## 4. Effort

Project units: lane sessions (one packet, one fresh session), Founder checkpoints (≈ 1 a day), and calendar evenings.

The slots left before the Tue 22 kill-switch decision are Tue 15 evening (D1 locked, desk only), Wed 16, Thu 17, Fri 18 evenings, Sat 19 daytime, Mon 21 and Tue 22 evenings. Mornings can carry unattended runs. Sun 20 is off. DML-1214-5 already uses Fri 18 (runbook v5), Sat 19 (runbook review), Mon 21 (rehearsal, C-10), Tue 22 (release packet) and Wed 23 (C-11 and approval). The redesign takes the slots of the withdrawn CHANGES2 build and review (Tue 15–Thu 17) and **adds a measurement session**. Exposure's smallest-first measurement (DML-1215-1) also needs a D1 slot from Wed 16.

| Design | Best case: lane sessions · Founder checkpoints · evenings | Likely case | What has to be true for the best case | Why likely is worse |
|---|---|---|---|---|
| **Off** | 2 (build, review) · 2 (approve, accept) · Wed 16 + Thu 17 | 2–3 · 2–3 · 2–3 | Small, desk-only, 0-D1 test | One wording or test fix at most |
| **(a)** | 4 (build, review, plan-A reads, runbook delta folded into v5) · 3 · Wed 16 build, Thu 17 review, Fri 18 morning reads, Fri 18 runbook v5 | 6–7 (+ fix, + re-review, + a second build evening for JS equality) · 4–5 · runs to Tue 22 | JS reproduces SQLite tie, NULL and KBN behaviour on the first try; the Founder accepts a cap of ≈ 1.8k rows (bond and large funds show `too_large`); go-live CPU check passes | JS equality is the riskiest build step; CPU unknown until 26 Dec |
| **(c)** | 4 (build, review, plan-C ladder on one morning, runbook delta) · 3 · Wed 16, Thu 17, Fri 18 morning, Fri 18 | 5–6 (+ fix + re-review, or a second ladder morning) · 4–5 · runs to Mon 21/Tue 22, pushing rehearsal and release packet into Tue 22 and Thu 24 spare | Materialised gate + anti-joins are linear on D1 at C1–C4; temp billing keeps BND within the cap or a lower cap is accepted; no new D1 limit surfaces | Every review of these routes so far found a blocker (7500; quadratic); one fix loop uses all the slack |
| **(b)** | 8–9 (CR, CR review, build, review, DDL apply, backfill 1–2, measure, runbook) · 6–7 · ≥ 9 evenings | 11–13 · 8+ · 2½–3 weeks | Change request agreed first time; cron CPU fine on the first Sun/Wed/Fri | Touches the cron Worker that carries the go-live's HLD.COST migration |
| **(d)** | 6–7 on top of (c) · 5 · ≈ 2 weeks of evenings (January) | 9 · 6–7 · ≈ 3 weeks | (c) shipped first | Inherits (b)'s CR and backfill |

## 5. Feasibility for Sat 26 Dec

| Design | Verdict | January alternative |
|---|---|---|
| **Off** | **Fits** (2 sessions, Wed 16–Thu 17, slack kept) | — |
| (a) | **Fits only if nothing fails**, and even then large funds are capped out and CPU is first seen on go-live day | (c) is the better January base |
| (c) | **Fits only if nothing fails**: best case finishes Fri 18; one fix loop lands on Tue 22 with no slack, against C-12 | **Primary January path**: ≈ 4–6 sessions, first half of January |
| (b) | **Does not fit** | Second half of January, only if (c) measures BND Changes too costly |
| (d) | **Does not fit** | January target if (c)'s BND cost is too high |

**Recommendation:**
1. Ship 26 Dec with Changes/Overlap/Compare **off**: a small kill-switch build and review on Wed 16 and Thu 17. This also takes the old unbounded routes off the live site.
2. Do not attempt a redesign for 26 Dec. (a) cannot show its CPU before go-live and caps out large funds. (c) is the class of SQL that has failed on D1 twice, and its likely case uses all the slack up to Tue 22.
3. January: build (c), measure it with plan C, and move Changes alone to (b) only if BND exceeds its share of the meter. About 4–6 sessions.
4. If the Founder still wants to try for 26 Dec, try (c) only, behind the switch, with a hard stop at Tue 22 20:00.

## 6. Exposure (x3) note

A C-17 plan is **necessary but not enough as normally written**. Exposure shares one construct with Changes' leading hypothesis H1. In `EXPOSURE_STOCK_SQL`, `cand`'s CUSIP branch filters on `z.cusip IN (SELECT k FROM tc WHERE (SELECT n FROM tcn) <= ?5)` (`src/index.js:292`, `:296`). Here `tcn` is a **plain, non-materialised** CTE whose own evaluation reads up to `?5 + 1` = 13,001 joined rows (`:292`). If D1 re-runs it per `tc` row, as H1 supposes for `fits`, the cost is ≈ |tc| × 13,001. |tc| is the number of distinct usable CUSIPs among ≤ 1,000 hits (the `agg.n <= ?4` gate), so a broad-but-gated term could cost **millions of rows in one call**. That is a hypothesis, unmeasured.

The other parts look linear on their plans:
- `hit` is a `(series, month)` seek per served fund.
- `tk`/`tn`/`tc` read the one-row `agg` by `CROSS JOIN`.
- The name and ticker branches seek `idx_holdings_security_name` (expression index, `ma-dec-hld-cost-0-live-schema.sql:59`) and `idx_holdings_security`.

**A good plan is not evidence, though.** Changes' D1 plan also looked good. The x3 meter reconciles **after** a call, so it cannot stop a single call that costs more than expected (ROUTE.COST §5.5). The 750k reserve rests on the 0.72M estimate, which was never measured (EXPOSURE3.REVIEW N2).

So exposure's measurement must ladder on **|tc|**, not only on the number of hits:
1. A term matching 1 CUSIP.
2. Then ≈ 10 CUSIPs.
3. Then ≈ 100 CUSIPs, each below the 1,000-hit gate.
4. Stop if rows_read ÷ |tc| grows.

Plan C's step C1 comparison (H1 vs H2) on XLE would settle the question cheaply first. If H1 is confirmed, `tcn` should be made `MATERIALIZED` and joined: a one-line change, but it needs its own build and review. Until then, keep stock search's broad path behind a hard per-call bound, or ship stock search off as well.
