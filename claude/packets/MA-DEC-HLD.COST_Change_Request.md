# Change Request: MA-DEC-HLD.COST — cheaper holdings writes (drop 4 unused indexes + remove the `snapshot_status` UPDATE)

**Requester:** ETF Product Lead (holdings tables, pipeline), with an Entities Product Lead section (§7) | **Date:** 2026-12-03 | **Priority:** High (C1b D1, DML-1202-1)
**Status:** Draft — for MA-DEC-HLD.COST.CR.REVIEW (Architect), then one Founder decision (§12). **No schema, index, code or deploy change is authorised by this document.**

```text
PACKET:   MA-DEC-HLD.COST.CR · Control v1 (4c9f5e3c…5a70) · Task v1 (987500…e5b8) · run r-20261203T202609Z-c005
EVIDENCE: claude/packets/MA-DEC-HLD.COST.CR_Report.md (query ledger, plans, tables)
BASE:     December-2026 @ f099080 (= origin); pipeline = 4ef2203 cursor fix (not yet deployed)
D1:       501 rows read (sqlite_master ×3; EXPLAIN ×29 = 0), 0 written, 20:27–20:31Z Thu 3 Dec
```

## 1. Description

Each stored holding costs **11 D1 row-writes** (DATA2 §7.1, measured on 35 funds):

- **9 on insert:** the table row + 7 secondary index entries + the `AUTOINCREMENT` counter row in `sqlite_sequence`;
- **2 on mark-complete:** `UPDATE … SET snapshot_status = 'complete'` rewrites the row and moves its entry in `idx_holdings_status_series_month`, the only index that contains `snapshot_status`.

The 9 + 2 split is measured. Which index or counter accounts for which write is inferred from the live schema (§3); it matches the measurement exactly.

This CR proposes two changes:

1. **Drop 4 secondary indexes that no live code path uses** (§4). This saves 4 writes per inserted row, and the same 4 on every row a re-fetch deletes.
2. **Stop marking rows complete one by one.** New rows are inserted as `'complete'`. A month becomes visible only when the pipeline writes its `fund_snapshot_monthly` header row, and the header is written **last**, not first (§6). This saves 2 writes per row and costs about 3 writes per fund-month.

**Result: c = 11 → 5 writes per holding** (−55%). DATA2 estimated c ≈ 6–7, assuming 2–3 index drops. The live schema has 4 unused indexes.

## 2. Business justification

- **Holdings cannot keep pace today.** One sweep takes about 33 weeks. Inflow is about 18.3k rows/week against capacity of about 7.3k (DATA2 §10).
- **The cost cut is the cheapest lever that does not truncate data.** With it, the combined C1b route reaches a sweep of about 6 weeks (§9).
- **D1 limits have been hard since 1 Sep 2026 (DML-1203-1).** Every write saved per row is headroom for the Sun/Wed/Fri plan, and it lowers the risk of an account-wide D1 outage.

## 3. Live index inventory (read 20:27Z from `sqlite_master`)

| Index on `fund_holdings_monthly` | Definition | In repo migrations? |
|---|---|---|
| `idx_holdings_series_month` | `(series_id, report_month)` | yes — `App/ETF Refresh/schema-phase1-holdings.sql` |
| `idx_holdings_security` | `(security_ticker, report_month)` | yes — same file |
| `idx_holdings_cusip` | `(cusip, report_month)` | yes — same file |
| `idx_holdings_month` | `(report_month)` | **no** — only in the test fixture `tests/fixtures/exp-backfill/schema.sql` and `DEPLOYMENT_READINESS_2026-06-20.md` |
| `idx_holdings_status_series_month` | `(snapshot_status, series_id, report_month)` | **no** — only in test fixtures (`exp`, `exp-backfill`) and the June readiness doc |
| `idx_holdings_security_name` | `(UPPER(TRIM(security_name)))` | **no** — only in the June readiness doc |
| `idx_fhm_isin` | `(isin) WHERE isin IS NOT NULL` | **no** — created by hand (gate1-instrument-resume.js:84, "Tech Ops approved 2026-06-17") |

- **Drift.** 4 of the 7 live indexes exist in no migration file. `schema-phase1-holdings.sql` also omits the `snapshot_status` column (that is in `migrations/a1-a4-upgrade.sql`). The build packet adds a migration file that records the live schema after this change, so the repo becomes the source of truth again.
- **Header table.** `fund_snapshot_monthly` also carries `idx_snapshot_series (series_id, report_month)`, a duplicate of its primary-key autoindex. It is out of scope here (about 1 write per fund-month); this is noted only.
- **No views or triggers** reference the table (checked 20:30Z).
- **Planner basis.** D1 has **no `sqlite_stat1`**, so its planner runs without statistics. A local SQLite copy of the exact live schema (3.51.2, also without statistics) chose **the same index as live D1 for all 29 statements** (EXPLAIN, 0 rows read). The plans for the "after drop" cases therefore come from that local model.

## 4. Impact analysis — index verdicts

The full reader inventory (29 statements: SQL, caller, route, live plan) is in the report §3. In summary:

| Index | Live readers | If dropped | Write saving / row | Verdict |
|---|---|---|---|---|
| `idx_holdings_series_month` | Proxy P2–P13 (holdings-stored, changes, overlap, compare), holdings H1–H4 (completeness count, DELETE, UPDATE, coverage_depth), meta P17/P19 | These fall to `idx_holdings_month` (whole-month ranges, about 87k rows) or to scans | — | **Keep** (core) |
| `idx_holdings_status_series_month` | P1, P14, P15, P18, P20; **R-EXP1** (6 subqueries + `ns` skip-scan); **expbf** B1 (`INDEXED BY` — a hard dependency, errors if dropped), B2; entities-seed D1 | P14 and D1 become full scans; B1 errors | (1) | **Keep** |
| `idx_holdings_security_name` | entities-enrich Phase 1 ISIN lookup N1 (daily 06:00) | N1 would use `idx_fhm_isin (isin>?)`, a range over every ISIN row | — | **Keep** |
| `idx_holdings_security` | **none.** P15/P16 use `UPPER(security_ticker)` and `LIKE '%…%'`, which cannot use it | No plan changes (29/29 identical) | 1 | **Drop** |
| `idx_holdings_cusip` | **none live.** Its only reader was the one-off MA-OCT-009 §4.4 PepsiCo pre-deploy check. That check passed (8 reads), and the bond gate opened on 30 Oct. The test `tests/fi-009-explain.mjs` still asserts the plan | No plan changes | 1 | **Drop** (retire the S3 assertion in that test) |
| `idx_fhm_isin` (partial) | **none live.** Its only reader was the one-off `gate1-instrument-resume.js` (June) | No plan changes | 1 per row that has an ISIN | **Drop** |
| `idx_holdings_month` | P16 only (`/api/etf-exposure?stock` trend), which today is a **full index scan** (`SCAN h USING INDEX idx_holdings_month`) | P16 becomes `SCAN h` + a temp b-tree. Reads go **down** (≈ 1 read per row instead of index entry + row lookup). It also removes the plan trap that read 87,241 rows in UIT.BUILD (`series_id IN (…) AND report_month = ?`) | 1 | **Drop** |

**What is lost.** No live query changes plan. Some future queries become impossible to serve cheaply, and getting them back would require an index rebuild (§8):

- "Which funds hold CUSIP X" and "which funds hold ISIN Y" (a bond-to-ETF-holder lookup).
- An equality lookup by security ticker. A future redesign of `/api/etf-exposure` could have used it; see risk R5. The precomputed `entity_exposure_monthly` (expbf) is the intended path for company-to-fund exposure instead.

## 5. Status-UPDATE removal — current state

- **The writer.** `storeHoldings` (`holdings-pipeline.js`):
  - On the first chunk (`insertOffset === 0`): `INSERT OR REPLACE` the header (`:457`), then `DELETE` the month's rows (`:470`).
  - Every row is inserted with `snapshot_status` NULL (`:487`).
  - When `done`: a budget pre-check (`:560`), then the `UPDATE … 'complete'` (`:576`).
- **Two reader families exist today:**
  - **(a) Readers that filter `'complete'`:** P1, P14, P15, P18, P20, R-EXP1, expbf, entities-seed.
  - **(b) Readers that do not filter.** These pick the newest month in `fund_holdings_monthly` whatever its status: P3 (`/api/etf-changes`), P6 (`/api/etf-overlap`), P10–P13 (`/api/etf-compare`), the meta queries P17/P19, and P2 when `?month=` is given.
- **Pre-existing defect found (not caused by this CR).** Family (b) already serves partial months: for example the stranded MBB 2026-08 month (3,500 of 11,211 rows). This CR fixes it as a side effect (§6 step 4).
- **The UIT path.** `uit-nport-load.mjs` replays the same statements: insert NULL (rule R5), then UPDATE `'complete'` (R6). It was applied on 27 Nov, so the UIT rows are `'complete'` with headers. `uit-build.test.mjs` pins the pipeline sha and the `storeHoldings` slice, so this CR's writer change must re-pin them (§11).

## 6. Status-UPDATE removal — design ("header = complete")

**Invariant after the change:** a `(series_id, report_month)` is served **if and only if its `fund_snapshot_monthly` row exists and its rows are `'complete'`.**

1. **Writer.**
   - When `insertOffset === 0`: `DELETE` the header first, then `DELETE` the rows. This replaces today's `INSERT OR REPLACE`.
   - Insert rows with the literal `'complete'` in place of `NULL`.
   - When `done`: keep the budget pre-check, then **write the header** (`INSERT OR REPLACE`, ≈ 3 writes: row, PK autoindex, `idx_snapshot_series`).
   - Then run a **legacy sweep:** `UPDATE fund_holdings_monthly SET snapshot_status='complete' WHERE series_id=? AND report_month=? AND snapshot_status IS NULL`. It is planned on `idx_holdings_status_series_month (NULL, series, month)`. For a fresh month it touches 0 rows and costs about 1 read and 0 writes. It only costs anything on the 6 legacy stranded months (2 writes per legacy row, counted by the guard as today).
   - Header values (net assets, returns, filing date) are parsed from the XML on every run, so they are available at the end.
   - The deferred-mark-complete path (`:560–566`) becomes "deferred header write". It works the same way, but the deferred step now costs about 3 writes instead of 2 × rows.
2. **Partial months stay invisible.** A held fund has rows but no header, so every reader below excludes it. It is also excluded from the completeness check `processEtfHoldings:331` (that check needs a header). The resume path does not need a header.
3. **Readers in family (a)** add the header condition. The cost is one PK seek (≈ 2 reads) per probed fund-month; it is never added per holding row:
   - **Proxy P1** (holdings-stored): `… AND EXISTS (SELECT 1 FROM fund_snapshot_monthly s WHERE s.series_id = h.series_id AND s.report_month = h.report_month)`. With `ORDER BY report_month DESC LIMIT 1`, this steps past a header-less newest month.
   - **Proxy P15/P18** (exposure): do **not** add the condition inside the per-row correlated `MAX` (that would add about 2 reads per scanned row). Instead, resolve each series' newest complete month **from `fund_snapshot_monthly`** (one pass over the header table, via `idx_snapshot_series`), then filter holdings to those pairs. See R5 on this route's existing read cost.
   - **Proxy P14** (any complete): `SELECT 1 FROM fund_snapshot_monthly LIMIT 1`.
   - **Proxy P20** (universe stats): its months already come from `universe_changes_monthly`, which only `computeUniverseChanges` writes. That function is **not called anywhere** (dead code, as is `refreshPhaseReadinessCache`). No change; noted only.
   - **R-EXP1, expbf, entities-seed:** see §7 (Entities domain).
4. **Readers in family (b)** take the newest month from the header table instead of from holdings. This is P3, P6, P10–P13 and the P17/P19 meta. The change is a seek on `idx_snapshot_series` instead of the holdings range, so reads go **down**, and it closes the pre-existing partial-month leak. `/api/etf-snapshot` already reads the header, and after the change it serves complete months only.
5. **Migration data step (one day, before the new writer runs).** For every `offset_<ticker>_<month>` key in `holdings_pipeline_state` (6 today, per DATA2 §4), `DELETE` the header of that month, ≈ 3 writes each.
   - Their NULL rows are already invisible to family (a), and with no header they become invisible to family (b) too.
   - If a key is resumed, the legacy sweep in step 1 completes it.
   - If a key is orphaned (a newer filing appears, as with BND 2026-06 → 2026-09), it stays invisible until the C3 clean-up, which now also costs 5 writes per deleted row instead of 9.
6. **Interaction with the cursor fix (`4ef2203`).**
   - Hold-on-partial, the stall breaker, lookback 1 and the resume keys are unchanged.
   - A held fund's rows were already invisible; they now stay invisible because there is no header.
   - The orphaned-key case (CURSOR.REVIEW D1a/C3) becomes simpler: an orphaned month is invisible by construction.
   - The Ops C1 `job_frozen` fix is independent of this CR.
   - Both `CURSOR_PIPELINE_SHA` (`holdings-cursor.test.mjs`) and `UIT_PIPELINE_SHA` / the `storeHoldings` slice pin (`uit-build.test.mjs`) must be re-pinned in the build.
7. **Per-holding saving:** −2 writes (the UPDATE), +≈ 3 writes per fund-month for the header write, and +0 for the legacy sweep on fresh months.

**Alternatives considered and rejected:**

- **Write each fund-month as one atomic `db.batch`.** That is unbounded in size and conflicts with `MAX_BATCHES_PER_RUN` resume.
- **Drop `snapshot_status` and its index as well (c → 4).** That is a further −1 write per row, but 8 readers would have to be rewritten, including R-EXP1's skip-scan and expbf's `INDEXED BY`. It is also irreversible on the same terms as §8. January at the earliest.
- **Remove `AUTOINCREMENT` (−1).** That is a table rebuild: every row copied at about 5–9 writes each, ≈ 3.5–6.3M writes. Not viable on Free.

## 7. Entities Product Lead section — readers in the Entities domain

| Reader | File | Change | Read effect |
|---|---|---|---|
| **R-EXP1** month probe `mm.latest` / `mm.asked`, `previous_month`, `count_for_cap`, `h` | `entities-api.js:1013–1048` | `latest`/`asked`/`previous_month` read `fund_snapshot_monthly` (PK / `idx_snapshot_series`, `ORDER BY report_month DESC LIMIT 1`). `h` keeps `snapshot_status='complete' AND series_id AND report_month`, which is now always a header month. `count_for_cap` COALESCE fallback unchanged | ≈ same (one header seek per probe instead of one covering-index seek) |
| **R-EXP1** `newest_stored_month` (`ns` recursive skip-scan) | `entities-api.js:1021–1028` | The same skip-scan shape over `fund_snapshot_monthly` via `idx_snapshot_series (series_id, report_month)`, so a partial load never moves it — the W1R5 rule is preserved | ≈ 242 seeks, unchanged |
| R-EXP1 cache | `entities-api.js:1116` | **Bump `EXP_CACHE_GEN`** (SQL change), per the file's own rule | one cold cache day |
| **expbf** `candidates` (B1) | `exp-backfill.js:89–94` | Candidates already come from headers. The `EXISTS … INDEXED BY idx_holdings_status_series_month` clause becomes redundant but stays harmless; keep it (the index is kept) | unchanged |
| **expbf** batch `h` (B2) | `exp-backfill.js:71–77` | None: it is fed only header months | unchanged |
| **entities-seed** Step 3 (D1, Mon 04:00) | `entities-seed.js:357–366` | Add `AND EXISTS` header per (series, month), or accept that issuer names from held partial months seed early (harmless: names only). Recommended: accept, no change | unchanged |
| **entities-enrich** Phase 1 (N1) | `entities-enrich.js:140–145` | None (no status filter; name lookup) | unchanged |

**Deploy order between the domains:** the readers ship first, the writer second (§10). R-EXP1 is the only Entities reader that must change. It needs Entities PL sign-off and the existing `exp-route.test.mjs` / counting-view tests.

## 8. Rollback plan — **the index drops are effectively irreversible on Free**

| Index | Entries to rebuild (≈ table rows) | One day's hard limit | Fits one day? | Label |
|---|---|---|---|---|
| `idx_holdings_security` | ≈ 0.70–0.72M (DATA 30 Nov: a whole-table read was 703,818 rows; +≈ 9–18k/week) | 100k writes | **No (≈ 7×)** | **Effectively irreversible** |
| `idx_holdings_cusip` | ≈ 0.70–0.72M | 100k | **No** | **Effectively irreversible** |
| `idx_holdings_month` | ≈ 0.70–0.72M | 100k | **No** | **Effectively irreversible** |
| `idx_fhm_isin` | ≤ 0.72M (rows with an ISIN) | 100k | **No** | **Effectively irreversible** |

- **A `CREATE INDEX` is one statement and cannot be split across days.** On Free, any rebuild therefore crosses the 100k/day hard limit. D1 then fails **every** query on the account (live site included) until 00:00 UTC.
- **If a rebuild is ever needed** (the multi-day plan):
  - (a) **Planned outage day:** pause all writers (`hold_all_jobs`, boost, expbf); run `CREATE INDEX` at about 00:10Z; accept up to about 24 h of D1 outage (site APIs down); announce it beforehand. One index per outage day.
  - (b) **Shadow-table copy:** create `fund_holdings_monthly_v2` with the wanted indexes, copy about 10–11k rows/day (≈ 9 writes/row) for about 65+ days, then swap by `ALTER TABLE … RENAME`. That is impractical.
  - Neither is a rollback in the normal sense. **The rollback for the index part is "do not drop".** That is why Option 2 (§12) exists.
- **Cost of the drop itself:** ENT-CR1 measured `DROP INDEX` at **1 write** and about 319 reads (Oct decisions log, ML-1029-1). So 4 drops ≈ 4 writes and ≈ 1.3k reads.

**Rollback for the status-UPDATE removal (reversible):**

- **Trigger:** wrong months served, R-EXP1 `newest_stored_month` regresses, the holdings run errors, or the first observed Sunday checks fail.
- **Steps:**
  1. `wrangler rollback` meridian-holdings to the pre-CR version (the cursor-fix version) **first**.
  2. Before any old-code run, use one bounded statement per in-flight key: `UPDATE fund_holdings_monthly SET snapshot_status = NULL WHERE series_id=? AND report_month=? AND snapshot_status='complete' AND NOT EXISTS (header)`. This means ≤ 3,500 rows × 2 writes per held fund, and only for months with an `offset_*` key. Without it, old readers would serve the header-less partial rows, because they are already `'complete'`.
  3. Roll back the proxy, then entities-api (both targets recorded at deploy). The `EXP_CACHE_GEN` bump has expired.
- **Verification:** for every `offset_*` key, `COUNT(*) WHERE status='complete'` is 0 (an indexed range); P1/R-EXP1 return the same months as before the deploy for 5 sampled funds; the next holdings run marks complete as before.
- Headers written by the new code for completed months stay valid for the old code. No data step is needed there.

## 9. Budget plan

**Migration (one weekday, not Sunday, outside the freeze windows; holdings paused for the step):**

| Step | Writes | Reads |
|---|---|---|
| 4 × `DROP INDEX` | ≈ 4 | ≈ 1.3k (sqlite_master scans) |
| Delete headers of the 6 `offset_*` months (PK) | ≈ 18 | ≈ 15 |
| Pre/post checks (`sqlite_master`, key list, 6 header PK probes, EXPLAIN set) | 0 | ≈ 0.6k |
| **Total** | **≈ 22** | **≈ 2k** |

That is far below the 58k rule and the 100k/5M hard limits, and it runs on any non-holdings day.

**Steady state:**

| | Today | After |
|---|---|---|
| Writes per inserted row | 9 | **5** (1 row + 3 indexes + `sqlite_sequence`) |
| Mark-complete per row | 2 | **0** |
| Per fund-month overhead | header 3 at start | header delete ≈ 3 (only on re-fetch) + header write 3 at end |
| **c (writes per holding)** | **11** | **≈ 5.0** (+3 per fund-month ≈ +0.003 for a 1,000-row fund) |
| Re-fetch DELETE per row | ≈ 9 | ≈ 5 |
| Legacy sweep (6 stranded months, once each, only if resumed) | — | ≤ 2 × 18,300 = 36.6k in total, counted by the guard |
| Reads, proxy family (b) | newest month from holdings range | header seek (lower) |
| Reads, R-EXP1 | ≈ 4.3–4.7 per holding + ≈ 242 | unchanged ± a few |

**Effect on DATA2's lever table (§10 there; estimate, V = 237,261):**

| Lever | c | Writes per full refresh | Rows/week | Sweep |
|---|---|---|---|---|
| Baseline (Sun 80k) | 11 | 2.61M | 7.3k | 32.6 wk |
| DATA2 "cost cut" estimate | 6.5 | 1.54M | 12.3k | 19.3 wk |
| **This CR, Sunday only** | **5** | **1.19M** | **16.0k** | **14.8 wk** — still short of inflow (18.3k/week) alone |
| **This CR + Sun/Wed/Fri (≈ 190k/week)** | **5** | 1.19M | **38k** | **≈ 6.2 wk** — keeps pace; all-pending backlog (274k) ≈ 7–8 wk; top-50 (58.7k latest-only) ≈ 1.5 wk if first |

The D1b target ("top 50 current within 2 weeks, all within about 8 weeks") is met with margin.

## 10. Implementation plan (build packet outline — not authorised here)

| Step | Owner | When (C1b calendar) | Depends on |
|---|---|---|---|
| B1. Build: proxy readers (§6.3–6.4), R-EXP1 + `EXP_CACHE_GEN` (§7), writer (§6.1), migration SQL + rollback SQL files, live-schema migration file (§3 drift) | ETF PL (+ Entities PL for `entities-api.js`) | Mon 7 – Tue 8 Dec | Founder decision (§12); based on `4ef2203` |
| B2. Tests: extend `holdings-cursor.test.mjs` (header written last; held fund has no header; legacy sweep only on NULL rows; deferred header write); re-pin `CURSOR_PIPELINE_SHA`, `UIT_PIPELINE_SHA` + slice; `exp-route.test.mjs` (header-gated month, `ns` unchanged on partial loads); `exp-backfill.test.mjs`; retire the fi-009 S3 assertion; a new EXPLAIN test pinning all 29 plans against a schema without the 4 indexes (local, mirrors §3) | same | same | B1 |
| B3. Review (Architect + ETF PL + Entities PL sign-off) | REVIEW-A | Wed 9 Dec | B2 — **C1b fallback gate: if not green by Wed 9, defer to January** |
| B4. Deploy order, one weekday: (1) proxy + entities-api (readers that tolerate both writers); (2) migration data step (§9) with holdings paused; (3) `DROP INDEX` × 4 — last and separately approved, after a final EXPLAIN check shows no plan change; (4) meridian-holdings writer, together with the cursor-fix release | Release lane | Thu 10 – Fri 11 Dec | B3; back-fill finished; not 04–05Z, not freeze windows |
| B5. Observe Sun 13 Dec: c from `per_etf` (`w / rows` ≈ 5.0); no header for held funds; R-EXP1 `newest_stored_month` unchanged or later; P1/P3/P6 months = header months | ETF PL / Ops | Sun 13 – Mon 14 Dec | B4 |

The index drops are deliberately the **last** production step. Everything before them can be rolled back as described in §8.

## 11. Risk assessment

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | An index rebuild is needed after a drop | L | **H** (≈ 24 h account-wide D1 outage, or a ~65-day copy) | Drop only indexes with **zero** live readers (29/29 plans unchanged); drops are the last step; Option 2 keeps them |
| R2 | A reader missed by the inventory used a dropped index | L | M (one slow query; read spike) | The inventory covers every repo file naming the table; no views/triggers; Ops has none; one-off scripts are marked retired (report §3). Post-drop EXPLAIN of the 29-statement set; Ops `rows_read` watch on Sun 13 |
| R3 | A partial month is served during the switchover | M | M | Readers first (they tolerate both writers); migration deletes the in-flight headers before the new writer; family (b) fixed in the same release |
| R4 | The writer change breaks the pinned UIT/cursor guards | H (expected) | L | Re-pin in B2; the UIT apply is already done (one-off) |
| R5 | **Pre-existing, outside this CR:** `/api/etf-exposure` (stock and country) plans as **`SCAN h`** of the whole table with a per-row correlated `MAX`, uncached — estimated ≥ 0.7M rows per call (not measured; read rule). A handful of calls a day can approach the 5M hard limit | ? | **H** | Not changed by any drop here (P16 reads fewer rows). The §6.3 rewrite lowers it but does not cure it. **Recommend its own packet** (cache, or serve from `entity_exposure_monthly`) |
| R6 | DROP INDEX write cost differs from ENT-CR1's measurement | L | L | Run one drop alone first and read `meta.rows_written` before the other three |
| R7 | Lost capability (CUSIP/ISIN/ticker → holder lookups) | — | M | Future features use `instrument_entity_map` + `entity_exposure_monthly`; record in the Decisions Log |

## 12. Founder decision (one)

**Which cost cut for the holdings release?**

1. **Recommended — full set: drop the 4 unused indexes + header-gated completion (c 11 → 5).** The index drops are **effectively irreversible on Free** (§8). Build Mon 7–Tue 8, review Wed 9, deploy with holdings Thu 10–Fri 11.
2. **Reversible part only now: header-gated completion (c 11 → 9); index drops to January** (after an `/api/etf-exposure` redesign decides whether `idx_holdings_security` is ever needed). Sunday-only sweep ≈ 26 wk; with Sun/Wed/Fri ≈ 11 wk.
3. **Defer the whole cost cut to January** (the C1b fallback): ship the cursor fix + latest-only + more days only. c stays 11; Sun/Wed/Fri sweep ≈ 13.7 wk (borderline, DATA2 §10).

## 13. Communication plan

| Audience | Message | Channel | Timing |
|---|---|---|---|
| Founder | One decision (§12); the irreversibility of the drops | Main Lane / Decisions Log | after the CR review |
| Architect (REVIEW) | This CR + report; check §4 verdicts, §6 invariant, §8 | Review packet | Fri 4 Dec |
| Entities PL | §7 R-EXP1 change + cache bump | Sign-off section in the build review | Wed 9 Dec |
| Ops Lead | R5 exposure read risk; post-deploy `rows_read` watch | Ops packet note | with the release |

## 14. Approvals required

| Approver | Role | Status |
|---|---|---|
| MA-DEC-HLD.COST.CR.REVIEW | Independent Architect review | Pending |
| ETF Product Lead | Holdings tables / pipeline owner | Author |
| Entities Product Lead | R-EXP1 / expbf / seed readers | Pending (§7) |
| Founder | §12 decision; separate approval for the `DROP INDEX` step | Pending |

## Three-point check

1. **Cron:** no new trigger or schedule change (4/5 slots unchanged). The Sun/Wed/Fri day-list is a separate packet.
2. **Reads:** no new full scans. Every changed reader gains at most one header PK seek per fund-month, and family (b) reads less. The migration reads about 2k rows. R5 is pre-existing and flagged.
3. **Writes:** the migration writes about 22 rows. Steady state is c ≈ 5. The legacy sweep is ≤ 36.6k in total, inside the guard. Every holdings day stays under the existing 80k guard, the 58k rule for other writers and the 100k hard limit.

## Domain ownership

- **ETF Product Lead:** `fund_holdings_monthly`, `fund_snapshot_monthly`, `holdings_pipeline_state`, `holdings-pipeline.js`, the meridian-proxy holdings routes, the migration.
- **Entities Product Lead:** `entities-api.js` R-EXP1, `exp-backfill.js`, `entities-seed.js`, `entities-enrich.js`. These are readers only, and only R-EXP1 changes.
- **No cross-domain JS imports are added.** The header contract (header exists ⇒ month complete) is documented in both files.
