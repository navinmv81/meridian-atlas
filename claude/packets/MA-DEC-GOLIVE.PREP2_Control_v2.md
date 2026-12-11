# MA-DEC-GOLIVE.PREP2 — release prep and runbook v3 for Thu 17 Dec — build only — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-11 (v2 after v1 stopped at the COST gate, DML-1211-1/-3)
EXECUTED BY:  Engineering Lead with Ops/Tech-Ops view — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-GOLIVE.PREP2.REVIEW, then MA-DEC-REHEARSAL2 (Sat 12)
APPROVED BY:  Founder — DML-1206-12 (go-live Thu 17 Dec, single release, bonds required), DML-1210-6 (plan), DML-1210-7 (decisions carried here, item (3) corrected by DML-1211-1/-3); Start Approval in MA-DEC-GOLIVE.PREP2_Status.json
PACKET:       MA-DEC-GOLIVE.PREP2 · Control v2 · usage class medium · write owner Engineering Lead
```

## Sources
`claude/packets/MA-DEC-GOLIVE_Runbook.md` (v2, header "FALLBACK" list); `MA-DEC-REHEARSAL_Report.md` §3 (X1–X11); `MA-DEC-REHEARSAL.ONLINE_Report.md` §5 (F1 eight markers, F4 Founder-run EXPLAINs); `MA-DEC-GOLIVE.PREP.REVIEW_Report.md` (N-notes); `MA-DEC-BND.SHOW_Report.md` §5 and `MA-DEC-BND.SHOW.REVIEW_Report.md` (N-2, N-4); `MA-DEC-BND.BUILD_Report.md` §4 (ptotal SQL, precondition); `MA-DEC-EXP.CAP.REVIEW_Report.md`; `MA-DEC-EXP.DUP.APPLY_Report.md` (S-3, rollback note — already applied, not a release step); `MA-DEC-PREFLIGHT.REVIEW_Report.md` C1/C2; `claude/MA-DEC-Coverage_Freshness_Matrix.md` (stranded months 8; back-fill finished 9 Dec); DML-1210-7 (six decisions). `claude/packets/MA-DEC-GOLIVE.PREP2_Report_v1.md` (sha prefix `8fce8ccf46d16a18`); `MA-DEC-HLD.COST.FIX_Report.md` and `MA-DEC-HLD.COST.FIX.REVIEW_Report.md` (sha prefix `b6a20cf3153aa585`; N1–N4; today's set N = 8); the reworked COST files at `af9b951` (pre-check 1d, `{N}` delete, 3b/R3 for the day's set). Branch `December-2026`, HEAD `af9b951` = origin. **Starting point:** v1's uncommitted working-tree changes (stamp `rel-20261217`, `ops-secure` probe `rel-20991231`, `docs/`; shas in Task v2) — verify, do not redo.

## What
1. **Stamp `rel-20261217` (done in v1 — verify):** `App/index.html` (every local `<script src>`), `CONSOLE_RELEASE_STAMP` in `App/Ops/src/console-page.js`, the `patch-rel` pin, and any other test that pins the stamp; then `node generate-docs.mjs` (keep `docs/.nojekyll`); `docs/` mirrors `App/` (11 files) — `ops-a` 41/41.
2. **Runbook v3** (`claude/packets/MA-DEC-GOLIVE_Runbook.md`, in place; header says v3): 
   - all date lines back to **Thu 17 Dec** (the v2 FALLBACK list), watch list Fri 18 04:00 (first Wed/Fri cron, 55k) and Sun 20 (80k + the expected write alert; FIRDS 11:00Z first new-code run), freeze from Fri 18;
   - X1–X11 from REHEARSAL §3 (X10 per **DML-1206-11**: no credit deadline);
   - DML-1210-7 (2) S16 skipped with the Sun 20 observation; (3) **S0.8/S4 rewritten for the reworked COST files**: run pre-check 1a/1c/**1d**, take **N** from 1d (`ok` must be 1), render the `{N}` delete and expect `changes` = N and ≈ 3 × N writes; **N = 0 → skip steps 2 and 3b** (COST.FIX.REVIEW N4); EXPLAIN the rendered delete **and** the rendered 3b at S0 (N3); keep the `3c = 1c` hard gate and the hold from step 1 to the writer deploy (N1); record that N was 8 on 11 Dec and may change after Sun 13; (4) S0.7 Founder-run EXPLAIN fallback (read-only only); (5) the bond steps — the entities-api deploy now also carries BND-02 and the un-withheld `proceeds_total`; then `ptotal-apply.sql` (171 rows, per-statement vector `[40,40,40,40,11]`, its 1.2.0-rows precondition) and its rollback (revert patch → redeploy → `ptotal-rollback.sql`; note BND.SHOW.REVIEW N-2); then a **visual check** of `#/fi` and one bond page with "Proceeds, whole deal" (N-4); (6) S-3 note;
   - S0 expectations updated for the finished back-fill (`W0` now small on Thu; the manual `/run` S14 likely passes its gate);
   - the §4 budget sheet re-added with the bond and ptotal steps; the rollback table and §6 full-rollback order including the bond steps.
3. **Report** a change list mapping each runbook edit to its source ID, and the list of `App/` files that changed since `rel-20261210`.

## Tests / checks
All suites green (Node 24 globs per §1.4), incl. `ops-a` 41/41, `ops-secure`, `patch-rel`, bonds, `bnd-02`, `bnd-show`, `exp-cap`, `uit-build`. `generate-docs.mjs --dry-run` + compare. Dry runs (no Cloudflare call, `WRANGLER_SEND_METRICS=false`) of every Worker in the release; toml-text checks for crons/observability (M3).

## Commit / prohibited / stop gates
One commit on `af9b951`: the stamp files, `docs/` (by name), the runbook, this Control and Task, the report, pinned Main Lane records (incl. the two untracked December documents listed in the Task); push. **Prohibited:** D1, deploys, Cloudflare calls, Pages settings, secrets, `.env*`, source code other than the stamp lines, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `af9b951` or ≠ origin; the v1 starting-point files differ from Task v2; pins differ; any runbook change would need code; any unexpected suite failure. Report `claude/packets/MA-DEC-GOLIVE.PREP2_Report.md`. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
