# MA-DEC-BND.CHECK — BND-01 accuracy gate on a fresh sample, BND-04 evidence, BND-02 query design — Report

```text
PACKET:   MA-DEC-BND.CHECK · Control v1 86af9a38…ee4d ✓ · Task v1 14bba8bb…5d82 ✓ · LANE_OPENER_v4 fc17f98b…b707 ✓
RUN:      r-20261207T220359Z-3910 · interactive · Mon 2026-12-07 22:03–22:15Z (inside the window; D1 reads 22:08–22:10Z)
          HEAD 39b2c73 = origin/December-2026 · no .git lock · branch December-2026
ROLE:     Independent checker under Entities PL domain rules (did not build the November bond extractor)
OUTCOME:  DONE.
          BND-01: all three fields stay withheld. What the money is for 80% · Proceeds, whole deal 100% on shown rows but
          not a clean pass (see §3) · place list 70%.
          BND-04: done; no gap. BND-02: design below, nothing built.
D1:       6 EXPLAIN QUERY PLAN (0 rows) + 3 read calls (5 statements) = 2,172 rows read, 0 written; every read estimated first
SEC:      0 requests (all 20 filings in the local cache) · 0 code/test edits in the repo · 0 commits · 0 subagents
FILES:    this report · claude/packets/MA-DEC-BND.CHECK_Sheet.md (60 rows: 20 filings × 3 fields)
```

## 1 Fresh sample (BND-01)

**Input.** I ran `apply/offer-dryrun.mjs` unchanged at HEAD over the local cache, with its output in the session scratchpad. It found 322 debt filings, 0 missing from the cache, 633 tranches and 12,069 facts. Its output holds every fact **before** `applyWithheld()`, so the three withheld fields can be read directly. Nothing in the repo was changed or written (`git status` was clean for `bonds/` before and after).

**Rule (deterministic, set before any value was checked):**
1. Pool: the 322 debt filings, minus the 20 accessions in November's `SAMPLE` (`apply/offer-checksheet.mjs`).
2. Order: ascending `sha256(accession number)` within each stratum. The lowest hash goes first.
3. Strata, filled in this order:
   - **A change of control / SMR:** family A with a disclosed change-of-control or special-mandatory-redemption fact (2).
   - **A 424B5 USD:** family A, 424B5, all tranches USD (4).
   - **A 424B2 multi-tranche** (4), built from:
     - an EUR slot: the lowest AT&T or Verizon EUR filing;
     - a guaranteed-subsidiary slot: the lowest PepsiCo or Pfizer filing with a guarantor. Pfizer NL is in November's sample, so this gave PepsiCo SG;
     - then the 2 lowest others.
   - **B and C:** the 2 lowest per issuer.
4. At most one filing per issuer across the family-A strata.

My first draft of the rule applied this per stratum only, which picked Home Depot twice. I tightened it to the rule above before checking any value.

| # | Stratum | Filing | Issuer | Form | Fam | Tr | Cur |
|---|---|---|---|---|---|---|---|
| 1 | A CoC / SMR | 0001193125-24-072775 | UnitedHealth | 424B5 | A | 6 | USD |
| 2 | A CoC / SMR | 0001104659-24-072914 | Home Depot | 424B2 | A | 9 | USD |
| 3 | A 424B5 USD | 0001193125-25-171785 | Welltower | 424B5 | A | 2 | USD |
| 4 | A 424B5 USD | 0001104659-24-027205 | AbbVie | 424B5 | A | 7 | USD |
| 5 | A 424B5 USD | 0001104659-25-088631 | Duke Energy | 424B5 | A | 2 | USD |
| 6 | A 424B5 USD | 0001193125-25-199487 | Capital One | 424B5 | A | 2 | USD |
| 7 | A 424B2 multi (EUR) | 0001193125-25-170770 | Verizon | 424B2 | A | 2 | EUR |
| 8 | A 424B2 multi (guaranteed sub.) | 0001104659-24-022370 | PepsiCo (Singapore Financing, guaranteed by PepsiCo) | 424B2 | A | 4 | USD |
| 9 | A 424B2 multi | 0000950103-24-011879 | Toyota (syndicated) | 424B2 | A | 3 | USD |
| 10 | A 424B2 multi | 0001193125-26-273933 | NextEra Energy Capital | 424B2 | A | 3 | USD |
| 11–12 | B Toyota | 0000950103-26-006131 · 0000950103-25-014688 | Toyota MTN | 424B2 | B | 1 · 1 | USD |
| 13–14 | B Caterpillar | 0001104659-26-058801 · 0001104659-24-088588 | Caterpillar Financial | 424B3 | B | 1 · 1 | USD |
| 15–16 | B Deere | 0001104659-26-024748 · 0001104659-26-106397 | John Deere Capital | 424B2 | B | 1 · 1 | USD |
| 17–18 | C Verizon | 0001193125-24-131776 · 0001193125-24-162388 | Verizon InterNotes | 424B2 | C | 2 · 2 | USD |
| 19–20 | C GM | 0000804269-25-000023 · 0000804269-25-000015 | GM Financial | 424B2 | C | 1 · 2 | USD |

**Coverage:**
- 20 filings, 13 issuers, 13 multi-tranche. Spec v2 §6.2 asks for ≥ 12 issuers and ≥ 5 multi-tranche.
- Every stratum had enough fresh filings. The smallest was C GM: 6 in the corpus, 2 used by November, 4 eligible.
- No stratum gate fired.

## 2 Method

I opened each document's decoded text (the extractor's own `decodedText` on the cached HTML) and read it myself:
- **What the money is for:** the whole Use of Proceeds section, compared against the closed category list.
- **Proceeds, whole deal:** the cover table's Total row and the Use of Proceeds sentence, with its basis wording.
- **Place list:** every restriction heading in the Underwriting section and the front-of-supplement notices. I listed every country or region name in that region with its context, and judged which are restriction headings.
- **"Not stated" claims:** checked against the whole document.

**Denominators follow November (BOND.REVIEW).** "What the money is for" and the place list are counted per filing (20). A "correctly absent" claim counts as correct. "Proceeds, whole deal" is counted on rows the page would show. A filing that prints no deal total and has no row is not counted. I also report the one total that is missing although the filing prints it.

## 3 Per-field result and recommendation

| Field | Checked | Correct | % | Errors | Blocking class¹ | Recommendation |
|---|---|---|---|---|---|---|
| **What the money is for** (`use_of_proceeds`) | 20 | 16 (5 correct + 11 correctly absent) | **80.0** (85.0 if NextEra is read leniently) | 4: UNH and Duke take "working capital" from a neighbouring sentence; Capital One leaves out the "acquisitions" it lists; NextEra leaves out "investments in energy and power projects" (capital spending, a judgement) | none | **Keep withheld.** Below 95%. The three November F3 error patterns are all still present at `bonds-offering-1.2.0`; FIX3 withheld the field but did not change its rule. |
| **Proceeds, whole deal** (`proceeds_total`) | 11 shown | 11 | **100** on shown rows · 91.7 (11/12) counting the NextEra miss | 1 missing but in source: NextEra prints "expected to be approximately $3.712 billion (after deducting …)" and gets no row | none | **Keep withheld, then re-check after a small fix.** The shown rows pass, but only 11 rows were checkable, so a 19/20 test is not possible. A whole-corpus scan (§3.1) finds **8 of 171 shown totals with the wrong basis**: November F4 is still unfixed, and these issuers were not drawn this time. Fix F4 and the NextEra wording, then re-check the 8 F4 rows and a fresh sample. Show it after that. |
| **Where the notes may not be sold — place list** (`selling_restrictions.value_text`) | 20 | 14 (4 correct + 10 correctly absent) | **70.0** | 6 incomplete lists: UNH (Canada), Home Depot (EEA and Canada; "Note to …" wording), AbbVie (Switzerland), Capital One (Hong Kong), PepsiCo (Switzerland), NextEra (UK, Canada, Singapore) | none | **Keep withheld** (link and heading only, as now). It is worse than November's 90% sample. The heading reader misses wording such as "Note to Canadian Residents" and headings that follow a "S-nn Table of Contents" page break. |

¹ Spec v2 §6.3 blocking classes: wrong party role, trustee or guarantor shown as a bank, fact on the wrong tranche, shown value with no source location. All three fields are offering-level (tranche 0), and every shown value carries a section, heading and offset. **0 blocking-class errors.**

**Overall on this sample:** 41 of 51 counted (filing, field) pairs correct (80.4%). There were no hidden tranche or party issues, because these fields have none.

### 3.1 Supporting corpus scan (offline, no D1)

- **`proceeds_total` basis (November F4).** There are 171 shown totals in the corpus: 81 "before expenses" and 90 "approximately, after expenses". Eight of the "after" rows have a source sentence that says *"after deducting the underwriting discounts but before … expenses"*:
  - ICE 25-272388 and 26-349174;
  - Pfizer 25-120844 and 25-289779;
  - Realty Income 24-002638, 24-094021, 25-058902 and 25-093854.
  
  These are the November F4 rows, unchanged. On this corpus the field is at most 163/171 = 95.3% before counting misses.
- **Observation on the live `selling_restrictions` row (not one of the three withheld values).** For Welltower, Duke and Verizon EUR, the shown section link points at the restriction notices at the front of the supplement (page S-ii). The row's part says "underwriting". The heading and page are correct, and the link works. A builder may want the part label to say "notices to investors". This does not block.

### 3.2 Not reproduced from November and still open

The "What the money is for" target name: AbbVie 24-027205 names Cerevel, but `acq` is empty. I did not count this as an error, because the categories are right.

## 4 BND-04 — remarketing rule: evidence

**Verdict: done, no gap.** The Founder's "BND-04 yes" (DML-1206-13) is met by the rule already at HEAD. This matches the Main Lane finding in DML-1207-2. Nothing needs to be built, unless the Founder meant October's alternative of keeping remarketed debt as bonds. That would be a reversal and needs its own decision.

- **Rule at HEAD:**
  - `App/Corporate Atlas/bonds/bonds-parse.mjs:139`: `REMARKETED = /\bThis\s+is\s+a\s+remarketing\s+of\b|\b(?:is|are)\s+being\s+remarketed\b/i`
  - `:147`: in `classifyTitle`, straight after rule 1, applied to the first 3,000 characters → `skipped_other`, rule `7.3-1 F7`, reason `remarketing`.
  - `:104`: rule 1's `OTHER` also matches "remarketing" in a title.
  - It was added by MA-NOV-BOND.FIX1 F7 (parser `bonds-1.3.0`; HEAD is `bonds-1.3.1`).
- **Tests:**
  - `bonds/tests/bonds-fix1.test.mjs:184–194`: the NextEra Series M final (fixture `nextera-424b2-remarketing-2025-07-30`) and its draft (`nextera-424b5-prelim-remarketing-2025-07-29`) both give `remarketing`. Duke equity units stay `equity`.
  - Run today on Node 24.14.1: `node --test tests/*.test.mjs` → **138 pass, 0 fail**. The F7 test passes on its own as well.
- **Filings the rule moved, in the current data (live D1, read 22:09Z):**
  - **0001193125-25-169329**, NextEra Energy Capital, 424B2, 2025-07-30: `skipped_other` / `remarketing`, tranche 0, `bonds-1.3.1`. It was `final` until R-4 (`state/r4-nextera-2026-10-31.sql`).
  - **0001193125-25-167246**, NextEra, 424B5 draft, 2025-07-29: `skipped_other` / `remarketing`.
  - Corpus-wide D1 count: `skipped_other/remarketing` = **2 filings**. No other row anywhere has that reason.
- **Run over the whole cache:**
  - I re-parsed all **632** snapshot filings (`state/dryrun-2026-10-15.json`; 0 missing) at HEAD and searched every decoded text for "remarket".
  - 143 filings contain the word. The rule catches exactly the 2 above.
  - **Misses: 0.**
    - 125 filings mention it only in base-prospectus boilerplate, more than 20k characters in. Examples: "terms of any repurchase or remarketing rights", "Remarketing firms, agents, underwriters…", preferred-stock "auction and remarketing" lists.
    - 12 are equity-unit or RSN covers (Duke ×2, Southern ×2, NextEra ×6), which describe a *future* remarketing. They are correctly non-debt (`equity` / `draft_not_debt`).
  - **Wrong catches: 0.**
    - The **3 Meta debt finals** stay `debt`: 24-197096, 25-261217 and 26-201738. Each has a single "provisions for the remarketing of the debt securities" about 136k characters in, in the base prospectus.
    - Their 3 drafts stay `preliminary`.
- **Fresh BND-01 sample:** it contains no remarketed offering, because the corpus has only the one. The sample's NextEra filing (26-273933) is a plain junior-subordinated issue, and the rule correctly leaves it.

## 5 BND-02 — issuer coverage totals and `#/fi` directory counts: design (no build)

**What is missing.** Spec v1 §5 asked for two things, and BOND.UI report §5 note 2 left both unbuilt:
- F3 `/api/fi/coverage` "gains the same totals" as F1's `documents`: shown · drafts replaced · drafts open · could not read · not covered · unknown reason.
- The `#/fi` directory shows those counts.

Today F3 returns per-issuer `finals` and the totals `issuers / linked / unmatched / finals`. `_navRenderFiDirectory` (`App/ma-entities.js:2659`) prints "N issuers · N bonds · N not linked yet".

**Query.** Replace F3's statement 2 (finals by CIK) with one GROUP BY that yields both the finals and the document classes:

```sql
SELECT cik, filing_status, status_reason,
       COUNT(DISTINCT accession_number) AS filings,
       SUM(CASE WHEN parse_confidence >= 60 THEN 1 ELSE 0 END) AS served,
       MAX(CASE WHEN filing_status = 'final' AND parse_confidence >= 60 THEN filing_date END) AS latest_filing
FROM bond_issuance GROUP BY cik, filing_status, status_reason
```

The Worker folds the rows per CIK with the existing `fiDocCounts` class rules. `finals` becomes the `served` sum on `final`, and the totals add the five class counts. Statements 1 (links) and 3 (multi-CIK keys) stay as they are. The FI block in `ma-entities.js` then shows the four counts in the directory header and per row, in the existing `fi-dir-row` style.

| Statement | Tables | Plan on live D1 (EXPLAIN, 0 rows) | Rows per call (measured today) |
|---|---|---|---|
| F3-1 links | `bond_issuer_link` | `SCAN bond_issuer_link` | 34 |
| F3-2 today: finals by CIK | `bond_issuance` | `SCAN … USING INDEX idx_bi_cik_final_key` | 638 |
| **F3-2 proposed: classes + finals by CIK** | `bond_issuance` | **`SCAN bond_issuance USING INDEX idx_bi_cik_status`** + temp B-tree for `count(DISTINCT)` | **943** (the same scan without `latest_filing` was measured at 943, 97 result rows, 34 CIKs, 6.8 ms) |
| F3-3 multi-CIK keys | `bond_issuance` | `SEARCH … USING INDEX idx_bi_instrument (instrument_key>?)` | 550 |

**Placement and cache.** Put it in the entities-api route (F3), not a precomputed table:
- It is a whole-table total by design (CR §5: "a whole-table total by design"), on a table of 943 rows that grows only by manual runs.
- A precomputed table would need a writer, a Change Request and daily D1 writes for no read saving at this size.
- F3 already goes through `fiCached`: Worker Cache API, 1 h at the edge, browser `max-age=60`, and the key carries the gate state.
- **No new index.** `idx_bi_cik_status` (MA-NOV-REL.GO) already serves the plan.
- **No schema change.** `status_reason` exists since CR1.

**Budget per `#/fi` page view:**
- **Edge cache hit:** 1 row (the `fi_serving_gate` read that runs on every request).
- **Cache miss:** 1 + 34 + 943 + 550 = **≈ 1,528 rows**. Today it is ≈ 1,223, so the change adds **≈ +305 per miss**. The code comment says "≈ 2.4k reads uncached"; today's measured figure is lower.
- **Worst case:** 24 misses per colo per day × 10 colos ≈ 367k rows/day (7% of 5M). Realistic traffic is far lower, because F3 is the directory only.
- Every row read grows linearly with `bond_issuance`.
- **Guard for the build packet:** if the table passes ≈ 20k rows, move F3-2 to a precomputed summary. That is not needed in December.

## 6 Ledger

**D1 reads.** Each was estimated before it ran; all are read-only on `meridian-etf` via `wrangler-entities-api.toml` (wrangler 4.96.0).

| # | Statement | Estimate | Actual rows read |
|---|---|---|---|
| 1–5 | EXPLAIN QUERY PLAN: proposed counts, per-accession variant, F3-2, F3-3, F3-1 | 0 | 0 |
| 6 | Proposed counts query (GROUP BY cik, status, reason) | ≈ 1,000 | 943 |
| 7 | NextEra `skipped_other` rows by CIK (idx_bi_cik_status) | ≤ 10 | 7 |
| 8 | F3-1/2/3 as COUNTs (links · finals by CIK · multi-CIK keys) | ≈ 1,350 | 34 + 638 + 550 = 1,222 |
| 9 | EXPLAIN QUERY PLAN: proposed F3-2 with `latest_filing` | 0 | 0 |
| | **Total** | ≤ 20,000 allowed | **2,172 read · 0 written** |

No read came near the stop rule (> 2× estimate and > 1,000).

**SEC:** 0 requests. **Writes:** only this report and the check sheet. No commits. No deploys. No `.env` or secret was read. `13F Seed/gleif-seed.js` was not touched.

**Scratch** (session scratchpad, not in the repo): `run.json` (offer-dryrun output), `select.mjs` (the sampling rule, sha256 `72cfc166…130f`), `sample.json`, `verdicts.json`, `sheet.mjs`, `f4scan.mjs`, `remkt.mjs`.

**Check sheet:** `claude/packets/MA-DEC-BND.CHECK_Sheet.md`, sha256 `8fbaf306ebf3db50214609aecebfbbe6434c7b13e15c2b993accb48fa8d72c06`.

## 7 For the Founder (per-field sign-off)

1. **What the money is for:** keep withheld (80%).
2. **Proceeds, whole deal:** keep withheld for now. It is the only field near the gate. A small fix in BND.BUILD (F4 "but before … expenses" basis, plus the NextEra "expected to be approximately" wording) and a re-check could let it ship on 17 Dec.
3. **Place list:** keep withheld (70%). The link and heading stay shown.
4. **BND-04:** done. Nothing needs to be built.
5. **BND-02:** build as in §5 in MA-DEC-BND.BUILD. It costs about +305 D1 rows per uncached directory load, with no schema change and no new index.
