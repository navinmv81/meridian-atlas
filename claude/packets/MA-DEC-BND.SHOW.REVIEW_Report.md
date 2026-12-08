# MA-DEC-BND.SHOW.REVIEW — independent light review of `b21aaa0` (proceeds total shown, un-withheld) — Report

```text
PACKET:   MA-DEC-BND.SHOW.REVIEW · Control v1 496754b6…7991 ✓ · Task v1 a29b01d7…145d ✓ · LANE_OPENER_v4 fc17f98b…b707 ✓
RUN:      r-20261208T201757Z-25cc · interactive · Tue 2026-12-08 20:17Z
ROLE:     Independent reviewer, Entities PL view (did not build BND.SHOW)
VERDICT:  PASS_WITH_NOTES
D1: 0 · Cloudflare: 0 · Deploys: 0 · Subagents: 0 · Repo edits: this report only (scratch mutants outside the repo)
```

## Step 1 — preconditions

- No `.git/*.lock`. Branch `December-2026`. HEAD = `origin/December-2026` = `b21aaa014d9f…` (after `git fetch`).
- `MA-DEC-BND.SHOW_Report.md` sha256 `e0139ef939e9014c…` = the Control's prefix ✓.
- Diff `6d8cc54..b21aaa0`: 7 source and test files (`ma-entities.js`, `bonds-offering.mjs`, `bonds-bnd`, `bonds-fix3`, `bond-ui`, `bnd-02`, new `bnd-show`), plus packet records.

## Q1 — UI row matches review §6; the deviation — PASS

- **Position.** The row is in the `money` array of `_fiOfferingHtml`, directly after the "Proceeds to the issuer before expenses" ternary (`App/ma-entities.js:2405–2419`). The bnd-show placement test asserts that no row sits between the two.
- **Label, `where: true`, `fmt`.** These match §6 character for character: "Proceeds, whole deal", and the four basis keys and wordings are verbatim.
- **Source link.** It comes from `_fiFactRow` → `_fiSrcHtml(f.source, …)` (`:2337`), and the four basis tests assert an `href`.
- **The deviation is correct and minimal.** `_fiFactRow` with `where: true` returns `''` when `fmt` returns null (`:2336`). So the §6 code alone would drop an unknown-basis row, which contradicts §6's own comment ("unknown basis → Not read yet"). The added fallback is a single `||` clause. It shows "Not read yet" only when all three hold: `pt` exists, `pt.state === 'disclosed'`, and `o.withheld.proceeds_total !== 'row'`. A withheld, missing or not-disclosed total therefore still shows no row. `o.withheld` is always an object (`_fiOfferingModel` defaults to `{}`, `:2366`), so the direct property access is safe.
- **Data check.** `ptotal-rows.tsv` has 171 rows. Each one has a known basis: 81 before expenses, 82 approximately after, 8 approximately before. None has a null `value_num`. The fallback and the `_fiShortMoney(null)` path never fire on today's data.

## Q2 — only `proceeds_total` left `WITHHELD_FIELDS`; the rest stays withheld everywhere — PASS

- **Source.** `bonds-offering.mjs` lost exactly one line, and `WITHHELD_FIELDS` is now `{ use_of_proceeds: 'row', selling_restrictions: 'value_text' }`.
- **One list, four enforcement points.** Every enforcement point imports that single list, so no second copy can drift:
  - **Extractor build:** `offer-build.mjs:30` (`applyWithheld`), plus its fail-closed guards at `:32–33`. `offer-checksheet.mjs:79` does the same.
  - **`applyWithheld`:** `bonds-offering.mjs:54–56`.
  - **Worker F2:** `entities-api.js:1246` imports the list, `:1336–1340` skips `'row'` fields and nulls `value_text`, and `:1356` serves `withheld: {...WITHHELD_FIELDS}`.
  - **UI:** `_fiFactRow` `:2330–2331` reads `o.withheld`.
- **Tests that assert it.**
  - `bnd-show`: a deepEqual of the list, and `applyWithheld` dropping `use_of_proceeds` and nulling the place list while keeping `proceeds_total`. The UI still reads "Not read yet" for "What the money is for", and "EEA" never appears.
  - `bond-ui [F2]`: the Worker never serves `use_of_proceeds`, does serve `proceeds_total`, and serves `selling_restrictions` with `value_text === null`.
  - `bonds-fix3`: the keys are exactly `selling_restrictions` and `use_of_proceeds`.
- **The patch reverses cleanly.** `git apply -R --check ptotal-withheld.patch` at HEAD → OK.

## Q3 — `#/fi` header wording (N1) — PASS

The header now reads "37 SEC filings · 3 bonds shown · 1 draft replaced · …". The change is one line (`': '` → `' · '`) in `_fiDirDocsText` (`:2703`).
- Without the colon, "bonds shown" (a tranche count) no longer reads as a breakdown of the filing count. The code comment states why.
- Rows are unchanged: they already used `' · '`, and the expression now just uses it in both modes.
- bnd-02 asserts the new header, and the row assertions are unchanged and still pass.

## Q4 — tests real (mutation); suites green — PASS

**Suites:**

| Suite | Result |
|---|---|
| bonds `node --test tests/*.test.mjs` | 149/149 |
| bnd-show | 12/12 |
| bnd-02 | 30/30 |
| bond-ui | 120/120 |
| fi-009-worker | 133/133 |
| fi-010-frontend | 71/71 |
| `ops-a` | 40/41 — only `[REL.GO M-2] docs/ mirror → ["ma-entities.js"]`, the known item (cleared by the release's `generate-docs.mjs`) |

**My own mutants**, run with `MA_ENTITIES_SRC`, scratch only:

| Mutant | bnd-show |
|---|---|
| 6d8cc54 `ma-entities.js` | 4 pass / 8 fail (matches the builder's figure) |
| current file with the deviation's fallback removed | 11/1: the "unknown basis → Not read yet" test fails |
| current file with the fallback's withheld guard removed | 11/1: the "withheld row → no row" test fails |

Both the §6 row and the deviation are pinned by tests.

## Q5 — release and rollback steps — PASS

1. **The order is correct.** Front end (stamp → `generate-docs.mjs` → push) → redeploy `meridian-entities-api` → `ptotal-apply.sql`.
   - **The redeploy is required.** The Worker bundles `WITHHELD_FIELDS` by a static import (`entities-api.js:1246`). Until it is redeployed, the live Worker keeps withholding the field, and the new UI row hides itself (`where: true`, withheld `'row'`).
   - **The SQL is inert until then,** because the Worker skips `'row'` fields before serving. It can therefore run either before or after the redeploy.
2. **Rollback is correct and in a safe order.**
   - Revert the source line.
   - Redeploy, or `wrangler rollback <recorded old id>`.
   - Run `ptotal-rollback.sql`.
   - The front end needs no rollback.

## Notes (none blocking)

- **N-1: `CAD` has no symbol in `_FI_CCY`** (`:2035`). The 4 CAD rows render as "CAD 1.2bn (before expenses)". That is readable and consistent with `_fiShortMoney` elsewhere, but it is untested. Optional: add `CAD: 'C$'` in a later UI packet.
- **N-2: rollback leaves one test red.** `git apply -R ptotal-withheld.patch` reverts the source and the three test files the patch covers. It does not revert `bnd-show.test.mjs`, whose `WITHHELD_FIELDS` deepEqual would then fail. A live rollback is unaffected. The release packet should either note this as expected or revert `b21aaa0`'s test file too.
- **N-3: the fallback "Not read yet" row has no source link.** This is consistent with every other "Not read yet" row from `_fiFactRow`, and it is acceptable.
- **N-4: the build report says "I did not look at it in a browser",** and so did this review (the Control rules out Cloudflare calls). The real `ma-entities.js` was exercised in a vm. A visual check belongs in the release's post-deploy verification.

## Ledger

- **Files read:** the BND.SHOW report, the diff `6d8cc54..b21aaa0`, BND.BUILD.REVIEW §6, DML-1208-3, `entities-api.js` F2, `offer-build.mjs`, `ptotal-*`.
- **Written:** this report only. It is not committed.
- **Scratch** (outside the repo): `/private/tmp/claude-501/s/322123270270/scratchpad/` (`old.js`, `nofallback.js`, `noguard.js`).
