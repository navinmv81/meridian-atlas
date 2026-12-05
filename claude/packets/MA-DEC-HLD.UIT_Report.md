# MA-DEC-HLD.UIT — Report (build only)

```text
PACKET:      MA-DEC-HLD.UIT · Control v1 (sha256 12d0e16d05da8b72238814150c61a1b5d3b82420f45e8d8e8bd27c4a0b34ae43) · Task v1 (sha256 53cae32735b67360f5717d528c323ee2b8208b3a397846b4cd33f6997361bb4f)
RUN:         r-20261205T094051Z-e663 · interactive · Engineering Lead (ETF PL holdings path, Entities PL link data)
BRANCH:      December-2026 · base e7a120ee3eb028e62745f9fc496b07238e63401a (= origin) → commit e7195015ed2b77679ada63c3a1b9bb7aa22d1bd8 (pushed, ls-remote =)
OUTCOME:     built and tested; NOT deployed; migrations NOT run; no D1 writes; no SEC or Worker calls
D1:          1 call (Sat 5 Dec 09:49Z, outside freeze windows): 11 × EXPLAIN QUERY PLAN (0 read / 0 written) + 1 sqlite_master read (167 rows read, 0 written)
REVIEWER:    MA-DEC-HLD.UIT.REVIEW (Architect, ETF PL + Entities PL sign-offs)
```

## 1. Verdict

Every Control item is done, with no stop gate hit.

- SPY, DIA and MDY (surrogate keys `C<CIK>`) now find their NPORT-P filings through the CIK's EDGAR submissions feed and store them through the unchanged header-gated `storeHoldings()`. QQQ stays on EFTS.
- The 4 UIT entity links have migration files: pre-check, a guarded all-or-nothing apply, post-check and rollback. They are not run.
- The exposure back-fill picks the 4 funds up once the links carry the key, with no code change (EXP-D3).
- R-EXP1 and the proxy routes serve a surrogate-key fund exactly like a series fund.

All suites are green except the one known failure (`ops-a` docs mirror, `ma-etf.js`, from EXPOSURE3, until go-live).

## 2. Preconditions (all ✔)

| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch · HEAD · origin | `December-2026` · `e7a120ee3eb0…63401a` = `ls-remote` |
| Lane opener sha256 | `fc17f98b…b707` ✔ · `dispatch check`: eligible = [MA-DEC-HLD.UIT], running = [] · `BEGIN … run r-20261205T094051Z-e663` |
| Control / Task sha256 = Status | `12d0e16d…4ae43` / `53cae327…bb4f` ✔ |
| 9 Main Lane pins (Task table) | all match, re-checked before commit ✔ |
| Day / window | Saturday; D1 call at 09:49Z (freeze windows 05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z) |

## 3. Item 1 — CIK path (`App/ETF Refresh/src/holdings-pipeline.js`)

**Surrogate marker (read, not invented).** `uit-nport-load.mjs keyFor()` writes `etf_master.series_id = 'C' + 10-digit CIK` for a fund whose NPORT-P header has no real series id. The MA-NOV-UIT apply also set `etf_master.cik` to that same CIK (APPLY report: SPY `0000884394|C0000884394`, DIA `0001041130|C0001041130`, MDY `0000936958|C0000936958`). The pipeline recognises a surrogate by `^C(\d{10})$` (`surrogateCik()`). `S000101292` (QQQ) and any other key do not match, so QQQ keeps EFTS. This is shown by code path and by test, with no live call.

**Change.** In `processEtfHoldings()`:
- **Surrogate key:** `nportHitsFromSubmissions()` makes one GET to `https://data.sec.gov/submissions/CIK##########.json` with the same `SEC_UA`. It keeps `filings.recent` rows whose `form = 'NPORT-P'` and maps them into the EFTS hit shape (`adsh` = accessionNumber, `file_date` = filingDate, `period_ending` = reportDate, `ciks` = [CIK]). The rest of the per-month loop is untouched: newest first, `REPORT_MONTH_LOOKBACK = 1` (D1a), resume key, M3 header check, `primary_doc.xml` from `www.sec.gov/Archives/edgar/data/<cik>/<acc>/`, and `storeHoldings(db, series_id = C<CIK>, …)`.
- **XML check:** a surrogate key never appears in the XML, so `xml.includes(series_id)` becomes `surrogateXmlMatches()` for surrogate keys only. The genInfo `regCik` must equal the key's CIK, and the header must carry no real `S\d{9}` series id (a real one would be a different key). A failing XML is skipped, as today (`continue`).
- **Fail closed:** if `etf_master.cik` is set and differs from the key's CIK, the fund throws before any fetch. It is counted errored and the cursor moves past it, as for an EFTS failure. A non-200 from the feed throws the same way.
- **Not paged:** `filings.files` (older filings) is never read, so it costs no extra subrequest. The newest NPORT-P is always in `recent`.

**`storeHoldings()` unchanged.** Its slice is byte-identical to `e7a120e` (sha256 `6e74ab15…9ee8d`, before and after), so there is no new write statement. Test UIT (1) also shows that the surrogate fund issues exactly the same set of write statements as a series fund.

**Subrequests (harness, per single-fund run):**

| Case | Before (`e7a120e`) | After |
|---|---|---|
| Surrogate fund with a new 250-row NPORT-P | 11 (EFTS 0 hits → no_filings; never fetched) | 35 (1 feed + 1 XML + D1), **= the same fund under an S key (35)** |
| Surrogate fund, no NPORT-P | 11 | 11 (= series fund with no EFTS hit) |
| Discovery fetches per fund | 1 (EFTS) | 1 (feed) — fetch count unchanged; still bound by the 50 limit |

Existing figures re-measured: empty run 9; two new funds 49; two complete funds 19; writes per holding 9.003 / 9.001.

## 4. Item 2 — `no_filings`

A surrogate fund that resolves through the feed is no longer `no_filings`. One whose feed has no NPORT-P still is, and is done for the pass. Heartbeat detail stays ≤ 2 KB: 25 no-filing surrogate funds produce a capped list of 20 and 2,048 bytes or less (test UIT (2)). The `holdingsEvent()` code is unchanged.

## 5. Item 3 — entity links (HLD-05), migration files only, NOT RUN

Files are in `App/Corporate Atlas/migrations/`:

| File | Content |
|---|---|
| `ma-dec-hld-uit-link-1-precheck.sql` | P1 `n 4, nulls 4` · P2 the 4 rows (record entity_id/source/created_at) · P3 etf_master carries the 4 keys (`n 4`) · P4 no link row carries a key (`n 0`) · P5 index list |
| `ma-dec-hld-uit-link-2-apply.sql` | **one** `UPDATE fund_entity_link SET series_id = CASE etf_symbol …` (SPY `C0000884394`, QQQ `S000101292`, DIA `C0001041130`, MDY `C0000936958`) `WHERE … series_id IS NULL` AND (exactly 4 NULL rows) AND (etf_master carries all 4 keys) AND NOT EXISTS (a link already carrying a key). All or nothing: **expected changes 4, re-run 0** |
| `ma-dec-hld-uit-link-3-postcheck.sql` | Q1 `n 4` · Q2 rows (entity_id/source/created_at = P2) · Q3 each key on exactly 1 link · Q4 back-fill reach (header + complete-rows EXISTS, ≥ 2026-04, no coverage row) |
| `ma-dec-hld-uit-link-rollback.sql` | `UPDATE … SET series_id = NULL WHERE (symbol AND key)` × 4 — expected 4, re-run 0. Does **not** delete exposure/coverage rows the back-fill may have written meanwhile (a separate reviewed delete if ever wanted) |

**Other columns and constraints.** Only `series_id` is in the SET. The live DDL was read from `sqlite_master`:
- `etf_symbol TEXT PRIMARY KEY, series_id TEXT NULL, entity_id INTEGER NOT NULL, source TEXT NOT NULL DEFAULT 'auto', created_at DATETIME`.
- The only index is `sqlite_autoindex_fund_entity_link_1`, on the etf_symbol PK. No index or unique constraint contains `series_id`, so none can be violated.
- **Expected writes ≈ 4** (4 rows, no secondary index): the low end of the 4–8 range.

`entities-seed` upserts `ON CONFLICT(etf_symbol) DO UPDATE SET entity_id` only, so the weekly seed never resets the key.

The pre-check shape is not verifiable in this packet, because table reads are not allowed here. It is checked in the files and tests, and at go-live by P1–P4. The apply is all-or-nothing, so a shape difference changes 0 rows. The test covers 5 such cases.

## 6. Item 4 — back-fill inclusion (EXP-D3): no code change

This uses the exp-backfill fixture harness (`tests/hld-uit-link.test.mjs`), which adds the 4 UIT funds with headers, complete rows and NULL links.
- **Before the apply:** 0 candidates for holders 501–504.
- **After the apply:** `SQL.candidates` returns `[2026-05 501, 2026-05 503, 2026-06 502, 2026-06 504]`. `runExpBackfill` writes their coverage rows (total 100, mapped 80) and exposure rows, with redirect 1001 → 1002 applied as for any fund. After that no candidate is left.
- **Header + EXISTS rule kept:** DIA with no header and MDY with only NULL-status rows are not candidates. Post-check Q4 uses the same rule.

`exp-backfill.js` is untouched.

## 7. Item 5 — R-EXP1 and proxy

- **R-EXP1** (`Corporate Atlas/tests/hld-uit-route.test.mjs`): fixture ETF A copied under `C0000884394` as SPY. `/api/exposure/etf/SPY` and `?month=2026-03` equal ETF A's body (entities, tiers, months, counts), apart from symbol and series_id. The partial month is ignored the same way.
- **Proxy** (`ETF Refresh/tests/holdings-uit-routes.test.mjs`, live index set): SPY `C…` and a twin under `S…` with identical data. `/api/etf-holdings-stored` and `/api/etf-changes` give identical bodies modulo identifiers, newest served month 2026-09 (the no-header 2026-10 → 404). Overlap shows identical weights, and compare shows identical snapshot, top10, countries and concentration. `/api/etf-exposure?stock=NVDA` lists both funds, and the no-header month is not served.
- `src/index.js` and `entities-api.js` are not changed.

## 8. Item 6 — UIT guard / pins

`uit/tests/uit-build.test.mjs` changes:
- A fifth accepted pipeline sha, `UITCIK_PIPELINE_SHA = 757ccc493e483ef63431a172d49e9781338f6e8ca55e14c346e4e846a48e4da1`, with a comment.
- `COST_STORE_HOLDINGS_SLICE_SHA = 6e74ab15…9ee8d`: for the COST and UIT-CIK states, `storeHoldings()` must equal the header-gated slice.
- `HEADER_GATED_SHAS` replaces the two `=== COST_PIPELINE_SHA` checks: the summary provenance check, and the "loader fails closed on the header-gated writer" check.

Unchanged: provenance (`pipeline_sha256 = UIT_PIPELINE_SHA`), the pre-CR writer fixture, and `uit-nport-load.mjs` (not touched). Result: 13/13.

**Negative experiment** (PIPELINE_SRC → scratch copies):
- (a) A one-line stray comment appended: 2 failures, "unexpected holdings-pipeline.js sha fedfdf5f…".
- (b) A one-word change inside `storeHoldings` (`INSERT OR REPLACE` → `INSERT OR IGNORE` on the header): 2 failures, sha `92806e4d…`.

## 9. Tests

| Suite | Result |
|---|---|
| `ETF Refresh/tests/holdings-cursor.test.mjs` | 21/21. Test (e) rewritten: it asserted that SPY `C…` goes to EFTS, which is the behaviour this packet replaces. It now covers EFTS no-hit and CIK-feed no-NPORT-P. New: UIT (1) CIK path + newest only + header last + same write set + QQQ on EFTS; (2) no_filings + ≤ 2 KB; (3) held surrogate resumes via CIK path + stall after 3 zero-progress runs; (4) fail closed (wrong regCik, real seriesId, no regCik, unpadded regCik ok, etf_master.cik mismatch, feed 503, key regex); (5) subrequests equal |
| `ETF Refresh/tests/holdings-uit-routes.test.mjs` (new) | 2/2 |
| `ETF Refresh/uit/tests/uit-build.test.mjs` | 13/13 |
| `Corporate Atlas/tests/hld-uit-link.test.mjs` (new) | 6/6 |
| `Corporate Atlas/tests/hld-uit-route.test.mjs` (new) | 1/1 |
| All other tracked `*.test.mjs` (44 files total) | green, except **`App/Ops/tests/ops-a.test.mjs`: 1 failure = `[REL.GO M-2] docs/ mirror … → ["ma-etf.js"]`** (expected from EXPOSURE3 until go-live). Nothing else fails |

The directory form `node --test "App/ETF Refresh/uit/tests/"` errors with "Cannot find module" on this Node version. That is a module-resolution quirk unrelated to this change, so the file form was used.

**Mutation check against `e7a120e`** (its `holdings-pipeline.js` under the new cursor suite): 6 fail, namely (e) and UIT (1)–(5). The 15 pre-existing cursor/COST tests pass, so cursor, hold, stall and header behaviour is unchanged.

## 10. Checks

**Live EXPLAIN** (`npx wrangler d1 execute meridian-etf --remote --json --command`, one call, statements taken verbatim from the committed files):

| # | Statement | Plan (abridged) |
|---|---|---|
| 1–2 | pre P1, P2 | SEARCH fund_entity_link autoindex (etf_symbol=?) |
| 3 | pre P3 | MULTI-INDEX OR × 4 SEARCH etf_master autoindex (ticker=?) |
| 4 | pre P4 | SCAN fund_entity_link (small table, ~240 rows) |
| 5 | pre P5 | SCAN sqlite_master |
| 6 | **apply** | SEARCH fund_entity_link (etf_symbol=?) · scalar subqueries: SEARCH (etf_symbol=?), MULTI-INDEX OR etf_master × 4, SCAN fund_entity_link (NOT EXISTS) |
| 7–8 | post Q1, Q2 | MULTI-INDEX OR / SEARCH autoindex (etf_symbol=?) |
| 9 | post Q3 | SCAN fund_entity_link + temp b-tree GROUP BY |
| 10 | post Q4 | SEARCH fel (etf_symbol=?) · SEARCH s idx_snapshot_series (series_id=? AND report_month>?) · SEARCH f EXISTS COVERING idx_holdings_status_series_month · SEARCH c COVERING coverage PK — no holdings scan |
| 11 | **rollback** | MULTI-INDEX OR × 4 SEARCH autoindex (etf_symbol=?) |
| 12 | `sqlite_master WHERE tbl_name = 'fund_entity_link'` (system table) | 167 rows read · DDL + 1 autoindex (§5) |

Totals: 12 statements, rows_read 167, rows_written 0. The pipeline change adds no SQL, so there is nothing else to EXPLAIN.

**Dry run** `npx wrangler deploy --dry-run -c "App/ETF Refresh/wrangler-holdings.toml"` (wrangler 4.96.0):
- Bindings: `env.DB (meridian-etf)`, `OPS_INGEST_URL`, `OPS_EMITTER = holdings-cf`.
- Cron: `0 4 * * sun`.
- `wrangler-holdings.toml` is byte-identical to `e7a120e`.
- Upload: 27.16 KiB, gzip 8.22 KiB.

Bindings, vars and cron are unchanged.

**Egress (for the go-live check, not called):** the new host is `data.sec.gov` (public HTTPS, SEC fair-access ≤ 10 req/s, the same `SEC_UA`). The Worker already fetches `efts.sec.gov` and `www.sec.gov` under `global_fetch_strictly_public`, which only restricts to public addresses, so no config change is expected. Go-live should confirm on the first Sunday run (heartbeat `errors`, or log line `EDGAR submissions fetch failed`) that the feed answers 200 from Workers.

## 11. Go-live notes (for the review and release packets)

1. **Order:** the link migration (pre-check → apply → post-check) and the holdings Worker deploy are independent; either can go first.
   - The link apply makes the 06:00 back-fill pick up the 4 funds' stored months on its next run day. The cost is small: SPY 504, QQQ 105, DIA 30, MDY 400 holdings.
   - The Worker deploy makes the surrogates refresh from the next Sunday 04:00 run.
2. **First Sunday after deploy:**
   - SPY, DIA and MDY each cost 1 feed fetch. Their newest NPORT-P is fetched only if it is newer than the stored month (SPY and MDY stored 2026-09, DIA 2026-07).
   - A new month costs about 9 writes per holding (≈ 4.5k SPY, ≈ 3.6k MDY, ≈ 0.3k DIA), within the existing per-run guards.
   - The surrogates sit at positions ~99/138/177 in the cursor order (MA-NOV-UIT.REVIEW F1, DATA2 §4), so they are reached when the cursor gets there, not necessarily on the first Sunday.
3. **QQQ:** unchanged path (EFTS resolves, DATA2 §11 item 9). Its 2026-09 filing loads when the cursor reaches it.
4. **Rollback:**
   - Worker: `wrangler rollback` to the version live before the release.
   - Links: `ma-dec-hld-uit-link-rollback.sql` (exposure rows written by the back-fill in between are not removed; see §5).
   - `uit-nport-load.mjs` and the UIT apply/rollback SQL are untouched and still pinned to the pre-CR writer.
5. **Known limitation (record only):** a surrogate filing whose header gains a real series id is skipped silently. The trust would then need re-keying, which is a separate packet.

## 12. Non-actions

- **Not done:** deploy, migration run, D1 write, table read (only the system table above), SEC call, Worker call, front-end edit, secrets, `.env*`, config, or Status / board / Tower / LANE_OPENER / Main Lane edits (pinned records committed unedited). Also no subagents, `git add -A`, amend, reset, rebase, pull, force or delete.
- **Committed (`e719501`):** 10 source, migration and test files, the Control and Task, and the 9 pinned records.
- **Not committed:** this report (written after the commit, as Task step 5 orders) and `MA-DEC-HLD.UIT_Status.json` (dispatcher-owned).
