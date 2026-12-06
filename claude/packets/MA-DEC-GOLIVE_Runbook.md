# MA-DEC-GOLIVE — Runbook: the single December go-live, Thu 17 Dec 2026

```text
WRITTEN BY:  MA-DEC-GOLIVE.PLAN (Engineering Lead, Ops/Tech-Ops view), run r-20261206T124501Z-1aac, Sun 6 Dec 2026.
             Documents only. Nothing here has been run, deployed, migrated or changed in any dashboard.
FOR:         the go-live release packet (MA-DEC-GOLIVE, to be issued Wed 16 Dec) and the rehearsal before it (§7).
             This runbook is not permission for anything. Every step runs only under that packet's Founder-approved
             Control and its /change-request (CLAUDE.md: Pages source, migrations, secret, LaunchAgents, Access).
BASE:        branch December-2026, HEAD 9006cbe (= origin). All December code is built and reviewed at 9006cbe.
DECISION:    DML-1204-5 — every December production change ships in ONE go-live on Thu 17 Dec, following the reviewed
             COST runbook order inside it; freeze from Fri 18 Dec (DML-1128-2).
SUPERSEDES:  for the go-live day, the step orders of MA-DEC-HLD.COST_Runbook.md §3, MA-DEC-OPS.JOBS_Runbook.md §1–§7 and
             MA-DEC-OPS.SECURE_Runbook.md §2. Their checks, files and rollback commands are used as written and cited per
             step as [COST §n], [JOBS §n], [SECURE §n]. Review sources: [CURSOR.R], [FROZEN.R], [CR.R], [COST.R],
             [EXP.R], [EXP2.R], [EXP3.R], [UIT.R], [JOBS.R], [SECURE.R], [DAYS.R], [PF.R], [PF2.R], [FIX0.R]; decisions [DML-…].
```

Who: **[F]** = Founder, in their own Terminal / dashboard (keys, secrets, LaunchAgents, Pages, Access, `/run`).
**[L]** = the go-live lane (interactive Claude Code on the Founder's Mac). **[F+L]** = lane prepares, Founder confirms.
All times UTC (= London in December). Commands run from the repo root unless a `cd` is shown.

```bash
cd "/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)"
W="$PWD/App/Corporate Atlas/node_modules/.bin/wrangler"     # pinned wrangler (FIX0.GO used npx 4.96.0 from the root; either works)
GL=~/MeridianAtlas-work/ma-dec-golive; mkdir -p "$GL" && chmod 700 "$GL"   # release-record scratch (outside repo and iCloud)
```

`$W d1 execute meridian-etf --remote --json --command "<SQL>"` is written below as **D1R "<SQL>"**, and `--file <path>` as **D1F <path>**.
Every hand-run D1 statement follows the DML-1130-5 read rule: its rows are estimated in this runbook, none exceeds 50k,
and the go-live's hand-run SQL totals ≈ 15k rows read (stop at 80 % of any per-step estimate × 2).

---

## 0. What ships, and the order (with the conflicts resolved)

| Piece | Source commit (all in 9006cbe) | Worker / target |
|---|---|---|
| Header-gated writer, cursor by series, hold-on-partial, lookback 1, Sun/Wed/Fri + per-weekday limits (Sun 80k, Wed/Fri 55k, other days 15k), tiering, cap 88, R1 chunked budget-checked delete ending on a re-count, N4 `stale_rows_deleted`, CIK path for SPY/DIA/MDY | 4ef2203, daae367, e719501, a3473f1, ce2a544, 9006cbe | meridian-holdings (code + cron `0 4 * * sun,wed,fri`) |
| Dual-condition readers, X1 exposure bound + cache, metered claim/reconcile budget (2.5M Mon–Sat / 1.0M Sun), F1 CUSIP bound, F2 apostrophes, gen `x3`, `/api/ops-health` → 410 | daae367, 0d0ff32, 1e966fe, e7a120e, f9cb3dd | meridian-proxy |
| R-EXP1 dual-condition probes, `EXP_CACHE_GEN` g4 | daae367 | meridian-entities-api |
| Frozen exemptions (held-with-progress, tier progress, stale-delete progress), Health behind Access, openfigi snapshot, console stamp, dead-man `sweep_stale`, FIRDS ledger ingest | f099080, f9cb3dd, 9281c50, ce2a544, 9006cbe | meridian-ops (one deploy) + `OPS_INGEST_KEYS` secret |
| expbf `SKIP_UTC_DAYS [0,1,3,5]`, `OPS` service binding for d1-today, `deadmanPing` (never throws) | a3473f1, ce2a544, f9cb3dd | meridian-entities-enrich |
| COST migration (6 stranded headers), UIT link migration (4 rows), registry rows (JOBS #1–#5, #7 + DAYS F2), case clean-up | daae367, e719501, 9281c50 | D1 `meridian-etf` |
| ETF-tab exposure UI, console scripts via Ops, `?v=rel-20261217` | e7a120e, f9cb3dd + release-prep commit | GitHub Pages `December-2026` `/docs` |
| FIRDS seed on `scripts/`, boost runner on `scripts/` (boost stays paused) | 9281c50 | LaunchAgents on the Founder's Mac |
| Access paths for 4 Ops metric GETs | — | Cloudflare Zero Trust (dashboard) |

**Order used here** (one session, Thu 17 Dec, steps S0–S18):

S0 preconditions → S1 Pages → S2 meridian-ops → S3 `OPS_INGEST_KEYS` → S4 COST migration (holdings held) → S5 meridian-proxy →
S6 meridian-entities-api → S7 UIT link migration → S8 registry (JOBS + DAYS F2) → *freeze 11:40–12:10* → S9 entities-enrich →
S10 meridian-holdings (hold ends) → S11 FIRDS + boost agent switch → S12 case clean-up → S13 Access paths → S14 manual
holdings `/run` → S15 run checks → S16 manual FIRDS run (gated, default skip) → S17 end-of-day decision → *freeze 17:40–18:10* → S18 records.

**Ordering conflicts between the sources, and how they are resolved:**

| # | Conflict | Resolution — which source wins and why |
|---|---|---|
| O1 | The GOLIVE.PLAN Control lists the front end after holdings, and "meridian-ops after Pages (SECURE C2)" after that. But [FROZEN.R] Q5, [DAYS.R] §4 step 1 and [PF.R] Q7 require **meridian-ops before holdings** (else the first held / tier / stale-delete run raises a false `job_frozen`), and [SECURE §2] / [SECURE.R] C2 require **Pages before meridian-ops** (the console's new `?v=` stamp must not be requested before Pages serves the new file, or a 10-minute browser cache pins the old file under the new stamp). There is one meridian-ops deploy ([PF.R] Q7: the 9006cbe tree carries FROZEN + JOBS + SECURE + F1/N4). All three cannot hold with Pages last. | **Pages moves first (S1), then meridian-ops (S2), both before the COST chain.** The safety constraints (Ops before holdings; Pages before Ops) win over the Control's listing position, which carries no dependency: no December front-end file depends on the holdings writer, the new `ma-etf.js` works against the old proxy (same response shape; it only adds `busy`/`exhausted` handling the old proxy never sends), and the new `ma-ops.js` against the old meridian-ops shows "health source not deployed yet" for the minutes until S2 ([SECURE §2] A). |
| O2 | [SECURE §2] wants meridian-proxy (C) **after** meridian-ops (B), so the anonymous `/api/ops-health` closes only once the console has its new source. [COST §3] wants the readers (proxy) right after the migration, before the writer. | Satisfied by O1: S2 (ops) precedes S5 (proxy), and S5 still precedes S10 (writer). No source is overridden. |
| O3 | [COST §3] runs migration → proxy → entities-api → writer in one block; [UIT.R] G1 puts the link migration between the readers and the writer; [DAYS.R] §4 / [PF.R] put Ops → registry → enrich → holdings. | Merged as S4 → S5 → S6 → S7 → S8 → S9 → S10. Every pairwise order in every source holds. Holdings stays held from S4 to S10 ([COST.R] N5). |
| O4 | [JOBS §2] records the meridian-ops version **before** the secret put as the put's rollback target, and [FROZEN.R] N7 / [SECURE.R] C4 say a secret change re-bases the code rollback target. With S2 before S3 the code deploy comes first. | S2 records `d9c3c386…` (expected) as the **code** rollback target; S3 records the S2 version as the **secret** rollback target. Rolling back to `d9c3c386…` undoes both. Each target is re-read immediately before its own change ([SECURE.R] C4). |
| O5 | [COST §5] / [CURSOR.R] §7 schedule the first-run checks on Sun 13 / Mon 14 Dec, and [JOBS §0, §9] date the first new FIRDS run Sun 13 Dec. Under DML-1204-5 the new code first runs on go-live day. | Dates corrected: holdings is first observed on the **S14 manual `/run` (Thu 17)**, then the first cron **Fri 18 04:00Z** and **Sun 20 04:00Z**; new FIRDS code first runs **Sun 20 Dec 11:00Z** ([JOBS.R] F1), unless the gated S16 manual run happens. [COST §5]'s "before (Sat 12) / after (Mon 14)" becomes "before (S0) / after (S15, Fri 18, Mon 21)". |
| O6 | [DAYS.R] §4 says to start "after 06:00 enrich has finished unless expbf is paused"; [SECURE §1.5] / [PF.R] C2 forbid the enrich deploy 05:50–07:10Z; [COST §3] avoids 06:00Z. | The session starts at **07:15Z**, after both enrich firings and outside every window. No expbf pause is needed: R2 caps the Thursday `/run` at 15k (DML-1206-1). |
| O7 | The Control's step list does not name the DAYS F2 registry write's file; none exists in 9006cbe. | The SQL text is in Appendix A. The release-prep commit (§1.3 P7) adds it as a file with a test; it is applied in S8 with the JOBS registry files. |

None of these needs a Founder decision. Two open items for the review and the Founder are listed in §4.4 (manual FIRDS run) and §6.4 (readers without the writer).

---

## 1. Preconditions

### 1.1 Rehearsal complete (Thu 10 – Tue 15 Dec)
§7 done and recorded; every `--dry-run` matches §7 expectations; Founder has walked §2 once.

### 1.2 The day before (Wed 16 Dec)
| # | Check | Pass |
|---|---|---|
| D-1 | MA-DEC-GOLIVE release packet issued with its Control, Task, Start Approval (= release approval) and a `/change-request` covering: Pages source switch, COST + UIT migrations, registry + case writes, `OPS_INGEST_KEYS` put, two LaunchAgent reinstalls, holdings cron change, Access paths | Founder-approved |
| D-2 | Release-prep commit (§1.3) pushed; `git rev-parse HEAD` = `git ls-remote origin refs/heads/December-2026`; it contains `9006cbe` (`git merge-base --is-ancestor 9006cbe HEAD`) | equal; ancestor |
| D-3 | `git diff 9006cbe HEAD --stat` lists only the §1.3 files | nothing else |
| D-4 | Suites (§1.4) green on HEAD | all pass |
| D-5 | Cron three-point check for the holdings expression change is on record (count stays 4 of 5; budget proof [DAYS] §3; trigger-first rollback §6.2) — CLAUDE.md non-negotiable | present |
| D-6 | `13 Dec` and `16 Dec` facts captured for comparison: Sun 13 Dec holdings end event (old code, c ≈ 11), expbf steady-state writes (back-fill ended ≈ 10–11 Dec, [DAYS.R] Q6) | recorded |
| D-7 | Founder usage: the go-live starts in a fresh 5-hour window and weekly usage leaves room for ≈ 10 h of interactive work across two windows. Safe pause points: before S4, and after S10 (§6.3) | Founder confirms |
| D-8 | Founder can sign in to: GitHub (Settings → Pages), Cloudflare dashboard, Zero Trust (the existing meridian-ops Access app), the Ops console; `$W whoami` shows `workers_scripts` and `d1` | confirmed |
| D-9 | No exposure searches on the ETF tab until S5 (live proxy `9253b611` ≈ 1.9M rows per uncached search; DML-1204-4) | Founder aware |

### 1.3 Release-prep commit (built and reviewed before Wed 16; not part of this packet)
| # | Change | Source |
|---|---|---|
| P1 | `App/index.html`: the 9 local `<script src>` stamps `?v=rel-20261127` → `?v=rel-20261217` | CLAUDE.md release path |
| P2 | `App/Ops/src/console-page.js`: `CONSOLE_RELEASE_STAMP = 'rel-20261217'` (same value; `ops-secure.test.mjs` [S] fails if they differ) | [SECURE §1.1], [SECURE.R] C2 |
| P3 | `App/Ops/tests/patch-rel.test.mjs`: the pinned stamp moves to the December one | [SECURE §1.1] |
| P4 | `node generate-docs.mjs`; commit `docs/` (11 files); `docs/.nojekyll` stays | release path; clears `ops-a` M-2 ([EXP3.R] N9, [SECURE.R] C5) |
| P5 | `App/ETF Refresh/wrangler-holdings.toml`: add `[observability]` `enabled = true` (default `head_sampling_rate` 1) — an explicit toml diff | [CURSOR.R] Q7(d), DML-1203-3 |
| P6 | `App/Corporate Atlas/tests/firds-ops-seed.test.mjs` `[safe for Sun 6 Dec]`: retire it, or replace it with a check of the installer default (`scripts/firds-local-seed.mjs`), so the suite stays green after S11 | [JOBS.R] F2, G4 |
| P7 | DAYS F2 registry write as files `App/Ops/migrations/registry-2026-12-holdings-days-{apply,postcheck,rollback}.sql` (Appendix A) + a test in the `jobs-registry-cases` style (apply, idempotent re-apply, exact rollback) | [DAYS.R] F2 |

### 1.4 Suites (D-4, and again at S0 on the release HEAD)
```bash
for f in App/Ops/tests/*.mjs; do case "$f" in *ingest-contract.mjs) continue;; esac; node "$f" || echo "FAIL $f"; done
node --test "App/ETF Refresh/tests/" "App/ETF Refresh/uit/tests/"
node --test "App/Corporate Atlas/tests/"
node --test tools/factory/test
BOOST_RUNNER="App/Corporate Atlas/scripts/entities-enrich-boost-run.mjs" node App/Ops/tests/boost-heartbeat-resilience.mjs
```
Expected: all green, `ops-a` 41/41 (after P4), `uit-build` 13/13, `fi-009-worker` passes in the repo tree ([PF2.R] Q5),
`holdings-days`, `holdings-cursor`, `preflight-*`, `ops-secure`, `firds-ops-seed` (P6) green. `ingest-contract.mjs` is skipped (live endpoint).
If `firds-ops-seed` "[writes unchanged]" fails once: re-run it alone and keep the full TAP output ([PF2.R] N-c; known 2 s cold-server timing).

### 1.5 Step 0 on the day — S0 (07:15Z, 30–40 min) [L], Founder present
| # | Action | Expected / pass | Stop rule |
|---|---|---|---|
| S0.1 | `ls .git/*.lock`; `git branch --show-current`; `git fetch`; HEAD = `ls-remote origin refs/heads/December-2026` = the release-prep commit | no lock; `December-2026`; equal | any difference → STOP |
| S0.2 | Day and time: Thu 17 Dec; not Sun/Wed/Fri; now ≥ 07:10Z; the plan avoids 11:40–12:10, 17:40–18:10, 23:50–00:10Z and 04:00–05:00Z | true | otherwise STOP |
| S0.3 | Suites §1.4 | green | any red → STOP |
| S0.4 | **Rollback targets, re-read now** ([COST §2], [COST.R] §10.2, [SECURE §1.4], [FROZEN.R] note 1, [FIX0.R] §6). For each: `"$W" deployments list -c <toml> \| tail -15` and record the latest version id in `$GL/targets.txt`. Re-read again right before each deploy step. | meridian-holdings **`b12dc029-1da4-44be-925d-e459b8fc049b`** · meridian-proxy `9253b611-341b-4c70-8e24-d2b3bc642553` · meridian-entities-api `e35d7c55-013f-4bf5-8bb2-a7d75fe60eca` · meridian-ops `d9c3c386-e6e1-45bd-afd9-26cc3a06d409` (the 5 Nov Secret Change version; no secret change since) · meridian-entities-enrich: record as read (no prior record) · meridian-control `0b832475…` (not touched; recorded only) | meridian-holdings ≠ `b12dc029…` → **STOP** (cursor fix and COST would not ship together, [COST §2]). Any other differs → record the new id as its target and continue |
| S0.5 | Hold method for S4–S10 ([COST §3], [COST.R] N5): record **"no `/run` caller active"**: holdings cron is Sunday-only until S10; nobody calls `/run`; `"App/Corporate Atlas/scripts/entities-enrich-boost-status.sh"` shows **Paused: YES** and the `ops_job_pause` row (pause_id 4, to 15 Jan) is open; `"App/Corporate Atlas/scripts/firds-seed-status.sh"` shows no run in progress | recorded in `$GL/hold.txt` | boost not paused → STOP. If the session must stop between S4 and S10 and cannot resume before **Sun 20 04:00Z**, set the switch (§6.3) |
| S0.6 | **D1 budget so far today.** `curl -s https://meridian-ops.navinmv1981.workers.dev/api/ops/cf/d1-today` (anonymous until S13; account-wide `rowsWritten`, `rowsRead`; analytics lag a few minutes; 0 D1 reads). **Do not open the console's Drift & Budget tab before S2**: on the old meridian-ops each load recounts `openfigi-status` (≈ 171k rows read, [SECURE §4]). | `W0` = rowsWritten, `R0` = rowsRead recorded | **Go/no-go §4.2** |
| S0.7 | **EXPLAINs required by the reviews** (0 rows read each; [PF.R] C1, [PF2.R] §3, [COST §3a].1). Run each as `D1R "EXPLAIN QUERY PLAN <statement>"` with literals `'S000000000'` / `'2026-09'`: **E1** `SELECT COUNT(*) AS n FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ?` · **E2** `DELETE FROM fund_holdings_monthly WHERE rowid IN (SELECT rowid FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ? LIMIT 1000)` · **E3** the R0b statement from `ma-dec-hld-cost-rollback.sql` (the `WITH x AS MATERIALIZED …` block, verbatim) | E1: `SEARCH fund_holdings_monthly USING COVERING INDEX idx_holdings_series_month (series_id=? AND report_month=?)` · E2: the subquery on `idx_holdings_series_month` (covering) + a rowid/`INTEGER PRIMARY KEY` lookup on the outer DELETE · E3: `SCAN e` (etf_master) + `SEARCH f USING COVERING INDEX idx_holdings_status_series_month (snapshot_status=? AND series_id=?)` + `SEARCH s USING COVERING INDEX idx_snapshot_series (series_id=?)` | **Any `SCAN` of `fund_holdings_monthly` or `fund_snapshot_monthly`** (E1/E2) → do not deploy holdings: take branch §6.4. E3 differs → the full rollback's R0b cost is unknown: STOP before S4 |
| S0.8 | **Holdings state** ([CURSOR.R] §7.2): `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key IN ('hold_all_jobs','etf_offset','last_run_status','etf_cursor_series','etf_cursor_stall','etf_tier_state')"` (PK, ≈ 6 rows) and R0 of the rollback file (`key >= 'offset_' AND key < 'offset\`'`, ≈ 6–10 rows) | `hold_all_jobs` = `false`; `etf_offset` = 163 + whatever 6 and 13 Dec added; no `etf_cursor_series`, no `etf_tier_state`; the six `offset_*` keys (AVEM 2026-05, BND 2026-06, BNDX 2026-07, IGLB 2026-08, MBB 2026-08, ONEQ 2026-08) — record all in `$GL/state-before.json` | `hold_all_jobs` = `true` → find out why first |
| S0.9 | **R-EXP1 before values** ([COST §5], [COST.R] Entities cond. 2): for the 5 sampled funds **SPY, QQQ, AGG, BND, MBB**: `curl -s https://meridian-entities-api.navinmv1981.workers.dev/api/exposure/etf/<T> \| jq -r .newest_stored_month` | recorded in `$GL/rexp1-before.txt` | — |
| S0.10 | **Proxy months before** ([COST §5]): for the same 5 funds, `/api/etf-holdings-stored?symbol=<T>` `report_month` and `/api/etf-changes?symbol=<T>` months (meridian-proxy) | recorded | — |
| S0.11 | Ops console baseline (Cases tab only; counts of open `job_missed` / `job_frozen` / `schedule_drift`) | recorded | — |
| S0.12 | Founder present, both terminals open (lane session + Founder's own Terminal), §2 printed | yes | — |

---

## 2. The step list (Thu 17 Dec)

Format per step: **Who · When · Command · Expected · Record · Check · Stop rule · Rollback.** Before every Worker deploy:
re-run `"$W" deployments list -c <toml> | tail -5`; the latest must equal the target recorded at S0.4 (or at the previous
step that changed it). If not, STOP and record. Rollback commands are those of §6 unless the step says otherwise.

### S1 — Front end: Pages → `December-2026` `/docs` (07:50Z, ≈ 30 min) — [SECURE §2] A, CLAUDE.md release path
- **Who:** [F] switches Pages; [L] verifies.
- **Before:** `git ls-tree HEAD docs/ | wc -l` = 12 (11 files + `.nojekyll`); `grep -c 'rel-20261217' docs/index.html` = 9.
- **Action [F]:** GitHub → `navinmv81/meridian-atlas` → Settings → Pages → Source branch **`December-2026`**, folder **`/docs`** → Save. Say "switched" with the time.
- **Check [L]** (wait for the Pages build, ≈ 1–3 min; repeat until all match):
  ```bash
  for f in index.html ma-etf.js ma-entities.js ma-13f.js ma-research.js ma-ops.js ma-modal.js ma-dcf.js ma-market.js ma-data.js ma-search.js; do
    a=$(curl -s "https://navinmv81.github.io/meridian-atlas/$f?nocache=$(date +%s)" | shasum -a 256 | cut -c1-16); b=$(shasum -a 256 "docs/$f" | cut -c1-16)
    [ "$a" = "$b" ] && echo "OK $f" || echo "DIFF $f"; done
  curl -s -o /dev/null -w '%{http_code}\n' https://navinmv81.github.io/meridian-atlas/.nojekyll      # 200
  curl -s https://navinmv81.github.io/meridian-atlas/index.html | grep -c 'v=rel-20261217'         # 9
  ```
- **Expected:** 11 × OK, 200, 9. Site home loads (hard refresh; `cache-control: max-age=600`). Ops console (still old meridian-ops) loads Cases / DQ; its Health tab shows "health source not deployed yet" — expected until S2 ([SECURE §2] A).
- **Record:** time switched, source commit, the 11 hashes → `$GL/pages.txt`.
- **Stop rule:** any DIFF after 15 min, or the site serves `README.md` (Jekyll; check `.nojekyll`) → roll back.
- **Rollback:** [F] Pages → `November-2026` `/docs` (live since 27 Nov at `7cdb345`, stamp `rel-20261127`). Deeper source: `October-2026` `/docs` at `98e830e`.

### S2 — meridian-ops (08:20Z, ≈ 25 min) — [SECURE §2] B, [FROZEN.R] release notes 1–4, [PF.R] F1/N4, [JOBS] code
- **Who:** [L]. **When:** only after S1 serves the new files (the console's new `?v=` stamp must not be requested earlier).
- **Before:** `"$W" deployments status -c App/Ops/wrangler-ops.toml` → `d9c3c386…` live; `"$W" versions list -c App/Ops/wrangler-ops.toml` still lists it; no secret change since 5 Nov ([FROZEN.R] N7). Record as **ops code target**.
- **Command:** `"$W" deploy -c App/Ops/wrangler-ops.toml`
- **Expected output:** `env.DB (meridian-etf)` + the toml's vars, no routes; bundle size as in the rehearsal dry run (§7 R2).
- **Record:** new version id = **ops-v1** (`$GL/targets.txt`).
- **Checks** ([SECURE §3] B, signed-in console, then anonymous curl; no hand D1):
  1. Health tab renders; DevTools: one `GET /api/ops/admin/jobs?view=health` (same origin, 200, `source: "meridian-ops"`, `rows_read` ≈ 491), no request to meridian-proxy.
  2. Drift & Budget: first load `openfigi-status` `cached: false` (≈ 171k reads, once), reload → `cached: true`, `rows_read` 1–2.
  3. `curl -s -o /dev/null -w '%{http_code}\n' https://meridian-ops.navinmv1981.workers.dev/api/ops/admin/jobs?view=health` → **302**.
  4. `curl -s -X POST https://meridian-ops.navinmv1981.workers.dev/api/ops/ingest/sweep -H 'X-Ops-Check: deadman' -d '{}'` → **401** `unauthorized`.
  5. Console script tags carry `?v=rel-20261217` (page source); hard refresh after 10 min if an old script was cached.
- **Stop rule:** any check fails after one re-run 60 s later (edge rollout lag, seen in FIX0.GO) → roll back.
- **Rollback:** `"$W" rollback d9c3c386-e6e1-45bd-afd9-26cc3a06d409 -c App/Ops/wrangler-ops.toml` (restores code **and** the 5 Nov secret set; no data step). The new console's Health tab then shows "not deployed yet" — also roll back Pages (S1) or accept that. Leaves ≤ 1 `openfigi-status` snapshot row (append-only, harmless).

### S3 — `OPS_INGEST_KEYS` with `firds-local` (08:45Z, ≈ 30 min) — [JOBS §2], [JOBS.R] G1.1–G1.3
- **Who:** [F] for every key step (the key is never printed, pasted or shown to Claude; the secret holds hashes only); [L] reads deployments.
- **Before [L]:** `"$W" deployments list -c App/Ops/wrangler-ops.toml | tail -5` → latest = **ops-v1**. Record ops-v1 as the **secret target**.
- **Commands [F]:** [JOBS §2] steps 1, 2 and 4 verbatim — key file `~/.meridian-secrets/firds-ops-ingest.env`; canonical map = the 7-entry 002b map + `firds-local` (the `node -e` checks print `old list plus one: [ 'firds-local' ]`); one put: `"$W" secret put OPS_INGEST_KEYS -c App/Ops/wrangler-ops.toml < "$W_JOBS/ops-ingest-keys.canonical-map.jobs.json"` (`W_JOBS=~/MeridianAtlas-work/ma-dec-ops-jobs`; note `$W` here is the wrangler path, the JOBS runbook's `$W` is the work folder).
- **Expected:** the put prints success; a new meridian-ops version (Secret Change). Record **ops-v2**.
- **Check [F]:** [JOBS §2] step 5: `OPS_JOB_ID=local.firds-weekly-seed node App/Ops/tests/ingest-contract.mjs auth` (wrong/missing key → 401) and `… validation` (`firds-local` key, invalid bodies → **400**; nothing written); re-probe each old emitter from its own key file (K-3: still authenticates). Never run `idempotency`.
- **Stop rule:** the canonical map and the key files disagree, or any old emitter fails auth → roll back the put.
- **Rollback:** `"$W" rollback <ops-v1> -c App/Ops/wrangler-ops.toml` (or re-put the 7-entry 002b map); delete the key file. FIRDS then runs unreported (one warning per run).

### S4 — COST migration, holdings held (09:15Z, ≈ 25 min) — [COST §3] steps 1–3, [COST §3a].3–4, [CR.R] M6, [COST.R] R3
- **Who:** [L]. **Hold:** S0.5 record in force from here to S10.
- **1 — pre-check** `App/ETF Refresh/migrations/ma-dec-hld-cost-1-precheck.sql`, statements **1a, 1b, 1c**, one `--command` each (≈ 2.4k, 2.4k, ≈ 10 rows read). Save the **1b JSON** to `$GL/cost-1b-headers.json` (the R3 header backup) and its sha256 to the release record.
  - **Expected:** 1a = exactly AVEM 2026-05 · BND 2026-06 · BNDX 2026-07 · IGLB 2026-08 · MBB 2026-08 · ONEQ 2026-08; 1c = exactly their 6 `offset_*` keys (and equal to S0.8).
  - **Stop:** anything else → STOP ([CR.R] M6). Nothing has changed; take branch §6.4.
- **2 — delete** `D1F "App/ETF Refresh/migrations/ma-dec-hld-cost-2-delete.sql"` (fail-closed: deletes only while the set has exactly 6 members).
  - **Expected:** `meta.changes` = **6**; `rows_written` ≈ 18. **Record** both.
  - **Stop:** `changes` ≠ 6 → STOP; run the pre-check again and report.
- **3 — post-check** `ma-dec-hld-cost-3-postcheck.sql` (3a; 3b with the 6 pairs from 1a; 3c) (≈ 1.6k + 6 + 10 rows).
  - **HARD GATE** ([COST.R] R3, [COST §3a].4): **3a n = 0 and 3b n = 0, and 3c = 1c.** Otherwise STOP: no reader and never the writer deploys after a failed gate.
- **Rollback:** optional R3 — restore the 6 headers from `$GL/cost-1b-headers.json` (rollback file R3, `INSERT OR IGNORE`, ≈ 18 writes). Not needed for correctness: with the old writer and old readers those months stay unserved and are re-fetched from row 0 on a later pass.

### S5 — meridian-proxy (09:40Z, ≈ 40 min) — [COST §3] 4a, [EXP.R] ETF cond. 2, [EXP3.R] §10, [SECURE §3] C
- **Who:** [L]. **Before:** deployments list → `9253b611…` (or the S0.4 record).
- **Command:** `"$W" deploy -c "App/ETF Refresh/wrangler.toml"`. **Expected:** `env.DB (meridian-etf)`; vars/routes as the dry run. **Record** proxy-v1.
- **Checks (all before S10 — there is no proxy-only rollback once the writer is live, [EXP.R] N6):** base `P=https://meridian-proxy.navinmv1981.workers.dev`; use `curl -s -D - -o /dev/null` for headers (a GET, not `-I`).
  1. [COST 4a] `$P/api/etf-holdings-stored?symbol=SPY` → `report_month` = SPY's newest header month. `$P/api/etf-changes?symbol=QQQ` → `current_month` / `previous_month` are header months. `$P/api/etf-holdings-stored?symbol=MBB&month=2026-08` → **404**.
  2. [EXP3.R] §10.1 cold miss `$P/api/etf-exposure?stock=NVIDIA&meta=fc` → 200, `x-exposure-cache: miss`, `x-exposure-budget: <n>/2500000`. Record n (real `rows_read`, ≈ 0.25M expected).
  3. §10.2 broad term `stock=A&meta=fc`, cold → record Δn. **If Δn > 750,000:** raise `EXPOSURE_CLAIM_RESERVE` before relying on the bound ([EXP3.R] N2) — a code change: record it and open it as a follow-up; do not change code in the go-live. This settles temp-table billing ([EXP.R] N1).
  4. [EXP.R] ETF cond. 2: `$P/api/etf-exposure?country=US&meta=fc` → 200, expected shape (≈ 0.24–0.39M).
  5. §10.3 repeat of check 2 → `x-exposure-cache: hit`, **no** `x-exposure-budget` header, same body bytes. (Double `miss` = edge cache absent: report it, do not roll back for it.)
  6. §10.4 meter row: `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key = 'exposure_meter_2026-12-17'"` → `f = {}` and `c` ≈ the sum of the n values.
  7. §10.5 F2: `$P/api/etf-exposure?stock=L%E2%80%99OREAL&meta=fc` → 200, `"query":"L'OREAL"` (one more miss, ≈ 0.25M).
  8. [SECURE §3] C: `curl -si $P/api/ops-health | head -5` → **410**, no `access-control-allow-origin`, body `gone: moved behind Access (MA-DEC-OPS.SECURE)`. Home page and ETF tab load.
  9. §10.6: never force a 503 — no burst, no meter edit.
- **Cost note:** checks 2–7 use ≈ 1.5M of Thursday's 2.5M exposure budget (≈ 1.0M stays for the public today). Each miss is metered, so this cannot breach the account limit beyond the meter's ceiling (§4).
- **Stop rule:** any of 1–5, 7, 8 fails → roll back the proxy **now** (the writer is not live).
- **Rollback:** `"$W" rollback 9253b611-341b-4c70-8e24-d2b3bc642553 -c "App/ETF Refresh/wrangler.toml"`. **This target is pre-daae367** (correlated-MAX exposure route, ≈ 1.9M rows per uncached exposure search, and it **reopens anonymous `/api/ops-health`**) — [EXP.R] N7 wording, [SECURE.R] C4. Founder avoids ETF-tab exposure searches while it is live.

### S6 — meridian-entities-api (10:20Z, ≈ 15 min) — [COST §3] 4b
- **Who:** [L]. **Before:** deployments list → `e35d7c55…`.
- **Command:** `"$W" deploy -c "App/Corporate Atlas/wrangler-entities-api.toml"`. Record **api-v1**. `EXP_CACHE_GEN` = `g4` → edge cache starts cold.
- **Check:** `curl -s https://meridian-entities-api.navinmv1981.workers.dev/api/exposure/etf/SPY` → 200; `newest_stored_month` same as or later than S0.9. Spot-check the other 4 sampled funds the same way.
- **Stop rule:** 404/500, or any `newest_stored_month` earlier than S0.9 → roll back.
- **Rollback:** `"$W" rollback e35d7c55-013f-4bf5-8bb2-a7d75fe60eca -c "App/Corporate Atlas/wrangler-entities-api.toml"` (allowed while the old writer is live).

### S7 — UIT link migration (10:40Z, ≈ 20 min) — [UIT.R] G1, G3, G4
- **Who:** [L]. Not 06:00–07:10Z, not in a freeze window. Holdings hold unchanged.
- **1 — pre-check** `D1F "App/Corporate Atlas/migrations/ma-dec-hld-uit-link-1-precheck.sql"` (P1–P5, ≈ 30 rows). Expect every EXPECT line (P1 n 4 / nulls 4; P2 DIA/MDY/QQQ/SPY with `series_id` NULL — **record P2**; P3 n 4; P4 n 0; P5 index list = the `etf_symbol` PK autoindex only).
- **2 — G3 (Entities PL condition):** `D1R "SELECT entity_id, COUNT(*) n, GROUP_CONCAT(etf_symbol) s FROM fund_entity_link WHERE entity_id IN (SELECT entity_id FROM fund_entity_link WHERE etf_symbol IN ('SPY','QQQ','DIA','MDY')) GROUP BY entity_id"` → exactly **4 rows, each n 1**.
- **3 — apply** `D1F "…/ma-dec-hld-uit-link-2-apply.sql"` → `changes` = **4**.
- **4 — post-check** `…-3-postcheck.sql` (Q1–Q4; Q2 equals P2 row for row except `series_id`).
- **Stop rule:** any EXPECT fails, or G3 ≠ 4 × n 1 → **do not apply** (it would merge holders); record and continue with S8 (the link is independent of the holdings chain).
- **Rollback:** `D1F "…/ma-dec-hld-uit-link-rollback.sql"` → `changes` 4. It does not remove exposure rows written by a later back-fill ([UIT.R] N5, accepted).

### S8 — Registry: JOBS #1–#5, #7 and DAYS F2 (11:00Z, must end before 11:40Z) — [JOBS §3], [JOBS.R] G1.4, G2, [DAYS.R] F2
- **Who:** [L] runs; [F] confirms the #7 list.
- **1 — pre-check** `D1F App/Ops/migrations/registry-2026-12-jobs-precheck.sql` (≈ 50 rows): `needs_change = 1`, `applied_events = 0` on all 18 rows; FIRDS `observed_since` it would set = **2026-12-20T10:30:00Z** ([JOBS.R] Q1 table: correct for any apply before Sun 20 10:59Z).
- **2 — [F] confirms the #7 list** (13 completed one-offs in the file header). To keep one, delete its block in `registry-2026-12-jobs-apply-manual.sql` first (and say so in the record).
- **3 — apply** `registry-2026-12-jobs-apply.sql`, then `registry-2026-12-jobs-apply-manual.sql`.
- **4 — DAYS F2:** `D1F App/Ops/migrations/registry-2026-12-holdings-days-apply.sql` (Appendix A, release-prep P7) → `cf.meridian-holdings` `intended_schedule.exprs` = `["0 4 * * sun,wed,fri"]`, one audit event.
- **5 — post-check** `registry-2026-12-jobs-postcheck.sql` → `done = 1`, `events = 1` on every applied row; DAYS F2 post-check → the new expression, events 1.
- **Stop rule:** any row not `done` → run the rollback for the whole step and STOP the JOBS chain (S11, S12). If DAYS F2 fails, do not deploy holdings (S10) until it is fixed.
- **Rollback:** `registry-2026-12-jobs-rollback.sql` (restores each field from its event's pre-image, only on rows still holding this packet's values; rolling back #5 means FIRDS events get 403 → also roll back S11's FIRDS switch). DAYS F2: its rollback file. **If holdings is not deployed today, DAYS F2 must be rolled back the same day** (else Fri 18 04:00 is expected and becomes a false `job_missed`).
- **Sweep check** ([JOBS §4], passive): at the next health-check sweep (12:00 or 18:00 London) — bootstrap has no slots and no new `job_missed`; FIRDS slots before `observed_since` are `unobserved`; expbf 15–21 Nov `unobserved`.

*Freeze 11:40–12:10Z: no action. The 12:00 London health-check sweep runs.*

### S9 — meridian-entities-enrich (12:15Z, ≈ 20 min) — [SECURE §2] D, [PF.R] C2, [DAYS.R] §4 step 3, [PF] F3/N1
- **Who:** [L]. **Window:** never 05:50–07:10Z. **Before:** deployments list → record as **enrich target** (re-read now, after S3, [SECURE.R] C4).
- **Command:** `"$W" deploy -c "App/Corporate Atlas/wrangler-entities-enrich.toml"`
- **Expected output:** bindings include **`env.OPS (meridian-ops)`** (service binding) and `env.DB`; crons `0 6 * * *`, `50 6 * * *` (unchanged; account still 4 of 5). Record **enrich-v1**.
- **Checks:** now — none live (it runs at 06:00/06:50). Next 06:00Z (Fri 18, observe only, §5): `[entities-enrich] dead-man check: HTTP 200` (or 201 raised); expbf skips Friday (`out_of_window`); Phase 1 and heartbeats unchanged.
- **Stop rule:** `env.OPS` missing from the output → roll back now.
- **Rollback:** `"$W" rollback <enrich target> -c "App/Corporate Atlas/wrangler-entities-enrich.toml"` outside 05:50–07:10Z. **Never while holdings runs Wed/Fri** ([DAYS.R] Q6: it reopens the ≈ 114k Wed/Fri write path) — roll back the holdings trigger first (§6.2). After S13, an older enrich without the binding cannot read `d1-today` through Access and skips expbf (fails closed): remove the Access paths first if expbf must run.

### S10 — meridian-holdings: code + cron (12:35Z, ≈ 30 min) — [COST §3] 5, [DAYS.R] §4 steps 4–5, [UIT.R] G2, [CURSOR.R] §7.3
- **Who:** [L]. **Gates that must already be green:** S0.7 E1/E2 (no SCAN), S4 hard gate, S5 and S6 checks, S8 DAYS F2 done.
- **Before:**
  1. Deployments list → **`b12dc029…`** still latest (else STOP).
  2. **G2 (ETF PL condition):** `D1R "SELECT ticker, cik, series_id FROM etf_master WHERE ticker IN ('SPY','DIA','MDY') ORDER BY ticker"` → DIA `0001041130|C0001041130`, MDY `0000936958|C0000936958`, SPY `0000884394|C0000884394`. Mismatch → deploy only if the Main Lane accepts those 3 funds erroring each pass (fail closed, no data harm); record the decision.
  3. Pipeline file sha256 = `PREFLIGHT2_PIPELINE_SHA` (`a66883a4…ca24`, `uit-build.test.mjs`); `git diff 9006cbe HEAD -- "App/ETF Refresh/src/holdings-pipeline.js"` empty.
- **Command:** `"$W" deploy -c "App/ETF Refresh/wrangler-holdings.toml"`
- **Expected output:** `env.DB (meridian-etf)`, `OPS_INGEST_URL`, `OPS_EMITTER ("holdings-cf")`; schedule **`0 4 * * sun,wed,fri`**; observability enabled (P5). Record **holdings-v1**.
- **Checks:**
  1. **F5:** the deploy output and the Ops console Schedules view show `0 4 * * sun,wed,fri`; the account still has **4 of 5** cron triggers.
  2. Anonymous: `GET /` → 200 `Holdings Pipeline Worker`; `GET /status` → 200 text; `GET /run` → 401. Do not call `/run` yet.
  3. The hold ends here (clear `hold_all_jobs` only if §6.3 set it). Record the time.
- **Stop rule:** the deploy is rejected (bad cron) → the old trigger and code are still live: STOP the holdings chain, roll back DAYS F2 (S8), keep the readers (M2 correct with the old writer). Any check fails → full holdings rollback §6.2.
- **Rollback:** §6.2 (trigger first, then code, then the COST data step before any old-code run). **Readers-only rollback is now forbidden** ([CR.R] M4).
- **Soft point of no return:** from here a rollback needs the COST data step (§6.1).

### S11 — FIRDS agent and boost agent switch (13:05Z, ≈ 25 min) — [JOBS §5, §6], [JOBS.R] G1.5–G1.6, G2, G6
- **Who:** [F] (own Terminal). Never while a FIRDS run is in progress; never on a Sunday before 11:00 London. **Same session as S8 #5 and before Sun 20 10:30Z** ([JOBS.R] G2).
- **FIRDS:** `"App/Corporate Atlas/scripts/firds-seed-status.sh"` (idle) → `"App/Corporate Atlas/scripts/firds-seed-install.sh"` → `plutil -p ~/Library/LaunchAgents/com.meridianatlas.firds-weekly-seed.plist | grep -E 'firds-local-seed|OPS_TRIGGER'`.
  Expected: `Ops reporting: key file present`; ProgramArguments end `scripts/firds-local-seed.mjs`; `OPS_TRIGGER => launchd`; schedule unchanged (Sunday 11:00 local).
- **Boost (stays paused):** `ls -la "App/Corporate Atlas/.entities-enrich-boost-paused"` (exists) → `"App/Corporate Atlas/scripts/entities-enrich-boost-install.sh"` → `plutil -p ~/Library/LaunchAgents/com.meridianatlas.entities-enrich-boost.plist | grep -E 'boost-run|Hour'` → runner `scripts/entities-enrich-boost-run.mjs`, hours 11 and 17 at :50; the flag still exists after. (The installer refuses unless the Mac's zone is `Europe/London`.)
- **Check:** the P6 test (§1.3) passes against the new plist: `node --test "App/Corporate Atlas/tests/firds-ops-seed.test.mjs"`.
- **Stop rule:** wrong path or missing key line → roll back that agent.
- **Rollback:** `SEED_SCRIPT_REL=firds-local-seed.mjs "App/Corporate Atlas/scripts/firds-seed-install.sh"`; `RUN_SCRIPT_REL=entities-enrich-boost-run.mjs "App/Corporate Atlas/scripts/entities-enrich-boost-install.sh"`.

### S12 — Case clean-up (13:30Z, ≈ 30 min) — [JOBS §7], [JOBS.R] G1.7, G3
- **Who:** [L] runs; [F] confirms counts.
- **1 — pre-check** `D1F App/Ops/migrations/cases-2026-12-cleanup-precheck.sql` (≈ 2–3k rows). First result: per group `n` and refs; second: real boost misses (stay open). Expect G1 ≥ 73 and G2 ≥ 24 (more since 1 Dec: boost slots 1–2 Dec; bootstrap 6 a day until S8 #1), G3 7, I1–I4 as listed.
- **2 — [F] confirms** the counts and which of I1–I4 to apply (I1 → fixed, I2 → superseded, I3/I4 → transient). I1/I2 only because S8 #1 is applied.
- **3 — render and apply:** `node App/Ops/tools/case-cleanup.mjs --apply --G1 <n> --G2 <n> --G3 <n> --with I1,I2,I3,I4 --out App/Ops/migrations/cases-2026-12-cleanup-apply.sql` then `D1F App/Ops/migrations/cases-2026-12-cleanup-apply.sql`. A group whose live count changed writes nothing: re-run the pre-check and re-render. (The rendered file is a release artefact: commit it in S18.)
- **4 — post-check** `cases-2026-12-cleanup-postcheck.sql` → G1–G3 `dismissed/false_positive = n`; I1–I4 `resolved/<code>`.
- **Rollback:** `cases-2026-12-cleanup-rollback.sql` (reopens exactly these cases with a `reopened` event; they then need closing by hand).

### S13 — Access paths (14:00Z, ≈ 15 min) — [SECURE §4], [SECURE.R] C5, [DAYS.R] F3
- **Who:** [F] dashboard. **Only after S2** (and after S9, so expbf reads `d1-today` through the `OPS` binding, not the URL).
- **Action:** Zero Trust → Access → Applications → the existing **meridian-ops** app → add the 4 paths on `meridian-ops.navinmv1981.workers.dev`: `api/ops/budget-risk`, `api/ops/openfigi-status`, `api/ops/cf/d1-today`, `api/ops/cf/invocations`. Do **not** add `api/ops/ingest`, `api/ops` or the bare host.
- **Checks [L]** (anonymous curl, no cookie): the 4 GETs → **302**; `POST /api/ops/ingest/sweep` and `/api/ops/ingest/run-event` with no key → **401 JSON** (proves ingest stays outside Access); `GET /api/ops/admin/console` → 302. Signed-in console: Drift & Budget loads all four panels.
- **Note:** from here S0.6's anonymous `d1-today` curl returns 302: read budget figures from the signed-in console (the openfigi snapshot is cached ≤ 720 min, ≈ 1 read).
- **Rollback:** remove the 4 paths (instant).

### S14 — Manual holdings `/run` (14:20Z, ≈ 30 min) — DML-1204-5 (observation), [DAYS.R] §4 step 6, G-CPU, [UIT.R] G7
- **Gate first (§4.2 W-gate and R-gate at this moment).** Thursday limit is **15,000** (R2); expected writes ≤ 17.5k.
- **Who:** [L] starts the tail; [F] sends the request.
- **[L]:** `"$W" tail meridian-holdings --format pretty | tee "$GL/holdings-run-tail.txt"` (leave running).
- **[F]:** load the run secret from `App/ETF Refresh/.env.holdings-run` in your own Terminal (`set -a; . "App/ETF Refresh/.env.holdings-run"; set +a`), then
  `curl -s -X POST -H "X-Holdings-Run-Secret: $<RUN_SECRET_VAR>" https://meridian-holdings.navinmv1981.workers.dev/run` → `{"ok":true,"message":"Pipeline triggered"}`; `unset` the variable.
- **Expected:** the run ends within ≈ 1–2 min ([DAYS.R] Q3); tail shows outcome **`ok`**, no `exceededCpu` (G-CPU), no `EDGAR submissions fetch failed: 403` (G7).
- **Stop rule:** `exceededCpu`, an exception outcome, or no end event within 15 min → hold (`§6.3`) and take the holdings rollback decision at S17.

### S15 — Run checks (14:50Z, ≈ 50 min) — [DAYS.R] §4 step 6, [CURSOR.R] §7.5, [FROZEN.R] note 5, [COST §5], [UIT.R] G6, [PF.R] N4
Read the end event and state (≈ 20 rows): `D1R "SELECT event_type, rows_written, items_attempted, items_progressed, detail FROM ops_job_run WHERE job_id = 'cf.meridian-holdings' AND started_at >= '2026-12-17T07:00Z'"` and
`D1R "SELECT key, value FROM holdings_pipeline_state WHERE key IN ('writes_today_2026-12-17','etf_offset','etf_cursor_series','etf_cursor_stall','etf_tier_state','last_run_status','hold_all_jobs')"`.

| Check | Pass |
|---|---|
| Heartbeat `write_limit` = 15000; counter `writes_today_2026-12-17` ≤ 17,500 | yes |
| `detail.tier` lists ≤ 10 tickers | yes |
| `detail.cursor_fallback = 'unset'` (first new-code run; starts at the old `etf_offset`) and `etf_cursor_series` is written and names the fund at the new `etf_offset` | yes; record both (if `etf_master` order changed since the old save, the run inherits the old position once — note it) |
| `detail.held` set ⇔ the next run starts on that fund | record `held` |
| No header for the held fund: `SELECT 1 FROM fund_snapshot_monthly WHERE series_id = ? AND report_month = ?` (PK) for its `offset_*` key month | no row |
| c: for each fresh full month in `per_etf`, `w` / rows inserted | ≈ 9.0 (record each ratio) |
| Any of the 6 legacy months resumed: that month all `'complete'` and has a header | yes |
| P1 / P3 / P6 months = newest header month with complete rows, for the 5 sampled funds (proxy, as S0.10) | equal |
| R-EXP1 `newest_stored_month` for the 5 funds (entities-api) | same or later than S0.9; never earlier |
| Ops: no `job_frozen` for a held-with-progress, tier-progress or stale-delete-progress run. A `job_frozen` with a logged `Not deleting the next … stale rows` and `stale_rows_deleted` = 0 is **expected** ([PF.R] N4); a held run with `w = 0` raising a case is **correct** ([FROZEN.R] note 5) | as stated |
| `detail.no_filings` no longer lists SPY / DIA / MDY when the cursor or tier reaches them; surrogates absent from `errors` ([UIT.R] G6/G7). Usually **not reached** today (positions ≈ 99/138/177): record the expected run from `etf_cursor_series` | recorded |
| Account writes now (signed-in Drift & Budget) | within §4 projection |

- **Stop rule:** any fail other than "not reached" → §6 decision at S17 (full holdings rollback is the default for wrong months served or R-EXP1 regressing).

### S16 — Manual FIRDS run — gated, default SKIP (15:45Z, ≈ 45 min) — DML-1205-6, [JOBS.R] F1/G5
- **Gate:** §4.2 R-gate with step cost 0.40M (planning figure; the ingest's reads are unmeasured). Under the worst-case model this gate **does not pass** on a normal go-live day (§4.4), so the default is **skip**; observation stays Sun 20 11:00Z (§5). Run it only if the gate passes as written, or the Founder explicitly accepts the open item in §4.4 at the time.
- **If run — [F]:** `cd "App/Corporate Atlas" && node scripts/firds-local-seed.mjs` (no `OPS_TRIGGER` → trigger `manual`, no slot claimed; INSERT OR IGNORE on the same weekly file is idempotent).
- **Checks:** `logs/firds-seed.log` one `success` line (usual format, deltas +20…+250); `logs/firds-seed-heartbeat.log` `start` and `success` HTTP 201; outbox `logs/ops-outbox/firds-weekly-seed.jsonl` empty; Ops Jobs: a `local.firds-weekly-seed` run with `trigger: manual`, **record `rows_read`** (first real measurement, [JOBS §9.3]); no FIRDS case.
- **Rollback:** none needed (no slot, idempotent writes). A failure gives a `job_failed` sev3 case — investigate before Sunday.

### S17 — End-of-day decision (16:45Z) [F+L]
Keep or roll back, using S1–S16 results. Keep = all hard checks passed. Roll back = §6 (full or partial), started **before 23:50Z** and never in 17:40–18:10Z. If keeping, write the watch-list owners (§5) into the release record.

*Freeze 17:40–18:10Z: no action.*

### S18 — Records (18:15Z, ≈ 45 min) [L], per the release packet's Control and write ownership
1. **Release Ledger December** rows (one per production change, with old → new version, UTC time and rollback): Pages; meridian-ops code (ops-v1) and secret (ops-v2); COST migration (6 headers; 1b backup sha); meridian-proxy; meridian-entities-api; UIT link (4 rows); registry (JOBS #1–#5, #7; DAYS F2); meridian-entities-enrich; meridian-holdings code + cron; FIRDS + boost LaunchAgents; case clean-up (counts); Access paths; manual `/run` (observation, counter); manual FIRDS (if run).
2. **CLAUDE.md Environment Truth:** DEPLOY_BRANCH → `December-2026` `/docs` (source commit, stamp `rel-20261217`), rollback source `November-2026` `/docs` at `7cdb345`; release path gains "set `CONSOLE_RELEASE_STAMP` with the `index.html` stamps; deploy meridian-ops after Pages" ([SECURE.R] C2); holdings cron line `0 4 * * sun,wed,fri`, count 4 of 5 ([DAYS.R] F8); the December Worker versions and rollback ids; LOCAL_MASTER branch line.
3. Commit the rendered `cases-2026-12-cleanup-apply.sql` and the records (explicit paths, never `git add -A`); push; `ls-remote`.
4. Release report: every recorded id, count and check result; the S0.4 targets; open follow-ups (§5.3).

---

## 3. Per-step summary (who · version/id to record · rollback)

| Step | Who | Record | Rollback (detail in the step / §6) |
|---|---|---|---|
| S1 Pages | F, L | switch time, 11 hashes | Pages → `November-2026` `/docs` |
| S2 meridian-ops | L | ops-v1 (target `d9c3c386…`) | `rollback d9c3c386…` (code + 5 Nov secrets) |
| S3 OPS_INGEST_KEYS | F | ops-v2 (target ops-v1) | `rollback <ops-v1>` or re-put 002b map; delete key file |
| S4 COST migration | L | 1a/1b/1c, changes 6, 3a/3b/3c | R3 from 1b backup (optional) |
| S5 meridian-proxy | L | proxy-v1, n values, meter row | `rollback 9253b611…` **only before S10** |
| S6 meridian-entities-api | L | api-v1, R-EXP1 values | `rollback e35d7c55…` **only before S10** |
| S7 UIT link | L | P2, G3, changes 4 | link rollback SQL (changes 4) |
| S8 registry | F+L | #7 list, done/events | jobs rollback SQL; DAYS F2 rollback SQL |
| S9 enrich | L | enrich-v1, `env.OPS` | `rollback <enrich target>` (never alone while holdings is Wed/Fri) |
| S10 holdings | L | holdings-v1, schedule, G2 | §6.2 trigger-first |
| S11 LaunchAgents | F | plist lines | `SEED_SCRIPT_REL=…` / `RUN_SCRIPT_REL=…` installs |
| S12 cases | F+L | n per group | cases rollback SQL |
| S13 Access | F | 4 paths | remove the 4 paths |
| S14–S16 runs | F, L | heartbeat, counter, tail, rows_read | none (observation); holdings → §6 |

---

## 4. Budget sheet — Thu 17 Dec

### 4.1 Per step (estimates; "inside meter" reads are bounded by the exposure meter's own ceiling)
| Step | Writes | Cum. writes | Reads | Cum. reads (non-exposure) | Source |
|---|---|---|---|---|---|
| S0 (state, R0, EXPLAINs, R-EXP1 ×5, proxy months ×10, G-reads) | 0 | 0 | ≈ 15k | 15k | EXPLAIN 0 rows ([COST.R] Q3) |
| S1 Pages | 0 | 0 | 0 | 15k | — |
| S2 meridian-ops (openfigi first load, Health) | ≈ 4 | 4 | ≈ 172k | 187k | [SECURE §6] |
| S3 secret + probes | 0 | 4 | 0 | 187k | `auth`/`validation` record nothing |
| S4 COST migration | ≈ 18 | 22 | ≈ 7k | 194k | [COST.R] N7, [CR.R] §7 |
| S5 proxy checks (NVIDIA, A, US, L’OREAL misses; months; meter) | ≈ 10 (meter) | 32 | ≈ 1.5M **inside meter** + ≈ 5k | 199k | [EXP3.R] §6, [EXP.R] §3.3 |
| S6 entities-api check | 0 | 32 | ≈ 10k (cold R-EXP1) | 209k | [CR.R] §4 |
| S7 UIT link | ≈ 8 | 40 | ≈ 50 | 209k | [UIT.R] Q4 |
| S8 registry (JOBS + F2) | ≈ 100 | 140 | ≈ 250 | 209k | [JOBS §8] |
| S9 / S10 deploys (+ G2) | 0 | 140 | ≈ 5 | 209k | — |
| S11 LaunchAgents | 0 | 140 | 0 | 209k | — |
| S12 cases (G1/G2 above ASSESS's 73/24) | ≤ 1,500 | 1,640 | ≈ 3k | 212k | [JOBS §8] (≈ 2 rows/case with indexes) |
| S13 Access probes | 0 | 1,640 | 0 | 212k | 302 before the Worker |
| S14 holdings `/run` | ≤ 15,000 + 2,000 overshoot + 500 uncounted = **17,500** | 19,140 | ≤ 260k | 472k | [DAYS] §3.1–3.2, [PF.R] Q2 |
| S15 checks | 0 | 19,140 | ≈ 20k | 492k | — |
| S16 FIRDS (only if gated in) | ≤ 1,000 | 20,140 | ≤ 400k (unmeasured ingest) | 892k | [DAYS] §3.2 FIRDS row |
| **Go-live total** | **≈ 19.1k (≈ 20.1k with FIRDS)** | | **≈ 0.49M non-exposure (≈ 0.89M with FIRDS) + ≈ 1.5M inside the meter** | | |

Other writers the rest of the day after S0 (not go-live): Ops ingest/sweep ≤ 600, exposure meter ≤ 2,500, site/admin ≤ 200 → **3.3k**.
Other readers after S0: exposure meter ceiling **3.25M + 0.2M refusals** for the whole day (our S5 checks count inside it), Ops ≤ 74k, site ≈ 0.3M (estimate) → **≈ 0.374M non-exposure** ([DAYS] §3.2 Tue/Thu/Sat column).

### 4.2 Go / no-go gates (hard limits 100k writes, 5M reads, account-wide, DML-1203-1)
- **W-gate at S0:** `W0` (rows written so far today, after the 06:00 expbf) + 19.1k (go-live) + 3.3k (rest of day) + 5k margin ≤ 100k → **GO if `W0` ≤ 72,000.**
  - 72,000 < `W0` ≤ 88,000 → GO **without** S14 and S16 (−18.5k); the first observation becomes Fri 18 04:00Z.
  - `W0` > 88,000 → **NO-GO** for every D1 step (S4, S7, S8, S12, S14, S16). The Main Lane / Founder picks a new date (not Sun/Wed/Fri). Expected `W0` is ≈ 20–30k: expbf steady state ≈ 16k a run after the back-fill ([DAYS.R] Q6).
- **R-gate at S0 and before S14 and S16:** let `N` = rows read so far today minus the exposure meter's committed `c` (non-exposure reads so far). Worst case for the rest of the day = `(3.45M − c)` + 0.374M + the step costs still to come. Proceed only if **`N` + remaining non-exposure go-live reads ≤ 1.026M** (= 4.85M − 3.45M − 0.374M; 0.15M margin under 5M).
  - At S0: remaining go-live non-exposure ≈ 0.48M (without S16) → **GO if `N` ≤ 0.54M** (expected ≈ 0.15–0.35M: expbf 114–244k measured, site morning).
  - Before S14: `N` + 0.26M ≤ 1.026M.
  - Before S16: `N` + 0.40M ≤ 1.026M (see §4.4).
- **W-gate before S14 and S16:** current `rowsWritten` + that step's writes + remaining go-live writes + 3.3k ≤ 95k.

### 4.3 Thursday worst case, for the record
Writes: DAYS Tue/Thu/Sat worst ≈ 81.3k (expbf at its 75k total-day bound) + go-live 19.1k ≈ **100.4k** → over 100k **only** if expbf wrote at its bound today; the S0 W-gate measures the real figure first (PREFLIGHT.REVIEW Q2's 1,200 margin, [PF.R] N6). Reads: DAYS ≈ 4.15M + go-live non-exposure 0.49M ≈ **4.64M** (0.89M with FIRDS → ≈ 5.04M, see §4.4).

### 4.4 Open item — the manual FIRDS run does not fit the worst-case read model
With S16, Thursday's worst-case reads are ≈ 5.04M: the exposure meter at its full ceiling (3.45M) + DAYS's other readers + go-live 0.89M. By S16, `N` is ≈ 0.6–0.8M, so `N` + 0.40M exceeds 1.026M and the gate fails. The run is useful (first real FIRDS `rows_read`), but it is not provably safe on go-live day unless the public uses most of the exposure budget less than its ceiling. **Default here: skip; Sun 20 11:00Z is the first observation, with a named owner (§5).** For the review / Founder: either keep the default, or accept a gate on observed exposure use at S16 (e.g. meter `c` + 1.0M headroom), recorded as a decision.

### 4.5 Sunday 20 Dec (first Sunday on new code) — for the watch list
Writes ≈ 89.8k worst ([DAYS] §3.1: holdings 82.5k + enrich 3k + FIRDS 1k + Ops 0.6k + meter 2.5k + site 0.2k) → the **Cloudflare 80 % writes alert is expected** (it fired on 6 Dec too, DML-1206-4). Reads ≈ 3.01M worst; exposure Sunday ceiling **1.75M** ([EXP3.R] N1).

---

## 5. Watch list after go-live (freeze from Fri 18; observe, do not change)

### 5.1 Dated checks
| When (UTC) | What | Pass / expected | Owner |
|---|---|---|---|
| Thu 17 22:00 London | health-check sweep runs; open sev1/sev2 count | no new false case | Founder (glance) |
| **Fri 18 04:00** | first **Wed/Fri cron** (55k) on new code ([DAYS.R] §4 step 7, [CURSOR.R] §7.6) | end event `ok`; `write_limit` 55000; counter ≤ 57.5k; no `cursor_fallback`; starts exactly at `etf_cursor_series`; tail/Workers Logs: no `exceededCpu` (G-CPU); no false `job_frozen`; c ≈ 9.0 | Main Lane (Fri morning) |
| Fri 18 06:00 | entities-enrich: dead-man `HTTP 200` (or 201); expbf **skipped** (`out_of_window`, Fri in `[0,1,3,5]`); Phase 1 heartbeats unchanged ([SECURE §3] D) | as stated | Main Lane |
| Fri 18 (day after) | exposure meter `c` vs `d1-today` rows read; any `exhausted` / route 500 ([EXP3.R] §10.8, N3); ETF tab: one search, `localStorage.maEtfExposureTermsToday` holds today's term (§10.7) | consistent | Main Lane |
| Sat 19 06:00 | **first back-fill day after the link migration** ([UIT.R] G5): expbf lists the 4 UIT holder-months; coverage rows for the 4 `entity_id`s; writes ≤ ≈ 1,050 | as stated | Main Lane |
| **Sun 20 04:00** | holdings **80k** run; **Cloudflare 80 % writes alert expected** (do not act on it alone); counter ≤ 82.5k; account writes < 100k | as stated | Founder (alert), Main Lane (Mon) |
| **Sun 20 11:00** | **first scheduled FIRDS run on new code** ([JOBS §9], [JOBS.R] G5): one `success` line; `start`/`success` HTTP 201; outbox empty; slot `2026-12-20T11:00Z` **on_time**; **record `rows_read`** (compare ≈ 401k old counting); no FIRDS case. Not run → `job_missed` sev2 after 23:00Z | as stated | **Founder at ≈ 11:30Z** (log file + console, 5 min); Main Lane Mon 21 |
| Sun 20 | exposure meter `c` vs the Sunday ceiling **1.75M** ([EXP3.R] N1) | ≤ 1.75M | Main Lane (Mon) |
| Mon 21 04:00 | entities-seed (needs 65k counter headroom; holdings does not run Monday) | runs | Main Lane |
| Mon 21 | R-EXP1 `newest_stored_month` for the 5 funds vs S0.9 ([COST §5]); P1/P3/P6 = header months | same or later; equal | Main Lane |
| First run reaching SPY/DIA/MDY (named at S15) | [UIT.R] G6/G7: SPY/MDY 1 feed fetch + 2 reads, 0 writes, not in `no_filings`; DIA same unless its Oct NPORT-P is filed (≈ 30 Dec); QQQ loads 2026-09 on EFTS | as stated | Main Lane |
| Every Wed/Fri/Sun | per-run c ≈ 9.0; tier ≤ 10; counter within limit + 2.5k; [PF.R] N6: Tue/Thu/Sat 15k margin rests on expbf ≈ 75k — watch Drift & Budget | as stated | Main Lane |

### 5.2 Ops cases — expected vs not
| Case | Expected? |
|---|---|
| `job_frozen` on `cf.meridian-holdings` for a held-with-progress run, a tier run with progress, or a delete-only run with `stale_rows_deleted > 0` | **Not expected** ([FROZEN.R], [PF.R] F1, [PF2.R] N4) |
| `job_frozen` for a held run with `w = 0`, or a budget-stop before the first chunk (`stale_rows_deleted` absent) | **Expected and correct** ([FROZEN.R] note 5, [PF.R] N4) |
| `job_missed` for Wed/Fri holdings slots | Not expected (DAYS F2 applied); if seen, check S8 |
| `job_missed` for `cf.meridian-bootstrap`, boost (paused), expbf 15–21 Nov | Not expected (registry #1, #3, #4) |
| `sweep_stale` sev2 | **Expected if the Mac is off, asleep at 22:00 London past a 06:00Z check, or the health-check is paused** ([SECURE.R] C3, findings 17–18). The dead-man checks once a day at 06:00Z; threshold 12 h; ≤ 36 h latency; it auto-clears at the first 06:00Z check after the sweep reports again |
| False `job_missed` after a boost resume (by 15 Jan) | Not expected if registry #4 and S11 are done before the flag is removed ([JOBS.R] G6) |

**Silencing `sweep_stale` on purpose** (planned Mac downtime, holidays in the freeze) — [SECURE §5] kill switches, in order:
(1) an `ops_job_pause` row for `local.health-check` covering the away window (a D1 write: its own approved step, not in a freeze window); (2) `OPS_DEADMAN_ENABLED = "false"` in `App/Ops/wrangler-ops.toml` `[vars]` + a meridian-ops deploy; (3) accept the case and let it auto-clear. `App/Ops/scripts/health-check-pause.sh` pauses the local watchdog **without network activity**, so it **raises `sweep_stale` within ≤ 36 h** unless (1) or (2) is in place.

### 5.3 Follow-ups recorded at go-live (not gates)
COST R2 (resume offset from stored count) · CURSOR C3 (repeatable D1a orphan-key / NULL-row check) and F5 header comment · EXPOSURE N4 totals, January `entity_exposure_monthly`, raise `EXPOSURE_CLAIM_RESERVE` if S5 Δn > 750k, dashes/look-alikes (EXP2 N6) · UIT N1/N2/N3 · JOBS §10 root-copy deletion + `firds-wrangler-cause` repoint + registry `source_path` · SECURE R1 (`ops_snapshot` table), R2 (clear `sweep_stale` on sweep), R3 (Drift "as of", stale comments, `data_proxyGet`) · FIX0 N5 dead hops · DAYS F7 Monday seed reads · PF2 N-a, N-c · the 4 deferred index drops (January, DML-1203-8) · boost resume decision by 15 Jan.

---

## 6. Abort and full rollback

### 6.1 Point of no return
There is **no hard point of no return**: every change has a rollback. Two **soft** points narrow the options:
1. **S10 (holdings writer live).** From here a readers-only rollback is forbidden ([CR.R] M4), and a full rollback needs the COST data step (R0/R0b/R1/R2) before any old-code run. Its write cost is ≤ 2 writes per row of each header-less held month (≤ 8,800 rows per held fund-month at cap 88; typically 1–2 held months ≈ ≤ 35k writes): plan it on a day with headroom, or set the hold and run it the next UTC day — always before the next old-code run.
2. **Sat 19 06:00Z (first back-fill with UIT links).** After it, the 4 UITs' exposure rows exist; the link rollback does not remove them ([UIT.R] N5); a separate reviewed DELETE would.

### 6.2 Full rollback order (to `November-2026` `/docs` + previous Workers + old cron)
Run outside 05:50–07:10Z, the freeze windows and 04:00–05:00Z. Re-read each Worker's deployments list first.

| # | Action | Why this position |
|---|---|---|
| 1 | If a holdings run is in progress or due before step 4 finishes: set the hold (§6.3) | [DAYS.R] §4 rollback 1 |
| 2 | **Holdings trigger first:** `mkdir -p "$GL/rb-b3a9be8" && git archive b3a9be8 "App/ETF Refresh" \| tar -x -C "$GL/rb-b3a9be8"` then `"$W" triggers deploy -c "$GL/rb-b3a9be8/App/ETF Refresh/wrangler-holdings.toml"`; confirm the schedule shows `0 4 * * sun` | `wrangler rollback` does not restore crons ([DAYS.R] F6); the old 80k code must never fire on Wed/Fri ([DAYS.R] §4). `b3a9be8` is the source of `b12dc029` |
| 3 | **Holdings code:** `"$W" rollback b12dc029-1da4-44be-925d-e459b8fc049b -c "App/ETF Refresh/wrangler-holdings.toml"` | writer before readers ([CR.R] M4, [COST §4]) |
| 4 | **COST data step, before any old-code run:** rollback file R0 and R0b (record the form, R0b-C; R0b-D only if an older header-less month is suspected), R1 once per pair of the union (≈ 2 writes/row), R2 for the same union (expect 0 each), re-run R0b (expect no rows; else R1/R2 it and repeat) | [COST.R] R1, [COST §4] |
| 5 | Registry DAYS F2 rollback (`intended_schedule` back to `0 4 * * sun`) | [DAYS.R] §4 rollback 4 |
| 6 | **meridian-proxy:** `"$W" rollback 9253b611-341b-4c70-8e24-d2b3bc642553 -c "App/ETF Refresh/wrangler.toml"` — reopens anonymous `/api/ops-health` and the ≈ 1.9M-row uncached exposure route; Founder avoids ETF-tab exposure searches | [COST §4] 3, [SECURE.R] C4, [EXP.R] N7 |
| 7 | **meridian-entities-api:** `"$W" rollback e35d7c55-013f-4bf5-8bb2-a7d75fe60eca -c "App/Corporate Atlas/wrangler-entities-api.toml"` | after the proxy ([COST §4] 3) |
| 8 | Optional R3: restore the 6 migration headers from `$GL/cost-1b-headers.json` (≈ 18 writes) | [COST §4] 4 |
| 9 | Access: remove the 4 paths | must precede 10 (an old enrich reads `d1-today` by URL) and 12 |
| 10 | **meridian-entities-enrich:** `"$W" rollback <enrich target> -c "App/Corporate Atlas/wrangler-entities-enrich.toml"` | only after step 2 ([DAYS.R] Q6) |
| 11 | FIRDS agent back (`SEED_SCRIPT_REL=firds-local-seed.mjs …/firds-seed-install.sh`), then registry rollback (JOBS #1–#5, #7); boost agent back (`RUN_SCRIPT_REL=…`) | #5 and the FIRDS switch go together ([JOBS §3]) |
| 12 | **meridian-ops:** `"$W" rollback d9c3c386-e6e1-45bd-afd9-26cc3a06d409 -c App/Ops/wrangler-ops.toml` (code and 5 Nov secrets; the `firds-local` key goes) | after the FIRDS switch-back (else its events 403 and spool); false `job_frozen` noise returns, harmless with the old holdings code ([FROZEN.R] Q5) |
| 13 | **Pages:** [F] → `November-2026` `/docs`; verify 11 hashes vs `7cdb345` and the `rel-20261127` stamp | last: the new console needs the new Ops ([SECURE §5]) |
| 14 | UIT link rollback (optional; with the old holdings code SPY/DIA/MDY return to `no_filings`, the links are harmless) and case rollback (optional; the clean-up is bookkeeping — reopen only if it was wrong) | independent |
| 15 | Ledger rows for every rollback; CLAUDE.md DEPLOY_BRANCH back | records |

**Verification after a full rollback** ([COST §4]): R2 = 0 for every pair of the union and R0b returns no rows; P1 and R-EXP1 give the same months as S0.9/S0.10 for the 5 funds; schedule `0 4 * * sun`; the next Sunday run marks complete as before (old code).

**Data that stays after a full rollback, and why it is safe:**
| Left behind | Safe because |
|---|---|
| The 6 deleted headers (unless R3) | those months were all-NULL and never served; the old writer re-fetches them from row 0 (cost only) |
| `etf_cursor_series`, `etf_cursor_stall`, `etf_tier_state`, `stall_*` keys | the old code ignores them and reads `etf_offset`, which the new code kept correct ([CURSOR.R] §1, [DAYS.R] §4 rollback 5) |
| New-writer complete months **with** headers | complete and correct under the old readers |
| `exposure_meter_<date>` rows | sort before `offset_`; no other reader ([EXP2.R] §3.4) |
| `openfigi-status` snapshot rows in `ops_case_event` | append-only, ≤ 2/day, harmless ([SECURE §5]) |
| Registry / case audit events | the audit trail of what was applied and rolled back |
| UIT exposure rows (if Sat 19 passed) | accepted by the Entities PL ([UIT.R] N5) |
| An open `sweep_stale` case | resolve in the console |

### 6.3 Pausing mid-way and the hold switch
- **Safe stop points:** before S4 (nothing in the COST chain has run); after S10 (all Workers consistent).
- **Between S4 and S10**, if the session must stop and cannot resume before **Sun 20 04:00Z**: set the hold ([COST §3]) —
  `D1R "UPDATE holdings_pipeline_state SET value = 'true' WHERE key = 'hold_all_jobs' AND value = 'false'"` → `changes` 1. It holds **every job that checks the switch** (also enrich/expbf and entities-seed): clear it (`… SET value = 'false' WHERE key = 'hold_all_jobs' AND value = 'true'`) as soon as S10 is done or the chain is rolled back.
- **Mid-way abort, by the last step reached:** roll back the steps done, in reverse order, using each step's rollback and the §6.2 constraints (trigger first; writer before readers; Access before an old enrich; FIRDS switch with registry #5; Ops before Pages only if the new console must keep working).

### 6.4 Branch: the holdings chain cannot go today (S0.7 SCAN, S4 set mismatch or failed hard gate, S10 deploy rejected) — **Founder call on the day**
Options, in order of preference: (a) ship the readers (S5, S6) without the writer — correct with the old writer by design ([CR.R] M2) and it removes the live ≈ 1.9M-row exposure risk — plus Pages, Ops, enrich, JOBS, Access; do **not** run the COST migration or DAYS F2 without the writer (and roll DAYS F2 back if applied); or (b) stop after S3 and re-plan. Holdings then stays on `b12dc029` (Sunday-only, positional cursor) until a new date.

---

## 7. Rehearsal checklist (Thu 10 – Tue 15 Dec) — no production writes

| # | Item | Pass |
|---|---|---|
| R1 | Repo at the release-prep commit (§1.3); suites §1.4 green; `ops-a` 41/41 after P4 | green |
| R2 | **`"$W" deploy --dry-run --outdir "$GL/dry/<worker>" -c <toml>` for every Worker**: meridian-proxy, meridian-entities-api, meridian-ops, meridian-entities-enrich, meridian-holdings. Record bundle size and the binding list | proxy: `env.DB`; entities-api: `env.DB`; ops: `env.DB` + vars, no routes; enrich: `env.DB` + **`env.OPS (meridian-ops)`** + vars, crons unchanged; holdings: `env.DB`, `OPS_INGEST_URL`, `OPS_EMITTER`, cron **`0 4 * * sun,wed,fri`**, observability on. Any other binding/var/route change → stop and report |
| R3 | `"$W" deployments list` (read-only) for the 6 Workers; compare with S0.4's expected targets | match, or record the drift |
| R4 | `node generate-docs.mjs --dry-run` (writes to a fresh `os.tmpdir()` folder); `diff -r` against `App/`'s 11 files and against `docs/`; 9 × `rel-20261217` | identical |
| R5 | Every SQL file of S4, S7, S8 (incl. P7), S12 and the rollback files: syntax and guards **locally** — `"$W" d1 execute meridian-etf --local --file <f>` against a local database built from the repo's schema migrations, or the existing node:sqlite tests (`hld-cost-migration`, `hld-uit-link`, `jobs-registry-cases`). **A throwaway remote D1 only if the Founder approves** (its writes count against the account's daily limit; combine with the D6 restore drill, DML-1202-1; keep < 5k writes, not on Sun/Wed/Fri) | all guards behave as the files' EXPECT lines |
| R6 | EXPLAIN E1–E3 (S0.7) once in advance (0 rows read; not on Sunday) | expected plans |
| R7 | LaunchAgent scripts: `bash -n` on `firds-seed-install.sh`, `entities-enrich-boost-install.sh`; `plutil -p` the current plists (old paths); the Mac's zone is `Europe/London`; `~/MeridianAtlas-work/ma-oct-002b/ops-ingest-keys.canonical-map.002b.json` exists and has 7 entries (Founder checks; no key shown) | as stated |
| R8 | Founder walk-through of §2 with the clock: dashboard access (GitHub Pages settings, Zero Trust app, Cloudflare D1 metrics), where `.env.holdings-run` is, `ingest-contract.mjs auth/validation` usage, the S11 commands | done; timings noted |
| R9 | Budget inputs: the last 7 days of `d1-today` (writes and reads by weekday); expbf steady-state writes after the back-fill; Thursday morning `W0`/`R0` pattern | §4 gates still hold |
| R10 | Sun 13 Dec holdings run (old code) recorded as the comparison baseline (c ≈ 11, `partial` at the guard) | recorded |
| R11 | `$W whoami` scopes; `git push` rights; `jq` and `curl` available | ok |
| R12 | This runbook reviewed (MA-DEC-GOLIVE.PLAN.REVIEW) and any changes folded in before Wed 16 | reviewed |

---

## Appendix A — DAYS F2 registry write (text for release-prep P7; not run, not reviewed as SQL yet)

Same convention as `registry-2026-12-jobs-apply.sql` (audit event first with the pre-image, then a guarded UPDATE).

```sql
-- apply
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule),
         json_object('intended_schedule', json_set(intended_schedule, '$.exprs', json_array('0 4 * * sun,wed,fri'))),
         json_object('packet', 'MA-DEC-GOLIVE', 'item', 'DAYS-F2', 'reason', 'holdings cron 0 4 * * sun,wed,fri (MA-DEC-HLD.DAYS F2)'),
         'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings'
    FROM ops_job_registry WHERE job_id = 'cf.meridian-holdings' AND json_valid(intended_schedule)
     AND json_extract(intended_schedule, '$.exprs') IS NOT '["0 4 * * sun,wed,fri"]';
UPDATE ops_job_registry SET intended_schedule = json_set(intended_schedule, '$.exprs', json_array('0 4 * * sun,wed,fri')), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-holdings' AND json_valid(intended_schedule)
   AND json_extract(intended_schedule, '$.exprs') IS NOT '["0 4 * * sun,wed,fri"]'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings');

-- postcheck: EXPECT exprs = ["0 4 * * sun,wed,fri"], events = 1
SELECT job_id, json_extract(intended_schedule, '$.exprs') AS exprs,
       (SELECT COUNT(*) FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings') AS events
  FROM ops_job_registry WHERE job_id = 'cf.meridian-holdings';

-- rollback: restore the pre-image, only while the row still holds this value
UPDATE ops_job_registry
   SET intended_schedule = (SELECT json_extract(from_value, '$.intended_schedule') FROM ops_case_event
                             WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings'),
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-holdings' AND json_extract(intended_schedule, '$.exprs') = '["0 4 * * sun,wed,fri"]'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings');
```
The release-prep test must check: apply sets the value and one event; a re-apply changes nothing; the rollback restores the
exact pre-image text and touches nothing if the value was changed since; `registry-sync.mjs` agrees with the applied row
(the holdings toml already says `0 4 * * sun,wed,fri`). Add a rollback audit event if the jobs rollback file does (match its style).
