# MA-DEC-HLD.COST.FIX — Report (COST migration: stranded-month count N from the day's pre-check, not a fixed 6 — build only)

```text
PACKET:     MA-DEC-HLD.COST.FIX · Control v1 (c72f10bc…0e1d) · Task v1 (ac1912d5…1c1f) · run r-20261211T070610Z-e9c3
EXECUTED BY: Engineering Lead (ETF PL domain rules) — interactive Claude Code, LANE_OPENER_v4 (fc17f98b…b707)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD b92fdce132678092f823df8434fb1778b16c8955 = ls-remote origin ·
            22/22 pins match · dirty files outside the packet exactly the six expected (left unstaged)
COMMIT:     one commit on b92fdce (this report is in it, so its own hash is not written here — see git log / the reply)
OUTCOME:    BUILD COMPLETE — N comes from pre-check 1d; the delete is a {N} template with a one-to-one header↔key
            self-check; post-check 3b and rollback R3 take the day's set; tests at N = 6, 8, 9 and 8 fail-closed cases
            green; 13/17 tests fail on the b92fdce SQL. 0 D1, 0 deploys, 0 Cloudflare calls.
```

## 1. Items

| # | Control item | Done | Where |
|---|---|---|---|
| 1 | Pre-check: 1a/1c read-only and unchanged; stop rule = every 1a month has its `offset_<TICKER>_<YYYY-MM>` key in 1c and vice versa; N written down | done — new read-only **1d** returns `n_headers`, `n_header_keys`, `n_headers_without_key`, `n_keys`, `ok`. `ok` = 1 iff every header has its key, no two headers share a key, and the key count equals the header count (so no key lacks its header). N = `n_headers`. `ok` = 0 → stop (M6) | `migrations/ma-dec-hld-cost-1-precheck.sql` |
| 2 | Delete: `= 6` → reviewed template `{N}` + self-check | done — one statement, `WITH st AS MATERIALIZED (…X3 set…), go AS MATERIALIZED (…) DELETE …`. Deletes only if, at run time, set size = `{N}`, distinct key names = `{N}`, no member lacks its key, and `offset_*` key count = `{N}`. Unrendered `{N}` is a syntax error (runs nothing) | `migrations/ma-dec-hld-cost-2-delete.sql` |
| 3 | Post-check and rollback generalised; single statements; exact restore | done — 3b is a real statement with `{PAIRS}` (the N pairs from 1a); R3 is one `INSERT OR IGNORE … VALUES {ROWS_FROM_1B}` (all 15 columns, rendering rules in the file). 3a, 3c, R0, R0b, R1, R2 unchanged | `-3-postcheck.sql`, `-rollback.sql` |
| 4 | Tests at N = 6, 8, 9; nothing deleted on header-without-key, key-without-header, `{N}` ≠ count; rollback exact in each case; mutation check vs b92fdce | done — 17 tests (was 6). See §3 | `tests/hld-cost-migration.test.mjs` |
| 5 | CR addendum; runbook only where it states 6 | done — §2 below; runbook steps 1, 2, 3, §3a item 4 and the §5 "Legacy months" row | `MA-DEC-HLD.COST_Runbook.md` |

**Rendering on the day** (the test file's `renderDelete`, `renderPairs`, `renderR3` are the reference implementation):
- Step 2: replace all three `{N}` with 1d `n_headers` (bare integer). Nothing else is edited.
- Step 3b: `{PAIRS}` = `('<series_id>', '<report_month>')` per 1a row, comma-separated.
- R3: `{ROWS_FROM_1B}` = one tuple per 1b row in the template's column order. JSON null → `NULL`, numbers as written, strings single-quoted with `'` doubled.

**Delete plan** (local SQLite, `node:sqlite`, live index set, N = 8):
- `MATERIALIZE st`: `SCAN s` + `SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month`. This is the X3 plan, run once.
- `MATERIALIZE go`: scalar subqueries over `st`. Key probes are `SEARCH k USING COVERING INDEX sqlite_autoindex_holdings_pipeline_state_1 (key=?)`, and the key count is a range on the same index.
- Delete: `SEARCH fund_snapshot_monthly USING COVERING INDEX sqlite_autoindex_fund_snapshot_monthly_1`.
- No `SCAN` of `fund_holdings_monthly`. A test asserts this.

## 2. CR addendum (M6) — the new months are the strand class the CR analysed

**The class (CR.REVIEW §6, M6).** The old writer visits a month for the first time at `insertOffset === 0`. It:
1. writes the `fund_snapshot_monthly` header first, with ticker = the fund's ticker (`f099080` :456–458; pre-cursor-fix writer `4ef2203^` :374–376, the code behind live `b12dc029`);
2. inserts the rows with `snapshot_status` NULL;
3. stores the resume key `offset_${ticker}_${reportMonth}` (`f099080` :322; `4ef2203^` :240) when it stops partway;
4. marks rows `'complete'` only when the month is done (`f099080` :578; `4ef2203^` :496).

A month left partial therefore has a header, NULL rows and a key whose name is built from the header's own ticker and month. The new self-check matches on exactly that.

**SPAB 2026-09 and SPDW 2026-09 (Sun 6 Dec).**
- The run stopped `partial` at the write guard (REHEARSAL.ONLINE §4: `per_etf` SPAB 31,500 and SPDW 14,394 writes; Matrix §2.1).
- It left `offset_SPAB_2026-09` = 3500 and `offset_SPDW_2026-09` = 1600 (REHEARSAL.ONLINE: 9 keys read, 8 `offset_*`).
- Both were first visits to 2026-09, so the same code path wrote the header before the rows. Same writer, same path, same shape: header first, NULL rows, resume key.
- *Not read live here* (D1 prohibited). On the day, 1d confirms it: `ok` = 1 with N = 8 means both are in 1a with their keys.

**A Sun 13 run** (old code, still live) can do two things to the set:
- **Add a month.** A further partial first visit at the guard has the same shape by the same path. The delete accepts it only if its key is present (1d `ok` = 1).
- **Remove a month.** A resumed key month that completes gets marked `'complete'` (`:578`/`:496`), so it leaves 1a; its key is then deleted, so it leaves 1c too. N can therefore be smaller than 8 as well as larger.

Anything outside the class fails closed: a header month with NULL rows but no key (the "crash before the UPDATE" strand), a key with no such header, two headers on one key, or a NULL ticker. 1d gives `ok` = 0 and the delete changes nothing at any N. Tests cover each of these.

**Updated figures** (the CR's per-row figures; N is the day's count):

| Step | Writes | Reads |
|---|---|---|
| Pre-check 1a–1c | 0 | ≈ 1.6k (1a) + ≈ 1.6k (1b) + ≈ 9 (1c), as in the CR (X3) |
| Pre-check 1d (new) | 0 | ≈ 1.6k (one X3 pass, materialised) + ≈ N key probes + ≈ 9 |
| Delete | **≈ 3 × N** (row + PK autoindex + `idx_snapshot_series`): N = 6 → 18, **N = 8 → 24**, N = 9 → 27 | ≈ 1.6k (one X3 pass) + ≈ N + ≈ 9 |
| Post-check 3a / 3b / 3c | 0 | ≈ 1.6k / ≈ N PK probes / ≈ 9 |
| Rollback R3 (optional) | ≈ 3 × N (8 headers ≈ 24) | ≈ N |

All of these sit far below the 58k rule and the 100k/5M daily limits. The CR noted that the NULL rows of the new months (SPAB 3,500, SPDW 1,600) are swept later at ≤ 2 × NULL rows each. That figure is unchanged per month. Matrix §2.1 now totals 23,400 rows over 8 months.

## 3. Tests and mutation check

| Suite | Before (b92fdce + PREP2 working tree) | After |
|---|---|---|
| `App/ETF Refresh/tests/*.mjs` | 92 / 92 | **103 / 103** (migration file 6 → 17) |
| `App/ETF Refresh/uit/tests/*.mjs` | — | 13 / 13 |
| `App/Corporate Atlas/tests/*.test.mjs` + `fi-009-explain.mjs` + `entities-api-retirement.mjs` | — | 170: 144 pass, 26 skipped (pre-existing environment skips), 0 fail |
| `App/Ops/tests/*.mjs` except `ingest-contract.mjs` (incl. `ops-a`) | — | 58 / 58 |
| `tools/factory/test/*.mjs` | — | 79 / 79 |

The non-ETF suites were run once, after the change. This packet changes no file they read.

**New / changed migration tests:**
- **No fixed 6:** no literal `= 6` remains in pre/delete/post; the delete is one statement with three `{N}`; R3's column list equals `PRAGMA table_info(fund_snapshot_monthly)`.
- **N = 6, N = 8 (+ SPAB, SPDW 2026-09), N = 9 (+ one month from a Sun 13 run):**
  - 1a is the set, 1b holds full rows, and 1c holds the keys.
  - 1d returns `{N, N, 0, N, ok 1}`.
  - The delete gives `changes` = N.
  - 3a = 0, 3b (rendered pairs) = 0, and 3c equals 1c.
  - Complete headers and all holdings rows are kept. A re-run deletes 0.
  - R3 rendered from 1b gives `changes` = N, and the table equals the pre-image (every column, including `created_at`, a NULL, a float and a `'`). An R3 re-run changes 0.
- **Fail-closed on the 8-set:** each of the five mismatch states gives 1d `ok` = 0, the delete changes 0 at N ∈ {6, 7, 8, 9, 10, n_headers, n_keys}, and R3 changes 0 with the table exact. The five states:
  - header without key;
  - key with no header;
  - key whose month has a header but no NULL rows;
  - two headers on one key;
  - NULL ticker.
- **`{N}` ≠ count** (6 on 8, 8 on 6, 8 on 9, 9 on 8, 7 on 8, 0 on 6): 0 changes, table exact, R3 changes 0.
- **A 9th keyed strand appears between step 1 (N = 8) and step 2:** 0 changes.
- **Unrendered `{N}`, `{PAIRS}`, `{ROWS_FROM_1B}`:** each throws a syntax error, and nothing changes.
- **Delete plan:** no SCAN of `fund_holdings_monthly`; `st` is materialised; key probes are PK seeks.
- **Unchanged:** live-schema record, R1/R2 templates, R0b keyless-month, R0b plan. The R0b test now runs the rendered delete at N = 6.

**Mutation check.** The new test file was run against the five `b92fdce` migration files, copied into the scratchpad: **13 of 17 fail**. The 4 that pass are the unchanged tests, which cover parts this packet did not change (live-schema, R1/R2, R0b ×2).

## 4. Notes for MA-DEC-HLD.COST.FIX.REVIEW and PREP2 v2

1. **D1 dialect: not run live.** The delete uses `WITH … AS MATERIALIZED … DELETE` and a row-value `IN`. Both are standard SQLite (≥ 3.35). The rollback's R0b already uses `AS MATERIALIZED` and the old delete used row-value `IN`. D1 calls were prohibited, so no live `EXPLAIN` was taken. Suggestion for the runbook: `EXPLAIN QUERY PLAN <rendered delete>` live before step 2 (it executes nothing). A dialect rejection fails safe: an error, 0 changes, so the S4 gate stops.
2. **N can go down as well as up** after Sun 13 (§2). If N = 0, step 2 deletes nothing by design and 3b's `{PAIRS}` cannot be rendered (an empty `VALUES` is a syntax error). PREP2 v2 should say "N = 0 → skip steps 2 and 3b".
3. **Runbook edits** were limited to the places that stated 6 (steps 1–3, §3a item 4, the §5 "Legacy months" row), per the Control. No amended-by header line was added. The S0.8 / S4 wording in the release runbook (v3) is PREP2 v2's job.
4. **Stop gates:** none hit. No holdings Worker change was needed. The PREP2 working-tree files (`App/index.html`, `App/Ops/src/console-page.js`, `App/Ops/tests/{patch-rel,ops-secure}.test.mjs`, `docs/index.html`, `docs/ma-entities.js`) were left untouched and unstaged.

## 5. Commit contents (by path)

- the four migration files;
- `App/ETF Refresh/tests/hld-cost-migration.test.mjs`;
- `claude/packets/MA-DEC-HLD.COST_Runbook.md`;
- `MA-DEC-HLD.COST.FIX_{Control_v1,Task_v1}.md`;
- this report;
- the 22 pinned Main Lane records, unedited (sha256 verified before staging).

No `git add -A`/`.`/dir, no amend, rebase, reset, pull or force.
