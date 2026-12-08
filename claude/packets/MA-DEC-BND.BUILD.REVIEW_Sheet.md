# MA-DEC-BND.BUILD.REVIEW — re-check sheet: `proceeds_total` (Proceeds, whole deal) at `bonds-offering-1.2.1`

```text
RUN:        r-20261208T075414Z-ec76 · HEAD 6d8cc54 · bonds-offering-1.2.1 · parser bonds-1.3.1 · reviewer: independent (did not build BND.BUILD, did not run BND.CHECK)
INPUT:      offer-dryrun.mjs at 6d8cc54 over state/cache (322 debt filings, 0 missing), --ingested-at = --generated = 2026-12-08T00:00:00Z,
            output sha256 861a54f7323b00aa… = the builder's offer-run-1.2.1.json (byte-identical). Values read BEFORE applyWithheld(). 0 SEC requests, 0 D1.
PARTS:      (a) the 8 November F4 rows · (b) a fresh stratified sample of 20 filings (rule below, fixed before any value was read)
```

Verdicts: **correct** (value, currency and basis match the source passage) · **wrong** · **missing but in source** (no row, but the filing prints a deal total) · **no row; nothing to read** (no row, and the filing prints no whole-deal total; not counted, as in November and CHECK). Passages are quoted from the cached SEC document (≤ 25 words; "…" marks a cut).

## Sampling rule for (b) — fixed before any value was read

1. **Pool:** the 322 debt filings of the run, minus 46 accessions: November's 20 (`apply/offer-checksheet.mjs` `SAMPLE`), CHECK's 20 (CHECK report §1), and the 8 F4 rows of part (a) (two of which are also in November's 20). Pool after exclusion: 276.
2. **Order:** ascending `sha256("MA-DEC-BND.BUILD.REVIEW|" + accession)`. The salt makes the order independent of CHECK's (which used the bare accession hash).
3. **Strata** (spec v2 §6.2), filled in this order, from facts and rows only (not from `proceeds_total`):
   - A change of control / SMR: family A with a disclosed `change_of_control` or `special_mandatory_redemption` fact (2).
   - A 424B5 USD: family A, form 424B5, every tranche USD (4).
   - A 424B2 multi-tranche (4): one EUR slot (AT&T or Verizon with an EUR tranche), one guaranteed-subsidiary slot, then the 2 lowest others.
   - B Toyota · Caterpillar · Deere: 2 each. C Verizon · GM: 2 each.
4. At most one filing per issuer across the family-A strata.
5. **Amendment, made before any value was read:** the first version of the guaranteed-subsidiary slot required PepsiCo or Pfizer (as CHECK did). Only two such filings exist in the corpus (Pfizer 25-120844, PepsiCo 24-022370), both already used, so the slot was empty and the script stopped. I widened the slot to "family A, 424B2, multi-tranche, with a disclosed guarantor", which NEE Capital (guaranteed by NextEra Energy) meets.
6. Selector: session scratchpad `select.mjs`, sha256 `c0aa614b7de7ecd2f67a32a8a88de9d5c2ea72888452c2984b369d4d5df35eb9` (post-amendment).

**Coverage:** 20 filings · 14 issuers · 13 multi-tranche (spec v2 §6.2 asks ≥ 12 and ≥ 5). Every stratum filled.

## (a) The 8 November F4 rows

| # | Filing | Issuer | Shown value (1.2.1) | Where read | Source passage | Verdict |
|---|---|---|---|---|---|---|
| a1 | 0001104659-24-002638 | Realty Income | USD 1,229,700,000 · approximately, before expenses | Use of Proceeds S-19 @92404 | "after deducting the underwriting discounts but before deducting estimated expenses payable by us, will be approximately $1,229.7 million" | **correct** |
| a2 | 0001104659-24-094021 | Realty Income | GBP 679,200,000 · approximately, before expenses | Use of Proceeds S-22 @99214 | "after deducting the underwriting discounts but before deducting estimated expenses … will be approximately £679.2 million" | **correct** |
| a3 | 0001104659-25-058902 | Realty Income | EUR 1,285,800,000 · approximately, before expenses | Use of Proceeds S-22 @107703 | "after deducting the underwriting discounts but before deducting estimated expenses … will be approximately €1,285.8 million" | **correct** |
| a4 | 0001104659-25-093854 | Realty Income | USD 787,900,000 · approximately, before expenses | Use of Proceeds S-16 @77950 | "after deducting the underwriting discounts but before deducting estimated expenses … will be approximately $787.9 million" | **correct** |
| a5 | 0001193125-25-120844 | Pfizer (Netherlands) | EUR 3,270,000,000 · approximately, before expenses | Use of Proceeds S-12 @64227 | "net proceeds … of approximately €3.27 billion (after deducting the underwriting discounts, but before deducting expenses of the offering)" | **correct** |
| a6 | 0001193125-25-272388 | ICE | USD 1,236,000,000 · approximately, before expenses | Use of Proceeds S-7 @37236 | "after deducting the underwriting discounts but before offering expenses, will be approximately $1.236 billion" (the next sentence's "after deducting … offering expenses" is correctly ignored) | **correct** |
| a7 | 0001193125-25-289779 | Pfizer | USD 5,966,010,000 · approximately, before expenses | Use of Proceeds S-11 @45302 | "approximately $5,966,010,000 (after deducting the underwriting discounts, but before deducting expenses of the offering)" | **correct** |
| a8 | 0001193125-26-349174 | ICE | USD 3,710,000,000 · approximately, before expenses | Use of Proceeds S-11 @59352 | "after deducting the underwriting discounts but before offering expenses, will be approximately $3.71 billion" | **correct** |

**(a): 8 / 8 correct.** Values and currencies are unchanged from 1.2.0; only the basis label changed, and each now matches its passage.

## (b) Fresh sample

| # | Stratum | Filing | Issuer | Form · fam · tr | Shown value (1.2.1) | Where read | Source passage | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 | A CoC / SMR | 0001193125-25-025131 | Union Pacific | 424B5 · A · 2 | no row | — | Cover prints a "Total" per tranche only ($989,690,000; $990,460,000); Use of Proceeds names no amount | **no row; nothing to read** |
| 2 | A CoC / SMR | 0001193125-24-183865 | UnitedHealth | 424B5 · A · 8 | USD 11,897,945,000 · before expenses | Cover table @4338 | "Combined Total $ 11,964,220,000 $ 66,275,000 $ 11,897,945,000" under "Proceeds to Us (before expenses)" | **correct** |
| 3 | A 424B5 USD | 0001104659-26-027125 | Amazon | 424B5 · A · 11 | USD 36,782,000,000 · approximately, after expenses | Use of Proceeds S-12 @47620 | "estimated to be approximately $36.782 billion, after deducting the underwriting discounts and commissions and the estimated offering expenses" | **correct** |
| 4 | A 424B5 USD | 0001104659-24-002930 | Duke Energy | 424B5 · A · 2 | no row | (Use of Proceeds S-11 @≈36,754; also in the summary @≈25,084) | "aggregate net proceeds … after deducting the respective underwriting discounts and related offering expenses … will be approximately $148.8 million" | **missing but in source** — the gap between "net proceeds" and "approximately" is ≈ 260 characters, over the extractor's 220-character window. Shows "Not read yet"; nothing wrong is shown. |
| 5 | A 424B5 USD | 0001104659-25-031251 | Realty Income | 424B5 · A · 1 | USD 586,326,000 · before expenses | Cover table @1950 | "Proceeds, before expenses, to Realty Income Corporation 97.721 % $ 586,326,000" | **correct** |
| 6 | A 424B5 USD | 0001193125-25-148908 | Welltower | 424B5 · A · 2 | USD 1,239,000,000 · approximately, after expenses | Use of Proceeds S-10 @39146 | "will be approximately $1.239 billion after deducting the underwriting discount and estimated offering expenses payable by us" | **correct** (note: the cover also prints "Total … $1,240,111,000" before expenses; the extractor used the Use of Proceeds figure, labelled with its own basis) |
| 7 | A 424B2 multi (EUR) | 0001193125-24-037819 | Verizon | 424B2 · A · 2 | EUR 1,977,080,000 · approximately, after expenses | Use of Proceeds S-6 @33590 | "after deducting the underwriting discounts and our estimated offering expenses, will be approximately €1,977,080,000" | **correct** |
| 8 | A 424B2 multi (guaranteed sub.) | 0001193125-26-061110 | NextEra Energy Capital | 424B2 · A · 2 | EUR 1,736,000,000 · approximately, after expenses | Use of Proceeds S-16 @80100 | "expected to be approximately €1.736 billion (after deducting underwriting discounts and other offering expenses)" | **correct** |
| 9 | A 424B2 multi | 0001104659-25-069659 | PepsiCo | 424B2 · A · 4 | USD 3,484,000,000 · approximately, after expenses | Use of Proceeds S-4 @18639 | "estimated to be approximately $3,484 million, after deducting underwriting discounts and estimated offering expenses payable by us" | **correct** (cover "Total … $3,484,493,000" also printed; same note as #6) |
| 10 | A 424B2 multi | 0001193125-26-035603 | Oracle | 424B2 · A · 8 | USD 24,900,000,000 · approximately, after expenses | Use of Proceeds S-13 @55646 | "net proceeds from this offering will be approximately $24.9 billion after deducting the underwriting discounts and our estimated offering expenses" | **correct** |
| 11 | B Toyota | 0000950103-25-000481 | Toyota MTN | 424B2 · B · 1 | no row | — | "Net Proceeds to Issuer: 99.85% of Principal Amount" (a percentage; no amount printed) | **no row; nothing to read** |
| 12 | B Toyota | 0000950103-25-013276 | Toyota MTN | 424B2 · B · 1 | no row | — | "Net Proceeds to Issuer: 99.70% of Principal Amount" | **no row; nothing to read** |
| 13 | B Caterpillar | 0001104659-24-026626 | Caterpillar Financial | 424B3 · B · 1 | USD 798,616,000 · before expenses | Pricing terms "Net Proceeds to Issuer" @1465 | "All-in-price: 99.827% Net Proceeds to Issuer: $798,616,000" | **correct** |
| 14 | B Caterpillar | 0001104659-26-000776 | Caterpillar Financial | 424B3 · B · 1 | USD 498,990,000 · before expenses | Pricing terms "Net Proceeds to Issuer" @1459 | "All-in-price: 99.798% Net Proceeds to Issuer: $498,990,000" | **correct** |
| 15 | B Deere | 0001104659-26-001240 | John Deere Capital | 424B2 · B · 1 | no row | — | The 2.7k-character pricing supplement prints no proceeds amount | **no row; nothing to read** |
| 16 | B Deere | 0001104659-25-087771 | John Deere Capital | 424B2 · B · 1 | no row | — | As #15 | **no row; nothing to read** |
| 17 | C Verizon | 0001193125-24-076333 | Verizon InterNotes | 424B2 · C · 2 | no row | — | Retail table: net proceeds per CUSIP only; no total | **no row; nothing to read** |
| 18 | C Verizon | 0001193125-24-069965 | Verizon InterNotes | 424B2 · C · 2 | no row | — | As #17 | **no row; nothing to read** |
| 19 | C GM | 0000804269-25-000032 | GM Financial | 424B2 · C · 2 | no row | — | Retail table per CUSIP; no total | **no row; nothing to read** |
| 20 | C GM | 0000804269-25-000019 | GM Financial | 424B2 · C · 2 | no row | — | As #19 | **no row; nothing to read** |

**(b): 10 shown rows, 10 correct.** 9 filings print no whole-deal total (not counted). 1 printed total is missing (Duke, #4).

## Totals and gate (spec v2 §6.3 denominators: shown rows)

| Part | Shown rows | Correct | % | Missing but in source | Blocking-class errors |
|---|---|---|---|---|---|
| (a) F4 rows | 8 | 8 | 100 | 0 | 0 |
| (b) fresh 20 | 10 | 10 | 100 | 1 (Duke) | 0 |
| **(a)+(b)** | **18** | **18** | **100** | 1 | **0** |

Counting the Duke miss as an error, (b) is 10/11 = 90.9% and (a)+(b) 18/19 = 94.7%. A miss shows "Not read yet", not a wrong value, so it is outside the §6.3 shown-row denominator (as in November and CHECK); it is recorded, not hidden.

**Gate: PASS** (≥ 95% on shown rows, 0 blocking-class errors: every shown row is offering-level and carries section, heading/part and offset).

## Supporting whole-corpus checks (offline)

- **Basis on every Use-of-Proceeds total (90 rows):** each row's own sentence classified independently ("after deducting" / "net of" present; "but before … expenses"; "expenses" named). 90 / 90 agree with the shown basis (8 "approximately, before expenses", 82 "approximately, after expenses"). Three PepsiCo EUR rows first looked like disagreements because my sentence splitter stopped at "U.S."; their full sentences end "after deducting underwriting discounts and estimated offering expenses payable by us", so "after expenses" is right.
- **Cover-table totals (81 rows, "before expenses"):** basis is fixed by the table's own "Proceeds … (before expenses)" column; the 5 cover/pricing-terms rows in the sample are all correct.
- **Printed totals with no row (151 debt filings without a row scanned):** 4 found. Duke 24-002930 (220-character window) and AT&T 26-098472 ("CAD$" is not in the currency pattern) are extractor misses. Verizon 25-064062 and 25-277994 were deliberately dropped by the reconciliation guard (`proceeds_total` check against Σ principal × proceeds %), which is the guard working. None shows a wrong value.
