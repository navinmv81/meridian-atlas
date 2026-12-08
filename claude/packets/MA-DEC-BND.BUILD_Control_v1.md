# MA-DEC-BND.BUILD — BND-02 coverage totals and `#/fi` counts; `proceeds_total` basis fix (still withheld) — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-07
EXECUTED BY:  Engineering Lead under Entities PL domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-BND.BUILD.REVIEW — independent review incl. the `proceeds_total` re-check (decides whether it is un-withheld in the release)
APPROVED BY:  Founder — DML-1206-12 (bonds are a release prerequisite); this packet's Start Approval is also the Founder's per-field sign-off in DML-1207-3 (use of proceeds and place list stay withheld; proceeds total fixed and re-checked)
PACKET:       MA-DEC-BND.BUILD · Control v1 · usage class heavy · write owner Engineering Lead
```

## Sources
`claude/packets/MA-DEC-BND.CHECK_Report.md` (sha prefix `c402ec2aa3367e53`) §3, §3.1, §5, §7 and `MA-DEC-BND.CHECK_Sheet.md`; `MA-NOV-BOND.FIX3_Report.md` §2 and the November F4 finding; spec v1/v2 (BOND.UI §5 note 2; v2 §6.3); `App/Corporate Atlas/src/entities-api.js` F3 (`handleFiCoverage`, `fiCached`, `fiDocCounts`); `App/ma-entities.js` `_navRenderFiDirectory` (≈ `:2659`); `App/Corporate Atlas/bonds/` (`bonds-offering.mjs`, `apply/offer-build.mjs`, `offer-dryrun.mjs`). DML-1207-3. Branch `December-2026`, HEAD `39b2c73` = origin.

## What
1. **BND-02 (entities-api).** Replace F3 statement 2 with the CHECK §5 GROUP BY (via `idx_bi_cik_status`); fold per CIK with the existing `fiDocCounts` class rules; F3 returns per-issuer and total counts (shown · drafts replaced · drafts open · could not read · not covered · unknown reason) while keeping every existing field (additive contract). Same `fiCached` path and gate key. Update the stale "≈ 2.4k reads uncached" comment with the measured figure.
2. **BND-02 (front end).** `ma-entities.js`: the `#/fi` directory header and rows show the counts in the existing `fi-dir-row` style, plain labels, no new module or import. Domain boundaries unchanged.
3. **`proceeds_total` fix (extractor).** In `bonds-offering.mjs`: (a) November F4 — classify "after deducting the underwriting discounts but before … expenses" as its own basis (not "after expenses"); (b) the NextEra form "expected to be approximately $X (after deducting …)". Bump the offering parser version. **Keep `proceeds_total` in `WITHHELD_FIELDS`.**
4. **Corpus diff and apply SQL (not run).** Re-run the offline dry run over the cache; diff `proceeds_total` against the current extraction (expect the 8 F4 rows and NextEra to change; list every changed row). Produce an apply SQL and a rollback SQL for the offering facts at the new version (the November `offer-apply`/`offer-rollback` pattern, `INSERT OR IGNORE`/guarded, batched) **and** the one-line `WITHHELD_FIELDS` change as a separate, ready-to-apply patch file — neither applied nor committed into the source. Estimate writes.
5. **Record BND-01/BND-04 outcomes** in the report: why `use_of_proceeds` and the place list stay withheld (CHECK §3 figures and error patterns), and BND-04's evidence (CHECK §4).

## Tests / checks
Unit tests for the F4 basis and the NextEra wording (fixtures from the cache); existing bonds tests (138) green; F3 contract test: old fields unchanged, new counts correct on a fixture; front-end test for the directory counts; withheld-field guard still refuses to build with `proceeds_total` present while it is in the list. Mutation check against `39b2c73`. EXPLAIN of the new F3-2 on the live schema (0 rows; not Sunday, not freeze windows) — or cite CHECK §5 and mark "EXPLAIN at release step 0". Dry run of meridian-entities-api: bindings unchanged. **No D1 writes; D1 reads ≤ 5,000 rows, estimated first.**

## Commit / prohibited / stop gates
One commit on `39b2c73`: sources, tests, fixtures, the SQL and patch files (under `App/Corporate Atlas/bonds/apply/`), this Control and Task, pinned Main Lane records; push; no deploy. Do **not** regenerate `docs/` or change stamps (the release packet does). **Prohibited:** D1 writes, deploys, other Workers, crons, secrets, `.env*`, removing `proceeds_total` from `WITHHELD_FIELDS` in source, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `39b2c73` or ≠ origin; pins differ; the F3 change needs a schema change or new index; the fix changes any field other than `proceeds_total` in the corpus diff; any unexpected suite failure. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
