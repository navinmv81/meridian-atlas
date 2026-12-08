# MA-DEC-BND.SHOW — show the deal total (`proceeds_total`) in the bond view and un-withhold it — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-08
EXECUTED BY:  Engineering Lead under Entities PL domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-BND.SHOW.REVIEW (light)
APPROVED BY:  Founder — this packet's Start Approval is the decision to ship `proceeds_total` in the 17 Dec release (DML-1208-2)
PACKET:       MA-DEC-BND.SHOW · Control v1 · usage class light · write owner Engineering Lead
```

## Sources
`claude/packets/MA-DEC-BND.BUILD.REVIEW_Report.md` (sha prefix `3e98e39610190ab3`) §1 N1, §5, §6 (exact UI code, wording, tests, release order); `App/Corporate Atlas/bonds/apply/ptotal-withheld.patch`; DML-1208-2. Branch `December-2026`, HEAD `6d8cc54` = origin.

## What
1. **UI row** in `App/ma-entities.js` `_fiOfferingHtml` `money` array, directly after "Proceeds to the issuer before expenses", exactly as review §6 (labels per basis; unknown basis → "Not read yet"; `where: true`).
2. **Apply `ptotal-withheld.patch`** (`git apply`): removes `proceeds_total: 'row'` from `WITHHELD_FIELDS` and flips the withholding assertions in bonds-fix3, bonds-bnd and bond-ui. The other two fields stay withheld (asserted).
3. **N1 wording:** the `#/fi` directory header reads "N SEC filings · B bonds shown · <filing classes>" (bonds shown moved out of the colon list).
4. **Tests** per review §6 (4 basis strings, unknown basis, withheld → no row, no fact → no row, `_esc`), plus a test that `use_of_proceeds` and the place list are still withheld. Mutation check against `6d8cc54`.
5. **Report the release steps** (for the release packet): front end; patch already in source; **redeploy meridian-entities-api** (bundles `WITHHELD_FIELDS`); `ptotal-apply.sql` (171 rows, fails closed if 1.2.0 rows are missing); rollback order (revert patch → redeploy → `ptotal-rollback.sql`). Dry run of meridian-entities-api: bindings unchanged.

## Rules
One commit on `6d8cc54`: `App/ma-entities.js`, `App/Corporate Atlas/bonds/bonds-offering.mjs` and the test files touched by the patch, new/changed tests, this Control and Task, pinned Main Lane records; push; no deploy. Do not regenerate `docs/` or change stamps. **Prohibited:** D1, deploys, Cloudflare calls, running `ptotal-apply.sql`, other fields' withholding, other Workers, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `6d8cc54` or ≠ origin; pins differ; the patch does not apply cleanly; any unexpected suite failure (the known `ops-a` docs-mirror item on `ma-entities.js` is expected). Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
