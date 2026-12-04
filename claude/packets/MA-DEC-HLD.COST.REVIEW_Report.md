# MA-DEC-HLD.COST.REVIEW — Report (independent review of the header-gated completion build, with ETF PL and Entities PL sign-offs)

```text
PACKET:     MA-DEC-HLD.COST.REVIEW · Control v1 (25de1d27…f32f103) · Task v1 (3932ce7f…14299e1) — both verified against _Status.json
RUN:        r-20261204T071838Z-7945 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified) · session 1bcc900c… (≠ build 0ef47daf…, ≠ CR review 5ad7f4c8…)
ROLE:       Architect (REVIEW-A), with ETF PL and Entities PL sign-off sections
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD daae367 = origin/December-2026 · Fri 4 Dec 07:18Z (outside freeze windows; D1 calls 07:32Z and 07:34Z)
INPUTS:     git diff f099080 daae367 (37 files) · BUILD Control v1 · BUILD report (98008d51…9e28, verified)
            CR.REVIEW report (f0bcecd5…efd1, verified) §3–§10 · runbook and migration files at daae367
D1:         2 calls. 25 × EXPLAIN QUERY PLAN (0 table rows read, 0 written) + 2 sqlite_master reads (344 rows read). 0 written. No migration, no DDL.
VERDICT:    PASS_WITH_NOTES. The build meets §8 items 1–16 and 18–19 and M1–M6. One must-fix in the rollback file and
            runbook (R1, finding R1) must be closed before the release packet runs. No Worker code change is required.
```

## 1. Result in five lines

- **The build is what the spec asked for.** I re-derived every §8 item and M1–M6 from the source, not from the build's table. All suite counts and mutation results reproduce exactly. My own crash experiments found no partial month served and no complete month hidden, under either writer.
- **One must-fix, in the rollback path only (R1).** The rollback query that finds "held" months (R0/R1) is driven by the resume keys. A D1 error during a fund's first chunk leaves `'complete'` rows with no header **and no key**, which R0 never lists. After a full rollback, the old readers would serve that partial month. A data-driven R0b fixes it; it plans as about 2.5k reads on live.
- **F1 (R-EXP1 `previous_month` EXISTS plans non-covering on D1) costs about 1 extra read per cold call** in the post-migration state. No fix is needed before release. A note for Entities: keep that probe bound through `m.rm` (§4, Q10).
- **The duplicate rows I could produce come from the pre-existing stale-key hazard, unchanged.** The f099080 writer produces the identical result (R2). It belongs in a follow-up, not this release.
- **c = 9.003 is a modelled figure, not a D1 measurement.** It applies a per-statement write model, calibrated on DATA2's live 9.0 and 2.0, to the real pipeline. It is consistent with the guard accounting. The 13 Dec check is the real measurement.

## 2. Q1 — traceability, re-derived (daae367)

| Item | Requirement | Where (re-derived) | Test (re-run) | Met? |
|---|---|---|---|---|
| §8-1 / M1 | On done: pre-check → sweep → header → post-steps; sweep and header skipped on defer | `holdings-pipeline.js:575–590` (legacy count :577, defer :581), sweep :592–599, header :602–614, key delete after return (`processEtfHoldings` :371–374) | cursor `COST (3)`, `COST (5)` | **Yes**. My E2/E2b crash at the header write and at the sweep: the month stayed invisible (§3) |
| §8-2 / M3 | Resume probes the header by PK; present → delete key, `done:true, rows:0` | `:346–357` | `COST (4)` | **Yes**. My E3b crash between the header and the key delete: the next run cleared the key with 0 inserts |
| §8-3 / N4 | Sweep headroom ≥ 2 × NULL; first-chunk DELETE counted | `:582–583`; `:473–480` (header DELETE + rows DELETE counted); header write counted :614 | `COST (6)` | **Yes**. E4b: headroom < 2 × 1,200 → deferred, no header; next day → sweep + header |
| §8-4 | Header `INSERT OR REPLACE` with this run's parsed values | `:602–613` (values parsed at :403–420 on every call, so a resume writes the full `holdings.length`) | `COST (1)`, UIT shim fidelity | **Yes** |
| §8-5 / M2 | Header + EXISTS complete in P1, P3, P6, P10–P13, P15/P18 `lm`, R-EXP1 latest/asked/previous/`ns`; P14 → header `LIMIT 1` | proxy `index.js:26–40` (shared SQL), :321, :393, :509–510, :621 (+ bound at :627–652), :685, :729, :757/:787/:849/:875; `entities-api.js:1020–1055` | proxy 7 tests; exp-route `COST:` ×4 | **Yes**. E7a/E7b/E7c: old-writer states are never served by the new readers |
| §8-6 / M5 | `ns` first step `series_id > ''`; `EXP_CACHE_GEN` g4 | `entities-api.js:1035`, `:1137` | exp-route `COST: plans…`, `COST: EXP_CACHE_GEN is g4` | **Yes**. Live: `SEARCH s USING COVERING INDEX idx_snapshot_series (series_id>?)` |
| §8-7 / N1 | P2 `?month=` without header → 404 | `index.js:326–333` | proxy `P2 ?month=…` | **Yes** (header-only test, as specified; see note N3) |
| §8-8 / N3 | P16, P17/P19, P20 unchanged, documented | bodies unchanged in the diff; runbook §7 | — | **Yes** |
| §8-9 / M6 | Pre-check X3, expected set, stop rule, delete, post-check | `migrations/ma-dec-hld-cost-1-precheck.sql`, `-2-delete.sql` (`= 6` fail-closed), `-3-postcheck.sql` | `hld-cost-migration` `M6: …` ×2 | **Yes** (§5) |
| §8-10 / M4 | Rollback SQL + order writer → readers | `-rollback.sql` R0–R3; runbook §4 | `rollback file: R1/R2…` | Order **yes**. Coverage **no**: see R1 |
| §8-11 | Live-schema record, no drops | `-0-live-schema.sql` (IF NOT EXISTS only; "DROP" appears only in comments) | `live-schema record…` | **Yes**. Its 8 indexes equal the live `sqlite_master` list (this run) |
| §8-12 | Cursor tests (header last, sweep before header, held, crash after header, deferred, legacy prefix, fresh sweep 0) | `holdings-cursor.test.mjs:312–497` | `COST (1)`–`(7)` | **Yes** |
| §8-13 | Proxy tests | `holdings-proxy.test.mjs` (new) | 7 tests | **Yes** |
| §8-14 | exp-route: old-writer fixture, header-less invisible, BIG_TABLES, g4 | `exp-route.test.mjs:641–707` (the build report said :631–710) | 4 `COST:` tests | **Yes** |
| §8-15 | expbf candidates unchanged; `INDEXED BY … EXISTS` kept | `exp-backfill.test.mjs:407`; `exp-backfill.js` untouched (its candidates are header-driven + EXISTS complete, so held months are excluded) | `COST: candidates unchanged…` | **Yes** |
| §8-16 / N5 | Re-pins; provenance; loader bound to the pre-CR writer | `uit-build.test.mjs:30–39`, :93–100, :169, :219, :233–249 | uit-build 13/13; my negative experiments (§7) | **Yes** |
| §8-17 / N8 | No DROP INDEX, no 29-plan test, no fi-009 S3 change; target 9.0 | no index DDL in the diff; `fi-009-explain.mjs` untouched | `COST (7)` | **Yes** |
| §8-18 | Sun 13 Dec checks | runbook §5 | — | **Yes** |
| §8-19 / N6 | expbf Friday note | runbook §6 | — | **Yes** |

The build report's line anchors are accurate, within a few lines.

## 3. Q2 — the invariant under failure (my own experiments)

**Method.** I wrote `q2.mjs` in the session scratchpad. It runs the **real** `runHoldingsPipeline` from daae367 and from f099080 over the recording D1, on node:sqlite with the live index set, with stubbed EFTS and XML.

- A crash injector makes a chosen statement throw, and every later statement in that run throw too (process death).
- Every fund also has an earlier, complete 2026-08 month.
- After each run the harness checks four things:
  - which month the **shipped** `COMPLETE_MONTHS_SQL` serves;
  - the row, complete and distinct counts of 2026-09;
  - the header;
  - the key.

  It also shows what the **f099080 P1** reader would serve.

| # | Case | Result (new writer + new readers) |
|---|---|---|
| E1a | Crash after the last row, before the sweep (300 rows, no key) | 2026-08 served; next run re-fetches from 0 → 300/300 + header. **OK** |
| E1b′ | Same crash on the completing resume run of a 4,000-row fund (key 3500) | 2026-08 served; next run resumes from **3500** → 4,500 rows / 4,000 distinct + header → **duplicates served**. Identical on f099080 (E1c). **Pre-existing** (R2) |
| E2 / E2b | Crash between sweep and header / at the sweep (legacy prefix 1,200 + key) | 2026-08 served after the crash; next run re-inserts from the stale key → 2,800 / 2,000 distinct. Same mechanism as E1b′ (key saved only after `storeHoldings` returns). **Pre-existing** (R2). No partial month served |
| E3b | Crash between the header write and the key delete | Header + stale key; the month is complete and served. Next run takes the M3 path: key cleared, 0 inserts. **OK** |
| E4a | Write guard 79,990 at start | 100 rows, key 100, no header → next day completes + header. **OK** |
| E4b | Legacy prefix 1,200, headroom < 2,400 | Deferred: rows in, no header; next day sweep + header. **OK** |
| E5 | Held fund, 9,000 rows, 3 runs | 2026-08 served until run 3 writes the header (9,000/9,000). **OK** |
| E6 | Legacy prefix 3,500 of 5,000, clean | All complete + header in one run. **OK** |
| E7a / E7b | **Old writer + new readers:** held, and crash before mark-complete | Header present, rows NULL → 2026-08 served. **OK** (M2) |
| E7c | New writer holds at 3500 → writer-only rollback → old writer resumes → roll forward | Never served partial. The old writer finishes without a header, then re-fetches from 0 (header first). Back on the new writer, **M3 sees that old-writer header and clears the key**; the month stays invisible (rows NULL), and the completeness check re-fetches it on the next pass. **OK (cost only)**, R3 |
| E10a / E10b | Stranded month: migration **before** the writer / writer **before** the migration | (a) one resume → complete + header. **OK**. (b) M3 sees the old-writer header, clears the key, and the month is re-fetched from row 0 a pass later. Never served wrong, but it costs a full re-fetch. R3 |
| E11 | D1 error on insert batch 5 of a 2,000-row fund's **first** chunk | 400 `'complete'` rows, no header, **no key**. The per-ETF `catch` (`:186–190`) moves the cursor past the fund until the next pass. New readers: invisible (OK). **R0 lists nothing**, so R1 resets nothing; after a full rollback the old P1 serves a 400-row month. **R1 must-fix** |
| — | **New writer + old readers** (any held state above) | Old P1 serves the held partial month, as expected. This confirms M4: a readers-only rollback stays forbidden |

**Answer.**

- **No partial month is visible** to the new readers in any case.
- **No complete month is hidden:** 2026-08 stays served until 2026-09 has its header.
- **Duplicates** appear only through the pre-existing stale-key resume, identically on f099080.
- The one new exposure is the rollback gap: R1.

## 4. Q3 — readers: live EXPLAIN ledger (D1, 07:32Z and 07:34Z, `--json --command`)

**Method.** Statements were generated from the daae367 source text by `gen.mjs` (scratchpad), with shape-only literals.

- 25 EXPLAINs: `success: true`, **rows_read 0, rows_written 0**.
- `sqlite_master` index list: 177 rows read. `sqlite_stat*` probe: 167 rows read, **no stat tables**.
- Full plan text: scratchpad `explain-ledger.txt` (sha256 `b38fb6fa…6457`).

| # | Statement | Live plan (abridged) |
|---|---|---|
| Q1 | proxy `COMPLETE_MONTHS_SQL` | SEARCH s COVERING idx_snapshot_series (series_id=?) · SEARCH f EXISTS COVERING idx_holdings_status_series_month (status, series, month) |
| Q2–Q5 | P15/P18 `lm` statements (4) | `lm`: SCAN s COVERING idx_snapshot_series + EXISTS COVERING status idx · SCAN lm → SEARCH h idx_holdings_series_month (series=? AND month=?) |
| Q6 | P14 | SCAN fund_snapshot_monthly COVERING idx_snapshot_series (LIMIT 1) |
| Q7 | P10 top10, bound month | SEARCH idx_holdings_series_month (series=? AND month=?) |
| Q8 / Q9 | R-EXP1 `EXP_SQL` (latest / asked) | latest and asked: header seeks + EXISTS COVERING · `ns`: SEARCH COVERING idx_snapshot_series (series_id>?) / (series_id<?) · **previous: SEARCH s COVERING (series=? AND month<?) + SEARCH f EXISTS USING INDEX idx_holdings_series_month (series=? AND month=?)** (F1, reproduced) · count and h: status idx. The only SCANs are of p, m, ns, i, g, a, b, json_each and subqueries |
| Q10 | previous_month probe **isolated, with a literal month** | SEARCH f EXISTS USING INDEX idx_holdings_series_month **(series_id=? AND report_month<?)**. SQLite propagates the literal bound into the EXISTS as a range (note N1) |
| Q11 | latest probe isolated (control) | covering, as Q1 |
| Q12–Q16 | Writer: header DELETE, legacy count, sweep, M3 probe, H1 count | PK / COVERING status idx / status idx / COVERING PK / COVERING series_month — all SEARCH |
| Q17–Q20 | Migration 1a, 1c, 2 delete, 3a | 1a: SCAN s **USING INDEX** idx_snapshot_series (non-covering: it selects ticker and holdings_count) + EXISTS COVERING · 1c: PK range · 2: PK ← subqueries over COVERING idx_snapshot_series · 3a: COVERING |
| Q21 | Rollback R1 | status idx SEARCH + PK NOT EXISTS |
| Q22 / Q23 | R0b candidates A and B | SEARCH COVERING status idx (snapshot_status=?) only: reads every `'complete'` entry (≈ 0.72M). Not recommended |
| R0b-C | `MAX(report_month)` complete vs header per `etf_master` series | SCAN e · SEARCH f COVERING status idx (status=? AND series=?) · SEARCH s COVERING idx_snapshot_series (series=?): min/max seeks, ≈ 2.5k reads. **Recommended** (R1) |
| R0b-D | `etf_master CROSS JOIN` f, months ≥ X | SEARCH f COVERING (status=? AND series=? AND month>?) + PK NOT EXISTS: reads every row of the recent months (≈ 0.24M per month) |

**No changed reader SCANs `fund_holdings_monthly`.**

**F1 — cost, and whether a fix is needed:**

- The non-covering EXISTS walks the `(series, month)` rows of the probed header month in index order and fetches each table row until it finds a `'complete'` one.
- After the migration, with the new writer, every header month is all-`'complete'`. The migration post-check 3a = 0 proves no header month has NULL rows, and M1 never creates one. So the walk stops at the first row: **≈ 2 rows read per cold call against ≈ 1 covering, i.e. +1 read**. It runs only on an R-EXP1 cache miss (gen g4, 24 h edge TTL).
- The bad case is a header month whose leading rows are NULL. That needs an old-writer month in progress that is *older* than `rm`. With lookback 1, it can only arise after a writer-only rollback, and only for the cold misses of that fund.
- **No fix is required before release.** I agree with not using `INDEXED BY`, which would break the counting-view tests.

## 5. Q4 — migration files and runbook

- **Pre-check (1a/1b/1c).**
  - It is data-driven (X3) and its expected set is exactly the 6 months.
  - The stop rule is explicit: the set, the tickers and months against the keys, and 1c.
  - 1a and 1b plan non-covering (Q17): ≈ 806 header-row reads more than the covering X3, about 2.4k reads each. That is immaterial, but the build ledger's "#16 covering" applies only to the EXISTS half.
- **Delete (2).**
  - It is correct and fail-closed: `(series, month) IN (data-driven set) AND (count of that set) = 6`.
  - It pins the **count**, not the **identity**. Holdings is paused and step 1 checks the identity, so this is acceptable (note N4).
- **Post-check (3).** 3a = 0, 3b (PK probes for the 6 pairs) = 0, and 3c keys unchanged. Correct.
- **Rollback.**
  - Order R0 → R1 → R2 → readers, with optional R3. **R3 restores exactly what step 2 deletes**, from the 1b backup, all columns including `created_at`, `INSERT OR IGNORE`.
  - R1/R2 are correct for **keyed** held months but miss keyless ones: **R1 (must-fix)**.
- **Runbook order and M4.** The order migration → readers → writer is correct, and my E10b supports it: writer-before-migration costs a full re-fetch of the stranded months. The M4 table is correct: writer first; readers-only rollback forbidden; writer-only rollback allowed.
- **Runbook hold (note N5).** The runbook relies on "no Sunday in the window" and sets `hold_all_jobs` only if the session cannot finish. Before step 1, the release packet should either set the hold for steps 1–5 or confirm that no `/run` caller is active (the boost LaunchAgent stays paused).

## 6. Q5 — writes per holding 9.003

**How it was measured.**

- `meteredD1` (`holdings-cursor.test.mjs:451–482`) wraps the recording D1. It reports `rows_written` per statement from the CR §3 write model:
  - insert = 1 + 6 + ISIN + `sqlite_sequence` = 9;
  - rows DELETE = 7 + ISIN;
  - status UPDATE = 2;
  - header 3, or 6 on replace;
  - header DELETE 3.
- `w` is the pipeline's own `per_etf` counter delta, i.e. exactly what the guard accumulates through `incrementWriteCount`.
- For a fresh 1,000-row month: 9,000 + 3 (header) = 9,003 → **9.003**. The header DELETE and rows DELETE are 0 on a fresh month.
- So 9.003 is **the model applied to the real statement sequence, not a D1 measurement**. The model's per-row constants are DATA2's live measurements.

**Consistency with N4.**

- Every statement that writes `fund_*` tables is now counted: header DELETE, rows DELETE, inserts, sweep and header write.
- The only uncounted writes are the guard's own `holdings_pipeline_state` upserts, as before. That is about one per 100-row batch plus 2 per fund-month, so the real billed c is ≈ 9.02.
- The runbook §5 check reads `per_etf w`, which excludes them, and is therefore consistent with the guard.
- I reproduced 9.003 by re-running `COST (7)`.

## 7. Q6 — tests, mutation check, guard

**Suites.** I ran them in `git archive` copies (scratchpad), with read-only `GIT_DIR` for the 2 Corporate Atlas files that `git show` older blobs.

| Suite | f099080 | daae367 |
|---|---|---|
| `App/ETF Refresh/tests/*.mjs` | 10/10 | **28/28** |
| `uit/tests` | 12/12 | **13/13** |
| Corporate Atlas (`*.test.mjs` + fi-009-explain + entities-api-retirement) | 121: 95 pass, 26 skip | **126: 100 pass, 26 skip, 0 fail** |
| Ops (except ingest-contract) | 19/19 | 19/19 |
| Factory | 79/79 | 79/79 |

**Mutation check (independent).** I put the daae367 test files and fixtures into the **f099080** tree, without using the build's `PIPELINE_SRC`/`PROXY_SRC` hooks:

- holdings-cursor: **8/16 fail**;
- holdings-proxy: **7/7 fail**;
- exp-route: **5 fail** (3 `COST:`, plus Cache API and W1R4 key, which are gen g4);
- hld-cost-migration 4/4 and exp-backfill 21/21 pass. That is expected: one tests new SQL files, the other is a "candidates unchanged" regression guard.

This matches the build report.

**Guard negative experiments (uit-build).**

| Experiment | Result |
|---|---|
| N1 comment appended to `src/holdings-pipeline.js` | **2 fail** (unexpected sha) |
| N2 comment appended to the fixture writer | **1 fail** (fixture ≠ `CURSOR_PIPELINE_SHA`) |
| N5 one-character change inside the COST `storeHoldings` | **3 fail** |
| N3 comment appended to the fixture `ops-heartbeat.js` | 0 fail: **not pinned** (note N6; harmless, because the replay only calls `storeHoldings`) |
| N4 src writer replaced by the f099080 writer | 0 fail, by design (it was already an accepted state; the rollback target) |

**The fixture copy is appropriate.**

- Both fixture files are byte-identical to the f099080 sources (`b504fb9f…0839`, `9ba08d1d…03c0`).
- The loader already took `pipelineSrc` (`uit-nport-load.mjs:83, :202`) and is untouched.
- The only widening is the intended fourth sha in `ACCEPTED_PIPELINE_SHAS`. Under that sha the test asserts that the slice **differs** from the UIT slice, which is correct.
- No Worker config points at `tests/fixtures`.

## 8. Findings

| # | Type | Finding | Blocks the release? |
|---|---|---|---|
| **R1** | **must-fix (rollback file + runbook §4)** | R0/R1 find held months only through `offset_*` keys. An exception during a fund's first chunk leaves `'complete'` rows with **no header and no key** (E11; per-ETF `catch` at `:186–190`). These persist until the fund's next pass. After a full rollback, the old P1/P3/P15/R-EXP1 (status filter only) would serve them partial. **Fix:** add **R0b**, a data-driven list, to `ma-dec-hld-cost-rollback.sql` and run R1 for each pair it returns as well as each key. Recommended form (live plan R0b-C, covering min/max seeks, ≈ 2.5k reads): `SELECT e.series_id, (SELECT MAX(f.report_month) FROM fund_holdings_monthly f WHERE f.snapshot_status='complete' AND f.series_id=e.series_id) mc, (SELECT MAX(s.report_month) FROM fund_snapshot_monthly s WHERE s.series_id=e.series_id) mh FROM etf_master e WHERE e.series_id IS NOT NULL` → act where `mc > mh` or `mh IS NULL`. This catches the newest-month case, the one old P1/R-EXP1 would serve. For full coverage (an older header-less month that old P3 could pick), R0b-D (≈ 0.24M reads per month scanned) is the complete form. The release packet chooses and records the choice | **Yes**, until the rollback file and runbook §4 carry R0b. No Worker code change |
| R2 | note, pre-existing | Stale-key duplicates: a crash after rows are inserted and before the key is saved or deleted makes the next resume re-insert `key..end`, so duplicates are served once the header lands (E1b′, E2, E2b). It is identical on f099080 (E1c) and the CR review §3 recorded it as unchanged. Cheap fix candidate for a follow-up: on resume, take the offset from the stored row count of that month (a covering count ≤ the fund's rows) rather than the key value | No |
| R3 | note | M3 treats any header as "complete". With an **old-writer** header-first month (writer-before-migration E10b, or roll-forward after a writer-only rollback E7c), it clears a valid key, and the month is re-fetched from row 0 a pass later. It is never served wrong (rows NULL), but costs a full re-fetch: up to ≈ 17 writes per stored row across the 6 stranded months if the order is broken. The runbook order prevents it. Keep "3a = 0 before step 5" as a hard gate | No (release condition) |
| R4 | note | F1 is accepted without a fix (§4): +1 read per cold R-EXP1 call | No |
| N1 | note (Entities) | Q10: written with a literal or a directly bound month, `previous_month`'s EXISTS plans as a **range** `(series_id=? AND report_month<?)` on the non-covering index, i.e. a walk over every older row of the series. The shipped SQL binds through `m.rm` and plans an equality. Any future refactor must keep that | No |
| N2 | note | c = 9.003 is modelled; real billed ≈ 9.02 including the guard's own state upserts, as before. The runbook §5 check (per_etf w) is consistent with the guard | No |
| N3 | note | P2 `?month=` checks the header only. Under the old writer (after a writer-only rollback), an in-progress header-first month could be served NULL rows to direct API callers. N1 is met as specified; the front end never sends `month=`. Optional: use the `COMPLETE_MONTHS_SQL` predicate | No |
| N4 | note | Migration step 2 is fail-closed on the **count** (= 6), not the identity of the 6. Holdings is held, so this is acceptable. Optional belt and braces: AND the six `(series, month)` pairs from 1a | No |
| N5 | note | Runbook §3: set `hold_all_jobs` (or confirm that no `/run` caller, the boost included, is active) from step 1 to step 5, not only "if the session cannot finish" | No (release condition) |
| N6 | note | `tests/fixtures/uit-writer-f099080/ops-heartbeat.js` is not byte-pinned (negative experiment N3). Harmless; optional pin | No |
| N7 | note | Build ledger #16 (migration 1a) is not covering on the header side (Q17); ≈ 2.4k reads per pre-check statement. Immaterial | No |

## 9. Sign-offs

- **ETF Product Lead — SIGNED WITH CONDITIONS.**
  - Writer M1/M3/N4: verified by test and by crash experiment.
  - Proxy readers M2/N1: verified.
  - Migration M6: correct and fail-closed. c ≈ 9 accepted (modelled; confirm on 13 Dec).
  - Conditions:
    1. R1 closed (data-driven R0b in the rollback file and runbook §4) before the release packet runs;
    2. order migration → readers → writer, with post-check 3a = 0 and 3b = 0 as a hard gate before the writer deploy (R3);
    3. holdings held from step 1 to step 5 (N5);
    4. the stale-key duplicate hazard (R2) goes to a follow-up packet.
- **Entities Product Lead — SIGNED WITH CONDITIONS.**
  - R-EXP1 dual-condition probes (M2): verified, including old-writer and held fixtures and my E7 cases.
  - Bounded `ns` (M5): live SEARCH. `EXP_CACHE_GEN` = `g4`. expbf untouched: its candidates are header + EXISTS, so held months are excluded.
  - F1 accepted without a fix (+1 read per cold call).
  - Conditions:
    1. `previous_month` stays bound through `m.rm`, never a literal or direct parameter (N1);
    2. the 13 Dec check records `newest_stored_month` before and after for the sampled funds;
    3. the N6 expbf Friday decision is taken in the Sun/Wed/Fri packet, as the runbook §6 says.

## 10. Release conditions for the holdings release packet

1. **R1:** `ma-dec-hld-cost-rollback.sql` gains R0b (recommended form above, EXPLAINed before use). Runbook §4 step 2 runs R1 for the union of R0 keys and R0b pairs. R2's verification covers the same union.
2. Re-read the three rollback targets (runbook §2). meridian-holdings `b12dc029…` is still the pre-cursor-fix version.
3. Hold holdings from migration step 1 until the writer deploy (N5). Run on a non-Sunday, outside 04–05Z, 06Z and the freeze windows.
4. Migration: the 1a/1c expected set exactly → step 2 `changes` = 6 → 3a = 0, 3b = 0, 3c = 1c. **The writer deploys only after this** (R3).
5. Readers (proxy, then entities-api) before the writer. **Never roll back the readers alone while the new writer is live (M4).**
6. 13/14 Dec checks per runbook §5, including `per_etf w / rows ≈ 9.0` for fresh months and R-EXP1 `newest_stored_month` not earlier.
7. Open a follow-up for R2 (resume offset from the stored count).

**This PASS is not deploy or migration permission.**

## 11. Non-actions

- **D1:** 2 calls. 25 EXPLAIN QUERY PLAN with 0 table rows read, plus 2 `sqlite_master` reads (344 rows). 0 written. No migration, no DDL, no `--file`, no PRAGMA.
- **No deploy, rollback, commit or push.** No code, schema, toml or cron change. No secrets or `.env*` opened. No subagent. `13F Seed/gleif-seed.js` not opened.
- **Suites and experiments** ran only in `git archive` copies in the session scratchpad: `rev/full-daae367`, `rev/full-f099080`, `rev/mut`, `rev/neg`. Scripts there: `q2.mjs` (ba681b58…ca76), `gen.mjs` (8c3f8ffc…d27c); output `q2-out.txt` (4c511749…c1db).
- **Not touched:** status files, `STATUS_BOARD.md`, `claude/factory/`, LANE_OPENER files, Main Lane records.
- **One file written:** this report.
