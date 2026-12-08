# MA-DEC-BND.BUILD — BND-02 coverage counts and `#/fi` counts; `proceeds_total` basis fix (still withheld) — Report

```text
PACKET:   MA-DEC-BND.BUILD · Control v1 69a635cd…bb8a6e ✓ · Task v1 945ba372…7c484 ✓ · LANE_OPENER_v4 fc17f98b…b707 ✓
RUN:      r-20261208T070409Z-37de · interactive · Tue 2026-12-08 07:04Z– · branch December-2026 · no .git lock
          HEAD at start 39b2c73 = origin · 12 pins ✓ (re-checked before the commit, all unchanged)
ROLE:     Engineering Lead under Entities PL domain rules
OUTCOME:  DONE — build only. Commit 6d8cc54 on 39b2c73, pushed; ls-remote = 6d8cc54. Nothing deployed. docs/ and stamps untouched.
          BND-02 built (Worker F3 + #/fi). proceeds_total: F4 fixed at bonds-offering-1.2.1, STILL WITHHELD in source.
          Apply/rollback SQL (171 rows) and the WITHHELD patch are ready, NOT applied, NOT run.
D1:       1 EXPLAIN QUERY PLAN (0 rows read, 0 written) at 07:14:59Z, outside every FREEZES.json window. No other D1 call.
SEC:      0 requests (2 new fixtures copied from state/cache). 0 subagents. No .env / secret read. gleif-seed.js untouched.
```

## 1 BND-02 — Worker F3 `/api/fi/coverage` (`App/Corporate Atlas/src/entities-api.js`)

- **Statement 2 replaced** by the BND.CHECK §5 query, verbatim apart from whitespace:
  `SELECT cik, filing_status, status_reason, COUNT(DISTINCT accession_number) AS filings, SUM(CASE WHEN parse_confidence >= 60 …) AS served, MAX(CASE WHEN filing_status = 'final' AND parse_confidence >= 60 THEN filing_date END) AS latest_filing FROM bond_issuance GROUP BY cik, filing_status, status_reason`.
- **Folded per CIK by `fiDocCounts`**, the same function F1 uses. It now also takes grouped rows: a row without `accession_number` counts `filings` documents instead of one. F1's per-accession behaviour is unchanged (bond-ui F1 checks pass).
- **Additive contract.** Every old field is kept, with the same values and key order:
  - `issuers[]`: `cik, issuer_name, entity_id, link_method, band, finals, latest_filing, last_polled_at`, then the new `documents`.
  - `totals`: `issuers, linked, unmatched, finals`, then the new `documents`.
  - `multi_cik_keys` and `as_of` are unchanged.
  - `finals` is the `served` sum on `final`. This equals the old `COUNT(*) … final AND ≥ 60`; the test checks it against the old statement CIK by CIK.
  - `documents` = `{filings, shown, drafts_replaced, drafts_open, could_not_read, not_covered, unknown_reason}`, the F1 shape. `totals.documents` is the sum over listed issuers, as `totals.finals` already is.
- **Same `fiCached` path and gate key.** Still gate + 3 statements per miss.
- **Pre-CR1 schema:** if `status_reason` is missing, the batch is retried once with `NULL` in its place, as every other FI route does. This keeps fi-009 (008 schema) green.
- **Comment updated.** The stale "≈ 2.4k reads uncached" is now "≈ 1.5k rows read (1 + 34 + 943 + 550, BND.CHECK §5, measured 7 Dec); a hit reads only the gate row". The comment also carries the ≈ 20k-row guard from CHECK §5.
- **Live plan** (EXPLAIN QUERY PLAN of the exact SQL the Worker sends, taken from the Worker in a stub; `meridian-etf` via `wrangler-entities-api.toml`, wrangler 4.96.0):
  - `SCAN bond_issuance USING INDEX idx_bi_cik_status`, then `USE TEMP B-TREE FOR count(DISTINCT)`.
  - `rows_read 0`, `rows_written 0`.
  - This is the same plan as CHECK §5. **No new index and no schema change** (stop gate not hit).
- **Budget** (from CHECK §5, not re-measured): ≈ 1,528 rows per uncached directory load, +305 against today. An edge hit reads 1 row.
- **Note:** an accession filed under two CIKs counts once under each CIK in the totals, as `finals` already did. The fixture has none, and CHECK §5 measured 34 CIKs with 97 groups.

## 2 BND-02 — `#/fi` directory (`App/ma-entities.js`)

- **Header.** The old line "N issuers · N bonds · N not linked yet" is kept verbatim. Under it, a new line names every class: "37 SEC filings: 3 bonds shown · 1 draft replaced · 1 draft open · 1 filing we couldn't read · 31 not covered · 1 reason unknown".
- **Rows.** Each `fi-dir-row` gains one `fi-dir-docs` cell after "N bonds": "7 SEC filings · 1 draft replaced · 1 draft open · 1 filing we couldn't read · 1 not covered". It lists only the classes the issuer has, because bonds are already in the row.
- **Style and code.** Plain labels, the existing `_fiPlural` and `_esc`. No new module, no import, no domain change.
- **Older Worker.** If the body has no `documents` (an older Worker), the directory renders exactly as before. The front end can therefore ship before or after the Worker.
- **Not done in this packet:** `docs/` not regenerated, stamps unchanged (Control). See §7.1.

## 3 `proceeds_total` fix (`App/Corporate Atlas/bonds/bonds-offering.mjs`, now `bonds-offering-1.2.1`)

- **(a) November F4.** New exported `BEFORE_EXPENSES`: "after deducting [the] underwriting discount(s)/commission(s) … before … expenses".
  - It is read in the amount's own sentence only, ending at the first ". " after the amount. The next sentence's "after deducting … offering expenses" therefore cannot override it (ICE 25-272388 has exactly that).
  - A match gives the new basis **`approximately, before expenses`**, never "after expenses".
  - The tolerance and the other two bases are unchanged.
- **(b) NextEra "expected to be approximately $X (after deducting …)".** No code change was needed. This differs from what the Control expected.
  - At HEAD (1.2.0), 0001193125-26-273933 already gets a `proceeds_total` row: USD 3,712,000,000, "approximately, after expenses", Use of Proceeds S-13 @58733.
  - That basis is correct: the filing says "after deducting underwriting discounts **and** other estimated offering expenses".
  - CHECK Sheet row 10 shows this value in its own "Extracted value (before withholding)" column. Its "missing but in source / no row ('Not read yet')" verdict describes the **withholding**, not a parser miss.
  - A test now pins it: fixture `nextera-424b2-junior-sub-proceeds-2026-06-17`. On the CHECK sample, the field is then 12/12 on rows with a printed total.
- **Version.** Bumped to `bonds-offering-1.2.1`. **`proceeds_total: 'row'` is still in `WITHHELD_FIELDS`** (asserted by test).

## 4 Corpus diff, apply SQL and write estimate (`App/Corporate Atlas/bonds/apply/`)

**Runs** (offline, `offer-dryrun.mjs` over `state/cache`, 322 debt filings, 0 missing, 12,069 facts, 3,994 parties). Neither run is committed; both rebuild byte-identically from the stamps below.

| Run | Built with | `--ingested-at` = `--generated` | sha256 |
|---|---|---|---|
| base `offer-run-1.2.0.json` | the **39b2c73** extractor | 2026-11-23T08:00:00Z | `c7641efb2a4a6701…` = **November's offer-run.json** (offer-summary.json) |
| new `offer-run-1.2.1.json` | this commit | 2026-12-08T00:00:00Z | `861a54f7323b00aa…` |

**Corpus diff.** All 16,063 facts and parties were compared on every column except the two stamps (`parser_version`, `ingested_at`). Filing set and status are identical.
- **8 rows change, all `proceeds_total`, value unchanged, basis label only.** No other field changes, so the stop gate was not hit.
- NextEra does not change (§3b).

| Accession | Issuer | Value | Before (1.2.0) | After (1.2.1) | Source |
|---|---|---|---|---|---|
| 0001104659-24-002638 | Realty Income | USD 1,229,700,000 | approximately, after expenses | approximately, before expenses | Use of Proceeds S-19 @92404 |
| 0001104659-24-094021 | Realty Income | GBP 679,200,000 | ″ | ″ | S-22 @99214 |
| 0001104659-25-058902 | Realty Income | EUR 1,285,800,000 | ″ | ″ | S-22 @107703 |
| 0001104659-25-093854 | Realty Income | USD 787,900,000 | ″ | ″ | S-16 @77950 |
| 0001193125-25-120844 | Pfizer | EUR 3,270,000,000 | ″ | ″ | S-12 @64227 |
| 0001193125-25-272388 | ICE | USD 1,236,000,000 | ″ | ″ | S-7 @37236 |
| 0001193125-25-289779 | Pfizer | USD 5,966,010,000 | ″ | ″ | S-11 @45302 |
| 0001193125-26-349174 | ICE | USD 3,710,000,000 | ″ | ″ | S-11 @59352 |

These are exactly CHECK §3.1's eight F4 rows. All 171 shown totals at 1.2.1: 81 "before expenses" (cover table) · 82 "approximately, after expenses" · 8 "approximately, before expenses".

**Files** (built by the new `ptotal-build.mjs`; rebuild is byte-identical):

| File | What | sha256 |
|---|---|---|
| `ptotal-apply.sql` | 1 batch, 5 statements, expected `[40,40,40,40,11]` | `1a33b65f1350f36b…` |
| `ptotal-rollback.sql` | `DELETE … WHERE field='proceeds_total' AND parser_version='bonds-offering-1.2.1' AND accession_number IN (…)`, same vector | `75d9165bb944b698…` |
| `ptotal-diff.tsv` | the 8 changed rows above | `ef408d13808ad67e…` |
| `ptotal-rows.tsv` | all 171 rows the apply writes | `58525df454a9525e…` |
| `ptotal-summary.json` | inputs, counts, hashes | `46902ac34ed4a03d…` |
| `ptotal-withheld.patch` | the WITHHELD change (below) | in the commit |

**Why only `proceeds_total` rows.**
- BOND.APPLY (25 Nov) wrote every other offering row at 1.2.0, and no `proceeds_total` row.
- The diff shows nothing else changed. Re-writing the other 11,576 rows would cost ≈ 15.6k writes for no change.
- The new rows carry `bonds-offering-1.2.1`. The other rows stay at 1.2.0.

**Guard and pattern** (the November pattern):
- Each statement is `INSERT OR IGNORE … SELECT * FROM (VALUES …) AS v WHERE EXISTS (a tranche-0 fact of v.column1 at bonds-offering-1.2.0)`.
- If a filing's November offering is missing, its row is not inserted and the statement falls short of its vector, so the run stops.
- At most 40 rows per statement. A re-run changes 0 rows.
- **The SQL is inert while `proceeds_total` stays withheld**, because F2 never serves a `'row'`-withheld field. It can therefore run before or after the patch.

**Write estimate: 171 row-writes** (WITHOUT ROWID, PK only, one per row; rollback 171 deletes). The guard reads about 1 row per inserted row, plus the PK probe: **≈ 350–520 rows read** (estimate, not measured on D1).

**Rehearsal** (node:sqlite, CR2 schema):
- Start state: November's state rebuilt from the base run, 11,576 facts. This equals FIX3's after-apply figure.
- Apply: `40,40,40,40,11` → 11,747 facts. All 171 rows are at 1.2.1, and 8 of them are "before expenses".
- Re-apply: `0,0,0,0,0`.
- Rollback: `40,40,40,40,11` → table byte-identical to the start state.

**`ptotal-withheld.patch`** (not applied; `git apply --check` ✓ at 6d8cc54):
- **Source:** removes the one line `proceeds_total: 'row',` from `WITHHELD_FIELDS`.
- **Tests:** flips the four test assertions that check the withholding (bonds-fix3, bonds-bnd ×3 tests, bond-ui F2), so the suites stay green once it is applied.
- **Verified on a scratch copy with the patch applied:** bonds 149/149, bond-ui 120/120, bnd-02 30/30, fi-010 71/71.
- **fi-009 was not run on the copy.** Its built-in mutation step needs a git repository, and it reads no offering data.
- **Rollback:** `git apply -R` (then `ptotal-rollback.sql` if the rows were applied).

## 5 BND-01 / BND-04 record (from CHECK, unchanged by this build)

- **`use_of_proceeds` — stays withheld.** 16/20 = 80.0% (85.0% read leniently) on the fresh sample, under the 95% gate. Error patterns:
  - "working capital" taken from a neighbouring sentence (UnitedHealth, Duke);
  - a listed category left out (Capital One "acquisitions");
  - capital spending left out (NextEra "investments in energy and power projects").
  
  The three November F3 patterns are all still present. No rule change was in scope.
- **Place list (`selling_restrictions.value_text`) — stays withheld; link and heading stay shown.** 14/20 = 70.0%, with six incomplete lists:
  - UnitedHealth (Canada);
  - Home Depot (EEA and Canada; "Note to …" wording);
  - AbbVie (Switzerland);
  - Capital One (Hong Kong);
  - PepsiCo (Switzerland);
  - NextEra (UK, Canada and Singapore, after "S-nn Table of Contents" page breaks).
- **`proceeds_total` — fixed here, still withheld, for MA-DEC-BND.BUILD.REVIEW to re-check.** CHECK found 11/11 on shown rows and 8/171 corpus rows on the wrong basis (F4).
  - After this fix: the 8 F4 rows carry their own basis.
  - NextEra was already correct (§3b), so the CHECK sample is 12/12 on rows with a printed total.
  - The reviewer decides whether the patch goes into the release.
- **BND-04 — done, no gap** (CHECK §4).
  - The remarketing rule at HEAD is `bonds-parse.mjs:139/147` (rule `7.3-1 F7`, reason `remarketing`).
  - Tests: bonds-fix1:184–194.
  - Live D1 has 2 filings at `skipped_other/remarketing` (NextEra 25-169329 and 25-167246).
  - Whole-cache scan: 632 filings, 143 mention "remarket", 0 misses, 0 wrong catches (the 3 Meta finals stay debt).

## 6 Tests and checks

| Check | Result |
|---|---|
| bonds suite `node --test bonds/tests/*.test.mjs` | **149/149** (138 existing + 11 new in `bonds-bnd.test.mjs`) |
| `tests/bnd-02.test.mjs` (new): F3 contract, old fields against the 39b2c73 statement, new counts, F3 = F1, plan on idx_bi_cik_status, pre-CR1 path, closed gate; `#/fi` header, rows, older-Worker body, no import | **30/30** |
| bond-ui · fi-009-worker · fi-010-frontend | 120/120 · 133/133 · 71/71 |
| All other `App/Corporate Atlas/tests/*` and `App/Ops/tests/*.test.mjs` | all pass, except the one expected `ops-a` check (§7.1) |
| Mutation against 39b2c73: 39b2c73 copies of entities-api.js, ma-entities.js and bonds-offering.mjs, via `BND_WORKER` / `BND_APP` / `BND_OFFERING` | bnd-02: old Worker + old UI **12/30**, old Worker **12/30**, old UI **24/30**. bonds-bnd on the old extractor: **8 of 11 fail**. The 3 that pass are NextEra (already right at HEAD), the offer-build guard, and the patch-file check, all independent of the change by design. |
| Withheld guard | `offer-build.mjs` on a run with a `proceeds_total` fact writes no `proceeds_total` row, and its summary lists it withheld. `applyWithheld` drops it. F2 never serves it (bond-ui). |
| EXPLAIN of the new F3-2 on live D1 | §1: idx_bi_cik_status, 0 rows read |
| `wrangler deploy --dry-run` meridian-entities-api | bindings unchanged: `env.DB (meridian-etf)` only, same as a dry run of 39b2c73. `wrangler-entities-api.toml` unchanged. Upload 81.97 → 83.28 KiB. |

## 7 Notes for the reviewer and the release packet

1. **`App/Ops/tests/ops-a.test.mjs` [REL.GO M-2] fails on `ma-entities.js` only (40/41).** This is expected, not a regression.
   - The check requires `docs/` to mirror `App/`, and this Control forbids regenerating `docs/`.
   - At 39b2c73 `docs/ma-entities.js` equals `App/ma-entities.js`.
   - The release packet's `node generate-docs.mjs` plus the stamp bump clears it.
2. **The screen has no row for `proceeds_total`.** `ma-entities.js` shows `proceeds_pct` / `proceeds_amount` ("Proceeds to the issuer before expenses"), but no deal total. Un-withholding it serves the value in F2's JSON only. Showing it needs a UI row, labelled by basis, and that is not in this packet or the patch.
3. **One existing test line changed:** `bonds-offer2.test.mjs:50`, version `1.2.0` → `1.2.1`. The test exists to catch a version bump, and this packet bumps the version.
4. **Order at release:** front end and Worker in either order (§2). `ptotal-apply.sql` at any time (inert), the patch only after the review. The apply's guard needs November's 1.2.0 offering rows to still be in D1.

## 8 Ledger

- **Files written:**
  - `App/Corporate Atlas/src/entities-api.js`
  - `App/ma-entities.js`
  - `App/Corporate Atlas/bonds/`:
    - `bonds-offering.mjs`
    - `fixtures/manifest.json` and 2 `.htm.gz` fixtures
    - `tests/bonds-bnd.test.mjs` and `tests/bonds-offer2.test.mjs`
    - `apply/ptotal-*` (7 files)
  - `App/Corporate Atlas/tests/bnd-02.test.mjs`
  - this report
  
  All are in the run profile.
- **Commit 6d8cc54:** 30 files: the above, this Control and Task, and the 12 pinned records, unedited and re-hashed before staging. Staged with explicit paths. This report and this packet's Status are not in it.
- **Not touched:** `docs/`, stamps, Status, board, Tower, LANE_OPENER, config, `.env*`, other Workers, crons.
- **D1:** 1 EXPLAIN, 0 rows read, 0 written. Estimate was 0, within the Control's 5,000-row read limit.
- **Scratch** (session scratchpad, not in the repo): `offer-run-1.2.0.json`, `offer-run-1.2.1.json`, `f3-2.sql`, `rehearse.mjs`, `mkpatch.py`, `f4scan2.mjs`, the patched copy `pa/`, and the 39b2c73 copies `m/` and `h/`.
