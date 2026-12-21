STOPPED AT GATE: runbook v5.1 D-12/§6.2 is wrong — the exposure-off and all-off patches cannot be green on the full proxy suite when they touch only index.js:31–35 and SHIPPED_ON. A fourth kill-switch test (`:149–158`, "with the country switch turned on, a country request reads D1") hard-codes Exposure on. E-1 names only three tests, so fixing it would be an in-session deviation (Control Rules). Nothing committed, nothing pushed, App/ restored to 79bf174.

# MA-DEC-RELEASE.BUILD — Report (Builder lane, run r-20261221T101031Z-a980)

```text
CONTROL:  MA-DEC-RELEASE.BUILD_Control_v1.md  sha256 a664fd7c39a7134eabe1050b95822896e279e7ecb557505c128083b4e7de78a3 (verified)
TASK:     MA-DEC-RELEASE.BUILD_Task_v1.md     sha256 8a221b9dca0043e8da7924cdea4929ef91982d6cd9bd418701817bfc3bfffe88 (verified)
OPENER:   LANE_OPENER_v4.md sha256 fc17f98b…6b707 (verified)
BASE:     79bf174c7ede24c01dcd47b3cb9aa2f69f786f24 = origin/December-2026 (ls-remote); 02ab548 is an ancestor
D1 / deploy / wrangler / route calls: none. No HTTP except `git ls-remote`.
```

## 1. Preconditions (Task step 1) — all pass
- No `.git/*.lock`; branch `December-2026`; HEAD = origin = `79bf174`; `git merge-base --is-ancestor 02ab548 HEAD` ok.
- Pinned records match: RUNBOOK5.FIX.REVIEW Control `2a8be9d7…4d`, Task `2ec5c719…093`, Report `d8ddae6f…ba7`.
- Runbook `MA-DEC-GOLIVE_Runbook.md` sha256 `6dacb30986d11e3c…` (matches the Control's prefix).
- `dispatch.mjs check`: eligible = [MA-DEC-RELEASE.BUILD], running = []. `begin` printed the BEGIN line.

## 2. What was done before the gate (in the working tree, then restored)
- **P1** `App/index.html`: 9 × `?v=rel-20261217` → `rel-20261224`. **P2** `console-page.js:25` → `rel-20261224`. **P3** `patch-rel.test.mjs:34` → `rel-20261224`.
- **P5** `src/index.js:35` `EXPOSURE_COUNTRY_ENABLED = false` → `true` (only that token; the comment was left as is).
- **E-1** `kill-switch.test.mjs`: `SHIPPED_ON` gains `'EXPOSURE_COUNTRY_ENABLED'`. The three tests (`:84–96`, `:127–141`, `:143–147`) were rewritten to derive from `SHIPPED_ON` and `REQUIRES`:
  - `ANSWERS` = the listed switches whose requirements are also listed. Each one's route answers 200 and reads D1.
  - `REFUSED` = every other switch. Each one's routes are 503 with zero touches (`assertOff`).
  - `flipped` = the shipped-on names leaving, plus any non-shipped name turned on.
  - The full diff is in §6.
- **Kill-switch suite on the release source:** 8/8 pass.
- **Full ETF line** (`node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs`) on the release source: **274 pass, 0 fail**.
- P4 (`generate-docs.mjs`), the rest of §1.3, R2, R4, R5/R13, the bundles and the commit/push were **not run**. The gate was hit first.

## 3. E-1 negative checks (scratch copies, outside the repo: `~/MeridianAtlas-work/ma-dec-release-build/neg1`, `neg2`)
| Wrong source | `shipped as is` (rewritten) | `EXP.SWITCHON shipped` (rewritten) | `Exposure off refuses…` (rewritten) | Suite |
|---|---|---|---|---|
| neg1: `:35` true, `SHIPPED_ON` **not** updated | ✖ | ✖ | ✖ | 3 pass / 5 fail |
| neg2: `:34` false, `:35` true, release `SHIPPED_ON` | ✖ | ✖ | ✖ | 2 pass / 6 fail |

Every rewritten test fails on both wrong sources. No assertion was weakened: the old checks (status, `search_type`, `unavailable`, D1 calls, zero touches, `flipped`) are all still made. They now run on the derived set, and the country-on branch adds new checks for the country answer.

## 4. The defect (why the run stopped)
Six switch-off variants were built in scratch from `git archive 79bf174` + the §2 diff. Each set the named constants to `false` and removed the same names from `SHIPPED_ON`; **nothing else changed** (runbook D-12 / §6.2 form). Full ETF line results:

| Variant | pass / fail | Failing test |
|---|---|---|
| changes-off (`:31`) | 274 / 0 | — |
| overlap-off (`:32`) | 274 / 0 | — |
| compare-off (`:33`) | 274 / 0 | — |
| **exposure-off** (`:34` + `:35`) | **273 / 1** | `EXP.SWITCHON: with the country switch turned on, a country request reads D1 and answers` |
| country-off (`:35`) | 274 / 0 | — |
| **all-off** (`:31–35`) | **273 / 1** | same |

**Cause:**
- The test at `kill-switch.test.mjs:149–158` calls `loadProxy(SRC, { on: ['EXPOSURE_COUNTRY_ENABLED'] })` and expects 200.
- It never turns on `EXPOSURE_ENABLED`, which country lives in (`REQUIRES`, `:46`).
- So whenever the source has `:34` false, the whole route is 503, and the test fails.
- RUNBOOK5.REVIEW §3 counted "the same 3 fail for Exposure off and all off" under a SHIPPED_ON-only edit. This fourth failure was not part of that count, and E-1 names only three tests.
- So runbook §6.2 ("With the E-1 rewrite (§1.3) no other test line changes") and D-12 ("6 × green") cannot both hold.

**Candidate fix (for the reissued Control to decide; checked in scratch only, NOT applied):**
- One line at `:150`: `loadProxy(SRC, { on: ['EXPOSURE_COUNTRY_ENABLED', ...REQUIRES.EXPOSURE_COUNTRY_ENABLED] })`. This is the same pattern the "each switch is independent" test already uses at `:101`.
- With it, exposure-off+fix and all-off+fix are both **274 / 0** in scratch. On the release source the extra name flips nothing, so the test's checks are unchanged.
- This adds a fourth test edit to D-3's `kill-switch.test.mjs` entry, so it needs the Main Lane / runbook to name it.

## 5. State left behind
- `App/` and `docs/` are byte-identical to `79bf174` (`git diff --stat -- App/ docs/` empty). Nothing staged, committed or pushed.
- The uncommitted Main Lane records were not touched.
- Work saved outside the repo, in `~/MeridianAtlas-work/ma-dec-release-build/`:
  - `release-wip.diff` (sha256 `f0d3d1195263ce514a0fa603aeb70e6a6483bac2532ea4314099cc4266e1b530`) holds the full P1–P3, P5 and E-1 App/ diff. It applies with `git apply` on `79bf174`.
  - `e1-kill-switch.diff` holds the test part.
  - The scratch trees are `neg1`, `neg2`, `probe-expoff` and `var-*`.
- Separate observation, not acted on: the test title at `:49` still reads "…Exposure country off (release default…)". Its check is derived from `SHIPPED_ON`, so it is correct, but the title goes stale after P5. The reissue may want to retitle it.
- Also noted: `measure-kit.test.mjs` needs `tools/d1-measure/` beside `App/`. A scratch copy of `App/` alone fails it, so patch scratch trees must be full-tree (`git archive`), as the `var-*` trees were.

## 6. E-1 diff (as built, then reverted)
```diff
@@ -45,7 +45,7 @@
-const SHIPPED_ON = ['CHANGES_ENABLED', 'OVERLAP_ENABLED', 'COMPARE_ENABLED', 'EXPOSURE_ENABLED'];
+const SHIPPED_ON = ['CHANGES_ENABLED', 'OVERLAP_ENABLED', 'COMPARE_ENABLED', 'EXPOSURE_ENABLED', 'EXPOSURE_COUNTRY_ENABLED'];
@@ -81,12 +81,23 @@
-test('shipped as is: Exposure country is off with 0 D1 calls; Changes, Overlap, Compare and Exposure stock read D1', async () => {
+const ANSWERS = SWITCHES.filter((s) => SHIPPED_ON.includes(s) && (REQUIRES[s] || []).every((r) => SHIPPED_ON.includes(r)));
+const REFUSED = SWITCHES.filter((s) => !ANSWERS.includes(s));
+const only = (names) => Object.fromEntries(names.map((s) => [s, ROUTES[s]]));
+const expectFlipped = ({ on = [], off = [] }) =>
+  [...off.filter((s) => SHIPPED_ON.includes(s)), ...on.filter((s) => !SHIPPED_ON.includes(s))].sort();
+test('shipped as is: every switch in SHIPPED_ON (with what it lives in) reads D1; every other route is 503 with 0 D1 calls', async () => {
+  assert.equal(ANSWERS.length + REFUSED.length, SWITCHES.length);
-  await assertOff(worker, { EXPOSURE_COUNTRY_ENABLED: ROUTES.EXPOSURE_COUNTRY_ENABLED });
+  await assertOff(worker, only(REFUSED));
-  for (const sw of SHIPPED_ON) {
+  for (const sw of ANSWERS) {
@@ -124,25 +135,44 @@  EXP.SWITCHON shipped — stock paths: 200/stock/reads D1 if EXPOSURE_ENABLED ∈ ANSWERS, else assertOff;
                        country paths (?country=US, ?country=us&meta=fc, ?stock=%20%20&country=DE&limit=5):
                        200/country/reads D1 if EXPOSURE_COUNTRY_ENABLED ∈ ANSWERS, else assertOff(ROUTES.EXPOSURE_COUNTRY_ENABLED)
@@ Exposure off refuses… —
-  assert.deepEqual(flipped.sort(), ['EXPOSURE_COUNTRY_ENABLED', 'EXPOSURE_ENABLED']);
+  const flip = { on: ['EXPOSURE_COUNTRY_ENABLED'], off: ['EXPOSURE_ENABLED'] };
+  assert.deepEqual(flipped.sort(), expectFlipped(flip));
```
(Full byte-exact diff: `~/MeridianAtlas-work/ma-dec-release-build/e1-kill-switch.diff`, 98 lines.)

## 7. For the Main Lane
1. Amend runbook D-12 / §6.2 / §1.3 (and D-3) to name the fourth test (`:149–158`) as part of E-1, or choose another fix.
2. Reissue this packet's Control naming that edit.
3. Everything else in §2 is ready to reapply from `release-wip.diff`. The four green variants show that the patch mechanism itself works.
