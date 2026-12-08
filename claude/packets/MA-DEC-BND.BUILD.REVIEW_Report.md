# MA-DEC-BND.BUILD.REVIEW — independent review of `6d8cc54` and the `proceeds_total` re-check — Report

```text
PACKET:   MA-DEC-BND.BUILD.REVIEW · Control v1 f41abd66…0a82 ✓ · Task v1 012c3258…4d ✓ · LANE_OPENER_v4 fc17f98b…b707 ✓
RUN:      r-20261208T075414Z-ec76 · interactive · Tue 2026-12-08 07:54Z– · branch December-2026 · no .git lock
          HEAD 6d8cc54 = origin/December-2026 · BND.BUILD report sha256 b086e5d4cbc53d0f… ✓ (prefix matches the Control) · not Sunday
ROLE:     Independent reviewer, Entities PL + Ops/Tech-Ops view (did not build BND.BUILD; did not run BND.CHECK)
VERDICT:  PASS_WITH_NOTES
proceeds_total: SHIP — with the UI row in §6 (built in one small packet before the release), the patch, a Worker redeploy, and ptotal-apply.sql.
          Re-check: 18/18 shown rows correct (8 F4 + 10 fresh), 0 blocking-class errors. 1 printed total missing in the fresh sample (Duke).
D1:       0 calls (none needed). SEC: 0 requests. Subagents: 0. Code/test edits: 0. Commits: 0. Deploys: 0.
FILES:    this report · claude/packets/MA-DEC-BND.BUILD.REVIEW_Sheet.md (sha256 1e74f1cf3c0fcdd9b67b25bda0f9969f64872844a244068b3bc6196a7f616487)
```

## 0 Reproduction (basis for every answer below)

- `offer-dryrun.mjs` at **6d8cc54**, run into the session scratchpad with the builder's stamps (2026-12-08T00:00:00Z): sha256 **`861a54f7…`**, byte-identical to the builder's `offer-run-1.2.1.json`.
- The same script from a `git archive` of **39b2c73** (state/ linked read-only), stamps 2026-11-23T08:00:00Z: sha256 **`c7641efb…`** = November's `offer-run.json` (`offer-summary.json`).
- My own diff of the two (16,388 keys: every fact, party and filing status, all columns except `parser_version`/`ingested_at`): **8 changes, all `proceeds_total` tranche 0, basis label only, values unchanged** — exactly the builder's `ptotal-diff.tsv` list. No other field or filing status moved.

## 3 NextEra adjudication (decided first)

**Decision: BUILD is right; CHECK's "missing but in source" verdict on 0001193125-26-273933 was a checker error, not a parser miss.**

- At **1.2.0** (39b2c73 run) the filing already has `proceeds_total` = USD 3,712,000,000, "approximately, after expenses", Use of Proceeds S-13 @58733, `bonds-offering-1.2.0`. At 1.2.1 it is unchanged.
- Cached filing, Use of Proceeds S-13: "…which are expected to be approximately $3.712 billion (after deducting underwriting discounts and other estimated offering expenses)…". Value, currency and basis ("after expenses") all match.
- CHECK's own sheet (row 10) shows this exact value in its "Extracted value (before withholding)" column, with the right passage and offset, then marks it "no row ('Not read yet')". That describes the withholding that hides every `proceeds_total` row, not the extractor. On CHECK's sample the field is therefore **12/12** on rows with a printed total, as BUILD says.
- The builder's new fixture/test (`nextera-424b2-junior-sub-proceeds-2026-06-17`) pins it; it passes on both 1.2.0 and 1.2.1, which is correct for a regression pin.

## 4 Re-check — the gate (full sheet: `MA-DEC-BND.BUILD.REVIEW_Sheet.md`)

**Sample rule** (stated in the sheet before any value was read): pool = 322 debt filings minus November's 20, CHECK's 20 and the 8 F4 rows (46 distinct) → 276; ordered by `sha256("MA-DEC-BND.BUILD.REVIEW|"+accession)`; spec v2 §6.2 strata; one filing per issuer across family A. One amendment before reading values: the guaranteed-subsidiary slot had no eligible PepsiCo/Pfizer filing left (both are used), so it was widened to any family-A 424B2 multi-tranche filing with a disclosed guarantor (NEE Capital). Result: 20 filings, 14 issuers, 13 multi-tranche.

| Part | Shown rows | Correct | Missing but in source | Blocking-class |
|---|---|---|---|---|
| (a) the 8 F4 rows | 8 | **8** | — | 0 |
| (b) fresh 20 | 10 | **10** | 1 (Duke 24-002930) | 0 |
| **Total** | **18** | **18 (100%)** | 1 | **0** |

- **Gate (spec v2 §6.3, shown-row denominators as in November and CHECK): PASS.** Counting the miss as an error: (b) 10/11 = 90.9%, combined 18/19 = 94.7%. A miss renders "Not read yet", never a wrong value, so it does not enter the shown-row gate; it is recorded here and in the sheet.
- **The miss.** Duke 24-002930 prints "aggregate net proceeds, after deducting the respective underwriting discounts and related offering expenses and giving effect to the underwriter's reimbursement … will be approximately $148.8 million". The gap between "net proceeds" and "approximately" is ≈ 260 characters; the extractor's window is 220 (`bonds-offering.mjs:1459`).
- **Whole-corpus support (offline):**
  - All 90 Use-of-Proceeds-path totals re-classified independently from their own sentence: **90/90** agree with the shown basis.
  - 81 cover/pricing-terms totals carry the table's own "before expenses" column.
  - 151 debt filings without a row scanned for a printed total: **4**. Two are extractor misses (Duke, window; AT&T 26-098472, "CAD$" not in the currency pattern). Two (Verizon 25-064062, 25-277994) were dropped on purpose by the Σ principal × proceeds % reconciliation guard. None shows a wrong value.
- Two fresh rows (Welltower 25-148908, PepsiCo 25-069659) also print a cover "Total … before expenses" row; the extractor used the Use of Proceeds figure with its own "after expenses" label. Correct as shown; noted only because the cover total would be the more exact figure.

## 1 BND-02 — Worker F3 and `#/fi` — PASS (one NOTE)

- **Additive contract — PASS.** `issuers[]` keeps `cik, issuer_name, entity_id, link_method, band, finals, latest_filing, last_polled_at` in order, then `documents`; `totals` keeps `issuers, linked, unmatched, finals`, then `documents`; `multi_cik_keys`, `as_of`, closed-gate body and missing-table body unchanged.
  - `finals` = Σ `served` on `final` rows, where `served` counts `parse_confidence ≥ 60` rows: identical to the old `COUNT(*) … final AND ≥ 60`.
  - `latest_filing` = max over groups of `MAX(CASE WHEN final AND ≥ 60 THEN filing_date END)`: identical to the old `MAX(filing_date)` on the same filter.
- **Counts follow `fiDocCounts` — PASS.** Grouped rows (no `accession_number`) add `filings` per class; per-accession rows (F1) behave exactly as before. bnd-02 asserts F3 = F1 on the fixture.
- **Plan on `idx_bi_cik_status` — PASS (from evidence, not re-read).** Builder's live EXPLAIN (07:14:59Z, 0 rows) and CHECK §5 both give `SCAN bond_issuance USING INDEX idx_bi_cik_status` + temp B-tree; bnd-02 checks the plan locally. I made no D1 call: the plan is already evidenced twice and nothing in the SQL changed since.
- **Budget per miss — PASS.** ≈ 1,528 rows (1 + 34 + 943 + 550), +305 on today; an edge hit reads 1. The stale "≈ 2.4k" comment is corrected, and the ≈ 20k-row guard is in the comment.
- **Same `fiCached` key — PASS.** Handler, URL and gate key unchanged; a cached old body (no `documents`) renders as before in the new front end.
- **Pre-CR1 fallback — PASS.** The batch is retried once with `NULL AS status_reason` on a no-column error; a missing table still falls to the outer `navIsMissingTable` branch.
- **`#/fi` rendering — PASS.** `_esc` on every value, `_fiPlural`, plain labels; row cell lists only non-zero classes; no `documents` → old rendering. No import added; no cross-domain reference (`ma-entities.js` only).
- **NOTE N1 (wording, non-blocking).** The header reads "N SEC filings: B bonds shown · …". "Bonds shown" counts tranches, the other classes count filings, so on live data (≈ 638 bonds) the figure after the colon can be near or above N and read like a breakdown of N. It is F1's shape and labelled honestly. Suggest, in the release or UI packet: "N SEC filings · B bonds shown · then the filing classes", or move "bonds shown" out of the colon list.
- **NOTE N2 (edge case, no effect today).** `COUNT(DISTINCT accession_number)` is per (cik, status, reason) group, so an accession whose tranches carried two different statuses would count once per group in F3 but once in F1. The fixture and CHECK's live read show none.

## 2 `proceeds_total` fix — PASS

- **The 8 F4 rows** now read "approximately, before expenses"; each was checked against its own passage (sheet part (a)): 8/8 correct.
- **No other row changed** (my own diff, §0).
- **Version** bumped to `bonds-offering-1.2.1`; `bonds-offer2.test.mjs:50` follows the bump (that test exists to catch it).
- **Sentence-scoped test** works: ICE 25-272388's next sentence ("after deducting underwriting discounts and offering expenses") does not override its own "but before offering expenses".
- **Withheld guard still enforced** at all three points: `WITHHELD_FIELDS.proceeds_total = 'row'` (`bonds-offering.mjs:52`), `offer-build.mjs` refuses a withheld field in an apply, Worker F2 skips `'row'` fields (`entities-api.js:1336–1337`).
- **NOTE N3.** The "after expenses" fallback still tests a 200-character window that can run past the sentence end. In this corpus every one of the 82 "after expenses" rows has the deduction and expenses in its own sentence (90/90 check), so it has no effect today; a later parser change could scope it to `own` as the new branch is.

## 5 Apply/rollback SQL and patch — PASS

- **Rows:** all **171** apply tuples are in my independently built 1.2.1 run, verbatim, every column; 171 = every `proceeds_total` fact in the run (all `disclosed`; none `not_disclosed`). Statements `[40,40,40,40,11]`.
- **Guard:** `INSERT OR IGNORE … SELECT * FROM (VALUES …) AS v WHERE EXISTS (tranche-0 fact of v.column1 at bonds-offering-1.2.0)`.
- **My rehearsal** (node:sqlite, CR2 `bond_offering_fact` DDL):
  - with one filing's 1.2.0 row removed, its statement returns 39, so the vector check stops the run;
  - with all present: apply `[40,40,40,40,11]` (+171), re-apply `[0,0,0,0,0]`, rollback `[40,40,40,40,11]`, table count back to the start.
- **Rollback is exact:** `DELETE … field='proceeds_total' AND parser_version='bonds-offering-1.2.1' AND accession_number IN (…)`, the same 171 accessions.
- **Patch:** `git apply --check` clean at 6d8cc54. Its one source hunk removes exactly one line, `proceeds_total: 'row',`; the other hunks flip the withholding assertions in bonds-fix3, bonds-bnd and bond-ui.
- **Write estimate:** 171 row-writes (rollback 171 deletes); ≈ 350–520 rows read for the guard and PK probes. This is not measured on D1, and is far inside the daily cap.
- **Precondition not verified on D1 (by choice: 0 reads):** that November's 1.2.0 offering rows are all still present. The guard fails closed if not, so the release packet will see it.

## 6 UI for the deal total (the gate passed)

Smallest row, in `App/ma-entities.js` `_fiOfferingHtml`, the `money` array (today `:2404–2410`), **directly after the "Proceeds to the issuer before expenses" row**:

```js
_fiFactRow(o, 'proceeds_total', 'Proceeds, whole deal', { where: true, fmt: f => {
  const [cur, basis] = String(f.value_text || '').split(' · ');
  const b = { 'before expenses': 'before expenses',
              'approximately, before expenses': 'about; after the bank fee, before other expenses',
              'approximately, after expenses': 'about; after the bank fee and expenses',
              'approximately': 'about' }[basis];
  return b ? `${_fiShortMoney(f.value_num, cur || ccy)} (${b})` : null;   // unknown basis → "Not read yet", never an unlabelled number
} })
```

- **Why this shape.**
  - `_fiFactRow` already gives the source link and the "Not read yet" / "Not stated" states.
  - `where: true` hides the row when there is no row or it is withheld. Most filings print no deal total (families B and C), and the front end can therefore ship before the patch: nothing shows until the Worker serves the field.
  - The label says "whole deal" because the bond page is per tranche.
- **Example renders:** "$36.78bn (about; after the bank fee and expenses)" (Amazon) · "€1.29bn (about; after the bank fee, before other expenses)" (Realty Income) · "$11.9bn (before expenses)" (UNH).
- **Test** (add to `tests/bond-ui.test.mjs` or a new small test):
  - one F2 body for each of the 4 basis strings → exact text above with a source link;
  - an unknown basis → "Not read yet";
  - `withheld.proceeds_total === 'row'` → no row;
  - no fact → no row;
  - `_esc` applied;
  - a mutation run on the current `ma-entities.js` must fail.
- **Release order** (for the release packet):
  1. UI row (front end, any time).
  2. `ptotal-withheld.patch`.
  3. **Redeploy `meridian-entities-api`**: the Worker bundles `WITHHELD_FIELDS` from `bonds-offering.mjs`, so the patch does nothing live without a deploy.
  4. `ptotal-apply.sql` (inert until step 3; either order with it).
- **Rollback:** `git apply -R` the patch, redeploy, then `ptotal-rollback.sql`.

## 7 Suites and mutation — PASS

| Check | Result |
|---|---|
| bonds `node --test tests/*.test.mjs` | 149/149 |
| bnd-02 · bond-ui · fi-009-worker · fi-010-frontend | 30/30 · 120/120 · 133/133 · 71/71 |
| Every other `App/Corporate Atlas/tests/*` and `App/Ops/tests/*` | pass, except `ops-a` |
| `ops-a` | 40/41: the only failure is `[REL.GO M-2] docs/ mirror … → ["ma-entities.js"]` (known; the release's `generate-docs.mjs` clears it) |
| Mutation, re-run by me against `git archive 39b2c73` copies | bnd-02 old Worker + old UI **12/30**, old Worker **12/30**, old UI **24/30**; bonds-bnd on the old extractor **3 pass / 8 fail**. These are the builder's figures exactly, so the tests detect the change. |

## Founder decision

- **`proceeds_total`: SHIP** on 17 Dec, if the §6 UI row is built in one small packet before the release.
  - Without that row, un-withholding only adds the value to the API, which is harmless but invisible.
  - Accept knowingly: a few printed totals stay "Not read yet" (Duke-type long sentences, AT&T "CAD$"). No shown value was wrong.
- **Use of proceeds and place list:** unchanged, stay withheld (DML-1208-1).
- **BND-02:** ready for the release as built; N1 wording is optional.

## Ledger

- **Writes:** this report and the sheet only. No code, test, Status, board, Tower or LANE_OPENER edits.
  - `git status` for `App/`, `docs/` and `tools/` is clean.
  - `STATUS_BOARD.md` was already modified before this run, and I did not touch it.
- **No commits, no push, no deploy. D1:** 0 calls. **SEC:** 0. **`.env`:** none read. `gleif-seed.js` untouched.
- **Scratch** (session scratchpad, outside the repo):
  - the two runs (`run120.json`, `run121.json`);
  - the 39b2c73 archive `base/`;
  - `select.mjs`, `sample.json`, `diff.mjs`, `dump.mjs`, `ctx.mjs`, `grep.mjs`, `basis.mjs`, `miss.mjs`.
