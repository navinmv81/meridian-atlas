# MA-DEC-GOLIVE.PREP2 — Report (v2: runbook v3 for Thu 17 Dec, on `af9b951`)

```text
PACKET:   MA-DEC-GOLIVE.PREP2 · Control v2 (ba3adeaf…a309a verified) · Task v2 (1a4cfdcf…0426 verified)
RUN:      r-20261211T082216Z-cec0 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified) · Fri 11 Dec 2026, from 08:22Z
ROLE:     Engineering Lead (Ops/Tech-Ops view)
BASE:     December-2026, HEAD af9b951959f7c65bb05a511444da9347a1692726 = ls-remote origin (verified)
OUTCOME:  Item 1 verified (stamp rel-20261217, docs mirror); item 2 runbook v3 written; item 3 below. All suites green;
          docs dry run identical; 5 Worker dry runs and toml checks as expected. One commit on af9b951 (this report is in it), pushed.
          0 D1, 0 deploys, 0 Cloudflare calls (dry runs with WRANGLER_SEND_METRICS=false), no secrets or .env* opened.
```

## 1. Preconditions — all passed
- No `.git/*.lock`. Branch `December-2026`. HEAD = `git ls-remote origin refs/heads/December-2026` = `af9b951…2726`.
- `dispatch check`: eligible = [MA-DEC-GOLIVE.PREP2], running = []. `begin` printed `BEGIN MA-DEC-GOLIVE.PREP2 run r-20261211T082216Z-cec0`.
- Control v2 and Task v2 sha256 equal `_Status.json`.
- **7 pins** match exactly: Decisions Log `eebc11f4…a0e4`, PREP2 Report_v1 `8fce8ccf…8f7f`, COST.FIX.REVIEW Control `bf695b2e…72be`, Report `b6a20cf3…aa8d`, Status `261e3396…ee71`, Task `2be7be4e…a15d`, COST.FIX Status `f32b8e6c…67f1`.
- **6 starting-point files** match Task v2 exactly: `App/index.html` `654221d9…`, `console-page.js` `ef60d11e…`, `patch-rel.test.mjs` `682275f8…`, `ops-secure.test.mjs` `7676ea3a…`, `docs/index.html` `654221d9…`, `docs/ma-entities.js` `0a0c8578…`. Not redone.

## 2. Item 1 — stamp `rel-20261217`: verified, unchanged
- `App/index.html`: 9 local `<script src>` tags, all `?v=rel-20261217` (diff vs HEAD: exactly those 9 lines).
- `CONSOLE_RELEASE_STAMP = 'rel-20261217'` (one line). `patch-rel` pin `rel-20261217` (one line). `ops-secure` bump probe `rel-20991231` (two lines; test-only, PREP2 v1 §3).
- No other file under `App/` or `tools/` pins a stamp (`grep rel-20261210|rel-20261217`: only these three).
- `docs/`: all 11 files `cmp`-identical to `App/`; `docs/.nojekyll` present; `docs/index.html` 9 × `rel-20261217`, 0 × `rel-20261210`.

## 3. Item 2 — runbook v3 (`claude/packets/MA-DEC-GOLIVE_Runbook.md`, in place; header says v3)

Full mapping is the runbook's own §8.1. Summary, by source ID:

| Source | Runbook v3 edit |
|---|---|
| DML-1206-12 / v2 FALLBACK list | Every Thu 10 line → Thu 17: title, header, §0, O5/O6, §1.1–§1.2 (Wed 16; D-6 Sun 13/Tue 15/Wed 16; D-7 Wed 16 08:00; D-9), S0.2, S0.5/§6.3 Sun 20 04:00Z, S0.8 (169 + Sun 13), S5.6 `exposure_meter_2026-12-17`, S8.1 `2026-12-20T10:30:00Z` (sqlite check: `date('2026-12-17 08:00','-11 hours','+1 day','weekday 0')` = 2026-12-20), S8/S9 Fri 18, S11 before Sun 20 10:30Z, S15 SQL `2026-12-17` / `2026-12-18T03:55Z` / `2026-12-18`, §4 title, §4.5 Sun 20, §5 freeze heading and §5.1 Thu 17 22:00 → Mon 21, §6.1/§6.2 Sat 19, R9/R10 Sun 13. Watch list Fri 18 04:00 (first Wed/Fri cron, 55k) and Sun 20 (80k + expected 80 % alert; FIRDS 11:00Z first new-code run); freeze from Fri 18 |
| DML-1210-7 (1) | §1.3 P1–P4 at `rel-20261217`, new P8 (`ops-secure` probe); S1, S2 check 5, S18.2, R4 read `rel-20261217` |
| DML-1210-7 (2) | S16 **skipped**, with the Sun 20 11:00Z scheduled-run observation (not a change; the freeze does not stop it): §0, O5, S16, §4.4, §5.1 |
| DML-1210-7 (3) as corrected by DML-1211-1/-3 | **S0.8** runs 1c/1d/1a, records **N** (1d `ok` must be 1; N = 8 on 11 Dec with the 8 markers listed; may change after Sun 13, up or down). **S4** step 1 runs 1a/1b/1c/1d, saves 1a/1b/1d JSON, derives N with a `jq` line; step 2 renders `{N}` with `sed` (check `grep -c '{N}'` = 0, record sha), runs as D1Q, expects `changes` = N and ≈ 3 × N writes; step 3 runs 3a/3b/3c one D1R each, 3b rendered from the 1a JSON with a `jq` line; hard gate 3a = 0, 3b = 0, **3c = 1c**. R3 for the day's N |
| COST.FIX.REVIEW N1 | Hold from S4 step 1 to S10; `3c = 1c` gate kept (S0.5, S4, O3) |
| COST.FIX.REVIEW N2 | `SCAN s` on the header table is the expected plan (S0.8a E4); reads 750–791 in §4.1 |
| COST.FIX.REVIEW N3 | New **S0.8a**: EXPLAIN of the rendered delete (E4) and the rendered 3b (E5) at S0 |
| COST.FIX.REVIEW N4 | **N = 0 → skip steps 2 and 3b** (S0.8 stop rule, S4 step 1) |
| DML-1210-7 (4) / ONLINE F4 | S0.7 (and S0.8a) Founder-run EXPLAIN fallback, **read-only only**; added to R6 and R8 |
| ONLINE F1/F2/F3 | eight markers; `etf_offset` 169; `deployments list --json` works (S0.4) |
| DML-1210-7 (5) / BND.BUILD §4 / BND.SHOW §5 | §0 table and O1/O8; D-1; new **S0.12** (bond before values); **S6** now carries BND-02 + un-withheld `proceeds_total`, with a coverage check on a fresh cache key (`?golive=1`; the F3 Worker cache is keyed on URL + gate, TTL 3600 s); new **S6b** `ptotal-apply.sql`: file shas, the **1.2.0-rows precondition** (171 distinct accessions, rendered from `ptotal-rows.tsv`) and a 0-rows-at-1.2.1 check, apply via D1Q with per-statement vector **`[40,40,40,40,11]`** (the November batch method, M1), post-check n 171 / 89 "before expenses" (counted from `ptotal-rows.tsv`: 77+3+1 + 5+2+1), rollback `ptotal-rollback.sql`; §6.2 #7 (live equivalent of "revert patch → redeploy") and new **#7b** (`ptotal-rollback.sql`) |
| BND.SHOW.REVIEW N-2 | §6.2 #7b: `git apply -R` leaves `bnd-show.test.mjs` red — revert b21aaa0's test file with it, or record the red as expected; also §5.3 |
| BND.SHOW.REVIEW N-4 | New **S6c** visual check: `#/fi` header document line; one bond page of a `ptotal-rows.tsv` filing (Southern Co `0000092122-24-000083`, reached via `#/fi/cik/92122`) showing "Proceeds, whole deal" with basis and source link; `use_of_proceeds` still "Not read yet"; fail → Founder call at S17 (bonds are a prerequisite) |
| DML-1210-7 (6) / EXP.DUP.APPLY S-3 | §0 "not a release step" paragraph; S0.5 hold record; §5.1 "through the freeze" row; §5.3 KI-DEC-DUP-SEED |
| Back-fill finished 9 Dec (Coverage Matrix) | S0.6 expected `W0` ≈ 1–20k; §4.2 "S14 expected to pass the W-gate"; §4.3; O6 |
| Freeze from Fri 18 (no pre-freeze weekday left) | O9: **S14 and S12 on Thu 17** after S15-lite with the Founder back ≈ 13:45–15:00Z; else Fri 18 cron first and S12 after the freeze. S15 cursor row handles both cases |
| DML-1206-11 (X10) | D-7: no credit deadline; S18 working target "before 18:00 London" |
| REHEARSAL X1, X2, X3, X5, X6, X7, X8, X9, X11 | M1 rule (X1, X2 + "never D1Q a template file"); S4.3 rendered 3b (X2); S2/S9/R2 vars (X3); R4 compare form (X5); §1.4 loop skips boost (X6); §1.4/S0.3/S11 old/new path (X7); R7→R8 002b count (X8); R6 + S7.1 P5 (X9); §1.4 sentence and S11 fallback dropped (X11). X4: no change, as proposed |
| §4 budget sheet | Re-added for Thu 17: COST ≈ 3 × N (24), S6 + F3 coverage, S6b 171 writes, S6c, S14/S12 on the day; total ≈ 19.3k writes (≈ 0.35k without S14/S12), ≈ 0.48M non-exposure reads + ≈ 1.5M inside the meter; W-gate GO if `W0` ≤ 72k; R-gate at S0 `N_R` ≤ 0.56M |
| Rollback table / §6 | §3 rows S6 (restores withholding), S6b, S6c, S12, S14; §6.2 #7, #7b, #8 (N headers); verification adds `totals.documents` absent and S6b n 0; data-left row for inert 1.2.1 rows; §6.3 abort order "entities-api before the bond rows"; §6.4 triggers add 1d `ok` = 0 and `changes` ≠ N, and option (a) keeps the bond steps |

Not carried forward: v2's Appendix A (DAYS F2 SQL text, already superseded by the committed P7 files) and v2's §8 change list; §8.2 points to `git show 39b2c73:…` and `bc4ab7b:…` for them.

Every rendering one-liner in S4 and S6b was run against sample data in the scratchpad: the `jq` pair render gives `('S…', '2026-05'), (…)`, the `jq` N/ok read works, `sed s/{N}/8/g` replaces every occurrence, the accession list renders 171 quoted values, and both `ptotal-*.sql` files have exactly 5 statements after comment-stripping. No D1 was touched.

## 4. Item 3 — `App/` files changed since `rel-20261210` (`8c363cd` → this commit)

46 files. Grouped:
- **Front end (Pages):** `App/ma-entities.js` (BND-02 `#/fi` document line, "Proceeds, whole deal", EXP.CAP plain reason), `App/index.html` (stamp).
- **Worker source:** `App/Corporate Atlas/src/entities-api.js` (BND-02), `App/Corporate Atlas/bonds/bonds-offering.mjs` (`proceeds_total` un-withheld; 1.2.1 basis fix). Both ship in the S6 entities-api deploy. `App/Ops/src/console-page.js` (stamp only).
- **D1 files:** `App/ETF Refresh/migrations/ma-dec-hld-cost-{1-precheck,2-delete,3-postcheck,rollback}.sql` (COST.FIX); `App/Corporate Atlas/bonds/apply/ptotal-*` (BND.BUILD); `App/Corporate Atlas/migrations/ma-dec-exp-dup-*` (applied 9 Dec, not a release step).
- **Tests:** `hld-cost-migration`, `bnd-02`, `bnd-show`, `bond-ui`, `exp-cap`, `exp-ui`, `firds-ops-seed`, `ma-dec-exp-dup(-plan)`, bonds `bonds-bnd`, `bonds-fix3`, `bonds-offer2`, `App/Ops/tests/{ops-secure,patch-rel,registry-days-f2}`; fixtures (2 bond filings + manifest, exp-dup pre-image).

So the stamp bump is required (front end changed), as DML-1210-7 (1) says.

## 5. Tests and checks (Node v24.14.1, §1.4 commands on this working tree)

| Suite | Result |
|---|---|
| Ops loop (23 files; `ingest-contract` and `boost-heartbeat-resilience` skipped in the loop per v3 §1.4) | all rc 0: `ops-a` **41/41**, `ops-secure` **89/89**, `patch-rel` 8/8, `registry-days-f2` 11/11, `jobs-registry-cases` 16/16, `preflight-f1` 6/6, `preflight2-n4` 5/5, `control-split` 101/101, rest ALL PASSED |
| ETF Refresh + UIT | **116/116** (`uit-build` 13/13; `hld-cost-migration` **17/17**) |
| Corporate Atlas | 168: **142 pass, 0 fail, 26 skipped** (env-gated, pre-existing). `bnd-02` 30/30, `bnd-show` 12/12, `bond-ui` 120/120, `exp-cap` 37/37, `fi-009-worker` 133/133, `firds-ops-seed` 9/9 (prints `(old path)`, correct before S11) |
| Bonds (`App/Corporate Atlas/bonds/tests/`) | **149/149** |
| tools/factory | **63/63** |
| `boost-heartbeat-resilience` with `BOOST_RUNNER` | 207 passed, ALL PASSED |

**`generate-docs.mjs --dry-run`:** 11/11 copied; every file `cmp`-identical to `App/` and to `docs/`; `diff -rq <dry> docs` → only `Only in docs: .nojekyll`.

**Worker dry runs** (`WRANGLER_SEND_METRICS=false "$W" deploy --dry-run --outdir <scratchpad>`; every run ended `--dry-run: exiting now.`):

| Worker | Bundle | Bindings |
|---|---|---|
| meridian-proxy | 97.08 KiB (gz 21.07) | `env.DB` |
| meridian-entities-api | **83.24 KiB** (gz 21.92) — up from 81.97 at REHEARSAL: BND-02 + `bonds-offering.mjs` | `env.DB` |
| meridian-ops | 161.51 KiB (gz 42.17) | `env.DB` + 14 vars (`CF_ACCOUNT_TAG`, `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, 11 × `OPS_*`), no routes |
| meridian-entities-enrich | 35.89 KiB (gz 9.91) | `env.DB`, **`env.OPS (meridian-ops)`**, `OPS_INGEST_URL`, `OPS_EMITTER`, `OPS_D1_TODAY_URL` |
| meridian-holdings | 36.29 KiB (gz 10.54) | `env.DB`, `OPS_INGEST_URL`, `OPS_EMITTER ("holdings-cf")` |

**Toml text (M3):** enrich `crons = ["0 6 * * *", "50 6 * * *"]`, `[observability] enabled = true`; holdings `crons = ["0 4 * * sun,wed,fri"]`, `[observability] enabled = true`; ops `[observability] enabled = true`; proxy and entities-api have no `[triggers]`. No `.wrangler/` change in the repo.

## 6. Notes for the reviewer and the Main Lane (none blocks)
1. **S14 and S12 on Thu 17 (O9).** v2 §8.2 left this to the Main Lane. v3 schedules both after S15-lite with the Founder back at the keyboard ≈ 13:45–15:00Z, with the fall-back written in (Fri 18 cron first; S12 after the freeze). Please confirm, or say which to drop; R8 on Sat 12 should time this slot.
2. **"The two untracked December documents listed in the Task"** (Control, Commit). Task v2 lists no such pair outside the pin table. `claude/MA-DEC-Coverage_Freshness_Matrix.md` and `claude/MA-DEC-Factory_Friction_Report.md` are already tracked and unmodified. I committed exactly the 7 pinned records (6 of them untracked before this commit).
3. **§1.4 gained one suite line** (`node --test "App/Corporate Atlas/bonds/tests/"*.test.mjs`): the Control asks for the bonds suite and v2's §1.4 did not run it. Documentation only.
4. **S6 coverage check uses `?golive=1`.** F3 is cached in the Worker (key = URL + gate, TTL 3600 s). Without a new key, a pre-deploy body without `documents` could come back for up to an hour and look like a failed deploy. If the workers.dev Cache API is a no-op (M-6), both forms miss.
5. **S6b runs the whole 57 KB `ptotal-apply.sql` as one `--command`** (5 statements of 13.1, 13.0, 13.2, 13.5 and 3.9 KB, all well under D1's 100 KB statement limit). November ran each batch the same way. Its read cost is BND.BUILD's estimate (≈ 350–520), not measured on D1; REHEARSAL2 may want its EXPLAIN (DML-1210-6 lists "proceeds-guard plans").
6. **S6c reaches the bond page by navigation** (`#/fi/cik/92122` → a bond), not by a typed `#/bond/<id>`, so the runbook does not depend on the bond id format.
7. **1b's read cost** is not measured (same plan as 1a, so ≈ 750).

## 7. Commit and non-actions
- **One commit on `af9b951`**, explicit paths: `App/index.html`, `App/Ops/src/console-page.js`, `App/Ops/tests/patch-rel.test.mjs`, `App/Ops/tests/ops-secure.test.mjs`, `docs/index.html`, `docs/ma-entities.js` (the only changed `docs/` files; the other 9 are byte-identical to HEAD), `claude/packets/MA-DEC-GOLIVE_Runbook.md`, Control v2, Task v2, this report, and the 7 pinned Main Lane records unedited. Pushed; `ls-remote` checked.
- **Not committed:** `MA-DEC-GOLIVE.PREP2_Status.json`, `STATUS_BOARD.md`, `control-tower.html`, `transitions.jsonl` (dispatcher / Main Lane files, left as found), `_to_delete/`, `13F Seed/gleif-seed.js`, other untracked files.
- No D1 (remote or `--local`), no deploy (dry runs only), no `deployments`/`tail`/`secret`/`whoami`, no Pages settings, no `.env*`, no source-code change beyond the stamp lines, no Status/board/Tower/LANE_OPENER/config edit. No amend, reset, rebase, pull, force, delete; no subagents.
- Scratch (outside the repo): `/private/tmp/claude-501/s/457617392079/scratchpad/` — suite logs, dry-run bundles, rendering test.
