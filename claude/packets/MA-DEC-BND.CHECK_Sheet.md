# MA-DEC-BND.CHECK — check sheet: the three withheld offering fields on a fresh 20-filing sample

```text
RUN:        r-20261207T220359Z-3910 · HEAD 39b2c73 · bonds-offering-1.2.0 · parser bonds-1.3.1 · checker: independent (did not build the extractor)
INPUT:      offer-dryrun.mjs over the local cache (322 debt filings), values taken BEFORE applyWithheld(); 0 SEC requests
SAMPLE:     20 filings · 13 issuers · 13 multi-tranche · none in November’s SAMPLE · rule in the report §1
```

Verdicts: **correct** · **wrong** · **missing but in source** (no value, though the filing prints one) · **correctly absent** (“Not stated in the filing” and it is not) · **no row; nothing to read** (no row, and the filing prints no such value; not counted, as in November). Passages are quoted from the cached SEC document (≤ 25 words; “…” marks a cut).

## 1. UnitedHealth Group — [0001193125-24-072775](https://www.sec.gov/Archives/edgar/data/731766/000119312524072775/d800247d424b5.htm)

A change of control / SMR · 424B5 · family A · 6 tranche(s) · USD · filed 2024-03-20 · sha256(accession) 48b49cd712ca…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | general corporate purposes; repay or refinance debt; working capital | use of proceeds — Use of Proceeds, p. S-6 · @17962 | “for general corporate purposes, which may include refinancing short-term borrowings, which were incurred for general corporate and working capital purposes” | Use of Proceeds, S-6 | **wrong** | “working capital” describes how the old borrowings were used, not this offering (November F3 pattern, still present) |
| Proceeds, whole deal | USD 5,935,719,000 (before expenses) | cover table — Cover page, p. cover · @3163 | “Proceeds to Us (before expenses) … Combined Total $ 5,969,919,000 $ 34,200,000 $ 5,935,719,000” | Cover table, cover page | **correct** |  |
| Where the notes may not be sold (place list) | EEA, UK, Switzerland, Hong Kong, Japan, Singapore, Taiwan | underwriting — European Economic Area, p. S-22 · @84503 | “Offering Restrictions Canada The notes may be sold only to purchasers purchasing, or deemed to be purchasing, as principal” | Underwriting, S-22–S-25 | **wrong** | Canada missing; the other 7 places are right |

## 2. Home Depot — [0001104659-24-072914](https://www.sec.gov/Archives/edgar/data/354950/000110465924072914/tm2416003-3_424b2.htm)

A change of control / SMR · 424B2 · family A · 9 tranche(s) · USD · filed 2024-06-18 · sha256(accession) 5f87bad4be40…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | general corporate purposes; repay or refinance debt; fund an acquisition (acquisition: SRS) | use of proceeds — Use of Proceeds, p. S-9 · @30714 | “to fund repayment of commercial paper, which … will be used, together with cash on hand, to finance the purchase price of the SRS Acquisition” | Use of Proceeds, S-9 | **correct** | acquisition name SRS correct |
| Proceeds, whole deal | USD 9,890,159,000 (before expenses) | cover table — Cover page, p. cover · @3892 | “Proceeds to Home Depot … Total $9,930,409,000 $40,250,000 $9,890,159,000” | Cover table, cover page | **correct** | basis “before expenses” agrees with Use of Proceeds (≈ $9.88 billion after expenses) |
| Where the notes may not be sold (place list) | UK, Switzerland, Hong Kong, Japan, Singapore | underwriting — Selling Restrictions, p. S-28 · @105876 | “Note to Prospective Investors in the European Economic Area … Note to Canadian Residents The notes may be sold only to purchasers” | Underwriting, S-27–S-29 | **wrong** | EEA and Canada missing (“Note to …” wording not read) |

## 3. Welltower — [0001193125-25-171785](https://www.sec.gov/Archives/edgar/data/766704/000119312525171785/d68181d424b5.htm)

A 424B5 syndicated, USD · 424B5 · family A · 2 tranche(s) · USD · filed 2025-08-01 · sha256(accession) 04a4516a0a62…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | general corporate purposes; repay or refinance debt | use of proceeds — Use of Proceeds, p. S-10 · @41132 | “for general corporate purposes, including repayment of debt and our pipeline of investment opportunities in healthcare and seniors housing properties” | Use of Proceeds, S-10 | **correct** | borderline: the property-investment purpose is not a category of its own; counted correct |
| Proceeds, whole deal | USD 988,400,000 (approximately, after expenses) | use of proceeds — Use of Proceeds, p. S-10 · @41215 | “approximately $988.4 million after deducting the underwriting discount and estimated offering expenses payable by us” | Use of Proceeds, S-10 | **correct** |  |
| Where the notes may not be sold (place list) | EEA, UK, Canada, Hong Kong, Singapore, Switzerland, Taiwan, UAE | underwriting — Notice to Prospective Investors in the European Economic Area, p. S-ii · @8956 | “Notice to Prospective Investors in Canada … in Taiwan … in the United Arab Emirates” | Notices to investors (front, S-ii–S-v) | **correct** | all 8 places present; note: the row's part says “underwriting” but the notices sit at the front of the supplement (S-ii) |

## 4. AbbVie — [0001104659-24-027205](https://www.sec.gov/Archives/edgar/data/1551152/000110465924027205/tm246405-2_424b5.htm)

A 424B5 syndicated, USD · 424B5 · family A · 7 tranche(s) · USD · filed 2024-02-26 · sha256(accession) 09498561c3dc…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | general corporate purposes; repay or refinance debt; fund an acquisition | use of proceeds — Use of Proceeds, p. S-17 · @66312 | “(i) to repay loans incurred under the New Term Facility … (ii) together with cash on hand, to fund the Cerevel merger consideration” | Use of Proceeds, S-17 | **correct** | categories right; the target name (Cerevel) is printed but `acq` is empty — not counted as an error |
| Proceeds, whole deal | USD 14,882,312,500 (before expenses) | cover table — Cover page, p. cover · @3583 | “Proceeds, before expenses, to us … Totals $ 14,963,187,500 $ 80,875,000 $ 14,882,312,500” | Cover table, cover page | **correct** |  |
| Where the notes may not be sold (place list) | Canada, Dubai (DIFC), EEA, Australia, UK, Hong Kong, Japan, Singapore, South Korea, Taiwan, UAE | underwriting — Selling Restrictions, p. S-43 · @172013 | “Switzerland This prospectus supplement and the accompanying prospectus are not intended to constitute an offer or solicitation” | Underwriting, Selling Restrictions, S-43–S-47 | **wrong** | Switzerland missing (November F5, same filer, still present) |

## 5. Duke Energy Corp — [0001104659-25-088631](https://www.sec.gov/Archives/edgar/data/1326160/000110465925088631/tm2524574-3_424b5.htm)

A 424B5 syndicated, USD · 424B5 · family A · 2 tranche(s) · USD · filed 2025-09-09 · sha256(accession) 28982778c7ad…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | general corporate purposes; repay or refinance debt; working capital | use of proceeds — Use of Proceeds, p. S-11 · @34708 | “(iii) to repay a portion of our outstanding commercial paper and (iv) for general corporate purposes” | Use of Proceeds, S-11 | **wrong** | “working capital” comes from the next sentence about why Duke issues commercial paper (November F3 pattern) |
| Proceeds, whole deal | USD 1,700,000,000 (approximately, after expenses) | use of proceeds — Use of Proceeds, p. S-11 · @34940 | “after deducting the respective underwriting discounts and related offering expenses and giving effect to the underwriters’ payment to us, will be approximately $1.7 billion” | Use of Proceeds, S-11 | **correct** |  |
| Where the notes may not be sold (place list) | EEA, UK, Canada, Singapore, Japan, South Korea, Taiwan, Switzerland, UAE | underwriting — Notice to Prospective Investors in the European Economic Area, p. S-2 · @6918 | “Notice to Prospective Investors in the Republic of Korea … in the United Arab Emirates” | Notices to investors (front, S-2–S-5) | **correct** | all 9 places present |

## 6. Capital One Financial — [0001193125-25-199487](https://www.sec.gov/Archives/edgar/data/927628/000119312525199487/d126473d424b5.htm)

A 424B5 syndicated, USD · 424B5 · family A · 2 tranche(s) · USD · filed 2025-09-10 · sha256(accession) 475b9b25d160…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | general corporate purposes; repay or refinance debt; working capital; capital spending; share buybacks | use of proceeds — Use of Proceeds, p. S-17 · @60692 | “General corporate purposes may include repayment of debt, redemptions and repurchases of shares … acquisitions, additions to working capital, capital expenditures” | Use of Proceeds, S-17 | **wrong** | takes 4 of the listed purposes but leaves out “acquisitions” (November F3 omission pattern) |
| Proceeds, whole deal | USD 2,734,000,000 (approximately, after expenses) | use of proceeds — Use of Proceeds, p. S-17 · @60865 | “after deducting the underwriting discounts and offering expenses payable by us, will be approximately $2.734 billion” | Use of Proceeds, S-17 | **correct** |  |
| Where the notes may not be sold (place list) | Canada, EEA, Japan, South Korea, Singapore, Switzerland, Taiwan, UK | underwriting — Selling Restrictions, p. S-37 · @133738 | “Hong Kong The notes may not be offered or sold in Hong Kong, by means of any document” | Underwriting, Selling Restrictions, S-37–S-40 | **wrong** | Hong Kong missing (heading follows a page break “S-37 Table of Contents”) |

## 7. Verizon Communications — [0001193125-25-170770](https://www.sec.gov/Archives/edgar/data/732712/000119312525170770/d151301d424b2.htm)

A 424B2 syndicated, multi-tranche (EUR slot) · 424B2 · family A · 2 tranche(s) · EUR · filed 2025-08-01 · sha256(accession) 17f9b944984c…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | general corporate purposes; repay or refinance debt | use of proceeds — Use of Proceeds, p. S-5 · @32788 | “for the payment of the redemption price for our 3.25% Notes due 2026 and general corporate purposes” | Use of Proceeds, S-5 | **correct** |  |
| Proceeds, whole deal | EUR 1,981,726,000 (approximately, after expenses) | use of proceeds — Use of Proceeds, p. S-5 · @32977 | “after deducting the underwriting discounts and our estimated offering expenses, will be approximately €1,981,726,000” | Use of Proceeds, S-5 | **correct** |  |
| Where the notes may not be sold (place list) | EEA, UK, Singapore, Canada, Switzerland, Japan, China, Taiwan, South Korea, Hong Kong | underwriting — Notice to Prospective Investors in the European Economic Area, p. S-ii · @9474 | “Selling Restrictions Canada … People's Republic of China The notes may not be offered, sold or delivered” | Notices (front) + Underwriting, Selling Restrictions | **correct** | all 10 places present |

## 8. PepsiCo — [0001104659-24-022370](https://www.sec.gov/Archives/edgar/data/77476/000110465924022370/tm244508-4_424b2.htm)

A 424B2 syndicated, multi-tranche (guaranteed subsidiary slot) · 424B2 · family A · 4 tranche(s) · USD · filed 2024-02-13 · sha256(accession) a905ed406d04…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | general corporate purposes; repay or refinance debt | use of proceeds — Use of Proceeds, p. S-8 · @30884 | “The net proceeds from this offering are intended for our general corporate purposes, including the repayment of commercial paper.” | Use of Proceeds, S-8 | **correct** |  |
| Proceeds, whole deal | USD 1,739,000,000 (approximately, after expenses) | use of proceeds — Use of Proceeds, p. S-8 · @30985 | “approximately $1,739 million, after deducting underwriting discounts and estimated offering expenses” | Use of Proceeds, S-8 | **correct** |  |
| Where the notes may not be sold (place list) | EEA, UK, Canada, Hong Kong, Japan, Singapore, South Korea, Taiwan, UAE | underwriting — European Economic Area, p. S-26 · @100632 | “Switzerland This prospectus supplement and the accompanying prospectus are not intended to constitute an offer or solicitation” | Underwriting, S-26–S-30 | **wrong** | Switzerland missing |

## 9. Toyota Motor Credit Corp — [0000950103-24-011879](https://www.sec.gov/Archives/edgar/data/834071/000095010324011879/dp216359_424b2-mtn1311.htm)

A 424B2 syndicated, multi-tranche · 424B2 · family A · 3 tranche(s) · USD · filed 2024-08-08 · sha256(accession) 08f5dc7ad6af…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | use of proceeds | “Use of Proceeds S-47 (contents list of the accompanying prospectus supplement only)” | whole pricing supplement | **correctly absent** | the document itself states no purpose; “Not stated in the filing” is right |
| Proceeds, whole deal | no row (“Not read yet”) | — | “Proceeds, Before Expenses, to the Company 99.850 % $ 748,875,000 99.788 % $ 748,410,000 99.447 % $ 994,470,000” | Cover table | **no row; nothing to read (not counted)** | per-series only, no deal total printed; no row is right (not counted) |
| Where the notes may not be sold (place list) | Japan | underwriting — Selling Restrictions, p. PS-7 · @26395 | “Selling Restrictions Japan Each of the Underwriters has severally agreed that it will not offer or sell any of the Notes” | Underwriting, Selling Restrictions, PS-7 | **correct** |  |

## 10. NextEra Energy — [0001193125-26-273933](https://www.sec.gov/Archives/edgar/data/753308/000119312526273933/d138800d424b2.htm)

A 424B2 syndicated, multi-tranche · 424B2 · family A · 3 tranche(s) · USD · filed 2026-06-17 · sha256(accession) 0c0267ffaa50…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | general corporate purposes; repay or refinance debt | use of proceeds — Use of Proceeds, p. S-13 · @58410 | “to fund investments in energy and power projects and for other general corporate purposes, including the repayment of … commercial paper” | Use of Proceeds, S-13 | **wrong** | judgement: project investment (capital spending) left out; lenient count would make it correct |
| Proceeds, whole deal | USD 3,712,000,000 (approximately, after expenses) | use of proceeds — Use of Proceeds, p. S-13 · @58733 | “which are expected to be approximately $3.712 billion (after deducting underwriting discounts and other estimated offering expenses)” | Use of Proceeds, S-13 | **missing but in source** | no row (“Not read yet”) although the total is printed |
| Where the notes may not be sold (place list) | EEA, Japan, Switzerland, Taiwan, UAE | underwriting — Selling Restrictions, p. S-38 · @159344 | “United Kingdom Each underwriter has represented and agreed … Canada The Junior Subordinated Debentures may be sold only … Singapore This prospectus supplement” | Underwriting, S-38–S-41 | **wrong** | UK, Canada and Singapore missing (headings after “Table of Contents” page breaks) |

## 11. Toyota Motor Credit Corp — [0000950103-26-006131](https://www.sec.gov/Archives/edgar/data/834071/000095010326006131/dp245611_424b2-mtn1372.htm)

B Toyota · 424B2 · family B · 1 tranche(s) · USD · filed 2026-04-24 · sha256(accession) 03a207f8d349…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | use of proceeds | “The net proceeds from the sale of the Notes will be used as described under "Use of Proceeds" in the accompanying Prospectus Supplement.” | Use of Proceeds, PS-3 | **correctly absent** | cross-reference only |
| Proceeds, whole deal | no row (“Not read yet”) | — | “Net Proceeds to Issuer: 99.955% of Principal Amount” | Pricing terms | **no row; nothing to read (not counted)** | a percentage, no amount; no row is right |
| Where the notes may not be sold (place list) | “Not stated in the filing” | pricing terms | “(no selling-restriction text)” | whole document (9.6k chars) | **correctly absent** |  |

## 12. Toyota Motor Credit Corp — [0000950103-25-014688](https://www.sec.gov/Archives/edgar/data/834071/000095010325014688/dp237337_424b2-mtn1349.htm)

B Toyota · 424B2 · family B · 1 tranche(s) · USD · filed 2025-11-13 · sha256(accession) 055d1bf01767…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | pricing terms | “The net proceeds from the sale of the Notes will be used as described under "Use of Proceeds" in the accompanying Prospectus Supplement.” | Use of Proceeds and Hedging | **correctly absent** | cross-reference only |
| Proceeds, whole deal | no row (“Not read yet”) | — | “Net Proceeds to Issuer: 99.50% of Principal Amount” | Pricing terms | **no row; nothing to read (not counted)** | a percentage, no amount; no row is right |
| Where the notes may not be sold (place list) | “Not stated in the filing” | pricing terms | “(no selling-restriction text)” | whole document (7.9k chars) | **correctly absent** |  |

## 13. Caterpillar Financial Services — [0001104659-26-058801](https://www.sec.gov/Archives/edgar/data/764764/000110465926058801/tm2614213d2_424b3.htm)

B Caterpillar · 424B3 · family B · 1 tranche(s) · USD · filed 2026-05-12 · sha256(accession) 02d098a61280…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | pricing terms | “(no use-of-proceeds text)” | whole pricing supplement | **correctly absent** |  |
| Proceeds, whole deal | USD 995,130,000 (before expenses) | pricing terms — Net Proceeds to Issuer · @1449 | “Dealers' Commission: 0.350% (35.0 basis points) All-in-price: 99.513% Net Proceeds to Issuer: $995,130,000” | Pricing terms | **correct** | = $1,000,000,000 × 99.513%; basis label “before expenses” is the extractor's reading of “Net Proceeds to Issuer” (after commission, no other expenses stated) |
| Where the notes may not be sold (place list) | “Not stated in the filing” | pricing terms | “(no selling-restriction text)” | whole document | **correctly absent** |  |

## 14. Caterpillar Financial Services — [0001104659-24-088588](https://www.sec.gov/Archives/edgar/data/764764/000110465924088588/tm2421463d3_424b3.htm)

B Caterpillar · 424B3 · family B · 1 tranche(s) · USD · filed 2024-08-13 · sha256(accession) 050510fd82d7…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | pricing terms | “(no use-of-proceeds text)” | whole pricing supplement | **correctly absent** |  |
| Proceeds, whole deal | USD 596,274,000 (before expenses) | pricing terms — Net Proceeds to Issuer · @1457 | “All-in-price: 99.379% Net Proceeds to Issuer: $596,274,000” | Pricing terms | **correct** | = $600,000,000 × 99.379%; same basis note as above |
| Where the notes may not be sold (place list) | “Not stated in the filing” | pricing terms | “(no selling-restriction text)” | whole document | **correctly absent** |  |

## 15. John Deere Capital Corp — [0001104659-26-024748](https://www.sec.gov/Archives/edgar/data/27673/000110465926024748/tm268163d5_424b2.htm)

B Deere · 424B2 · family B · 1 tranche(s) · USD · filed 2026-03-06 · sha256(accession) 031e8f038e62…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | pricing terms | “(no use-of-proceeds text)” | whole pricing supplement (1.8k chars) | **correctly absent** |  |
| Proceeds, whole deal | no row (“Not read yet”) | — | “The above Agents have severally agreed to purchase … at a price of 99.716%” | Plan of Distribution | **no row; nothing to read (not counted)** | a percentage, no amount; no row is right |
| Where the notes may not be sold (place list) | “Not stated in the filing” | pricing terms | “(no selling-restriction text)” | whole document | **correctly absent** |  |

## 16. John Deere Capital Corp — [0001104659-26-106397](https://www.sec.gov/Archives/edgar/data/27673/000110465926106397/tm2625053d7_424b2.htm)

B Deere · 424B2 · family B · 1 tranche(s) · USD · filed 2026-09-09 · sha256(accession) 107b01315401…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | pricing terms | “(no use-of-proceeds text)” | whole pricing supplement (1.9k chars) | **correctly absent** |  |
| Proceeds, whole deal | no row (“Not read yet”) | — | “Agents have severally agreed to purchase … at a price of 99.817%” | Plan of Distribution | **no row; nothing to read (not counted)** | a percentage, no amount; no row is right |
| Where the notes may not be sold (place list) | “Not stated in the filing” | pricing terms | “(no selling-restriction text)” | whole document | **correctly absent** |  |

## 17. Verizon Communications — [0001193125-24-131776](https://www.sec.gov/Archives/edgar/data/732712/000119312524131776/d788865d424b2.htm)

C Verizon · 424B2 · family C · 2 tranche(s) · USD · filed 2024-05-06 · sha256(accession) 26d38b3ba239…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | retail table | “(no use-of-proceeds text)” | retail table (2.8k chars) | **correctly absent** |  |
| Proceeds, whole deal | no row (“Not read yet”) | — | “Net Proceeds … $1,294,612.50 (first of 2 CUSIPs)” | Retail table | **no row; nothing to read (not counted)** | per CUSIP only, no total printed; no row is right |
| Where the notes may not be sold (place list) | “Not stated in the filing” | retail table | “(no selling-restriction text)” | whole document | **correctly absent** |  |

## 18. Verizon Communications — [0001193125-24-162388](https://www.sec.gov/Archives/edgar/data/732712/000119312524162388/d809223d424b2.htm)

C Verizon · 424B2 · family C · 2 tranche(s) · USD · filed 2024-06-17 · sha256(accession) 337297ba7dec…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | retail table | “(no use-of-proceeds text)” | retail table (3.6k chars) | **correctly absent** |  |
| Proceeds, whole deal | no row (“Not read yet”) | — | “92346MNM9 $1,322,000.00 100.00% 1.250% $1,305,475.00 … 92346MNN7 $1,038,000.00 100.00% 1.800% $1,019,316.00” | Retail table | **no row; nothing to read (not counted)** | per CUSIP only, no total printed; no row is right |
| Where the notes may not be sold (place list) | “Not stated in the filing” | retail table | “(no selling-restriction text)” | whole document | **correctly absent** |  |

## 19. General Motors Financial Co. — [0000804269-25-000023](https://www.sec.gov/Archives/edgar/data/804269/000080426925000023/finalpricingsupplement-031.htm)

C GM · 424B2 · family C · 1 tranche(s) · USD · filed 2025-03-17 · sha256(accession) 205fc0b771cc…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | retail table | “(no use-of-proceeds text)” | retail table (4.9k chars) | **correctly absent** |  |
| Proceeds, whole deal | USD 2,783,842.25 (before expenses) | retail table — Net Proceeds · @500 | “37046AFQ3 100% 0.825% $2,783,842.25 $2,807,000.00 Fixed 4.800%” | Retail table | **correct** | one CUSIP: Net Proceeds column; = $2,807,000 × 99.175% |
| Where the notes may not be sold (place list) | “Not stated in the filing” | retail table | “(no selling-restriction text)” | whole document | **correctly absent** |  |

## 20. General Motors Financial Co. — [0000804269-25-000015](https://www.sec.gov/Archives/edgar/data/804269/000080426925000015/finalpricingsupplement-022.htm)

C GM · 424B2 · family C · 2 tranche(s) · USD · filed 2025-02-24 · sha256(accession) 9c8322ddb2c9…

| Field | Extracted value (before withholding) | Where read | Source passage | Section | Verdict | Note |
|---|---|---|---|---|---|---|
| What the money is for | “Not stated in the filing” | retail table | “(no use-of-proceeds text)” | retail table (5.6k chars) | **correctly absent** |  |
| Proceeds, whole deal | no row (“Not read yet”) | — | “37046AFL4 100% 0.950% $2,747,647.00 … 37046AFM2 100% 1.550% $2,032,992.50” | Retail table | **no row; nothing to read (not counted)** | per CUSIP only, no total printed; no row is right |
| Where the notes may not be sold (place list) | “Not stated in the filing” | retail table | “(no selling-restriction text)” | whole document | **correctly absent** |  |

## Tally

| Field | correct | correctly absent | wrong | missing but in source | not counted |
|---|---|---|---|---|---|
| What the money is for | 5 | 11 | 4 | 0 | 0 |
| Proceeds, whole deal | 11 | 0 | 0 | 1 | 8 |
| Where the notes may not be sold (place list) | 4 | 10 | 6 | 0 | 0 |
