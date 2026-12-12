GO-READY — runbook v4 committed (1d58e8f, pushed); final rehearsal on it passed with nothing needing code; no stop gate hit.

# MA-DEC-REHEARSAL2 — Report (runbook v4, Saturday 12, text only; final rehearsal on the release commit)

```text
PACKET:     MA-DEC-REHEARSAL2 · Control v1 (9a4abb81…74a8c3) · Task v1 (d3b6b6bb…ad17) — both verified against _Status.json
RUN:        r-20261211T182130Z-ff84 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
ROLE:       Engineering Lead with Ops/Tech-Ops view
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD 397ff07 = ls-remote origin · all 8 pins match (Task table)
STEP A:     commit 1d58e8f36d03dfc85b9e6ab69185bf22725323c6 = ls-remote origin refs/heads/December-2026 (committed 18:25:33Z, pushed straight after)
            runbook sha256 39daa64c580d72796d00b293719f0480628eb596d8035c9ce98784c43535b864
STEP B:     on 1d58e8f. D1: 5 read-only statements, 791 rows read in total, 0 writes (stop rule ≤ 15,000).
            Cloudflare: 6 × deployments list (read). Deploys: 5 × --dry-run only (no metrics). Pages, secrets, .env*, LaunchAgents:
            untouched. No subagents.
```

## 1. Step A — runbook v4 (text only)

`claude/packets/MA-DEC-GOLIVE_Runbook.md`, header "v4 — Saturday 12 Dec, one sitting (DML-1211-6/-7)". 93 exact-once text
edits against v3 (91 replacements + the §0 order block + the O6 start time; each asserted to match once), 149 + / 130 − lines. No code, no other file content changed.

| Item | Applied in v4 |
|---|---|
| **MF-1** bond decision at S6c | S6c retitled "visual check and the bond decision"; stop rule: decision **at S6c, before S7/S10**; before S10 → (i) S6b only (`ptotal-rollback.sql`, `[40,40,40,40,11]`) or (ii) S6 + S6b, or §6.2; after S10 → only (i) or §6.2, **never entities-api alone** ([CR.R] M4). Also: §0 note (old line 121), S6b precondition stop ("bond decision at S6c"), S17 (decision moved out; after-S10 rule restated), §3 S6c row. The review's N-3 cache hint (`x-fi-cache: hit`) is in the S6c stop rule. |
| **MF-2** Sat 12 date lines | Every row of the review's §4.5 table: title; FOR; DECISION (+ DML-1211-5/-6/-7/-8); O5, O6, O9; §1.1; §1.2 heading; D-6, D-7, D-9, D-10, D-11; S0.2; S0.5 and §6.3 (**Sun 13 04:00Z**, "the same day"); S0.6; S0.8 (`etf_offset` 169, **N = 8** expected); S5 check 1 (Sat 12), check 6 (`exposure_meter_2026-12-12`), cost note; S8.1 (`observed_since` **2026-12-13T10:30:00Z**, re-verified locally at 08:45/13:05/23:59); S8 rollback note (**Wed 16 04:00**); S9 checks (**Sun 13 06:00**, first expbf **Tue 15 06:00**) and stop rule (**Wed 16 06:00**); S11 (**before Sun 13 10:30Z**) + the review's N-6 (Saturday S11 rollback → Sun 13 `job_missed` unless #5 goes with it); S12; S14; S15 heading, S15-lite SQL (`2026-12-12`), full-table SQL (`2026-12-13T03:55Z`, `2026-12-13`), row 1 (**`write_limit` 80000, ≤ 82,500**), stop rule (Mon 14); S16; §3 rows; §4 title, §4.1 rows, §4.2 (NO-GO → **Sat 19**), §4.3, §4.4, §4.5 (**Sun 13**); §5 heading (**freeze from Mon 14 after the Monday check**); §5.1 rows (Sat 12 22:00; Sun 13 04:00 at 80k with the S15 full table read Mon 14; Sun 13 06:00; Sun 13 11:00 FIRDS slot `2026-12-13T11:00Z`; Sun 13 meter 1.75M; Mon 14 04:00 entities-seed + S-2 watch; Mon 14 day-after checks with meter key `2026-12-12` and R-EXP1; Mon 14 S12; Tue 15 06:00; Wed 16 04:00 55k; Fri 18 04:00 55k); §6.1 soft point 2 (**Tue 15 06:00Z**) and its data-left row; §7 heading, intro, R8, R9, R10, R12. Kept on purpose (review §4.5): stamp `rel-20261217`, S0.4 targets, the S17 23:50Z rule, S18's DML-1206-11 working target. |
| **MF-3** single sitting on DML-1211-8 | §0 order replaced: Block 1 ≈ 08:45–09:40 = **S0 only, no production change**; break; Block 2 from ≈ 11:00: S0 refresh → S1 (switch by ≈ 11:20, else after 12:10) → **11:40–12:10 = break** → S2 → S3 → S8 → S9 → **S4 (hold starts)** ‖ Founder S11 then S13 → S5 → S6 → S6b → S6c + bond decision → S7 → **S10 (hold ends)** → S15-lite → S14 (gated) → S15/S17 → **17:40–18:10 = second pause** → S18. Clock times indicative; order and hard limits fixed ("any step that would straddle 17:40 waits until 18:10"; hold closes the same day before Sun 13 04:00; DAYS F2 rolled back the same day if S10 cannot happen). Step headings carry the new indicative times; O6 start ≈ 08:45Z; S5 freeze bullet generalised; the 11:40 italic line now "the break between S1 and S2"; S8 "must not straddle 17:40Z"; §6.4 wording. |
| S14 kept on Saturday | S14 "Sat 12, after S15-lite, ≈ 16:50Z … start by ≈ 17:05 so it ends before 17:40, else after 18:10"; Saturday limit 15,000; gated-out → Sun 13 04:00Z (80k) first. W-gate before S14 drops the S12 term. |
| S12 → Mon 14 | S12 heading/Who: Mon 14 after the Main Lane's read of Sun 13's cases, after 05:00Z, outside 05:50–07:10Z, or after the freeze. §4.1 S12 row shown on Mon 14; Saturday go-live total ≈ 17.8k writes (W-gate kept at 72,000: arithmetic gives ≈ 73.9k, so 1.9k extra margin). S18 commits the rendered cases file on the day S12 runs. |
| Lost citations | P4 → `([EXP3.R] N9, [SECURE.R] C5)`; S8.1 → `([JOBS.R] Q1)`. |

Commit `1d58e8f` (explicit paths): the runbook, `MA-DEC-REHEARSAL2_Control_v1.md`, `_Task_v1.md`, and the 8 pinned Main Lane records
unedited (shas re-checked immediately before `git add`). `MA-DEC-REHEARSAL2_Status.json` was not committed (not in the Step A list).

## 2. Step B1 — offline, on 1d58e8f

| Check | Result |
|---|---|
| §1.4 suites | **All green.** Ops loop: 23 files PASS (`ops-a` 41/41, `ops-secure` 89/89, `patch-rel` 8/8, `registry-days-f2` 11/11, `preflight-*` pass). ETF + UIT 116/116 (`hld-cost-migration` 17/17). Corporate Atlas 142 pass / 0 fail / 26 skipped — all 26 are `gleif-reconcile-011.test.mjs` gated on `!HAVE_006` (local artefact absent; environmental, not a failure); `firds-ops-seed` prints `installed FIRDS agent runs: firds-local-seed.mjs (old path)` (X7). Bonds 149/149. Factory 63/63. `boost-heartbeat-resilience` (with `BOOST_RUNNER`) ALL PASSED. `git diff 397ff07 1d58e8f -- App/ docs/ tools/` is empty. |
| `generate-docs --dry-run` | 11/11 dry files byte-identical to `App/` and `docs/`; `diff -rq` → only `Only in docs: .nojekyll`; `docs/index.html` 9 × `v=rel-20261217`; `git ls-tree HEAD docs/` 12 entries. |
| 5 × `deploy --dry-run` (wrangler 4.96.0, `WRANGLER_SEND_METRICS=false`) | proxy 97.08 KiB `env.DB` · entities-api 83.24 KiB `env.DB` · ops 161.51 KiB `env.DB` + 14 vars (`CF_ACCOUNT_TAG`, `OPS_INGEST_ENABLED`, `OPS_INGEST_DAILY_EVENT_CAP`, `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, `OPS_SWEEP_ENABLED`, `OPS_SWEEP_DAILY_RAISE_CAP`, `OPS_CASES_ENABLED`, `OPS_SERVICE_ACTORS`, `OPS_SWEEP_GLEIF_CHECKS`, `OPS_SWEEP_AUTORESOLVE`, `OPS_DQ_ENABLED`, `OPS_DQ_CONSUMER_ENABLED`, `OPS_DQ_DAILY_CREATE_CAP`) · enrich 35.89 KiB `env.DB` + **`env.OPS (meridian-ops)`** + `OPS_INGEST_URL`, `OPS_EMITTER`, `OPS_D1_TODAY_URL` · holdings 36.29 KiB `env.DB`, `OPS_INGEST_URL`, `OPS_EMITTER ("holdings-cf")`. No routes in any output. Matches R2. |
| toml text (M3) | holdings `crons = ["0 4 * * sun,wed,fri"]`, `[observability] enabled = true`. enrich `crons = ["0 6 * * *", "50 6 * * *"]` (same as at `7cdb345`; file unchanged since `ce2a544`) and `[[services]] binding = "OPS" service = "meridian-ops"`. |
| LaunchAgents | `bash -n` OK: `firds-seed-install.sh`, `entities-enrich-boost-install.sh`, `firds-seed-uninstall.sh`, `firds-seed-status.sh`, `entities-enrich-boost-status.sh`. Current plists run the old root paths (`firds-local-seed.mjs`, `entities-enrich-boost-run.mjs`); pause flag present; zone `Europe/London`; 002b canonical map file present. Nothing installed or uninstalled. |
| Rollback targets in v4 | Commits present: `b3a9be8` (its holdings toml = `crons = ["0 4 * * sun"]`, as §6.2 #2 claims), `7cdb345`, `98e830e`, `af9b951`, `9006cbe`. Tracked files present: `ptotal-rollback.sql`, `ptotal-withheld.patch`, `ma-dec-hld-cost-{1-precheck,2-delete,3-postcheck,rollback}.sql`, `ma-dec-hld-uit-link-rollback.sql`, `registry-2026-12-{jobs,holdings-days}-rollback.sql`, `cases-2026-12-cleanup-rollback.sql`, both installers. `ptotal-*` shas `1a33b65f…`, `75d9165b…`, `58525df4…` = S6b.1. Pages: `origin/November-2026` tip `9cb8dc7` contains `7cdb345` and its `docs/` is identical to `7cdb345`'s (12 entries, 9 × `rel-20261127`) — the S1 rollback serves what v4 says. Worker ids: all recorded and confirmed live (§3). See N-R2. |

## 3. Step B2 — read-only Cloudflare and D1 (after 18:10Z; 18:28–18:30Z)

**Deployments (6 Workers, `deployments list --json`, latest = 100 %) vs S0.4 — no drift:**

| Worker | Live now | S0.4 target | |
|---|---|---|---|
| meridian-holdings | `b12dc029-1da4-44be-925d-e459b8fc049b` (30 Nov 20:19Z) | `b12dc029…` | match |
| meridian-proxy | `9253b611-341b-4c70-8e24-d2b3bc642553` (26 Oct) | `9253b611…` | match |
| meridian-entities-api | `e35d7c55-013f-4bf5-8bb2-a7d75fe60eca` (26 Nov 21:17Z) | `e35d7c55…` | match |
| meridian-ops | `d9c3c386-e6e1-45bd-afd9-26cc3a06d409` (5 Nov 20:46Z, `triggered_by: secret`) | `d9c3c386…` | match |
| meridian-entities-enrich | `aa39edf6-6509-4931-9aef-b306c694fbec` (21 Nov 08:25Z, "MA-NOV-EXP.BFS.GO") | record as read | recorded |
| meridian-control | `0b832475-0141-4471-a9ab-85f81980f193` (30 Nov 19:44Z) | `0b832475…` (not touched) | match |

**D1 (`meridian-etf`, `--remote --json --command`; EXPLAIN first, estimate first):**

| # | Statement | Est. | `rows_read` | Plan / result | Verdict |
|---|---|---|---|---|---|
| E4 | `EXPLAIN QUERY PLAN` + `ma-dec-hld-cost-2-delete.sql` rendered at **N = 8** (`grep -c '{N}'` = 0; rendered sha `3650dc9f279eb93f…`) | 0 | 0 | target `SEARCH fund_snapshot_monthly USING COVERING INDEX sqlite_autoindex_fund_snapshot_monthly_1`; `MATERIALIZE st` → `SCAN s` + `SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month`; `MATERIALIZE go` (scans of the 8-row `st`, `count(DISTINCT)` temp b-tree); key probes on `sqlite_autoindex_holdings_pipeline_state_1` (`key=?`, `key>? AND key<?`) | as S0.8a expects; **no SCAN of `fund_holdings_monthly`** |
| E5 | `EXPLAIN QUERY PLAN` + 3b rendered with 8 pairs (`(series_id, report_month) IN (VALUES …)`) | 0 | 0 | `SEARCH fund_snapshot_monthly USING COVERING INDEX sqlite_autoindex_fund_snapshot_monthly_1`; `SCAN 8-ROW VALUES CLAUSE` | PK probes only, as expected |
| F3 | `EXPLAIN QUERY PLAN` + BND-02 statement 2, built from `FI_COV_CLASSES('status_reason')` with `FI_MIN_CONFIDENCE` = 60 (`entities-api.js:1230`) | 0 | 0 | `SCAN bond_issuance USING INDEX idx_bi_cik_status`; `USE TEMP B-TREE FOR count(DISTINCT)` | same plan as BND.BUILD §1 |
| PT1 | `EXPLAIN QUERY PLAN` + `ptotal-apply.sql` statement 1 (comment-stripped, as D1Q sends it) | 0 | 0 | `SCAN 40-ROW VALUES CLAUSE`; `SEARCH o EXISTS USING PRIMARY KEY (accession_number=? AND tranche_seq=?)` | the 1.2.0 guard is a PK seek; no table scan |
| 1d | COST pre-check 1d, text verbatim from the file | ≈ 0.8k | **791** | `n_headers` 8, `n_header_keys` 8, `n_headers_without_key` 0, `n_keys` 8, **`ok` 1** → **N = 8** | gate holds (`ok` = 1); N as expected for Sat 12 |
| — | `d1-today` (anonymous curl, 0 D1 reads), 18:30Z | — | — | 2026-12-11: `rowsRead` 72,018, `rowsWritten` 133, 206 / 22 queries | recorded (Friday; not Saturday's `W0`) |

E5 was rendered from the 11 Dec 1a pairs recorded in `MA-DEC-HLD.COST.FIX.REVIEW_Report.md` (lines 132–139: AVEM S000066454 2026-05 ·
BND S000002564 2026-06 · BNDX S000035729 2026-07 · IGLB S000026651 2026-08 · MBB S000013702 2026-08 · ONEQ S000006011 2026-08 ·
SPAB S000017334 2026-09 · SPDW S000014038 2026-09), in 1a order (series_id, report_month), instead of a fresh 1a read (≈ 0.75k):
the plan does not depend on the values, and 1d confirms the set size is still 8. On the day S0.8a renders from that day's 1a.

**Totals:** 791 D1 rows read, 0 written. No read exceeded its estimate (stop rule not approached). No classifier block, so the F4
Founder-run fallback was not needed.

## 4. Step B3 — timed table, Saturday 12 Dec (v4 §0 on DML-1211-8; clock times indicative, order and hard limits fixed)

Legend: **[F]** Founder · **[L]** lane · **[F‖]** Founder step in parallel with the lane · ⛔ = must not straddle 17:40 (D1 or deploy).

| UTC (indicative) | Step | Who | D1 / deploy | Note |
|---|---|---|---|---|
| 08:45–09:40 | **Block 1 — S0** (S0.1–S0.13: HEAD, suites, S0.4 versions, S0.5 hold record, S0.6 `W0`/`R0`, S0.7 E1–E3, S0.8 state + 1c/1d/1a, S0.8a E4/E5, S0.9–S0.12 before values, Founder sign-in checks) | L, F present | reads only | **no production change** |
| 09:40–11:00 | **Pause 1 (break)** | — | none | |
| 11:00–11:05 | S0 refresh: S0.1 HEAD = origin, S0.4 deployments, S0.6 `W0`/`R0` | L | reads | W-gate / R-gate §4.2 re-taken |
| 11:05–11:35 | **S1 Pages** (switch ≤ 11:20; 11 hashes, `.nojekyll` 200, 9 stamps) | F switches, L verifies | Pages build | if not switched by ≈ 11:25 → wait until 12:10 |
| 11:40–12:10 | **Pause 2 (freeze = break)** | — | none | 12:00 London sweep runs |
| 12:10–12:35 | S2 meridian-ops deploy + checks | L | deploy | |
| 12:35–13:05 | S3 `OPS_INGEST_KEYS` put + probes | F (L reads deployments) | secret | |
| 13:05–13:35 | S8 registry JOBS #1–#5, #7 + DAYS F2 | L, F nod on #7 | D1 writes ≈ 100 | ⛔ |
| 13:35–13:55 | S9 entities-enrich deploy (`env.OPS`) | L | deploy | never 05:50–07:10 |
| 13:55–14:20 | **S4 COST migration — hold starts** (1a–1d, delete `{N}` = 8 → `changes` 8, 3a/3b/3c gate) | L | D1 ≈ 24 writes | ⛔ |
| 13:55–14:15 ‖ | S11 FIRDS + boost agent reinstalls | **F‖** | LaunchAgents | same session as S8 #5; before Sun 13 10:30Z |
| 14:15–14:30 ‖ | S13 Access paths (4) | **F‖** | dashboard | after S2 and S9 |
| 14:20–15:00 | S5 meridian-proxy deploy + checks 1–9; then the S13 anonymous curls | L | deploy + metered reads | ⛔ |
| 15:00–15:20 | S6 meridian-entities-api deploy (R-EXP1, BND-02, `proceeds_total`) | L | deploy | ⛔ |
| 15:20–15:35 | S6b `ptotal-apply.sql` → `[40,40,40,40,11]`, post-check 171/89 | L | D1 171 writes | ⛔ |
| 15:35–15:45 | **S6c visual check + bond decision (MF-1)** | L / F | reads | decision before S7/S10 |
| 15:45–16:05 | S7 UIT link migration (G3, `changes` 4) | L | D1 ≈ 8 writes | ⛔ |
| 16:05–16:35 | **S10 meridian-holdings code + cron — hold ends** | L | deploy | ⛔ — latest start ≈ 17:05 |
| 16:35–16:50 | S15-lite | L | reads | ⛔ |
| 16:50–17:20 | **S14 `/run`** (gated: W-gate, R-gate) + tail | F sends, L tails | ≤ 17.5k writes | ⛔ — start by ≈ 17:05, else after 18:10 |
| 17:20–17:40 | S15 tail read + **S17** end-of-day decision | L, F | reads | ⛔ (a rollback waits until 18:10) |
| 17:40–18:10 | **Pause 3 (freeze = second pause)** | — | none | 18:00 London sweep runs |
| 18:10–18:55 | S18 records (ledger, CLAUDE.md, commit, push, release report) | L | none | finish ≈ 18:30–19:00 |

The ⛔ steps are every D1 and deploy step after the 12:10 resume. If the chain slips, it waits rather than running into
17:40–18:10. S10 has about 1 hour of float: it can start as late as ≈ 17:05 and still end before 17:40. Without S10 on Saturday,
DAYS F2 is rolled back the same day. S14 has no float on Saturday beyond 18:10, and if it is gated out the Sun 13 04:00Z cron is
the first new-code run. Hard stop: no D1 or deploy after 23:50Z.

## 5. Notes (none needs code; none is a stop gate)

- **N-R1 (release packet, text): export the account id for non-interactive wrangler.** In this session, `deployments list` for
  entities-api, ops, enrich and control, and the runbook's `D1R` (which passes no `-c`), all failed with "Failed to
  automatically retrieve account IDs for the logged in user … mandatory to specify an account ID". Those four tomls carry no
  `account_id`; holdings and proxy do, and worked. Nothing ran on the failed attempts. With
  `CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b` (the value in `wrangler-holdings.toml` / `wrangler.toml`; not a
  secret), every call succeeded. **Recommendation:** add `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b` to
  the runbook's preamble block (next to `W=`), or confirm at S0 that `"$W" deployments list -c App/Ops/wrangler-ops.toml`
  works without it. Otherwise S0.4, S0.7/8 and every deploy and D1 step can stop on this error on the day.
- **N-R2 (records): the deeper Pages fallback has drifted.** `origin/October-2026` tip `a01ffe2` serves `docs/` that differs
  from `98e830e` in `index.html`, `ma-data.js` and `ma-ops.js` (later October commits, e.g. MA-OCT-OPS.A `f362131`). S1's
  "Deeper source: `October-2026` `/docs` at `98e830e`" is therefore not what that branch serves today. The primary rollback
  (`November-2026` `/docs` = `7cdb345`) is intact. This is not a v4 rollback target, so it is not changed here (no other edits).
  It is a CLAUDE.md / S18 wording fix.
- **N-R3:** the review's N-1 is still open: S14's `$<RUN_SECRET_VAR>` must be named at tonight's sign-in check. The file was not
  opened.
- **N-R4:** the review's N-8 is still open: the Coverage Matrix "`proceeds_total` shown from 17 Dec" is an S18 records fix.
- **N-R5:** the 26 skipped Corporate Atlas tests (`gleif-reconcile-011`, `!HAVE_006`) are environmental. No code changed since
  `397ff07`.

## 6. Verdict

**GO-READY** for the DML-1211-6 go/no-go ≈ 21:00Z, criterion (a), REHEARSAL2 part:
- Runbook v4 carries MF-1, MF-2 and MF-3 on the DML-1211-8 schedule.
- All suites are green, the docs mirror is identical, and the five dry runs and the toml text match.
- Every rollback target exists, and no Worker has drifted.
- E4, E5, F3 and the ptotal EXPLAINs show the expected plans with 0 rows read. 1d gives `ok` = 1, N = 8.
- Nothing needs code. N-R1 is a one-line preamble addition the release packet should carry.
