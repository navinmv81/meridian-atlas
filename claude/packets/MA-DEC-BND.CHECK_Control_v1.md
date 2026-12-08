# MA-DEC-BND.CHECK — BND-01 accuracy gate on a fresh sample, BND-04 evidence, BND-02 query design — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-07
EXECUTED BY:  Independent checker under Entities PL domain rules (did not build the November bond extractor) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  Main Lane verification; Founder signs the per-field verdicts (show / keep withheld)
APPROVED BY:  Founder — DML-1206-12 (bonds are a release prerequisite), DML-1206-13 (BND-04 yes); Start Approval in MA-DEC-BND.CHECK_Status.json
PACKET:       MA-DEC-BND.CHECK · Control v1 · usage class medium · write owner checker (report + check sheet only)
```

## Sources
`claude/meridian_atlas_december_run_spec.md` §5 E (BND-01–04) and §9; `claude/specs/MA-NOV-BOND_Spec_v2.md` §6.2 (sample strata), §6.3 and decision 8 (95% gate); `claude/packets/MA-NOV-BOND.FIX3_Report.md` §2 (withheld fields), `MA-NOV-BOND.FIX1_Report.md` (F7), `MA-NOV-BOND.OFFER2_Report.md`; `App/Corporate Atlas/bonds/` (`bonds-offering.mjs` `WITHHELD_FIELDS`/`applyWithheld`, `bonds-parse.mjs`, `apply/offer-checksheet.mjs` and its November `SAMPLE`, `state/cache/`); DML-1207-2. HEAD `39b2c73` = origin.

## Window
Mon–Thu or Sat, outside 04:00–05:00Z and the freeze windows (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z). Not Sunday.

## What
1. **Fresh sample (BND-01).** 20 `final` debt filings, stratified as spec v2 §6.2, **none of them in November's `SAMPLE`**, chosen by a stated deterministic rule (e.g. sha256 of the accession, lowest first within each stratum). Prefer the local cache; fetch from SEC only for filings missing from it (≤ 10 requests/s, the project User-Agent), and list any fetch.
2. **Extract** the three withheld fields with the current extractor **without** `applyWithheld()` (in a scratch copy or by calling the pure functions; no code change in the repo).
3. **Check each value against the filing text yourself:** correct / wrong / missing-but-present-in-source / correctly-absent, with the source passage (≤ 25 words quoted) and section. Per field: % correct on the 20 (denominator rules as November's §6.3). A field passes only at **≥ 95%** (≥ 19/20) **and** with no error of the kinds the November spec says block release.
4. **BND-04 evidence.** Show the parser's remarketing rule at HEAD (file:line), its tests, and every filing in the current data the rule moved (expect the NextEra filings). Run it over the cached finals and list any remarketing it **misses** or **wrongly catches** (the 3 Meta "deep in the body" cases must stay out). Verdict: done / gap.
5. **BND-02 design (no build).** The queries behind issuer coverage totals and `#/fi` directory counts: tables, index used (EXPLAIN on the live schema, 0 rows), estimated rows per call, where it belongs (entities-api route or precomputed), cache. State the budget per page view.
6. **Check sheet** `claude/packets/MA-DEC-BND.CHECK_Sheet.md`: one row per (filing, field) with the link, extracted value, source passage, verdict — so the Founder can spot-check.

## Budget
D1 reads only: estimate before each; ≤ 20,000 rows total; stop at > 2× estimate **and** > 1,000 rows. EXPLAINs: 0 rows. **No D1 writes.**

## Rules
Writes only the report and the check sheet; no commit (Main Lane commits them with the next build). **Prohibited:** D1 writes, deploys, code or test edits in the repo, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/Main Lane records, `13F Seed/gleif-seed.js`, subagents. **Stop gates:** lock; HEAD ≠ `39b2c73`; outside the window; a read over the stop rule; fewer than 20 eligible fresh filings in a stratum (report and use the closest stratum, do not stop). Report `claude/packets/MA-DEC-BND.CHECK_Report.md` with the per-field table and a recommendation per field (show / keep withheld + why). Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
