# MA-DEC-BND.SHOW — show the deal total (`proceeds_total`) in the bond view and un-withhold it — Report

```text
PACKET:   MA-DEC-BND.SHOW · Control v1 98fc4d43…0dbd ✓ · Task v1 5df3a0ae…27dd ✓ · LANE_OPENER_v4 fc17f98b…b707 ✓
RUN:      r-20261208T183542Z-963f · interactive · Tue 2026-12-08 18:35Z · branch December-2026 · no .git lock
          start HEAD 6d8cc54a47fa… = origin · all 8 pins matched (re-checked before commit)
ROLE:     Engineering Lead, Entities PL domain rules
OUTCOME:  DONE — build only. Commit b21aaa0 pushed (origin/December-2026 = b21aaa014d9f…).
D1:       0 calls. Cloudflare: 0 calls (dry run is a local bundle). Deploys: 0. SEC: 0. Subagents: 0. docs/ and ?v= stamps unchanged.
```

## 1 What was built

1. **UI row** — `App/ma-entities.js` `_fiOfferingHtml`, `money` array, directly after "Proceeds to the issuer before expenses": `_fiFactRow(o, 'proceeds_total', 'Proceeds, whole deal', { where: true, fmt })` with the review §6 basis labels, verbatim.
   - **One deviation from the §6 code, needed to meet the Control's own rule "unknown basis → Not read yet".** With `where: true`, `_fiFactRow` returns `''` (no row) when `fmt` returns null, so the §6 code as written would drop an unknown-basis row instead of showing "Not read yet". I added a fallback: `|| (pt disclosed && not withheld ? "Proceeds, whole deal: Not read yet" : '')`. Withheld, missing or not-disclosed totals still show no row. Each of the 171 rows in `ptotal-apply.sql` has one of the known bases (USD/EUR/GBP/CAD × before / approx-before / approx-after), so the fallback never fires on today's data. It only stops a future unknown basis from disappearing silently.
2. **`ptotal-withheld.patch` applied** (`git apply --check` clean at 6d8cc54, then applied). `bonds-offering.mjs` loses the one line `proceeds_total: 'row'`. The assertions in bonds-fix3, bonds-bnd and bond-ui are flipped. `WITHHELD_FIELDS` is now `{ use_of_proceeds: 'row', selling_restrictions: 'value_text' }`.
3. **N1 wording** — `_fiDirDocsText` header now reads "37 SEC filings · 3 bonds shown · 1 draft replaced · …" (no colon). Rows are unchanged. The bnd-02 header assertion is updated to match.
4. **Tests** — new `App/Corporate Atlas/tests/bnd-show.test.mjs` (12 tests, real `ma-entities.js` in a vm, real `WITHHELD_FIELDS`):
   - The 4 basis strings each give the exact text with a source link: "$36.78bn (about; after the bank fee and expenses)", "€1.29bn (about; after the bank fee, before other expenses)", "$11.9bn (before expenses)", "£742.5m (about)".
   - Placement: directly after the "before expenses" row.
   - Unknown basis, or no basis → "Not read yet", with no number.
   - Withheld `'row'` → no row. No fact or not disclosed → no row.
   - `_esc` applied.
   - `use_of_proceeds` is still withheld (UI reads "Not read yet"), and the place list is still withheld (`value_text` null).
   - N1 header and row text.

## 2 Suites

| Check | Result |
|---|---|
| bonds `node --test tests/*.test.mjs` | 149/149 |
| bnd-show · bnd-02 · bond-ui · fi-009-worker · fi-010-frontend | 12/12 · 30/30 · 120/120 · 133/133 · 71/71 |
| Every other `App/Corporate Atlas/tests/*` and `App/Ops/tests/*` | pass |
| `ops-a` | 40/41: only `[REL.GO M-2] docs/ mirror … → ["ma-entities.js"]` (expected; the release's `generate-docs.mjs` clears it) |

## 3 Mutation check (new tests against `git archive 6d8cc54`)

| Code under test | bnd-show | bnd-02 | bond-ui | bonds-bnd + fix3 |
|---|---|---|---|---|
| all of 6d8cc54 | 3 pass / 9 fail | 29/30 | 119/120 | 20 pass / 4 fail |
| 6d8cc54 UI, new source | 4 / 8 | 29/30 | — | — |
| new UI, 6d8cc54 source | 11 / 1 (the WITHHELD test) | — | 119/120 | 20 / 4 |

Both the UI change and the un-withholding are detected.

## 4 Dry run — `meridian-entities-api`

`npx wrangler deploy --dry-run --outdir <scratch> -c wrangler-entities-api.toml` (wrangler 4.96.0, local only), run at b21aaa0's tree and at 6d8cc54.
- **Bindings unchanged:** `env.DB (meridian-etf) D1 Database` only, both times.
- **Bundle diff:** exactly one change, the removed `proceeds_total: "row", // no row written`. 83.24 KiB vs 83.28 KiB.

## 5 Release steps (for the release packet)

1. **Front end:** the `proceeds_total` row and N1 are in `App/ma-entities.js`. The usual path applies: bump `?v=` → `node generate-docs.mjs` → commit `docs/` → push. Until step 3, the row shows nothing, because the live Worker still withholds the field.
2. **Patch:** already applied in source (b21aaa0). There is nothing to apply at release.
3. **Redeploy `meridian-entities-api`** from `App/Corporate Atlas/wrangler-entities-api.toml`. It bundles `WITHHELD_FIELDS` from `bonds-offering.mjs`, so the patch does nothing live without this deploy. Record the old version id first for rollback.
4. **`ptotal-apply.sql`:** 171 rows in statements `[40,40,40,40,11]`. It fails closed: a statement whose 1.2.0 tranche-0 rows are missing inserts fewer than expected. Check the per-statement vector. It is inert until step 3, so it can run in either order with step 3. Estimate: 171 row-writes.
5. **Rollback order:**
   - `git apply -R "App/Corporate Atlas/bonds/apply/ptotal-withheld.patch"` (or revert b21aaa0's source line).
   - Redeploy `meridian-entities-api`, or `wrangler rollback <old id>`.
   - Run `ptotal-rollback.sql` (171 deletes).
   - The front-end row needs no rollback: it hides itself when the field is withheld.

## 6 Not verified / notes

- I did not look at it in a browser. A local preview would call the live Worker, which still withholds the field, and the Control prohibits Cloudflare calls. The real `ma-entities.js` was exercised in a vm (bnd-show, bond-ui, bnd-02).
- The §1 fallback (deviation) is the only change beyond review §6. The reviewer (MA-DEC-BND.SHOW.REVIEW) should confirm it.
- Accepted knowingly per review: a few printed totals stay "Not read yet" (Duke-type long sentences, AT&T "CAD$").

## Ledger

- **Commit b21aaa0** (17 files, explicit paths):
  - `App/ma-entities.js`, `bonds/bonds-offering.mjs`, `bonds/tests/bonds-bnd.test.mjs`, `bonds/tests/bonds-fix3.test.mjs`, `tests/bond-ui.test.mjs`, `tests/bnd-02.test.mjs`, `tests/bnd-show.test.mjs` (new);
  - this packet's Control and Task;
  - the 8 pinned Main Lane records, unedited.
- **Pushed;** `ls-remote` = b21aaa014d9f….
- **Not touched:** Status/board/Tower/transitions (pre-existing working-tree changes left as found), LANE_OPENER, `docs/`, `.env*`, `13F Seed/gleif-seed.js`.
- **This report is not committed.**
- **Scratch** (outside the repo, `/private/tmp/claude-501/s/690210342246/scratchpad/`): `mut/` (6d8cc54 archive), `dry-new/`, `dry-old/`.
