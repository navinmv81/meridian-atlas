# MA-DEC-RELEASE.BUILD — the release-candidate commit (runbook v5.1 §1.2 P1–P5 + E-1) and the six D-12 switch-off patches, tested and dry-run bundled — desk only, no D1, no deploy — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21 10:30Z
EXECUTED BY:  Builder lane — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-RELEASE.BUILD_Status.json
PACKET:       MA-DEC-RELEASE.BUILD · Control v2 (supersedes v1, stopped at gate) · usage class heavy · write owner builder
```

## Goal
Produce the **release commit** the rehearsal (C-10) and the C-11 readiness review run against, exactly as runbook v5.1 §1.2 and §1.3 describe it. Also produce the six **pre-tested switch-off patches** of D-12, so that a rollback on the day applies a tested file. **Nothing is deployed and nothing touches D1.** The go-live itself stays Thu 24 under the later GOLIVE packet.

## Why v2
v1 stopped correctly at the gate (report `MA-DEC-RELEASE.BUILD_Report_v1stop.md`, sha256 `8295a4f4af08975c50f557d2252da76adf61e95e5982d406b533303b9bb6de15`):
- A **fourth** test, `kill-switch.test.mjs:149–158`, hard-codes Exposure on: `loadProxy(SRC, { on: ['EXPOSURE_COUNTRY_ENABLED'] })` at `:150`, which never turns on `EXPOSURE_ENABLED`.
- So the exposure-off and all-off patches fail 273/1. The other four variants are 274/0.

v2 adds that edit to E-1, using the builder's candidate:
- `:150` becomes `on: ['EXPOSURE_COUNTRY_ENABLED', ...REQUIRES.EXPOSURE_COUNTRY_ENABLED]`, the pattern the "independent" test already uses at `:101`;
- in scratch this made both variants 274/0.

**No runbook edit is needed.**
- D-3 (runbook `:132`) lists the kill-switch file and ends "or the release packet names any other `App/` change". The release packet names the fourth edit from this report.
- §6.2 (`:632`) "no other test line changes" refers to the switch-off patches. After this fix it holds.

## Main Lane pre-issue check
- **C-1:**
  - **Runbook v5.1:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` (sha prefix `6dacb30986d11e3c`, commit `79bf174`).
  - **Re-review:** `MA-DEC-RUNBOOK5.FIX.REVIEW_Report.md` (`d8ddae6fb570b4c0`): PASS WITH CONDITIONS, RC-1…RC-4, all for the release packet or rehearsal.
  - **Current values, read by the Main Lane today:**
    - `App/ETF Refresh/src/index.js:31–35`: four switches `true`, `:35` `EXPOSURE_COUNTRY_ENABLED = false`.
    - The current stamp is `rel-20261217` (`App/Ops/src/console-page.js:25`, `App/Ops/tests/patch-rel.test.mjs:34`).
    - `App/index.html` has no `rel-20261127`. Read its actual stamps yourself.
- **Decisions:** DML-1221-2 (country on in the release packet; stamp `rel-20261224`) · DML-1221-4/-5 (E-1, E-2).
- **C-4 / C-17:** **no D1, no route call, no deploy, no `wrangler` except `deploy --dry-run --outdir`** (with `WRANGLER_SEND_METRICS=false`, runbook §7 R2). No HTTP except `git` to GitHub.

## What
1. **Release commit** (runbook §1.2 P1–P5, §1.3):
   - P1–P4 as written. `node generate-docs.mjs` regenerates `docs/`; `docs/.nojekyll` stays.
   - P5: `:35` → `true`; `SHIPPED_ON` gains `'EXPOSURE_COUNTRY_ENABLED'`.
   - **E-1:** rewrite the three country-off tests (`kill-switch.test.mjs:84–96, 127–141, 143–147`) so every expectation derives from `SHIPPED_ON` and `REQUIRES`. Rules:
     - a listed switch whose requirements are also listed answers and reads D1;
     - any other switch is 503 with zero touches;
     - `flipped` = the shipped-on names leaving.
   - **Fourth test (v2):** `:150` as in "Why v2" above, and nothing else in that test. Retitle the test at `:49` so it no longer says "Exposure country off" (wording only; its check is unchanged).
   - **You may reapply v1's work** from `~/MeridianAtlas-work/ma-dec-release-build/release-wip.diff` **only if its sha256 is `f0d3d1195263ce514a0fa603aeb70e6a6483bac2532ea4314099cc4266e1b530`**. Re-read the applied result against this Control before going on.
   - **Do not weaken any assertion.** For each rewritten test, the report must show that it still fails on a wrong source. To show it, run the suite against scratch copies, outside the repo:
     - one with `:35` true but `SHIPPED_ON` not updated;
     - one with `:34` false and `:35` true.
   - Also show the fourth test still fails when `EXPOSURE_COUNTRY_ENABLED` is false in the source (the scratch copy keeps `:35` false).
   - No other code change. The `App/ docs/` diff from `02ab548` must equal D-3's list exactly (quote D-3 and the `--stat`).
2. **Suites:** §1.3 in full on the release commit, all green. Quote the totals.
3. **D-12 patches:** six unified-diff files under `claude/packets/golive-patches/`, each applying cleanly to the release commit and touching only `index.js:31–35` and `SHIPPED_ON`:
   - changes-off;
   - overlap-off;
   - compare-off;
   - exposure-off (`:34` **and** `:35` false, both out of `SHIPPED_ON`);
   - country-off;
   - all-off.

   For each patch, in a scratch worktree or copy **outside the repo**:
   - `git apply --check`, then apply it;
   - the **full** proxy suite (§1.3 ETF line) → green;
   - its own `--dry-run` bundle.

   Write `claude/packets/golive-patches/MANIFEST.md` with:
   - each patch's sha256, suite totals and bundle sha256;
   - the exact apply-and-deploy command for the day, as in runbook §6.2. **Do not run it.**

   **All six must be green. If any patch is not green, stop.** Build the scratch trees full-tree (`git archive`), as in v1.
4. **R2:** a `--dry-run --outdir` bundle on the release commit for every Worker runbook §7 R2 names. The proxy bundle must show the five switches `true`; give the evidence. Bundles go to `/Users/navinkumar/MeridianAtlas-work/golive-bundles/`, outside the repo. Record each sha256.
5. **R4:** `node generate-docs.mjs --dry-run` → identical to the committed `docs/`; `grep -c 'v=rel-20261224' docs/index.html` = 9.
6. **R5/R13** (runbook §7, local only): run every D1Q apply and rollback file the day uses through the D1Q rendering, comment-stripped, against a local `node:sqlite` database:
   - per-statement results and `changes` visible;
   - no wrong split.

   **If this needs data from D1 or a D1 export, do not fetch it. Record it as "for the rehearsal" and carry on.**
7. **For the release packet:** in the report, list every `App/` change of the release commit against D-3, including the fourth test edit and the retitle, in a form the release packet can copy.
8. **Commit and push:** commit the release commit and the patches (one or two commits), then push `December-2026`. Confirm HEAD = origin.

## Rules
- **Allowed paths:**
  - `App/index.html`, `App/Ops/src/console-page.js`, `App/Ops/tests/patch-rel.test.mjs`;
  - `App/ETF Refresh/src/index.js`, `App/ETF Refresh/tests/kill-switch.test.mjs`;
  - `docs/`, `claude/packets/golive-patches/`;
  - plus this Control, Task and report, and the pinned records.
- Scratch copies and bundles go **outside the repo**.
- Push only `December-2026`.
- No D1, no deploy, no route call, no Pages change, no secrets or `.env*`. Never `git add` `13F Seed/gleif-seed.js`. Use `git add` with the named paths only.
- No runbook, CLAUDE.md, Status, board, Tower, LANE_OPENER or Decisions Log edits.
- **No in-session deviations.** If anything in the runbook proves wrong, stop and report it; do not edit the runbook.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
