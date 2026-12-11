# MA-DEC-HLD.COST.FIX.REVIEW — Report (independent review of `af9b951`, with one live read-only check)

```text
PACKET:      MA-DEC-HLD.COST.FIX.REVIEW · Control v1 (bf695b2e…72be) · Task v1 (2be7be4e…a15d) · run r-20261211T075047Z-24be
EXECUTED BY: Independent reviewer, ETF PL + Ops view (did not build COST.FIX) — interactive Claude Code, LANE_OPENER_v4 (fc17f98b…b707)
PRECHECKS:   no .git/*.lock · branch December-2026 · HEAD af9b951 = ls-remote origin · FIX report sha 8f96a27e7bbeac4b… matches ·
             Fri 07:50Z (inside the window) · working tree: the PREP2 files as expected, plus Main Lane/dispatcher records (not touched)
VERDICT:     PASS_WITH_NOTES
TODAY'S SET: N = 8 — AVEM 2026-05 · BND 2026-06 · BNDX 2026-07 · IGLB 2026-08 · MBB 2026-08 · ONEQ 2026-08 · SPAB 2026-09 · SPDW 2026-09
             (1d: n_headers 8, n_header_keys 8, n_headers_without_key 0, n_keys 8, ok 1)
D1:          4 read-only calls, 07:52:33–07:52:50Z: 1,550 rows read, 0 written, changed_db false on each. No other D1. No writes,
             deploys, code edits or commits. Only file written: this report.
```

## Summary

| # | Question | Result |
|---|---|---|
| 1 | Fail-closed in every case; no complete header deletable; reader invariants unchanged | **PASS**, with note N1 (a same-size swap of the set) |
| 2 | Rollback exact for the day's set; 3b correct; single statements | **PASS**, with note N3 (3b and R3 not EXPLAINed live) |
| 3 | Tests real (mutation reproduced); suites green | **PASS** |
| 4 | Live: EXPLAIN at N = 8; pre-check 1a, 1c, 1d | **PASS**: D1 accepts the statement; N = 8, the expected set. Note N2 on the plan shape |
| 5 | CR addendum sound; runbook edits only where 6 was stated; N = 0 rule recorded | **PASS**, with note N4 (the N = 0 rule is not in a runbook yet) |

## 1. Fail-closed (Q1): PASS

**How I checked.** I read the guard in `ma-dec-hld-cost-2-delete.sql:17–29`. It deletes only if `(SELECT ok FROM go) = 1`, and `ok` needs all four of these to hold:
- `|st| = {N}`;
- the number of distinct key names over `st` is `{N}`;
- no member of `st` lacks its key;
- the count of `offset_*` keys is `{N}`.

The whole thing is one statement, so `st` and `go` are evaluated against the same snapshot of the data.

On top of the 17 tests in the commit, I ran my own probes on a local `node:sqlite` fixture built from the live-schema record. The probe script is in the scratchpad and is not committed.

| Case | Expected | Observed |
|---|---|---|
| Header without its key | 0 changes | tests 6/10 + `1d ok 0` |
| Key without a header | 0 changes | tests 7/8 |
| `{N}` ≠ live count (6↔8, 8↔9, 7, 0) | 0 changes | test 11 |
| New keyed strand appears between step 1 and step 2 | 0 changes | test 12 |
| **Both at once**: one header without a key plus one ghost key, so both counts are still 8 (probe P4) | 0 changes | `n_headers_without_key 1, ok 0`; 0 changes at N = 8 |
| N = 0, no strands, no keys (P2) | nothing to delete | `ok 1`, 0 changes |
| N = 0 with a lone key (P3) | 0 changes | `ok 0`, 0 changes at 0 and at 1 |
| NULL ticker | 0 changes | test 10. `'offset_' \|\| NULL` is NULL, so it is dropped from the DISTINCT count and counted as "without key" |
| Complete month: header, all rows `'complete'`, no key (P5) | header kept | kept. It never enters `st` |
| Mixed keyed month: header, some `'complete'` rows, some NULL rows, key present (P6) | in the class (unfinished, keyed) | deleted. This is correct: it is an in-progress month, not a complete one |
| `{N}` rendered as `-8` or `'8'` | 0 changes | 0. `8.0` matches like `8` (numeric equality), which does no harm |

**Can a complete month's header be deleted?** No. `st` only holds headers whose month still has at least one NULL-status row. A month the old writer finished has every row marked `'complete'`: `f099080:576–579` and `4ef2203^:494–497`, verified. Such a month is never a candidate, whatever N is.

**Reader invariants.** The commit's diff is limited to:
- the four migration files and their test;
- the COST runbook;
- packet records.

No Worker or reader source changed. So the header-last writer and the dual-condition readers (header and `'complete'`) are untouched.

**N1 (NOTE): the guard checks counts, not which months.** Probe P1 shows the gap. Between step 1 and step 2:
- SPAB 2026-09 completes: its rows are marked `'complete'` and its key is removed;
- a new keyed strand, LATE 2026-09, appears.

N stays 8 and `ok` = 1, so the delete removes 8 headers. One of them, LATE, is not in 1a or 1b.

Consequences:
- **No safety hole.** The deleted header is still in the analysed class (keyed and unfinished), and the completed SPAB header is kept.
- **R3 could not restore LATE**, because it is missing from the 1b backup.
- **3b does not cover LATE**, because its pairs come from 1a.
- **The hard gate catches it.** `3c = 1c` fails, since the key set changed, and the runbook says STOP. Holding holdings from step 1 to step 5 (runbook §3a item 3) also makes the swap practically impossible.

Optional hardening for a later packet: also render the 1a pairs into the delete as `AND (series_id, report_month) IN (VALUES {PAIRS})`. Not a gate for 17 Dec.

## 2. Rollback and post-check (Q2): PASS

- **R3** is one statement: `INSERT OR IGNORE … VALUES {ROWS_FROM_1B}`.
  - Its column list equals `PRAGMA table_info(fund_snapshot_monthly)` on the live-schema record (test 2).
  - The restore is byte-exact at N = 6, 8 and 9, including a NULL, a float, a `'` and `created_at` (tests 3–5).
  - A re-run changes 0. In the fail-closed cases it changes 0 and the table stays exact (tests 6–11).
  - `OR IGNORE` cannot overwrite a header written again since.
- **3b** `… WHERE (series_id, report_month) IN (VALUES {PAIRS})` returns 0 after the delete at N = 6, 8 and 9, and is a syntax error when unrendered (test 13).
  - 3a and 3c are unchanged.
- **R0, R0b, R1 and R2** are unchanged. The R0b test now renders the delete at N = 6.
- **Single statements.** The pre-check, delete and post-check files split into 4, 1 and 3 statements. None contains an inner `;`.

**N3 (NOTE).** 3b's `IN (VALUES …)` form and R3 were not EXPLAINed live: this packet allowed only the delete's EXPLAIN plus 1a/1c/1d. Both pass in local SQLite.
- If D1 rejected 3b, the call would error. Step 3 would then not pass, and the runbook STOPs before any deploy. That is safe.
- Runbook v3 could add `EXPLAIN QUERY PLAN` of the rendered 3b (0 rows) next to the delete's EXPLAIN.

## 3. Tests (Q3): PASS

- **Mutation reproduced.** I put the five `b92fdce` migration files in a scratchpad copy of `migrations/`, next to the `af9b951` test file. Result: **13 of 17 fail**.
  - The 4 that pass are live-schema, the R1/R2 file test, R0b, and the R0b plan, which are the parts this commit did not change. This matches the FIX report.
  - The live-schema file is byte-identical between the two commits.
- **Suites at `af9b951` plus the uncommitted PREP2 working tree:**

| Suite | Result |
|---|---|
| ETF Refresh | **103/103** |
| ETF Refresh `uit` | 13/13 |
| Corporate Atlas (incl. `fi-009-explain`, `entities-api-retirement`) | 170 = 144 pass, 26 skipped (pre-existing), 0 fail |
| Ops (excl. `ingest-contract`, incl. `ops-a`) | 58/58 |
| Factory | 79/79 |

- **The tests do real work.** They run the real file text through `stmts()` and render it the way the runbook does by hand: `renderDelete`, `renderPairs`, `renderR3`. They then assert `changes`, the full table image and the plan. Nothing is mocked.

## 4. Live, read-only (Q4): PASS

All four calls were `npx wrangler d1 execute meridian-etf --remote --json -c wrangler-holdings.toml` (wrangler 4.96.0, OAuth with d1 scope), run in order.

| Time (Z) | Statement | Estimate | rows_read | rows_written | changed_db |
|---|---|---|---|---|---|
| 07:52:33 | `EXPLAIN QUERY PLAN` + the delete rendered at N = 8 | 0 | **0** | 0 | false |
| 07:52:42 | 1c | ≈ 9 | **9** | 0 | false |
| 07:52:46 | 1d | ≈ 1.6k | **791** | 0 | false |
| 07:52:50 | 1a (run after 1d: 9 + 791 + ≈ 791 ≪ 3,000 cap) | ≈ 791 | **750** | 0 | false |
| | **Total** | | **1,550** | **0** | |

**D1 accepts the statement.** That covers `WITH … AS MATERIALIZED …, … AS MATERIALIZED … DELETE` and the row-value `IN (SELECT …)`: the call succeeded and `changes` was 0.

**Live plan** (`detail` lines, in order):
- `SEARCH fund_snapshot_monthly USING COVERING INDEX sqlite_autoindex_fund_snapshot_monthly_1 (series_id=? AND report_month=?)`. The delete target is a PK seek.
- `LIST SUBQUERY 11` → `MATERIALIZE st` → `SCAN s` + `SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month (snapshot_status=? AND series_id=? AND report_month=?)`. This is the CR's index. `fund_holdings_monthly` is never scanned.
- `SCALAR SUBQUERY 10` → `MATERIALIZE go` → four scalar subqueries over the materialised `st` (one `USE TEMP B-TREE FOR count(DISTINCT)`). Key probes use `SEARCH k USING COVERING INDEX sqlite_autoindex_holdings_pipeline_state_1 (key=?)`, and the key count uses the same index as a range `(key>? AND key<?)`.

**N2 (NOTE).** Live, `st` is built from `SCAN s` over `fund_snapshot_monthly`. CR X3 described it as covering `idx_snapshot_series`, but the local plan in the FIX report also shows `SCAN s`. Either way D1 counts one read per header row. Measured reads are 750 (1a) and 791 (1d), about half the CR's ≈ 1.6k estimate, so cost moves the safe way. No change needed.

**Today's set (1a + 1c).**

| Ticker | Series | Month | Header `holdings_count` | Key `offset_<T>_<M>` value |
|---|---|---|---|---|
| AVEM | S000066454 | 2026-05 | 3,921 | 3500 |
| BND | S000002564 | 2026-06 | 17,409 | 3500 |
| BNDX | S000035729 | 2026-07 | 7,380 | 3500 |
| IGLB | S000026651 | 2026-08 | 3,815 | 3500 |
| MBB | S000013702 | 2026-08 | 11,211 | 3500 |
| ONEQ | S000006011 | 2026-08 | 1,030 | 800 |
| SPAB | S000017334 | 2026-09 | 8,542 | 3500 |
| SPDW | S000014038 | 2026-09 | 2,452 | 1600 |

- This is exactly the 8 expected. Every 1a month has its key, and 1c holds exactly these 8 keys and no others.
- The key values match REHEARSAL.ONLINE (SPAB 3500, SPDW 1600).
- 1d `ok` = 1, N = 8. On these numbers the delete would change 8 rows (≈ 24 writes).
- This is today's read. Sun 13 can change the set, and the runbook reads it again on the day.

## 5. CR addendum, runbook, N = 0 (Q5): PASS

**CR addendum.** I checked each citation in the FIX report §2 against the source (`App/ETF Refresh/src/holdings-pipeline.js`):

| Claim | `f099080` | `4ef2203^` (pre-cursor-fix, behind live `b12dc029`) |
|---|---|---|
| Key name `offset_${ticker}_${reportMonth}` | :322 | :240 |
| Header written at `insertOffset === 0` | :454–460 | :372–377 |
| Rows marked `'complete'` at the end | :576–579 | :494–497 |

The chain "header first, NULL rows, resume key" holds. The live read today confirms that SPAB and SPDW 2026-09 have exactly that shape: header, NULL rows and key (1a ∩ 1c, `ok` = 1). The point that N can also go **down** (a resumed month completes and leaves both lists) is correct. The write and read figures are consistent, and the measured reads are lower (N2).

**Runbook.** `b92fdce..af9b951` changes `MA-DEC-HLD.COST_Runbook.md` in exactly these places, and each one previously stated 6 or listed the six months:
- steps 1, 2 and 3 (§3 table);
- §3a item 4;
- the §5 "Legacy months" row.

No other line changed. A grep of the runbook finds no remaining six-month count.

**N4 (NOTE): the N = 0 rule is not in a runbook yet.** "N = 0 → skip steps 2 and 3b" is recorded in the FIX report §4.2 and in DML-1211-2. The local probes confirm why it is needed: at N = 0 the delete changes nothing, and 3b's empty `VALUES` cannot be rendered. **PREP2 v2 must write it into runbook v3** (S0.8/S4), together with:
- the gate `changes = N` taken from the day's 1d;
- the hold of holdings from step 1 to step 5, which also closes N1.

## Notes for the Main Lane / PREP2 v2

1. **N1:** a same-size swap of the set between steps 1 and 2 is not refused by the delete, but the 3c = 1c hard gate catches it. Keep holdings held from step 1 to step 5. Optional January hardening: add the `{PAIRS}` guard to the delete.
2. **N2:** the live plan scans the header table (`SCAN s`) instead of covering `idx_snapshot_series`. Reads measured at ≈ 750–791, below the CR estimate. No action.
3. **N3:** add a live `EXPLAIN QUERY PLAN` of the rendered 3b (0 rows) to the runbook v3 pre-flight, alongside the delete's.
4. **N4:** runbook v3 must carry "N = 0 → skip steps 2 and 3b", and S4.2 `changes` = the day's N.
5. Today's N = 8 (the expected set). It must be read again on 17 Dec after Sun 13's run.
