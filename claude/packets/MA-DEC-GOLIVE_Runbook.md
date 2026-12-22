# MA-DEC-GOLIVE — Runbook v5.5: the single December go-live, Thu 24 Dec 2026

```text
VERSION:     v5.5 — MA-DEC-GOLIVE.PREP5 (Control v1 18477c7e…f732, Task v1 cfb26c9c…1320), run r-20261222T121841Z-1607,
             Tue 22 Dec 2026, DML-1222-6: the C-11 re-review fixes F-1…F-3 (`MA-DEC-GOLIVE.C11B_Report.md` §2, 04fc2c5f…). Desk only.
             Text only: no step, figure, stop, patch or release code changes. Changes from v5.4 (runbook sha fd13658f…, commit 9102b70):
             F-1 no `#` comment on a command line in the two setup blocks, so they run as typed in the Founder's zsh (top of this file) ·
             F-2 S3 check loads the key file first and unsets the key after; how to read a failed check (S3) · F-3 RP25 is approved on
             Thu 24 after the go-live lane has ended and covers Thu 24 evening and Fri 25; second trigger → RP25B, all-off only (§5.1).
             v5.4 — MA-DEC-GOLIVE.PREP4 (Control v1 dc28ec77…8e3f, Task v1 06cd587c…9028), run r-20261222T110857Z-4833,
             Tue 22 Dec 2026, DML-1222-4: the C-11 findings (`MA-DEC-GOLIVE.C11_Report.md`, 443f827b…). Desk only. Go-live date, step
             order, release code and patches are unchanged. Changes from v5.3 (runbook sha a2acba67…, commit ec7996a):
             B-1 S10 schedule check = deploy output + Cloudflare dashboard, no Ops console (S10) · B-2 R-P = restore, then one patch;
             any switch already off → all-off (§6.2, §5.1, S5) · B-4 two expected sev2 cases after S8 (S8, §5, §5.2) · E-5 Fri 25 patch
             runs under standby packet MA-DEC-GOLIVE.RP25 (§5.1) · E-6 console Cases read, `budget-risk` and the S3 probes in §4.1; console
             closed after S2 check 2; totals +1,218: base 4,556,442, worst day at the gate 4,847,442, R0 margin 122,558 (gate 120,000
             kept), Block 4 gate 310,000 (unchanged), S14 read gate −137,442 (§4.2, §4.3) · E-7 refused diff request ≈ 7 rows, accepted
             risk (§4.2 RC-2) · E-10 Thu 24 80 % notice → all-off (S5, §5.1) · C-11 §8: (a) every command that was only in v4 is
             written out (§1.4, S1, S4, S6b, S7, S11, S12, §5.2, §5.3, §6.2–§6.4) (b) C5-2 straight after the deploy (S5) (c) patch
             variable `PATCH`, not `P` (§6.2) (d) the 2-h lease (S18).
             v5.3 — MA-DEC-GOLIVE.PREP3 (Control v1 c251dbb6…69d2, Task v1 dd34d6b7…8d3e), run r-20261222T091520Z-7dc2,
             Tue 22 Dec 2026, DML-1222-1/-2. Desk only. Go-live date, step order and the set of live calls are unchanged.
             Changes from v5.2 (runbook sha c07327b2…, commit f6b4ff7):
             P-1 rehearsal figures in §4.1 (basis B → M · REH), stops > 2 × max(measured, expected), floor 50 (§4.1, §7.1) ·
             P-2 apply/rollback stops > 2 × expected rows read, floor 50, table §4.1a (C-A) · P-3 S7 step total 1,100 → 1,800;
             day totals +700: base 4,555,224, worst day at the gate 4,846,224, R0 margin 123,776 (gate 120,000 kept), Block 4 gate
             311,000 → 310,000, S14 read gate −136,224 (§4.2, §4.3) · P-4 S8 statement counts 10 / 26 / 2 / 36 checked ·
             P-5 Fri 25 rule: check 08:00 UK, act-line L = 531,000, Founder steps (§5.1) · P-6 refusal reads (§4.2 RC-2) ·
             P-7 RC-3 console load Sat 26+, source of account reads (§5); RC-4 Block 4 background allowance (§4.3) ·
             P-8 D-3 list, rehearsal dates → Tue 22 (done), S18 CLAUDE.md edit list.
             v5.2 — MA-DEC-D1TOOL.REH v2 (Control v2 fd19c272…a99e, Task v2 26b6dbd1…8a1d), run r-20261221T144932Z-760a,
             Mon 21 Dec 2026, DML-1221-9. Desk only. Go-live date, step order and the set of live calls are unchanged.
             Changes from v5.1 (runbook sha 6dacb309…, commit 79bf174):
             R-1 M-4 limit > 1,000 → > 34,000 for the set (1.2.0 4,000 · 1.2.1 15,000 · post-check 15,000; §7.1; error 44)
             · R-2 C6b-1 step total ≤ 1,000 → ≤ 35,000 (M-4 set + apply guard ≤ 1,000): unmetered go-live + 34,000, worst-day
             base 4,520,524 → 4,554,524, R0 ≤ 124,476 → R0 gate 120,000 (worst 4,845,524), Block 4 gate account ≤ 311,000,
             S14 read gate −135,524 (S0.6, S14, S17, §4.1, §4.2, §4.3, §4.5) · R-3 rehearsal date moved (superseded: it ran
             Tue 22, DML-1222-1) · R-4 M-6: 88 statements explained at the rehearsal, 2 on the day (§7.1).
             v5.1 — MA-DEC-RUNBOOK5.FIX (Control v1 7710d63f…e2a6, Task v1 92084df8…de2a), run r-20261221T083827Z-c123,
             Mon 21 Dec 2026: the RUNBOOK5.REVIEW edits (FAIL, e26c482f…) applied. Desk only. Go-live date, step order and the set
             of live calls are unchanged. Changes from v5:
             E-1 country-flip test rewrite (§1.2 P5, §1.3, D-3) · E-2 switch-off variants prepared and tested (D-12, §6.2, R2, O-5)
             · E-3 bond check loads #/bond/0000092122-24-000083/0 via F2 (S6c, C6c-2) · E-4 no Drift & Budget after S2; worst day
             + 171,000; R0 gate 320,000 → 150,000 (S0.6, S2, S13, §4.2, §4.3, §5) · N-1…N-6 (§4.1, §4.2) · C-3 apply stop rule
             (C8-1, C6b-1, C7-1, S4 R3) · C-4 Fri 25 worst day (§5.1) · rehearsal measurement table M-1…M-6 (§7.1).
             v5 (runbook sha c2f48d8b…, commit 74b64eb): written by MA-DEC-RUNBOOK5 (Control v2 31c93c6c…e71f,
             Task v2 1a1d4f40…e18d), run r-20261221T080220Z-e6e8, Mon 21 Dec 2026. Desk only: nothing in it was run.
             Assumes release HEAD = 02ab548 + the release-packet commit (country switch on at `App/ETF Refresh/src/index.js:35`,
             stamp rel-20261224, docs/ regenerated). v4 (Sat 12, 1d58e8f, sha 39daa64c…) is in git; why it failed: §8.1.
FOR:         the go-live release packet (MA-DEC-GOLIVE, issued with `MA-DEC-GOLIVE_Change_Request.md`, after the C-10
             rehearsal (Tue 22, done, DML-1222-1) and the C-11 readiness review). This runbook is not permission for anything: every step runs only under
             that packet's Founder-approved Control and its /change-request.
BASE:        branch December-2026. Release code: proxy b6bec0a + earlier (Changes/Overlap/Compare on at 700 rows / 2,000 pairs;
             Exposure stock on, reserve 780,000) + the release commit c99256d (Exposure country on, DML-1221-2; patches 91a36af). Holdings, Ops,
             enrich, entities-api, bonds, COST, UIT, registry files as in v4 (unchanged since 1d58e8f except the proxy and the
             tools/kit). `git diff 1d58e8f 02ab548 --stat -- App/` lists only `App/ETF Refresh/` and `App/ma-etf.js` changes.
DECISION:    DML-1204-5 (one go-live) · DML-1221-2 (Founder 07:59–08:00, 21 Dec): go-live **Thu 24 Dec**, fallback Thu 31;
             country search on in the release packet; first new-code holdings cron **Fri 25 Dec 04:00Z (55k)**; first new-code
             FIRDS **Sun 27 Dec 11:00Z**; stamp rel-20261224 · DML-1218-7 (700 limit) · DML-1219-5 (Exposure on, reserve 780,000,
             pairs 2,000) · DML-1215-7 (C-17) · DML-1212-6 (C-1…C-16) · DML-1212-3/-7 (old routes stay live until the release).
SUPERSEDES:  v4 for the go-live day. As in v4, the step orders of MA-DEC-HLD.COST_Runbook.md §3, MA-DEC-OPS.JOBS_Runbook.md
             §1–§7 and MA-DEC-OPS.SECURE_Runbook.md §2 are superseded; their checks, files and rollback commands are used as
             cited ([COST §n], [JOBS §n], [SECURE §n]). Review and measurement sources: §4.4.
```

Who: **[F]** = Founder, in their own Terminal / dashboard (keys, secrets, LaunchAgents, Pages, Access, `/run`, signed-in
console). **[L]** = the go-live lane (interactive Claude Code on the Founder's Mac). **[F+L]** = lane prepares, Founder confirms.
All times UTC (= London in December). Commands run from the repo root unless a `cd` is shown.

**Setup block** ([F] and [L], once in each new shell). It has no `#` comments, because zsh does not accept them in a typed command by default:
- `CLOUDFLARE_ACCOUNT_ID`: the account id (not a secret); wrangler and d1m need it.
- `W`: the pinned wrangler 4.96.0 (the version every measurement used).
- `GL`: the release-record scratch folder (outside the repo and iCloud).
- `P`, `E`, `O`: the proxy, entities-api and Ops addresses.

```bash
cd "/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)"
export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b
W="$PWD/App/Corporate Atlas/node_modules/.bin/wrangler"
GL=~/MeridianAtlas-work/ma-dec-golive-24; mkdir -p "$GL" && chmod 700 "$GL"
P=https://meridian-proxy.navinmv1981.workers.dev
E=https://meridian-entities-api.navinmv1981.workers.dev
O=https://meridian-ops.navinmv1981.workers.dev
```

**Helper block** (after the setup block): `D1R` runs one statement; `D1Q` runs a whole file, one result per statement; `TODAY` reads the
account figure (0 D1 reads, Cloudflare analytics).

```bash
D1R() { "$W" d1 execute meridian-etf --remote --json --command "$1"; }
D1Q() { "$W" d1 execute meridian-etf --remote --json --command "$(grep -v '^[[:space:]]*--' "$1")"; }
TODAY() { curl -s "$O/api/ops/cf/d1-today" | tee -a "$GL/d1-today.log"; echo; }
```
**D1R "<SQL>"**, **D1Q <file>** and **TODAY** below are these three.

**M1 — the only D1 transport (C-4/C-17, Control C-4):** every D1 call is `--remote --json --command`. **There is no `--file`
form in v5** (v4's D1F is removed: `--remote --file` goes through D1's import API, returns no rows and no per-statement
`changes`, and can block the database — GOLIVE.PLAN.REVIEW M1, DML-1216-2). Multi-statement applies and rollbacks run as
**D1Q** (comment lines dropped, statement lines byte-identical; one result per statement). Never D1Q a file that holds a
template (`{N}`, `{PAIRS}`, `{ROWS_FROM_1B}`): render it first. Every D1R/D1Q output is saved under `$GL/` and its
`meta.rows_read` / `meta.rows_written` / `meta.changes` are recorded against the step's budget (§4.1).

**M2 — what the measurement tool covers.** `tools/d1-measure/d1m.mjs` runs only the kit statements in
`App/ETF Refresh/tests/fixtures/measure-d1/statements/` from a plan file, and never re-runs a step id already in its ledger.
None of the go-live's D1 checks (COST, bonds, UIT, registry, state keys) is a kit statement, and the one useful kit check
(`served-set-check`, the country-bound re-check) needs a new plan file. So v5 uses D1R/D1Q with measured costs; a go-live
plan file is not added (§4.5 O-2, closed).

**M3 — reading the account figure.** `d1-today` is Cloudflare analytics: it lags **25–30 min** (ROUTE.COST §2, DML-1216-1).
So each block records `TODAY` before and after, **and** the lane's own unlagged spend from `meta.rows_read` and the meter
headers (`x-diff-budget`, `x-exposure-budget`). A gate is checked as: last `TODAY` + every row this session read since 30 min
before that reading + the next call's budget.

**M4 — C-4 for every HTTP call to a D1-backed route:** a measured worst-case figure for the exact input (§4.1), and **stop on
the first unexpected status, no retry** (v4's S0.10 failed by retrying a 500, GOLIVE stop2 §3). An HTTP call that is not in
the §4.1 table is not made — not by the lane, not in the browser pane.

---

## 0. What ships, and the order

| Piece | Source commit | Worker / target |
|---|---|---|
| Header-gated writer, cursor by series, hold-on-partial, lookback 1, Sun/Wed/Fri + per-weekday limits (Sun 80k, Wed/Fri 55k, other days 15k), tiering, cap 88, R1 chunked delete, N4 `stale_rows_deleted`, CIK path for SPY/DIA/MDY | as v4 (4ef2203 … 9006cbe; toml 8c363cd) | meridian-holdings (code + cron `0 4 * * sun,wed,fri`, `wrangler-holdings.toml:52`) |
| Dual-condition (header-gated) readers; **Changes / Overlap / Compare ON** (`src/index.js:31–33`) at `DIFF_MAX_ROWS` 700 (`:82`), `DIFF_MAX_PAIRS` 2,000 (`:94`), diff meter 500,000/day, reserve 165,000, 250 calls, 2,000 min charge, cache gen d3 (`:269–285`); **Exposure stock ON** (`:34`), reserve 780,000 (`:464`), meter 2.5M Mon–Sat / 1.0M Sun (`:458–459`), cache gen x4 (`:455`); **Exposure country ON** (`:35`, flipped in the release-packet commit, DML-1221-2); `/api/ops-health` → 410 | b6bec0a + earlier (f8471a7, 13d8ff5, d7cf151, 126d9e6, b89317a, daae367 …) + release-packet commit | meridian-proxy |
| R-EXP1 dual-condition probes, `EXP_CACHE_GEN` g4 (`entities-api.js:1137`); BND-02 coverage document counts; `proceeds_total` no longer withheld | as v4 (daae367; BND.BUILD; b21aaa0) | meridian-entities-api |
| Frozen exemptions, Health behind Access, openfigi snapshot, console stamp, dead-man `sweep_stale`, FIRDS ledger ingest | as v4 (f099080 … 9006cbe) | meridian-ops (one deploy) + `OPS_INGEST_KEYS` secret |
| expbf `SKIP_UTC_DAYS [0,1,3,5]` (`exp-backfill.js:39`), `OPS` service binding for d1-today, `deadmanPing` | as v4 | meridian-entities-enrich |
| COST migration (**N** stranded headers, read on the day by pre-check 1d), UIT link migration (4 rows), registry (JOBS #1–#5, #7 + DAYS F2), case clean-up (later, S12) | as v4 | D1 `meridian-etf` |
| Bond `proceeds_total` rows — 171 rows, vector `[40,40,40,40,11]` | BND.BUILD | D1 `bond_offering_fact` |
| Front end: ETF-tab Changes/Overlap/Compare/Exposure messages, bonds rows, console scripts via Ops, `?v=rel-20261224` | release-packet commit (regenerated `docs/`, RF-1) | GitHub Pages `December-2026` `/docs` |
| FIRDS seed and boost runner on `scripts/` (boost stays paused) | 9281c50 | LaunchAgents on the Founder's Mac |
| Access paths for 4 Ops metric GETs | — | Cloudflare Zero Trust (dashboard) |

**Already live, not release steps:** the **106 near-duplicate merges** (MA-DEC-EXP.DUP.APPLY v2, 9 Dec). Its **S-3** rule holds
through go-live: no manual `gate2-refresh`, `gate2-instrument-entity-map` or `entities-figi /run` (KI-DEC-DUP-SEED). Nothing
else has been deployed since 12 Dec (Release Ledger December rows 1–4; GOLIVE stop2 §1: "No production change of any kind").

**Order used here (Thu 24 Dec; order and hard limits fixed, clock times indicative).** Step numbers keep their v4 meaning.

- **Block 0, ≈ 07:20–08:40Z — S0 only** [L], Founder present: read-only gates, EXPLAINs, deployments, `TODAY`, sign-ins.
- **Block 1, ≈ 08:45–10:00Z:** S1 Pages → S2 meridian-ops → S3 `OPS_INGEST_KEYS` [F].
- **Block 2, ≈ 10:05–10:55Z:** S8 registry → S9 meridian-entities-enrich ‖ [F] S11 LaunchAgents (after S9).
- **Block 3, ≈ 11:00–11:30Z:** **S4 COST migration (hold starts).** Must end by 11:35; if it cannot, start it at 12:10.
- **11:40–12:10Z freeze = break** (no D1, no deploy, no route call). The hold stays in force; nothing runs.
- **Block 4, ≈ 12:10–13:15Z:** **S5 meridian-proxy** and its smallest-first route checks (§2 S5; diff ladder, then Exposure).
- **Block 5, ≈ 13:15–14:10Z:** S6 meridian-entities-api → S6b bond rows → **S6c bond check and bond decision** → S7 UIT link.
- **Block 6, ≈ 14:10–15:00Z:** **S10 meridian-holdings (hold ends)** → S15-lite → **S13 Access** [F] (last: from here
  anonymous `d1-today` answers 302).
- **Block 7, ≈ 15:00–16:15Z:** S17 end-of-day decision → S18 records (no D1, no deploy). Finish ≈ 16:15Z, before 17:40.
- **Hard limits:** no D1, deploy or route call inside **05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z**; a step that would
  straddle a window waits for its end; the COST hold (S4 → S10) closes the same day; if S10 cannot happen on Thu 24, roll
  DAYS F2 back the same day (S8) — the old writer's next run is **Sun 27 04:00Z** (`0 4 * * sun`), so the hold or the full
  COST data step must be settled before then (§6.3).
- **S14 (manual holdings `/run`) stays off on Thu 24** (v5.1, §4.3 gate cannot pass; §2 S14: its D1 read cost has never been measured; the first new-code
  run is the **Fri 25 04:00Z cron, 55k**). **S12 (cases)** runs after the Main Lane reads the first new-code runs (earliest
  Mon 28, §2 S12). **S16 (manual FIRDS) is skipped**; the first new-code FIRDS run is **Sun 27 11:00Z**.

Pairwise order (unchanged from v4): Pages → Ops (S1 → S2); Ops → proxy (S2 → S5); Ops → holdings (S2 → S10); key → registry →
switches → cases (S3 → S8 → S11 → S12); registry F2 → enrich → holdings (S8 → S9 → S10); enrich binding and Ops before Access
(S2, S9 → S13); migration → readers → link → writer (S4 → S5/S6 → S7 → S10); entities-api → ptotal → visual check
(S6 → S6b → S6c). v4's conflict table O1–O9 still holds, with these changes: **O5/O9** — the first new-code run is the Fri 25
04:00Z cron (no S14 by default); **O6** — Thursday has no holdings cron; the 06:00/06:50 enrich runs (old code, skip set
`[0,1]`, Thursday not skipped) finish before Block 0; **new O10** — S13 moves to the end of the production steps so the lane
can read anonymous `d1-today` before and after every D1 block (Control "What" 1); its only predecessors are S2 and S9.

---

## 1. Preconditions

### 1.1 Before the day (Wed 23)
| # | Check | Pass |
|---|---|---|
| D-1 | MA-DEC-GOLIVE release packet issued with Control, Task, Start Approval (= release approval, on final hashes after the C-11 PASS) and a `/change-request` (`claude/packets/MA-DEC-GOLIVE_Change_Request.md`) covering: Pages source switch; COST migration (N headers) + UIT migration; bond `ptotal-apply.sql` (171 rows); registry writes; `OPS_INGEST_KEYS` put; two LaunchAgent reinstalls; holdings cron change; Access paths; entities-api deploy (BND-02, `proceeds_total`); **meridian-proxy deploy with Changes/Overlap/Compare/Exposure stock and country on**; **the switch-off edit as the proxy's rollback (§6.2 R-P)** | Founder-approved |
| D-2 | Release HEAD pushed; `git rev-parse HEAD` = `git ls-remote origin refs/heads/December-2026`; `git merge-base --is-ancestor 02ab548 HEAD` | equal; ancestor |
| D-3 | `git diff 02ab548 HEAD --stat -- App/ docs/` lists exactly these 7 files (release commit `c99256d`, RELEASE.BUILD §2), and `git diff c99256d HEAD --stat -- App/ docs/` is empty: (1) `App/index.html` 9 × stamp; (2) `App/Ops/src/console-page.js:25` stamp; (3) `App/Ops/tests/patch-rel.test.mjs:34` stamp; (4) `App/ETF Refresh/src/index.js:35` `false` → `true`, that token only — its trailing comment still reads "off (unmeasured)", stale and **left as is** (changing it would change every D-12 patch; January, DML-1221-8); (5) `App/ETF Refresh/tests/kill-switch.test.mjs`: `:48` `SHIPPED_ON` gains the country switch, `:49` **retitled** (check unchanged), helpers `ANSWERS`/`REFUSED`/`only`/`expectFlipped`, the three country-off tests rewritten (E-1), and a **fourth test edit** ("with the country switch turned on…": `loadProxy` takes `...REQUIRES.EXPOSURE_COUNTRY_ENABLED`, DML-1221-7); (6) `docs/index.html`; (7) `docs/ma-etf.js` (both regenerated by `generate-docs.mjs`; `App/ma-etf.js` itself unchanged) | nothing else |
| D-4 | Suites (§1.4) green on HEAD, `ops-a` M-2 mirror check included (RF-1) | all pass |
| D-5 | Cron three-point check for the holdings expression change: `MA-DEC-HLD.DAYS_Report.md` §10 (index audit, single-run reads, per-run and per-day budget), reviewed in `MA-DEC-HLD.DAYS.REVIEW_Report.md`. Count stays 4 of 5: no trigger is added | present |
| D-6 | **C-10 rehearsal: Tue 22 (done, DML-1222-1)**, `MA-DEC-DIFF.MEASURE.REH_Report.md` (`1a452b0c0e0c7a37`): 127 steps, 26,576 rows read, 0 written; M-1…M-5 inside their limits; M-4 = 171 / 0 / 0; M-6 pass (88 trees). COST 3b, E4 and R3 have no measured figure (3b plan only; E4 and R3 are rendered on the day). Local parts (R2, R4, R5/R13): RELEASE.BUILD §5–§8 | done; figures in §4.1, §4.1a, §7.1 |
| D-7 | Founder usage room after the Wed 23 reset; safe pause points: before S4, after S10 (§6.3) | Founder confirms |
| D-8 | Founder can sign in to: GitHub (Settings → Pages), Cloudflare dashboard, Zero Trust (meridian-ops Access app), the Ops console; `"$W" whoami` shows `workers_scripts` and `d1` | confirmed |
| D-9 | **No ETF-tab Changes/Overlap/Compare/Exposure use by anyone until S5 on Thu 24** (old proxy `9253b611`: Changes measured 5,946,020 rows for one EEM call on the a4a9087 SQL and ≈ 861M for 12 calls on the live SQL — ROUTE.COST §3, GOLIVE stop2 §3; risk of public calls accepted, DML-1212-3/-7) | Founder aware |
| D-10 | **COST N for the record:** 8 on Sat 12 and on Mon 14 (set changed: SPDW out, SPIB in — DML-1214-2). It may change again after Sun 20's cron; S0.8 is the binding read | recorded |
| D-11 | Product notes for the owner before release (CTRY §8 (c)): country ranking led by leveraged/inverse funds summing > 100 % (IVV at 97 % not in the top 50); the `a` row's asset figure is not a real total; Apple search misses IVV (`Apple, Inc.`) and includes Apple bonds (E1D); `NVDA` matches 0 rows (EXPO). All pre-existing; none blocks the cost decision | noted by the Founder |
| D-12 | **Switch-off variants prepared and tested (E-2, O-5): done, commit `91a36af`.** `claude/packets/golive-patches/` holds six patches (sha256, tests, bundles: `MANIFEST.md`) against the release commit, each touching only `App/ETF Refresh/src/index.js:31–35` and `SHIPPED_ON` in `kill-switch.test.mjs`: **Changes off** (`:31`), **Overlap off** (`:32`), **Compare off** (`:33`), **Exposure off** (`:34` **and** `:35` false, both out of `SHIPPED_ON`), **country off** (`:35` only), **all off** (`:31–35` false, `SHIPPED_ON` empty). Each is applied to a scratch copy and is green on the **full** proxy suite (§1.3 ETF line, `kill-switch` included); its `--dry-run` bundle is built (274/274, kill-switch 8/8 each) | 6 patches, 6 × green, 6 bundles |

### 1.2 Release-packet commit (not part of the go-live sitting; verified at S0 and S1)
| # | Change | Check on the day |
|---|---|---|
| P1 | `App/index.html`: the 9 local `<script src>` stamps → `?v=rel-20261224` | `grep -c 'v=rel-20261224' docs/index.html` = 9 |
| P2 | `App/Ops/src/console-page.js:25` `CONSOLE_RELEASE_STAMP = 'rel-20261224'` (`ops-secure` fails if it differs from P1) | grep |
| P3 | `App/Ops/tests/patch-rel.test.mjs:34` pinned stamp → `rel-20261224` | suite |
| P4 | `node generate-docs.mjs`; commit `docs/` (11 files); `docs/.nojekyll` stays (clears `ops-a` M-2, RF-1) | `git ls-tree HEAD docs/ \| wc -l` = 12 |
| P5 | `App/ETF Refresh/src/index.js:35` `EXPOSURE_COUNTRY_ENABLED = true` (DML-1221-2; reviewed by C-11), with `kill-switch.test.mjs:48` `SHIPPED_ON` + `'EXPOSURE_COUNTRY_ENABLED'` **and the E-1 rewrite of the three tests that hard-code "country off"** (`:84–96` "shipped as is", `:127–141` "EXP.SWITCHON shipped", `:143–147` "Exposure off refuses the whole route…"), so that every expectation follows from `SHIPPED_ON` and `REQUIRES` (`:46`). Done in `c99256d`, with a fourth test edit and a retitle (D-3 (5)) | D-3 diff; suites |

### 1.3 Suites (D-4, and again at S0 on the release HEAD)
```bash
for f in App/Ops/tests/*.mjs; do case "$f" in *ingest-contract.mjs|*boost-heartbeat-resilience.mjs) continue;; esac; node "$f" || echo "FAIL $f"; done
node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs
node --test "App/Corporate Atlas/tests/"*.test.mjs
node --test "App/Corporate Atlas/bonds/tests/"*.test.mjs
node --test tools/factory/test
node --test --no-warnings tools/d1-measure/test/*.test.mjs
BOOST_RUNNER="App/Corporate Atlas/scripts/entities-enrich-boost-run.mjs" node App/Ops/tests/boost-heartbeat-resilience.mjs
```
Expected: all green. `ops-a` (M-2 mirror passes only after P4), `ops-secure`, `patch-rel` (9 × `rel-20261224`), `registry-days-f2`;
`kill-switch`, `etf-exposure`, `etf-diff-harden`, `etf-diff-cache-meter`, `etf-changes`, `d1-limits` (61/61), `etf-exposure-ui`,
`etf-diff-ui` in the ETF line. **`kill-switch.test.mjs:48` pins the shipped state** (`SHIPPED_ON`, checked against the source at
`:50`): the release-packet flip of `:35` must add `'EXPOSURE_COUNTRY_ENABLED'` to `SHIPPED_ON` in the same commit, or the suite
is red (and so must every R-P switch-off, §6.2). **E-1 — that is not enough on its own.** RUNBOOK5.REVIEW §3 ran the flip with
only `SHIPPED_ON` edited: 5 pass / 3 fail, and the same 3 fail for Exposure off and all off. The three tests at `:84–96`,
`:127–141` and `:143–147` hard-code "country off" (`loadProxy(SRC, { on: [] })` expecting a country 503, and a `flipped` list
that assumes country starts off). The release commit rewrites them so that every expectation is derived from `SHIPPED_ON` and
`REQUIRES` (`:46`, `EXPOSURE_COUNTRY_ENABLED` needs `EXPOSURE_ENABLED`): a switch listed and with its requirements listed must
answer and read D1; any other must 503 with zero touches; `flipped` = the shipped-on names leaving. Then a later switch-off
changes only the constant(s) in `src/index.js:31–35` and `SHIPPED_ON` (D-12, §6.2). Also green: `preflight-*` in the first loop; `hld-cost-migration`
(17 tests), `holdings-days`, `holdings-cursor`, `uit-build` (13/13) in the second line; `bnd-02`, `bnd-show`, `bond-ui`, `exp-cap`, `exp-ui`
in the third; `boost-heartbeat-resilience` runs once, with `BOOST_RUNNER`. `ingest-contract.mjs` is skipped (live endpoint).
`fi-009-worker` passes in the repo tree only. `firds-ops-seed` prints
`installed FIRDS agent runs: … (old path)` at S0.3 and `(new path)` after S11.

### 1.4 S0 — Block 0 (≈ 07:20–08:40Z) [L], Founder present. Read-only. Cost per call: §4.1.
| # | Action | Expected / pass | Stop rule |
|---|---|---|---|
| S0.1 | `ls .git/*.lock`; `git branch --show-current`; `git fetch`; HEAD = `ls-remote origin refs/heads/December-2026` = the release HEAD (D-2, D-3) | no lock; `December-2026`; equal | any difference → STOP |
| S0.2 | Day and time: **Thu 24 Dec**; now ≥ 07:10Z; plan avoids 11:40–12:10, 17:40–18:10, 23:50–00:10Z | true | otherwise STOP |
| S0.3 | Suites §1.3 | green; `firds-ops-seed` `(old path)` | any red → STOP |
| S0.4 | **Rollback targets, re-read now.** For each Worker `"$W" deployments list -c <toml> --json` (Cloudflare API, 0 D1) → `$GL/targets.txt` | expected (unchanged since 12 Dec, GOLIVE stop2 §2): meridian-holdings **`b12dc029-1da4-44be-925d-e459b8fc049b`** · meridian-proxy `9253b611-341b-4c70-8e24-d2b3bc642553` (**not a rollback target**, §6.2 R-P) · meridian-entities-api `e35d7c55-013f-4bf5-8bb2-a7d75fe60eca` · meridian-ops `d9c3c386-e6e1-45bd-afd9-26cc3a06d409` · meridian-entities-enrich `aa39edf6-6509-4931-9aef-b306c694fbec` · meridian-control `0b832475…` (not touched) | holdings ≠ `b12dc029…` → STOP. Any other differs → record it as that Worker's target |
| S0.5 | **Hold record for S4–S10:** no `/run` caller active; holdings cron is Sunday-only until S10; `"App/Corporate Atlas/scripts/entities-enrich-boost-status.sh"` → **Paused: YES**, `ops_job_pause` pause_id 4 open to 2027-01-15; `"App/Corporate Atlas/scripts/firds-seed-status.sh"` → idle; **S-3: no mapper run planned** | `$GL/hold.txt` | boost not paused → STOP |
| S0.6 | **`TODAY`** (after 07:10Z; analytics lag 25–30 min, so the 06:50 enrich may not show until ≈ 07:20) → `W0` = rowsWritten, `R0` = rowsRead. **Do not open the console's Drift & Budget tab before S2** (old meridian-ops recounts `openfigi-status`, ≈ 171k reads a load), **nor after S2 on Thu 24** (E-4, S2 check 2) | recorded | **Go/no-go §4.3: `R0` ≤ 120,000** |
| S0.7 | **EXPLAINs** (0 rows each, measured 12 Dec): E1, E2, E3: the commands under this table | E1 `SEARCH … COVERING INDEX idx_holdings_series_month`; E2 subquery on that index + rowid lookup; E3 `SCAN e` + `SEARCH f … idx_holdings_status_series_month` + `SEARCH s … idx_snapshot_series` | any `SCAN` of `fund_holdings_monthly` → §6.4. E3 differs → STOP before S4 |
| S0.8 | **Holdings state and the day's COST set:** (a) `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key IN ('hold_all_jobs','etf_offset','last_run_status','etf_cursor_series','etf_cursor_stall','etf_tier_state')"`; (b) **1c** and **1d**, one D1R each, text verbatim from `App/ETF Refresh/migrations/ma-dec-hld-cost-1-precheck.sql`; (c) **1a** → `$GL/cost-1a.json`; save 1d as `$GL/cost-1d.json` (S0.8a renders from both; S4 writes both again) | `hold_all_jobs` = `false`; no `etf_cursor_series` / `etf_tier_state`; **1d `ok` = 1**, **N = `n_headers`**, 1a ↔ 1c one to one. Record N and rows in `$GL/state-before.json` | `hold_all_jobs` = `true` → find out why first. **1d `ok` = 0 → no COST today** (§6.4). N = 0 → S4 steps 2 and 3b skipped |
| S0.8a | **E4/E5** (0 rows each, measured 11–12 Dec): the step-2 delete rendered with S0.8's N (E4) and 3b rendered with S0.8's 1a pairs (E5): the commands under this table. Skip if N = 0 | E4: target PK seek on `sqlite_autoindex_fund_snapshot_monthly_1`; `MATERIALIZE st` with `SCAN s` (header table, expected) + `SEARCH f … idx_holdings_status_series_month`; E5: PK probes only | D1 rejects → STOP before S4. `SCAN f` in E4 → STOP before S4 |
| S0.9 | **Meter keys (R-5):** `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key IN ('exposure_meter_2026-12-24','diff_meter_2026-12-24')"` | **no rows** (the live proxy's source has no meter: `git show 7cdb345:"App/ETF Refresh/src/index.js"` contains neither `exposure_meter_` nor `exposure_rows_`) | a row exists → §2 S5 "meter handling" before S5 |
| S0.10 | **R-EXP1 before values** (entities-api, still `e35d7c55`), in this order, **one call each, no retry**: `curl -s -o "$GL/rexp1-before-<T>.json" -w '%{http_code}\n' "$E/api/exposure/etf/<T>"` for **IYLD, MBB, EEM**; `jq -r .newest_stored_month` each | IYLD 200, MBB 422 `too_large` (body still carries `newest_stored_month`), EEM 200 (as W1R5) | any other status → STOP that check, record, do not retry |
| S0.11 | **Bond before value:** `curl -s -D "$GL/fi-cov-before.h" "$E/api/fi/coverage" \| jq -c '.totals'` | no `documents` key (pre-BND-02) | non-200 → record, no retry |
| S0.12 | Founder present, both terminals open, §2 printed. **No `/api/etf-*` call on the old proxy today** (v4's S0.10 is removed: §8.1) | yes | — |
| S0.13 | `TODAY` again at the end of Block 0 | recorded | — |

**S0.7 commands** (0 rows each):
```bash
D1R "EXPLAIN QUERY PLAN SELECT COUNT(*) AS n FROM fund_holdings_monthly WHERE series_id = 'S000000000' AND report_month = '2026-09'"   # E1
D1R "EXPLAIN QUERY PLAN DELETE FROM fund_holdings_monthly WHERE rowid IN (SELECT rowid FROM fund_holdings_monthly WHERE series_id = 'S000000000' AND report_month = '2026-09' LIMIT 1000)"   # E2
R0B="WITH x AS MATERIALIZED (
  SELECT e.ticker, e.series_id,
    (SELECT MAX(f.report_month) FROM fund_holdings_monthly f WHERE f.snapshot_status = 'complete' AND f.series_id = e.series_id) AS mc,
    (SELECT MAX(s.report_month) FROM fund_snapshot_monthly s WHERE s.series_id = e.series_id) AS mh
  FROM etf_master e WHERE e.series_id IS NOT NULL)
SELECT ticker, series_id, mc AS report_month, mh FROM x
WHERE mc IS NOT NULL AND (mh IS NULL OR mc > mh)
ORDER BY ticker"                                       # R0b of ma-dec-hld-cost-rollback.sql, verbatim; §6.2 #4 runs it
D1R "EXPLAIN QUERY PLAN $R0B"                          # E3
```
**S0.8 (b) 1c**, and wherever "the 1c read" is named: `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset\`' ORDER BY key"`

**S0.8a commands** (0 rows each; skip if N = 0). `N` and `PAIRS` are rendered exactly as in S4 steps 1–3:
```bash
N=$(jq -r '.[0].results[0] | if .ok == 1 then .n_headers else "STOP" end' "$GL/cost-1d.json"); echo "N=$N"
sed "s/{N}/$N/g" "App/ETF Refresh/migrations/ma-dec-hld-cost-2-delete.sql" > "$GL/cost-2-delete.N$N.sql"
D1R "EXPLAIN QUERY PLAN $(grep -v '^[[:space:]]*--' "$GL/cost-2-delete.N$N.sql")"                                       # E4
PAIRS=$(jq -r --arg q "'" '.[0].results | map("(\($q)\(.series_id)\($q), \($q)\(.report_month)\($q))") | join(", ")' "$GL/cost-1a.json")
D1R "EXPLAIN QUERY PLAN SELECT COUNT(*) AS n FROM fund_snapshot_monthly WHERE (series_id, report_month) IN (VALUES $PAIRS)"   # E5
```

---

## 2. The step list (Thu 24 Dec; run in the §0 order)

Format per step: **Who · When · Command · Expected · Record · Check · Stop rule · Rollback.** Before every Worker deploy:
`"$W" deployments list -c <toml> | tail -5`; the latest must equal the target recorded at S0.4 or by the previous step that
changed it, else STOP and record. Every D1 statement and route call is in the §4.1 table with its cost and stop rule.

### S1 — Front end: Pages → `December-2026` `/docs` (Block 1, ≈ 08:45Z, ≈ 30 min)
- **Who:** [F] switches Pages; [L] verifies (GitHub Pages only, 0 D1).
- **Before:** `git ls-tree HEAD docs/ | wc -l` = 12; `grep -c 'rel-20261224' docs/index.html` = 9; `for f in docs/*; do cmp "$f" "App/${f##*/}"; done` silent except `.nojekyll` (RF-1).
- **Action [F]:** GitHub → `navinmv81/meridian-atlas` → Settings → Pages → branch **`December-2026`**, folder **`/docs`** → Save. Say "switched" with the time.
- **Check [L]** (wait ≈ 1–3 min, repeat until all match):
  ```bash
  for f in index.html ma-etf.js ma-entities.js ma-13f.js ma-research.js ma-ops.js ma-modal.js ma-dcf.js ma-market.js ma-data.js ma-search.js; do
    a=$(curl -s "https://navinmv81.github.io/meridian-atlas/$f?nocache=$(date +%s)" | shasum -a 256 | cut -c1-16); b=$(shasum -a 256 "docs/$f" | cut -c1-16)
    [ "$a" = "$b" ] && echo "OK $f" || echo "DIFF $f"; done
  curl -s -o /dev/null -w '%{http_code}\n' https://navinmv81.github.io/meridian-atlas/.nojekyll      # 200
  curl -s https://navinmv81.github.io/meridian-atlas/index.html | grep -c 'v=rel-20261224'         # 9
  ```
- **Expected:** 11 × OK, 200, 9. **Do not open the site's ETF tab, `#/fi` or any page that calls an `/api/` route** (C-4: each page load calls routes whose cost is not in §4.1; the old proxy is still live). The console Health tab shows "health source not deployed yet" until S2.
- **Record:** time, source commit, 11 hashes → `$GL/pages.txt`.
- **Stop rule:** any DIFF after 15 min, or `README.md` served (Jekyll) → roll back.
- **Rollback:** [F] Pages → `November-2026` `/docs` (`7cdb345`, stamp `rel-20261127`). Deeper source: `October-2026` `/docs` at `98e830e` (note: `origin/October-2026` has moved to `a01ffe2`; use the commit, CLAUDE.md DML-1211-9).

### S2 — meridian-ops (≈ 09:15Z, ≈ 25 min) — [SECURE §2] B
- **Who:** [L]; [F] for the signed-in console checks. **When:** only after S1 serves the new files.
- **Before:** deployments → `d9c3c386…` (ops **code target**).
- **Command:** `"$W" deploy -c App/Ops/wrangler-ops.toml`. **Expected:** `env.DB (meridian-etf)` + the 14 `OPS_*`/`CF_*` vars, no routes. **Record** ops-v1.
- **Checks:**
  0. **The console always opens on Cases** (`App/ma-ops.js:579`): opening it is one D1 read (C2-0). Open it **once**; do not reload the browser page (that reads Cases again).
  1. [F] signed-in console Health tab: one `GET /api/ops/admin/jobs?view=health` → 200, `source: "meridian-ops"`, `rows_read` ≈ 491 (C2-1).
  2. [F] Drift & Budget **once**: `openfigi-status` `cached: false` (≈ 171,000 rows, C2-2; record the response's own `rows_read`), then **one** reload with the tab's own **Refresh** button → `cached: true`, `rows_read` 1–2. Read check 5 in the same page, then **close the console** (E-6): Health re-reads 491 rows every 10 minutes while it is the open tab (`ma-ops.js:16`, `:215`), and again each time the browser tab is shown. The console is not opened again for any go-live step. **E-4: after this reload nobody opens Drift & Budget again on Thu 24** — not at S13, not for the end-of-day check (§5), not for any mid-day account figure; those use the **Cloudflare dashboard D1 metrics** only (0 D1). Why (`App/Ops/src/ops-api.js:125–134`): "The snapshot is reused while it is younger than OPENFIGI_SNAPSHOT_MAX_AGE_MIN (720 min = 12 h)" and the code allows "at most 2 full recounts a day (≈342k reads)". A load after ≈ S2 + 12 h (≈ 21:20Z) recounts again, + ≈ 171,000. The worst day counts that second recount anyway (§4.2, guard (b)).
  3. [L] `curl -s -o /dev/null -w '%{http_code}\n' "$O/api/ops/admin/jobs?view=health"` → **302** (Access, 0 D1).
  4. [L] `curl -s -X POST "$O/api/ops/ingest/sweep" -H 'X-Ops-Check: deadman' -d '{}'` → **401** (key check, 0 D1).
  5. Console script tags carry `?v=rel-20261224`.
- **Stop rule:** a check fails after one re-check 60 s later of a **0-D1** check (3, 4, 5 only — edge rollout lag; 5 in the open page, without a reload); checks 1–2 are not repeated → roll back.
- **Rollback:** `"$W" rollback d9c3c386-e6e1-45bd-afd9-26cc3a06d409 -c App/Ops/wrangler-ops.toml` (code and the 5 Nov secret set).

### S3 — `OPS_INGEST_KEYS` with `firds-local` (≈ 09:40Z, ≈ 20 min) — [JOBS §2] as corrected (DML-1212-2, audit E11)
- **Who:** [F] for every key step. The key is never printed, pasted or shown to Claude; the secret holds hashes only. [L] reads deployments.
- **Before [L]:** deployments → latest = ops-v1. Record ops-v1 as the **secret target**.
- **The put file is the Founder's 8-entry file built on 12 Dec** from the 002b file's **`.map`** object plus `firds-local` (not a flat 7-key file: JOBS §2 step 2 assumed flat; the 002b file wraps the map). meridian-ops reads the secret as a flat JSON `{emitter_id: sha256_hex}` (`App/Ops/src/ops-api.js:565–571`).
- **Check before the put [F]** (counts and names only, no values): the base's `.map` has 7 keys, the put file is flat with 8 keys, the one extra key is `firds-local`, and every other key's value equals the base's `.map` value.
- **Command [F]:** `"$W" secret put OPS_INGEST_KEYS -c App/Ops/wrangler-ops.toml < <the 8-entry put file>`. **Expected:** success; new version (Secret Change) → **ops-v2**.
- **Check [F]**, in the shell where the setup block ran. The lines are quoted from `MA-DEC-OPS.JOBS_Runbook.md` §2 step 5; take nothing else from that section (it sets `W` to a different folder, which would break this runbook's `W`). The first line loads the key file without showing it:
  ```bash
  set -a; . ~/.meridian-secrets/firds-ops-ingest.env; set +a
  OPS_JOB_ID=local.firds-weekly-seed node App/Ops/tests/ingest-contract.mjs auth
  OPS_JOB_ID=local.firds-weekly-seed node App/Ops/tests/ingest-contract.mjs validation
  unset OPS_INGEST_KEY
  ```
  Expected: `auth`: wrong/missing key → 401. `validation`: `firds-local` key, invalid bodies → 400; nothing written. Both end `ALL PASSED`.
  - **The 7 old emitters:** re-probe each the same way (400, not 401 = still authenticates). **Each old emitter has its own key file and its own `OPS_JOB_ID`:** change both, and run the `unset` line after each one. Never run `idempotency`.
  - **A failed check is not by itself a reason to roll back the secret put.** What it means, by the stop rule below:
    - `Set OPS_INGEST_URL, OPS_EMITTER, OPS_INGEST_KEY and OPS_JOB_ID.` → the key file was not loaded. Nothing was sent, so it says nothing about the put. Run the block again from its first line.
    - An **old emitter** gets 401 on `validation` with its own key file loaded → it no longer authenticates. This is the stop rule: roll back the put.
    - Any other failure, `firds-local` included → not in the stop rule, so no rollback on that alone. Stop, do not retry (M4), and tell the Main Lane.
  - **Cost (C3-1, `App/Ops/src/ops-api.js`):** the three `auth` probes stop at `:704` ("if (!emitter) return … 'unauthorized' }, 401") and the 14 invalid bodies at `:708–716` ("if (v.error) return … 400"), all before the first D1 statement (`:721`): **0 D1**. The last `validation` probe is a *valid* event for `local.no-such-job`; it reaches `:721` ("SELECT … FROM ops_job_registry WHERE job_id IN (?, 'ops.ingest')") and gets **422** at `:728`: ≤ 2 rows, 0 written. 8 emitters → ≤ 16 rows.
- **Stop rule:** counts/names disagree, or an old emitter fails auth → roll back the put.
- **Rollback:** `"$W" rollback <ops-v1> -c App/Ops/wrangler-ops.toml`.

### S8 — Registry: JOBS #1–#5, #7 and DAYS F2 (Block 2, ≈ 10:05Z, ≈ 30 min) — [JOBS §3], [DAYS.R] F2
- **Who:** [L] runs; [F] confirms the #7 list (confirmed in the release packet: a nod on the day).
- **1 — pre-check** `D1Q App/Ops/migrations/registry-2026-12-jobs-precheck.sql`: `needs_change = 1`, `applied_events = 0` on all 18 rows; FIRDS `observed_since` it would set = **`2026-12-27T10:30:00Z`** (`date('2026-12-24 HH:MM','-11 hours','+1 day','weekday 0')` = 2026-12-27 for 08:00, 13:05, 16:00 and 23:59 — computed with node:sqlite, 21 Dec).
- **2 — [F] confirms the #7 list.**
- **3 — apply:** `D1Q App/Ops/migrations/registry-2026-12-jobs-apply.sql` (10 statements), then `D1Q App/Ops/migrations/registry-2026-12-jobs-apply-manual.sql` (26 statements). Save each output under `$GL/`; record every statement's `meta.changes`.
  - **Statement count (P-4):** the files hold 4 and 13 `;` inside string literals and D1 does the split (RELEASE.BUILD §8). After each file `jq 'length' <saved output>` must be **10**, then **26** (DAYS apply **2**; jobs rollback **36**; DAYS rollback **2**). Any other length → **STOP**: run no further apply file, run the two post-checks (read-only) and report before deciding the rollback.
- **4 — DAYS F2:** `D1Q App/Ops/migrations/registry-2026-12-holdings-days-apply.sql` (2 statements) → `cf.meridian-holdings` `intended_schedule.exprs` = `["0 4 * * sun,wed,fri"]`, one audit event. **Skip if S0.8 1d `ok` = 0 or S0.7 showed a SCAN** (§6.4).
- **5 — post-check:** `D1Q App/Ops/migrations/registry-2026-12-jobs-postcheck.sql` → `done = 1`, `events = 1` on every applied row; `D1Q App/Ops/migrations/registry-2026-12-holdings-days-postcheck.sql` → `exprs` `["0 4 * * sun,wed,fri"]`, `done` 1, `events` 1, `rollback_events` 0.
- **Expected after S8 — two sev2 cases, not a fault (B-4):** `cf.meridian-holdings` missed **`2026-12-18T04:00Z`** and missed **`2026-12-23T04:00Z`**, raised at the 12:00 London sweep, with a banner on the Mac. The sweep looks back 7 days with the **new** schedule, so it expects a Friday and a Wednesday run that were never scheduled (`App/Ops/src/lateness.js:235`; `ops-api.js:886`). **Not a stop, and not a reason to roll S8 back.** The Founder closes both on **Sat 26 or later** (§5, §5.2). Any other `job_missed` case is unexpected.
- **Stop rule:** a wrong statement count (above) → STOP. A read stop (§4.1 C8-1, §4.1a), any statement errors, or any row not `done` → run the rollback and STOP the JOBS chain (S11, S12). DAYS F2 failed → no S10 today.
- **Rollback:** `D1Q App/Ops/migrations/registry-2026-12-jobs-rollback.sql` (36 statements) then its post-check; DAYS F2: `D1Q App/Ops/migrations/registry-2026-12-holdings-days-rollback.sql` then the DAYS post-check → `exprs` `["0 4 * * sun"]`, `rollback_events` 1. **If holdings is not deployed today, DAYS F2 is rolled back the same day** (else Fri 25 04:00 becomes a false `job_missed`).

### S9 — meridian-entities-enrich (≈ 10:35Z, ≈ 20 min) — [SECURE §2] D
- **Who:** [L]. **Window:** never 05:50–07:10Z. **Before:** deployments → record as **enrich target** (re-read now, after S3).
- **Command:** `"$W" deploy -c "App/Corporate Atlas/wrangler-entities-enrich.toml"`. **Expected:** `env.OPS (meridian-ops)`, `env.DB`, vars `OPS_INGEST_URL`, `OPS_EMITTER`, `OPS_D1_TODAY_URL`; crons `0 6 * * *`, `50 6 * * *` (`toml:36`). **Record** enrich-v1.
- **Checks:** none live now (0 D1). Next 06:00Z (**Fri 25**): expbf skipped (`out_of_window`, Friday in `[0,1,3,5]`); dead-man `HTTP 200`. First expbf on new code: **Sat 26 06:00**.
- **Stop rule:** `env.OPS` missing → roll back now; **S10 does not deploy today**; roll back DAYS F2 (S8).
- **Rollback:** `"$W" rollback <enrich target> -c "App/Corporate Atlas/wrangler-entities-enrich.toml"`, outside 05:50–07:10Z, never while holdings runs Wed/Fri (roll back the holdings trigger first, §6.2).

### S11 — FIRDS and boost LaunchAgents ([F], after S9, ≈ 10:55Z, ≈ 20 min; 0 D1) — [JOBS §5, §6]
- **Who:** [F], own Terminal. **Same day as S8 #5 and before Sun 27 10:30Z.** Never while a FIRDS run is in progress; never on a Sunday before 11:00 London.
- **FIRDS:**
  ```bash
  "App/Corporate Atlas/scripts/firds-seed-status.sh"
  "App/Corporate Atlas/scripts/firds-seed-install.sh"
  plutil -p ~/Library/LaunchAgents/com.meridianatlas.firds-weekly-seed.plist | grep -E 'firds-local-seed|OPS_TRIGGER'
  ```
  Expected: status idle before the install; `Ops reporting: key file present`; ProgramArguments end `scripts/firds-local-seed.mjs`; `OPS_TRIGGER => launchd`; schedule unchanged (Sunday 11:00 local).
- **Boost (stays paused):**
  ```bash
  ls -la "App/Corporate Atlas/.entities-enrich-boost-paused"
  "App/Corporate Atlas/scripts/entities-enrich-boost-install.sh"
  plutil -p ~/Library/LaunchAgents/com.meridianatlas.entities-enrich-boost.plist | grep -E 'boost-run|Hour'
  ```
  Expected: the flag file exists; runner `scripts/entities-enrich-boost-run.mjs`, hours 11 and 17 at :50; the flag still exists after. (The installer refuses unless the Mac's zone is `Europe/London`.)
- **Check:** `node --test "App/Corporate Atlas/tests/firds-ops-seed.test.mjs"` prints `(new path)`.
- **Stop rule:** wrong path or missing key line → roll back that agent; if FIRDS is rolled back, roll back the S8 jobs file with it (else a false `job_missed` after Sun 27 23:00Z).
- **Rollback:** `SEED_SCRIPT_REL=firds-local-seed.mjs "App/Corporate Atlas/scripts/firds-seed-install.sh"`; `RUN_SCRIPT_REL=entities-enrich-boost-run.mjs "App/Corporate Atlas/scripts/entities-enrich-boost-install.sh"`.

### S4 — COST migration, holdings held (Block 3, ≈ 11:00Z, ≈ 25 min; must end by 11:35, else start at 12:10) — [COST §3], [COSTFIX.R] N1–N4
- **Who:** [L]. **Hold:** S0.5 record in force from step 1 to S10. `TODAY` before (C-4/C-17 record).
- **1 — pre-check:** 1a, 1b, 1c, 1d, one **D1R** each, text verbatim. Save 1a → `$GL/cost-1a.json`, 1b → `$GL/cost-1b-headers.json` (R3 backup; sha256 to the record), 1d → `$GL/cost-1d.json`; then
  `N=$(jq -r '.[0].results[0] | if .ok == 1 then .n_headers else "STOP" end' "$GL/cost-1d.json"); echo "N=$N"`.
  - **Expected:** `ok` = 1; N = `n_headers` = `n_header_keys` = `n_keys`; `n_headers_without_key` = 0; 1a ↔ 1c one to one; N equals S0.8's N (if not: record both, continue only with `ok` = 1 and re-render E4/E5).
  - **Stop:** `ok` = 0 or `N=STOP` → STOP; §6.4. **N = 0:** skip steps 2 and 3b; record "COST: N = 0, no delete".
- **2 — delete** (one statement, `changes` gated, **D1Q of the rendered file**):
  `sed "s/{N}/$N/g" "App/ETF Refresh/migrations/ma-dec-hld-cost-2-delete.sql" > "$GL/cost-2-delete.N$N.sql"`; `grep -c '{N}'` → 0; `shasum -a 256` → record; `D1Q "$GL/cost-2-delete.N$N.sql"`.
  - **Expected:** `meta.changes` = **N**. Record `meta.rows_read` (budget 791 + N, §4.1) and `meta.rows_written`.
  - **Stop:** `changes` ≠ N → STOP; re-run the pre-check and report.
- **3 — post-check** (one D1R per statement; never D1Q this file — 3b is a template): 3a, 3b (rendered from `$GL/cost-1a.json`), 3c:
  ```bash
  D1R "SELECT COUNT(*) AS n FROM fund_snapshot_monthly s WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f WHERE f.snapshot_status IS NULL AND f.series_id = s.series_id AND f.report_month = s.report_month)"   # 3a
  PAIRS=$(jq -r --arg q "'" '.[0].results | map("(\($q)\(.series_id)\($q), \($q)\(.report_month)\($q))") | join(", ")' "$GL/cost-1a.json")
  D1R "SELECT COUNT(*) AS n FROM fund_snapshot_monthly WHERE (series_id, report_month) IN (VALUES $PAIRS)"            # 3b (N pairs, 1a order)
  D1R "SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset\`' ORDER BY key"        # 3c
  ```
  - **HARD GATE:** 3a n = 0 and 3b n = 0 and 3c = 1c. Otherwise STOP: no reader and never the writer deploys after a failed gate.
- `TODAY` after.
- **Rollback:** optional R3 — restore the N headers from `$GL/cost-1b-headers.json` (rendered `INSERT OR IGNORE … VALUES {ROWS_FROM_1B}`, **D1Q**, `changes` = N). Not needed for correctness while the old writer and old readers run. **Stop (C-3):** `changes` ≠ N, or `rows_read` over its §4.1a stop (R3 row) → STOP and report.

*Freeze 11:40–12:10Z: no action. The 12:00 London health-check sweep runs.*

### S5 — meridian-proxy and its route checks (Block 4, ≈ 12:10Z, ≈ 60 min) — [COST §3] 4a, R-1…R-5, RF-1…RF-4, CTRY §8
- **Who:** [L] (curl only). [F] watches the figures. **Before:** deployments → `9253b611…` (record; **not** a rollback target).
- **Source check (0 D1):** `sed -n 31,35p "App/ETF Refresh/src/index.js"` → Changes, Overlap, Compare, Exposure, **Exposure country all `true`**; `grep -n -E "DIFF_MAX_ROWS = 700|DIFF_MAX_PAIRS = 2000|EXPOSURE_CLAIM_RESERVE = 780000" "App/ETF Refresh/src/index.js"` → 3 lines.
- **Meter handling (R-5), before the deploy:** S0.9 showed no `exposure_meter_2026-12-24` / `diff_meter_2026-12-24` row → nothing to do; the new build creates both rows on its first miss. **If S0.9 found a row** (an older build wrote it today): the new build refuses every miss until 00:00Z (R-5). Then, with the Founder's yes, delete it — the documented manual reset (`src/index.js:267` diff, `:453` exposure): `D1R "DELETE FROM holdings_pipeline_state WHERE key = '<that key>'"` → `changes` 1 — and re-read S0.9 (no row). No other meter edit, ever (R-5; §10.6 of v4: no burst, no forced 503).
- **Command:** `"$W" deploy -c "App/ETF Refresh/wrangler.toml"`. **Expected:** `env.DB`; vars/routes as the dry run. **Record** proxy-v1.
- **C5-2 comes straight after the deploy (C-11 §8):** run C5-1 (0 D1) and C5-2 back to back as soon as the deploy output shows proxy-v1. C5-2's stop is only 4 rows above its expected 2,000, and the diff meter is shared with every visitor: one public Changes, Overlap or Compare search between the deploy and C5-2 would add to Δ and cause a needless Changes-off.
- **Checks — in this order, one call each, never retried, all before S10.** Each diff/exposure call: `curl -s -D "$GL/s5-<id>.h" -o "$GL/s5-<id>.json" -w '%{http_code}\n' "<url>"`; record status, `x-diff-cache` / `x-exposure-cache`, the budget header, and **Δ = the budget header's used figure minus the previous one** (the meter charges `max(rows_read, 2,000)`, `src/index.js:285`, `:468`). Stop rules are per call in §4.1 (C5-1…C5-15). **Any** stop → no further route call; take the step rollback R-P for that route (§6.2; **all-off if any switch is already off**) and continue with S6 only if the Founder agrees.
  1. **C5-1** `$P/api/ops-health` → **410**, no `access-control-allow-origin` (0 D1).
  2. **Changes, smallest first:** C5-2 `$P/api/etf-changes?symbol=XLE` → 200, miss, Δ = **2,000** (min charge; rows ≈ 1,002) → C5-3 `?symbol=VOO` → 200, Δ ≈ 16,547 → C5-4 `?symbol=IVV` → 200, Δ ≈ 22,287 (or `too_large` with `pairs_limit` 2000 — fail-safe, R-1: record it; measured pairs 1,260, EXPO §3, so a refusal is not expected). Record `current_month` / `previous_month` of each.
  3. **COST reader check (0 D1, replaces v4's holdings-stored calls):** none of the months in C5-2…C5-4 is a (series, month) pair of `$GL/cost-1a.json` (a stranded month is never served).
  4. **Overlap:** C5-5 `$P/api/etf-overlap?a=XLE&b=IVV` → 200, Δ ≈ 12,173 → C5-6 `?a=IVV&b=VOO` → 200, Δ ≈ 21,060.
  5. **Compare (R-2: first D1 sight of the `po` form):** C5-7 `$P/api/etf-compare?symbols=XLE,IVV` → 200, Δ ≈ 11,267 → C5-8 `?symbols=IVV,VOO` → 200, Δ ≈ 20,912.
  6. **Cache:** C5-9 repeat C5-8 → `x-diff-cache: hit`, no `x-diff-budget`, same body bytes (0 D1). A double `miss` = edge cache absent: report, do not roll back for it, make no further repeat.
  7. **Exposure stock (the measured input only):** `TODAY` first; gate (M3): account + 780,000 ≤ 2,000,000. C5-10 `$P/api/etf-exposure?stock=APPLE%20INC` → 200, `x-exposure-cache: miss`, `x-exposure-budget: <used>/2500000`, Δ ≈ 248,515 → C5-11 repeat → `hit`, no budget header, same bytes.
  8. **Exposure country (the measured input only):** gate again (M3) with C5-10 counted. C5-12 `$P/api/etf-exposure?country=US` → 200, miss, Δ ≈ 539,394 → C5-13 repeat → `hit`.
  9. **C5-14 meter rows:** `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key IN ('exposure_meter_2026-12-24','diff_meter_2026-12-24')"` → exposure `c` = Σ exposure Δ (787,909 if as measured), diff `c` = Σ diff Δ (≈ 106,246), no open claims (`f` = {}).
  10. `TODAY` after (expect the lane's ≈ 0.89M to appear within 30 min).
- **Not called (C-4/C-17, no D1 figure for the exact input):** any other stock term, ticker search, broad term, L'OREAL, country other than US; `too_large` probes on BND/AGG/MBB (`too_large` costs 1,404–4,907 rows *local, unmeasured on D1*, SWITCHON.REVIEW §3); `/api/etf-holdings-stored` (*est.* ≤ 35k, never measured — inventory row 18); the ETF tab in a browser.
- **Stop rule:** any status other than the expected one, any Δ above its stop figure (§4.1), or a 503 `busy`/`exhausted` → stop the checks, roll back that route by its switch (R-P). C5-1 fails or COST reader check 3 fails → R-P all switches off and STOP the holdings chain (§6.4).
- **80 % notice on Thu 24 after S5 (E-10):** if Cloudflare's 80 % notice (4,000,000 rows read) arrives, apply **all-off** by R-P (§6.2), not Exposure off. With all-off, what can still come is 374,000 + 171,000 + 49,482, so the day stays ≤ **4,594,482**; with Exposure off alone the diff routes add 665,000 = 5,259,482, over 5M.
- **Rollback:** **R-P (§6.2)** — restore the two files to `c99256d`, then apply **one** pre-tested patch (D-12; the failing route's, or all-off if any switch is already off), kill-switch test, deploy. **Never roll back to `9253b611`** (it is the unbounded old routes and reopens anonymous `/api/ops-health`; Control C-5).

### S6 — meridian-entities-api: R-EXP1 + BND-02 + `proceeds_total` (Block 5, ≈ 13:15Z, ≈ 20 min)
- **Who:** [L]. **Before:** deployments → `e35d7c55…` (**api target**).
- **Command:** `"$W" deploy -c "App/Corporate Atlas/wrangler-entities-api.toml"`. **Record** api-v1. `EXP_CACHE_GEN` g4 → the look-through cache starts cold.
- **Checks (one call each, no retry):**
  1. C6-1…C6-3 `$E/api/exposure/etf/IYLD`, `/MBB`, `/EEM` (in that order) → statuses as S0.10; `newest_stored_month` the same as or later than S0.10.
  2. C6-4 BND-02: `curl -s -D "$GL/fi-cov.h" "$E/api/fi/coverage?golive=1" | jq -c '.totals'` → 200, `x-fi-cache: miss`, `totals.documents` present (`filings`, `shown`, `drafts_replaced`, `drafts_open`, `could_not_read`, `not_covered`, `unknown_reason`); `issuers` / `linked` / `finals` as at S0.11.
- **Stop rule:** 404/500, any `newest_stored_month` earlier than S0.10, or no `totals.documents` on a miss → roll back.
- **Rollback:** `"$W" rollback e35d7c55-013f-4bf5-8bb2-a7d75fe60eca -c "App/Corporate Atlas/wrangler-entities-api.toml"` (allowed while the old writer is live; restores the withholding).

### S6b — Bond `proceeds_total` apply (≈ 13:35Z, ≈ 15 min) — [BND.B] §4
- **Who:** [L]. After S6. Not in a window.
- **1 — files:** `shasum -a 256 "App/Corporate Atlas/bonds/apply/ptotal-"{apply.sql,rollback.sql,rows.tsv}` → `1a33b65f1350f36b…`, `75d9165bb944b698…`, `58525df454a9525e…` (full values in `ptotal-summary.json`). Mismatch → STOP.
- **2 — precondition (D1R ×2):**
  ```bash
  ACC=$(tail -n +2 "App/Corporate Atlas/bonds/apply/ptotal-rows.tsv" | cut -f1 | sed "s/.*/'&'/" | paste -sd, -)
  D1R "SELECT COUNT(DISTINCT accession_number) AS n FROM bond_offering_fact WHERE tranche_seq = 0 AND parser_version = 'bonds-offering-1.2.0' AND accession_number IN ($ACC)"   # EXPECT 171
  D1R "SELECT COUNT(*) AS n FROM bond_offering_fact WHERE field = 'proceeds_total' AND parser_version = 'bonds-offering-1.2.1'"                                                       # EXPECT 0
  ```
  1.2.0 tranche-0 facts for the 171 accessions → **171**; 1.2.1 `proceeds_total` rows → **0**. First ≠ 171 → do not apply; bond decision at S6c. Second = 171 → already applied, skip 3.
- **3 — apply:** `D1Q "App/Corporate Atlas/bonds/apply/ptotal-apply.sql" > "$GL/ptotal-apply.json"`; `jq -c '[.[].meta.changes]'` → **`[40,40,40,40,11]`**.
- **4 — post-check:** `D1R "SELECT COUNT(*) AS n, SUM(value_text LIKE '%before expenses%') AS before_exp FROM bond_offering_fact WHERE field = 'proceeds_total' AND parser_version = 'bonds-offering-1.2.1'"` → n **171**, `before_exp` **89**; reads ≈ 11,747 after the apply (11,576 + 171).
- **Read stops:** §4.1 C6b-1 and §4.1a.
- **Rollback:** `D1Q "App/Corporate Atlas/bonds/apply/ptotal-rollback.sql"` → `[40,40,40,40,11]`; post-check n 0.

### S6c — Bond visual check and the bond decision (≈ 13:50Z, ≈ 10 min) — MF-1
- **Who:** [F] in their browser (hard refresh), or [L] in the browser pane. **Exactly two page loads:** `https://navinmv81.github.io/meridian-atlas/#/fi` (calls `/api/fi/coverage`, C6c-1) and one bond page loaded **directly** — `https://navinmv81.github.io/meridian-atlas/#/bond/0000092122-24-000083/0` (Southern Co; calls **F2 `/api/fi/bonds/{acc}/{seq}`** = `/api/fi/bonds/0000092122-24-000083/0`, `App/ma-entities.js:2609`, C6c-2).
  - **E-3 — why not `#/fi/cik/92122`:** that page calls F1b `/api/fi/ciks/92122/bonds?limit=25&documents=1` (`ma-entities.js:2748`), and "Proceeds, whole deal" renders only in the bond layer (`_fiOfferingHtml`, `:2411`, via `_navRenderBond` → F2). Reaching it from the issuer page would need a click = a third route call that §4.1 does not list.
  - **`<seq>` = 0, and its source:** `ptotal-rows.tsv` row 2 is `0000092122-24-000083` (the tsv has no seq column: every row is a tranche-0 row, because `ptotal-apply.sql` writes `tranche_seq` 0 and its guard is `o.tranche_seq = 0`). The bond id is `accession/tranche_seq` (`_fiBondId`, `ma-entities.js:2102`). Read it with:
    `grep -c $'^0000092122-24-000083\t' "App/Corporate Atlas/bonds/apply/ptotal-rows.tsv"` → `1`, and
    `grep -o "('0000092122-24-000083', [0-9]*, 'proceeds_total'" "App/Corporate Atlas/bonds/apply/ptotal-apply.sql" | awk -F', ' '{print $2}'` → `0` (both run 21 Dec).
- **Checks:** `#/fi` header "`<n>` SEC filings · `<n>` bonds shown · …" with issuer document lines; the bond page shows **"Proceeds, whole deal"** after "Proceeds to the issuer before expenses", "(before expenses)", a source link; `use_of_proceeds` still "Not read yet".
- **Record:** screenshots → `$GL/bonds-visual/`.
- **Row absent?** Look at the F2 response of the page already loaded (DevTools; no new call): `proceeds_total` served but not shown → old front-end file in the browser cache; not served → S6 or S6b did not take. `#/fi` document line missing → check that response for `x-fi-cache: hit` first (a plain `/api/fi/coverage` can serve the pre-deploy body for ≤ 1 h).
- **Bond decision (Founder, here, before S7 and S10):**
  - (i) roll back **S6b only** (`ptotal-rollback.sql` via D1Q, vector `[40,40,40,40,11]`) and keep the rest; or
  - (ii) roll back **S6 + S6b** (entities-api to `e35d7c55…`, allowed while the old writer is live); or
  - (iii) the §6.2 full rollback.
  - **After S10** only (i) or §6.2 — never entities-api alone once the new writer is live ([CR.R] M4). No second visit to other bond pages (each page load is a route call).

### S7 — UIT link migration (≈ 14:00Z, ≈ 15 min) — [UIT.R] G1, G3
- **Who:** [L]. Hold unchanged.
- **1** `D1Q "App/Corporate Atlas/migrations/ma-dec-hld-uit-link-1-precheck.sql"` (P1–P5): P1 n 4 / nulls 4; P2 DIA/MDY/QQQ/SPY with `series_id` NULL (record); P3 n 4; P4 n 0; P5 = the `etf_symbol` PK autoindex only.
- **2 — G3:** `D1R "SELECT entity_id, COUNT(*) n, GROUP_CONCAT(etf_symbol) s FROM fund_entity_link WHERE entity_id IN (SELECT entity_id FROM fund_entity_link WHERE etf_symbol IN ('SPY','QQQ','DIA','MDY')) GROUP BY entity_id"` → exactly **4 rows, each n 1**.
- **3 — apply:** `D1Q "App/Corporate Atlas/migrations/ma-dec-hld-uit-link-2-apply.sql"` → `meta.changes` **4**.
- **4 — post-check:** `D1Q "…/ma-dec-hld-uit-link-3-postcheck.sql"` (Q1–Q4; Q2 = P2 except `series_id`).
- **Read stops:** §4.1 C7-1 and §4.1a (the apply reads ≈ 284 by design: it must scan the 264 links; Q4 reads more than the rehearsal's 8).
- **Stop rule:** any EXPECT fails, or G3 ≠ 4 × n 1 → do not apply; continue with S10 (independent).
- **Rollback:** `D1Q "…/ma-dec-hld-uit-link-rollback.sql"` → `changes` 4.

### S10 — meridian-holdings: code + cron (Block 6, ≈ 14:10Z, ≈ 30 min; must not straddle 17:40Z)
- **Who:** [L]. **Gates already green:** S0.7/S0.8a (no SCAN of `fund_holdings_monthly`), the S4 hard gate (or N = 0), S5 checks 1–3, S6, S8 DAYS F2 `done` 1, S9 enrich-v1 live with `env.OPS`.
- **Before:** (1) deployments → **`b12dc029…`** still latest (else STOP); (2) **G2:** `D1R "SELECT ticker, cik, series_id FROM etf_master WHERE ticker IN ('SPY','DIA','MDY') ORDER BY ticker"` → DIA `0001041130|C0001041130`, MDY `0000936958|C0000936958`, SPY `0000884394|C0000884394` (mismatch → deploy only if the Main Lane accepts those 3 funds erroring each pass: fail closed, no data harm; record the decision); (3) pipeline file sha256 = `PREFLIGHT2_PIPELINE_SHA` (`uit-build.test.mjs`); `git diff 9006cbe HEAD -- "App/ETF Refresh/src/holdings-pipeline.js"` empty.
- **Command:** `"$W" deploy -c "App/ETF Refresh/wrangler-holdings.toml"`. **Expected:** `env.DB`, `OPS_INGEST_URL`, `OPS_EMITTER ("holdings-cf")`; schedule **`0 4 * * sun,wed,fri`**; observability on. **Record** holdings-v1.
- **Checks (0 D1; B-1: do not open the Ops console for this step):** (1) the `wrangler deploy` output shows `0 4 * * sun,wed,fri`; (2) [F] **Cloudflare dashboard** → Workers → **meridian-holdings** → Triggers shows the same (reload the page if it was already open); (3) **4 of 5** cron triggers, from the same dashboard: meridian-holdings 1, meridian-entities-seed 1, meridian-entities-enrich 2; anonymous `GET /` → 200 banner, `GET /status` → 200 banner (no aggregates), `GET /run` → 401. The hold ends: record the time.
- **Stop rule:** deploy rejected → old trigger and code still live: STOP the holdings chain, roll back DAYS F2, keep the readers. Any check fails → §6.2 holdings rollback.
- **Rollback:** §6.2 (trigger first, then code, then the COST data step before any old-code run). Soft point of no return (§6.1).

### S15-lite — state after S10 (≈ 14:40Z, ≈ 10 min) [L]
`D1R "SELECT key, value FROM holdings_pipeline_state WHERE key IN ('writes_today_2026-12-24','etf_offset','etf_cursor_series','etf_cursor_stall','etf_tier_state','last_run_status','hold_all_jobs')"` and the 1c read.
Pass: `hold_all_jobs` = `false`; `etf_offset` and the N `offset_*` keys as at S4 3c; no `etf_cursor_series` yet; schedule as S10 (deploy output and dashboard).

### S13 — Access paths ([F], ≈ 14:50Z, ≈ 15 min; last production step) — [SECURE §4]
- **Who:** [F] dashboard. After S2 and S9. **`TODAY` [L] immediately before** (the last anonymous read).
- **Action:** Zero Trust → Access → Applications → **meridian-ops** → add on `meridian-ops.navinmv1981.workers.dev`: `api/ops/budget-risk`, `api/ops/openfigi-status`, `api/ops/cf/d1-today`, `api/ops/cf/invocations`. Not `api/ops/ingest`, `api/ops` or the bare host.
- **Checks [L]** (anonymous, 0 D1): the 4 GETs → **302**; `POST /api/ops/ingest/sweep` and `/api/ops/ingest/run-event` with no key → **401 JSON**; `GET /api/ops/admin/console` → 302. v5's signed-in Drift & Budget check is **removed** (E-4, S2 check 2; no other console load replaces it): the four Access paths are proven by the anonymous 302s.
- **From here** account figures come from the **Cloudflare dashboard D1 metrics** only (0 D1 reads); the console's Drift & Budget tab stays closed for the rest of Thu 24 (E-4).
- **Rollback:** remove the 4 paths (instant).

### S14 — Manual holdings `/run` — **not run by default** (DML-1215-6 kept it as a gated option)
- **Why not by default:** its writes are bounded by code (Thursday limit 15,000 + 2,000 overshoot + 500 uncounted = 17,500, [DAYS] §3), but its **reads have no D1 measurement** — the new code has never run, and the old code's end events carry `rows_read: null` (REHEARSAL.ONLINE §3.2). The only figure is the DAYS estimate ≤ 260k. Control: every prescribed live call carries a measured cost. So the first new-code run is the **Fri 25 04:00Z cron (55k)**, unattended, with heartbeats (M2 of v4 holds: the cron writes `ops_job_run`, a manual `/run` does not).
- **S14 stays off on Thu 24 (v5.1; gate v5.4).** With the second openfigi recount in the worst day (E-4), its read gate is R0 ≤ −137,442 (§4.3): no morning can pass it. The text below is kept for a later day only.
- **If the Founder chooses to run it at S17** (their call, recorded with this cost basis): gates (§4.3) W ≤ 75,698 and R0 ≤ −137,442 (cannot pass on Thu 24) at that moment; [L] `"$W" tail meridian-holdings --format pretty | tee "$GL/holdings-run-tail.txt"`; [F] in their own Terminal: `S="$(cat "App/ETF Refresh/.env.holdings-run")"` (the file holds the bare secret: one line, no `=`, DML-1211-10) → `curl -s -X POST -H "X-Holdings-Run-Secret: $S" https://meridian-holdings.navinmv1981.workers.dev/run` → `{"ok":true,"message":"Pipeline triggered"}` → `unset S`. Start by 17:05 so it ends before 17:40. Stop: `exceededCpu`, an exception, or no `Batch done` within 15 min → hold (§6.3) and decide at S17.

### S12 — Case clean-up (**not on Thu 24**; earliest Mon 28 after 05:00Z, outside 05:50–07:10Z and the windows)
- After the Main Lane reads the cases of the first new-code runs (Fri 25 04:00 holdings, Sun 27 04:00 holdings, Sun 27 11:00 FIRDS). Bookkeeping only. **Who:** [L] runs; [F] confirms counts.
- **1 — pre-check:** `D1Q App/Ops/migrations/cases-2026-12-cleanup-precheck.sql` (read-only; ≈ 2–3k, *est.*, not measured yet: it runs **on its own day**, smallest first, before the apply; it was not part of the Tue 22 rehearsal, done, DML-1222-1). First result: per group `n` and refs; second: real boost misses (stay open). Expect G1 ≥ 73, G2 ≥ 24, G3 7, I1–I4 as listed. The two B-4 cases are **not** in these groups (§5.2).
- **2 — [F] confirms** the counts and which of I1–I4 to apply (I1 → fixed, I2 → superseded, I3/I4 → transient). I1/I2 only because S8 #1 is applied.
- **3 — render and apply:** `node App/Ops/tools/case-cleanup.mjs --apply --G1 <n> --G2 <n> --G3 <n> --I3 <n> --I4 <n> --with I1,I2,I3,I4 --out App/Ops/migrations/cases-2026-12-cleanup-apply.sql`, then `D1Q App/Ops/migrations/cases-2026-12-cleanup-apply.sql`. **Pass `--I3`/`--I4` from the pre-check:** without them the tool uses the 1 Dec counts and a changed group silently writes nothing. A group whose live count changed writes nothing: re-run the pre-check and re-render.
- **4 — post-check:** `D1Q App/Ops/migrations/cases-2026-12-cleanup-postcheck.sql` → G1–G3 `dismissed/false_positive = n`; I1–I4 `resolved/<code>`.
- **Rollback:** `D1Q App/Ops/migrations/cases-2026-12-cleanup-rollback.sql`, then the post-check (reopens exactly these cases with a `reopened` event; they then need closing by hand).

### S16 — Manual FIRDS run — skipped. First new-code FIRDS run: **Sun 27 Dec 11:00Z** (scheduled, observed, §5).

### S17 — End-of-day decision (≈ 15:00Z) [F+L]
Keep or roll back using S1–S11, S13, S15-lite, S6c and the S5 figures. Keep = all hard checks passed. Roll back = §6 (full or partial), before 17:40Z or after 18:10Z, always before 23:50Z. Record S14 as not run (v5.4: its read gate, −137,442, cannot pass on Thu 24, §4.3). Write the watch-list owners (§5) into the release record.

### S18 — Records (≈ 15:20Z, ≈ 45 min; no D1, no deploy) [L], per the release packet's Control
1. **Release Ledger December** rows: Pages; meridian-ops code (ops-v1) and secret (ops-v2); COST (N, 1b sha, rendered delete sha); meridian-proxy (proxy-v1; switches; S5 Δ figures; meter `c`); meridian-entities-api (api-v1); bond rows (vector, post-check); UIT link; registry (JOBS, DAYS F2); enrich-v1; holdings-v1 + cron; LaunchAgents; Access; any R-P switch-off deploy.
2. **CLAUDE.md record edits (C-15)** — true only after the day, so PREP3 did not make them. The go-live lane edits these lines:
   - **DEPLOY_BRANCH** → `December-2026` `/docs` (source commit, stamp `rel-20261224`, time, 11 hashes); rollback source `November-2026` `/docs` `7cdb345`; the November text moves to "Previous state".
   - **LOCAL_MASTER's own git branch**: `December-2026` `/docs` is the live Pages source.
   - **Release path**: branch `December-2026`; the `CONSOLE_RELEASE_STAMP` rule; "deploy meridian-ops after Pages".
   - **Cron**: holdings `0 4 * * sun,wed,fri`; still 4 of 5 (holdings 1, entities-seed 1, entities-enrich 2).
   - **Worker versions** and rollback ids: ops-v1/ops-v2, proxy-v1, api-v1, enrich-v1, holdings-v1 (replaces the December versions line for holdings).
   - **Proxy rollback** = the switch-off patches (`claude/packets/golive-patches/`), restore to `c99256d` first, then one patch (§6.2 R-P), never `rollback 9253b611`.
   - **LaunchAgents**: FIRDS seed and boost runner run from `App/Corporate Atlas/scripts/`.
   - **Go-live plan line** (Current Sprint Packet): "done", or the fallback date.
3. Commit (explicit paths), push, `ls-remote`.
4. **The 2-hour lease:** the day takes about 9 hours, so `dispatch.mjs end` will report "lease expired" and record the run BLOCKED. Expected, not a fault: the Main Lane records the acceptance.
5. Release report: every id, count and check; S0.4 targets; N and the COST set; the bond vector; the §4.1 table with each call's real figure against its budget; `TODAY` log.

---

## 3. Per-step summary (who · record · rollback)

| Step | Who | Record | Rollback |
|---|---|---|---|
| S1 Pages | F, L | time, 11 hashes | Pages → `November-2026` `/docs` (`7cdb345`) |
| S2 meridian-ops | L (F console) | ops-v1; health `rows_read`; openfigi once | `rollback d9c3c386…` |
| S3 OPS_INGEST_KEYS | F | ops-v2; counts/names | `rollback <ops-v1>` |
| S8 registry | F+L | #7 list; per-statement `changes`; done/events | `D1Q` jobs rollback; `D1Q` DAYS F2 rollback |
| S9 enrich | L | enrich-v1, `env.OPS` | `rollback <enrich target>` (never alone while holdings is Wed/Fri) |
| S11 LaunchAgents | F | plist lines | `SEED_SCRIPT_REL=…` / `RUN_SCRIPT_REL=…` |
| S4 COST | L | 1a/1b/1c/1d, N, delete sha, `changes` N, 3a/3b/3c | R3 from 1b (optional, `D1Q`) |
| S5 meridian-proxy | L | proxy-v1; C5-1…C5-14 status, cache, Δ; meter rows | **R-P switch-off deploy** (never `9253b611`) |
| S6 entities-api | L | api-v1, R-EXP1 months, `totals.documents` | `rollback e35d7c55…` only before S10 |
| S6b bond rows | L | shas, 171/0, `[40,40,40,40,11]`, 171/89 | `D1Q` ptotal-rollback |
| S6c bond check | F or L | screenshots, decision | as the step |
| S7 UIT link | L | P2, G3, `changes` 4 | `D1Q` link rollback |
| S10 holdings | L (F dashboard) | holdings-v1, schedule, G2 | §6.2 trigger-first |
| S15-lite | L | state keys | none (observation) |
| S13 Access | F | 4 paths | remove the paths |
| S14 `/run` | — (default not run) | choice + reason | §6 |
| S12 cases (≥ Mon 28) | F+L | n per group | `D1Q` cases rollback |

---

## 4. Live calls and day totals — Thu 24 Dec

### 4.1 Route-call table (every live call; nothing else is called)

**Cost basis:** **M** = measured on D1 for this exact statement/route and input (source). **M=** = the same statement plan as a
measured one, differing only in selected columns or a guard (source). **R** = the statement is measured at rungs on both sides
of this input; figure = rows in × highest measured ratio (source). **D** = derived from table sizes for a full-table read,
not a measured `rows_read` (source); the response's own `rows_read` is recorded on the day (N-4). **M · REH** = measured on D1 on Tue 22 by MA-DEC-DIFF.MEASURE.REH §4,
before any apply. **P** = plan proven on D1, rows not measured; the figure is an upper bound with its derivation. No row is unmeasured
without one of these labels. **Read stop (P-1), every D1 statement:** `rows_read` > 2 × max(measured, expected after the apply), **floor
50 rows**; applies and rollbacks: §4.1a. Budget = the figure used in §4.2. **Stop** applies after the call (a stop cannot
bound one statement — ROUTE.COST §0; the bound comes from the plan and the source). Δ = meter delta from the budget header.

| ID | Step | Route / command | Worker | Measured cost (rows read) | Basis · source | Stop rule | Who |
|---|---|---|---|---|---|---|---|
| T-n | all | `TODAY` (`/api/ops/cf/d1-today`) | meridian-ops | 0 D1 | M · inventory row 60 | non-200 → read the Cloudflare dashboard instead | L |
| C0-1 | S0.7 | E1, E2, E3 `EXPLAIN QUERY PLAN` | D1 | 0 each | M · GOLIVE stop2 §2 | plan differs → S0.7 stop | L |
| C0-2 | S0.8 | state keys (a) | D1 | ≤ 20 | M= 1c (9 for 8 keys, PK range) · stop2 §2 | rows_read > 50 → STOP | L |
| C0-3 | S0.8 | 1c | D1 | 9 | M · stop2 §2 | > 50 → STOP | L |
| C0-4 | S0.8 | 1d | D1 | 791 | M · REHEARSAL2 §3, stop2 §2 | > 1,582 → STOP | L |
| C0-5 | S0.8 | 1a | D1 | 750 | M · stop2 §2 | > 1,500 → STOP | L |
| C0-6 | S0.8a | E4, E5 `EXPLAIN` | D1 | 0 each | M · REHEARSAL2 §3 | as S0.8a | L |
| C0-7 | S0.9 | meter keys (PK, 2 keys) | D1 | ≤ 4 | M= 1c · stop2 §2 | > 50 → STOP | L |
| C0-8 | S0.10 | `/api/exposure/etf/IYLD` | entities-api | 786 | M · W1R5 §3 step c | status ≠ 200 → stop, no retry | L |
| C0-9 | S0.10 | `/api/exposure/etf/MBB` | entities-api | 742 | M · W1R5 step e | status ≠ 422 → stop | L |
| C0-10 | S0.10 | `/api/exposure/etf/EEM` | entities-api | 6,503 | M · W1R5 step a (IYLD → EEM = 8.3×) | status ≠ 200 → stop | L |
| C0-11 | S0.11 | `/api/fi/coverage` (miss) | entities-api | 1,528 | M · BND.CHECK §5 (1 + 34 + 943 + 550) | non-200 → stop | L |
| C2-0 | S2 | console opens on Cases → `/api/ops/admin/exceptions` (once) | meridian-ops | ≤ 1,200 | ≤ ≈ 1.2k, admin-route inventory, *est.* · inventory row 61 (not measured for this call) | non-200 → S2 rollback; no page reload | F |
| C2-1 | S2 | console Health → `/api/ops/admin/jobs?view=health` | meridian-ops | 491 | M · inventory row 15 (MON26) | non-200 → S2 rollback | F |
| C2-2 | S2 | console Drift & Budget → `openfigi-status` (first, uncached) + 1 reload; each load also calls `budget-risk` (1 PK row) and two Cloudflare-metric routes (0 D1) | meridian-ops | 171,000 + 2, + 2 for `budget-risk` | **D** · four full COUNTs, table sizes 72.8k + 41k + 28.6k + 28.6k (ASSESS.SEC O2; OPS.SECURE report); `rows_read` recorded at S2 (N-4). A second recount is **not** made (E-4) but is counted in the worst day (§4.2) | `cached` not `true` on reload → S2 rollback; no third load | F |
| C3-1 | S3 | `ingest-contract` `auth` + `validation`, 8 emitters | meridian-ops | **0** for the 3 auth and 14 invalid-body probes; ≤ 2 for the last `validation` probe (422) → ≤ 16 | source: rejected at `ops-api.js:704`, `:708–716` before the first D1 statement; the 422 probe is one PK read (`:721`, 2 keys) | S3 stop rule | F |
| C2-3 | S2, S13 | 302/401 probes | meridian-ops | 0 | M · SECURE §4 (Access/key before D1) | wrong code → rollback | L |
| C8-1 | S8 | jobs pre-check (2 statements), 2 applies, DAYS apply, 2 post-checks (D1Q) | D1 | expected 167; ≤ 250 total. Pre-check 36 + **0**; applies 15 + 39 + 3; jobs post-check 36 before → ≤ **72** after (18 rows × 2 + 18 events × ≤ 2); DAYS post-check 1 before → **2** after, 3 after a rollback | **M · REH** (M-2: 36, 0, 36, 1) + §4.1a | pre-check 1 > 72; **pre-check 2: any row read** (it reads no table); jobs post-check > 144; DAYS post-check > 50; applies §4.1a; statement count ≠ 10 / 26 / 2 (S8); step total > 250; or error → rollback, STOP chain | L |
| C4-1 | S4 | 1a, 1c, 1d | D1 | 750 / 9 / 791 | M · as C0-3…C0-5 | > 1,500 / > 50 / > 1,582 → STOP | L |
| C4-2 | S4 | 1b (`s.*`) | D1 | 750 | M= 1a (same `WHERE EXISTS` plan, more columns) · precheck file | > 1,500 → STOP | L |
| C4-3 | S4 | delete, rendered N (D1Q) | D1 | 791 + N; writes ≈ 3 × N | M= 1d (same `st` CTE, + N PK deletes; E4 plan) · REHEARSAL2 E4 | `changes` ≠ N → STOP; rows_read > 2 × (791 + N) → STOP (§4.1a) | L |
| C4-4 | S4 | 3a / 3b / 3c | D1 | 750 / N / 9 | M= 1a; **P** 3b (N PK probes; plan proven Tue 22, REH M-3, no measured figure); M 1c | gate fails → STOP; > 1,500 / > max(50, 6 × N) / > 50 → STOP (3b upper bound 3 × N: list + 2 per seek) | L |
| C5-1 | S5 | `/api/ops-health` | proxy | 0 (410) | M · inventory row 15 | ≠ 410 → R-P all off | L |
| C5-2 | S5 | `/api/etf-changes?symbol=XLE` | proxy | 1,002 (Δ 2,000 min charge) | M · MEASURE v4stop C1-changes (S000006410, 51 rows in) | Δ > 2,004 or non-200 → R-P Changes off (run straight after the deploy, S5) | L |
| C5-3 | S5 | `/api/etf-changes?symbol=VOO` | proxy | 16,547 | M · MEASURE v8 D2c-changes-VOO | Δ > 33,094 → R-P Changes off | L |
| C5-4 | S5 | `/api/etf-changes?symbol=IVV` | proxy | 22,287 | M · MEASURE v8 D2c-changes-IVV (pairs 1,260, EXPO §3) | Δ > 44,574 → R-P Changes off; `too_large` → record (R-1) | L |
| C5-5 | S5 | `/api/etf-overlap?a=XLE&b=IVV` | proxy | 12,173 | R · 532 rows in × 22.88 (C2-overlap; rungs 51 → 495 → 1,026 measured, ratios 20.4 / 22.9 / 20.5) | Δ > 24,346 → R-P Overlap off | L |
| C5-6 | S5 | `/api/etf-overlap?a=IVV&b=VOO` | proxy | 21,060 | M · v8 D2c-overlap-IVV-VOO | Δ > 42,120 → R-P Overlap off | L |
| C5-7 | S5 | `/api/etf-compare?symbols=XLE,IVV` | proxy | 11,267 (335 + 6,622 + 532 × 8.10) | M (fund XLE, fund IVV) + R (pair, old form; `po` unmeasured, R-2) · v4stop C1, v8 D2c | Δ > 29,637 (= 335 + 6,622 + 2 × 11,340, R-2) → R-P Compare off | L |
| C5-8 | S5 | `/api/etf-compare?symbols=IVV,VOO` | proxy | 20,912 (6,622 + 6,736 + 7,554) | M (funds, v8 D2c-compare-fund ×2) + **old-form pair** (v8 D2c-compare-pair at `13d8ff5`, before `f8471a7` added the `po` CTE); `po` unmeasured (R-2) — N-1 | Δ > 36,038 (= 6,622 + 6,736 + 2 × 11,340, R-2) → R-P Compare off | L |
| C5-9 | S5 | repeat C5-8 | proxy (edge cache) | 0 | M · cache hit, SWITCHON §5 | `miss` twice → report only | L |
| C5-10 | S5 | `/api/etf-exposure?stock=APPLE%20INC` | proxy | 248,515 | M · MEASURE.E1D `E1D-full-APPLE` (shipped `EXPOSURE_STOCK_SQL`, binds 50/1,000/13,000) | gate: account + 780,000 ≤ 2,000,000 before; Δ > 497,030 or non-200 → R-P Exposure off | L |
| C5-11 | S5 | repeat C5-10 | proxy (edge cache) | 0 | M · cache | `miss` → report, no third call | L |
| C5-12 | S5 | `/api/etf-exposure?country=US` | proxy | 539,394 | M · MEASURE.CTRY `CT2-full-US` (shipped `EXPOSURE_COUNTRY_SQL`, US, 50); bound valid: no holdings run between Mon 21's served-set check and S10 | gate as C5-10; Δ > 780,000 (the reserve) or non-200 → R-P country off | L |
| C5-13 | S5 | repeat C5-12 | proxy (edge cache) | 0 | M · cache | as C5-11 | L |
| C5-14 | S5 | meter rows (PK, 2 keys) | D1 | ≤ 4 | M= 1c | > 50 → STOP | L |
| C5-u | S5 | unmetered served-month look-ups inside C5-2…C5-8 | D1 | ≈ 5 per call → 35 | SWITCHON.REVIEW §5 | — | — |
| C6-1…3 | S6 | `/api/exposure/etf/IYLD`, `/MBB`, `/EEM` (cold, g4) | entities-api | 786 / 742 / 6,503 | M · as C0-8…C0-10 | status ≠ S0.10's → S6 rollback | L |
| C6-4 | S6 | `/api/fi/coverage?golive=1` (miss) | entities-api | 1,528 (BND-02's ≈ 305 already included — N-3) | M · BND.CHECK §5 (1 + 34 + 943 + 550 after BND-02) | no `totals.documents` → S6 rollback | L |
| C6b-1 | S6b | precondition ×2, apply (D1Q, 5 statements), post-check | D1 | expected 28,158; ≤ 35,000 total: 1.2.0 **2,332** · 1.2.1 **11,576** · apply ≤ 2,503 (§4.1a) · post-check 11,576 before → **11,747** after (+ 171 new rows); writes 171 | **M · REH** (M-4: 2,332 / 11,576 / 11,576; results 171 / 0 / 0) + §4.1a | vector ≠ `[40,40,40,40,11]`; 1.2.0 > 4,664; 1.2.1 > 23,152; post-check > 23,494; applies §4.1a; step total > 35,000 → rollback (all five applies at their own stops still total 30,661) | L |
| C6c-1 | S6c | `#/fi` page load | entities-api | 1,528 | M · BND.CHECK §5 | page error → S6c stop rule | F |
| C6c-2 | S6c | `#/bond/0000092122-24-000083/0` → **F2 `/api/fi/bonds/{acc}/{seq}`** (E-3) | entities-api | ≤ 1,528 | M · inventory row 40 (`/api/fi/{issuers,ciks,bonds}/…` ≈ 1.5k measured) | as S6c | F |
| C7-1 | S7 | P1–P5, G3, apply, Q1–Q4 (D1Q/D1R) | D1 | expected 1,408; **≤ 1,800** total: P1 8 · P2 8 · P3 4 · P4 264 · P5 167 · G3 276 · apply 284 (§4.1a) · Q1 4 · Q2 8 · Q3 265 → 269 · Q4 8 → ≤ 116; writes ≈ 8 | **M · REH** (M-5: 1,012 for the ten checks) + apply 284 + Q growth 4 + 108. Q3: + 4 groups. Q4: 8 + ≤ 36 header months (4 funds × 2026-04…2026-12) × 3 (header, holdings probe, coverage probe) | any EXPECT fails → no apply; P1, P2, P3, Q1, Q2 > 50; P4 > 528; P5 > 334; G3 > 552; Q3 > 538; Q4 > 232; apply §4.1a; step total > 1,800 → STOP / rollback (with the apply at its own stop the step totals 1,692) | L |
| C10-0 | S10 | schedule and trigger count: deploy output, Cloudflare dashboard | — | 0 D1 | no Worker route | S10 stop rule | L, F |
| C10-1 | S10 | G2 (`etf_master` PK, 3 tickers) | D1 | 6 (budget 10) | **M · REH** (M-1) | > 50 → STOP | L |
| C15-1 | S15-lite | state keys + 1c | D1 | ≤ 20 | M= 1c | > 50 → note | L |
| C13-1 | S13 | anonymous 302/401 probes | meridian-ops | 0 | M · SECURE §4 | wrong code → remove paths | L |

### 4.1a Applies and rollbacks: expected rows read and stop (C-A; replaces the old per-seek stop)
**Stop: `rows_read` > 2 × expected, floor 50 rows, plus the step total.** Expected = Σ seeks × rows per seek + any scan, from the D1
plans of Tue 22 (REH §6). How D1 counts (REH §6): `=` seek 1 row; `IN` list 2 per hit; bond key prefix = facts + 2 per seek; a miss 0.
No apply has been measured on D1, so every expected figure is an **upper bound**; from the plan and the keys, and the stop is
twice it. Reads D1 may add for the write itself do not show in a plan; the doubling and the floor are there to cover them. Bond facts per statement were counted on a local copy (11,576 facts, equal to D1's measured scan; its tranche-0 count 1,990 +
2 × 171 = 2,332, equal to D1's measured 1.2.0 read).

| Apply / rollback | Statements | Seeks × rows + scan | Expected rows (each) | Stop (each) | Can a correct run trip it? |
|---|---|---|---|---|---|
| S8 jobs apply | 10 | 5 × (1) + 5 × (2) | ≤ 2 (file 15) | > 50 | no: 2 < 50 |
| S8 jobs apply-manual | 26 | 13 × (1) + 13 × (2) | ≤ 2 (file 39) | > 50 | no: 2 < 50 |
| S8 jobs rollback | 36 | 18 × 3 + 2 × 6 + 2 × 4 + 14 × 5 | ≤ 6 (file 144) | > 50 | no: 6 < 50 |
| S8 DAYS F2 apply | 2 | 1; 2 | ≤ 2 (file 3) | > 50 | no: 2 < 50 |
| S8 DAYS F2 rollback | 2 | 3; 4 | ≤ 4 (file 7) | > 50 | no: 4 < 50 |
| S4 COST delete (E4 plan, rendered N) | 1 | 1d's read 791 + N PK deletes | 791 + N (N = 8: 799) | > 2 × (791 + N) (N = 8: 1,598) | no: half the stop |
| S4 R3 restore (rendered on the day) | 1 | N list rows + N PK probes | 2 × N (N = 8: 16) | > max(50, 4 × N) | no: half the stop or less |
| S5 meter reset (only if S0.9 found a row) | 1 | 1 PK seek | 1 | > 50 | no |
| S6b ptotal apply 1 | 1 | 40 list + 457 facts + 2 × 40 | 577 | > 1,154 | no: half the stop |
| S6b ptotal apply 2 | 1 | 40 + 453 + 80 | 573 | > 1,146 | no |
| S6b ptotal apply 3 | 1 | 40 + 466 + 80 | 586 | > 1,172 | no |
| S6b ptotal apply 4 | 1 | 40 + 480 + 80 | 600 | > 1,200 | no |
| S6b ptotal apply 5 | 1 | 11 + 134 + 22 | 167 | > 334 | no |
| S6b ptotal rollback 1 | 1 | 1,317 facts + 40 new + 2 × 40 | 1,437 | > 2,874 | no: half the stop (the old stop was 80) |
| S6b ptotal rollback 2 | 1 | 1,580 + 40 + 80 | 1,700 | > 3,400 | no |
| S6b ptotal rollback 3 | 1 | 1,958 + 40 + 80 | 2,078 | > 4,156 | no |
| S6b ptotal rollback 4 | 1 | 1,881 + 40 + 80 | 2,001 | > 4,002 | no |
| S6b ptotal rollback 5 | 1 | 517 + 11 + 22 | 550 | > 1,100 | no |
| S7 UIT apply | 1 | 264 scan + 2 `IN` lists (4 × 2 each) + 4 | 284 | > 568 | no: half the stop (the old stop was 24) |
| S7 UIT rollback | 1 | 4 `=` seeks | 4 | > 50 | no |
| §6.3 hold on / off | 1 | 1 PK seek | 1 | > 50 | no |
| §6.2 #4 COST R1 (full rollback only; one per held pair) | 1 per pair | the month's rows and their index entries + header probe | 2 × `changes` + 2 | > max(50, 4 × `changes` + 4) | no: half the stop or less |

**Rollback totals** (not in the §4.2 plan; run only after a stop): S8 226 with its post-checks (stop > 500) · S6b 7,766 + post-check
11,576 = 19,342 (stop > 28,000) · S7 4 + P1 8 = 12 (stop > 100) · R3 16. Together ≈ 19,596, inside the 150,000 kept between 4,850,000
and 5,000,000. The full-rollback reads of §6.2 #4 are data-dependent: R0 9, R0b ≈ 2,500 (*est.*, stop > 5,000), R2 ≤ `changes` of its R1.
The S12 case apply and rollback get their figures on their own day.

**Removed from v4 (no D1 figure for the exact input, C-4/C-17):** S0.10 old-proxy `etf-holdings-stored` / `etf-changes`
baselines; S0.11 Cases tab; S5 `etf-holdings-stored` SPY/MBB, `etf-changes` QQQ, Exposure NVIDIA / broad term `A` / L'OREAL;
S6 R-EXP1 on SPY/QQQ/AGG/BND (no per-fund figure; replaced by IYLD/MBB/EEM, measured W1R5); browser loads of the home page and
ETF tab; S14 by default.

### 4.2 Day totals (computed with `node`, 21 Dec — v5.1 recomputed by RUNBOOK5.FIX, v5.2 by D1TOOL.REH v2 (S6b 1,000 → 35,000), v5.3 by GOLIVE.PREP3 (S7 1,100 → 1,800), v5.4 by GOLIVE.PREP4 (S2 + 1,202, S3 + 16); inputs = the §4.1 budgets; N = 8 shown — 3 × N writes, N reads)

```
S4 (N-2):                 1a 750 + 1c 9 + 1d 791 + 1b 750 + delete (791 + N) 799 + 3a 750 + 3b N 8 + 3c 9 = 3,866  (v5: 3,858)
unmetered go-live reads:  S0 11,133 · S2 172,695 · S3 16 · S8 250 · S4 3,866 · S5u 37 · S6 9,559 · S6b 35,000 · S6c 3,056 · S7 1,800
                          · S10 10 · S15 20                                                      = 237,442
diff meter (actual rows): 1,002 + 22,287 + 16,547 + 12,173 + 21,060 + 11,267 + 20,912           = 105,248  (charged 106,246)
exposure meter:           248,515 + 539,394                                                      = 787,909
GO-LIVE READS (planned)                                                     237,442 + 105,248 + 787,909 = 1,130,599
                          S2 = Cases 1,200 + Health 491 + openfigi 171,000 + 2 + budget-risk 2; S3 = 8 emitters × 2
GO-LIVE WRITES (planned): S2 4 · S4 3×8 = 24 · S5 meters 2×7 + 2×2 = 18 · S6b 171 · S7 8 · S8 100 = 325
```
**N-5:** D1 `rows_written` also counts index entries, so the S6b, S7 and S8 write figures above run low (the real figures are
recorded from `meta.rows_written`). Immaterial against 100,000.

| | Reads | Writes | Limit | Source / arithmetic |
|---|---|---|---|---|
| Go-live, planned (all steps, S14 not run) | **1,130,599** | **325** | 5,000,000 / 100,000 | above |
| Rest of the day, not go-live (after S0) | ≤ 374,000 (Ops ≤ 74k, site ≈ 0.3M; [DAYS] §3.2 Tue/Thu/Sat, *est.*) | ≤ 1,802 (Ops ingest/sweep 600 + public meter writes ≤ 501 + 501 (R-3, W-3) + site/admin 200) | | v4 §4.1; SWITCHON.REVIEW R-3 |
| Metered routes, worst case for the whole day (public + go-live) | ≤ 3,945,000 (exposure 3,280,000 + diff 500,000 + 165,000) | in the line above | | EXP.SWITCHON.REVIEW RF-3 |
| **Expected day** (Thursday background as measured: 72,018 reads / 133 writes for Fri 11 to 18:30Z, REHEARSAL2 §3; no second openfigi recount, E-4 (a)) | **≈ 1,202,617** (24 % of 5M) | **≈ 2,260** (2.3 % of 100k) | | 72,018 + 1,130,599; 133 + 325 + 1,802 |
| **Worst day** = R0 + unmetered go-live + metered ceiling + rest **+ a second openfigi recount (E-4 (b))** | R0 + 4,727,442 | W0 + 2,131 | | 237,442 + 3,945,000 + 374,000 + 171,000; 325 + 1,802 + 4 (the recount's snapshot row, ≈ 4 row-writes, `ops-api.js:131`) |

**RC-2 — what a meter refusal reads** (`App/ETF Refresh/src/index.js` at `c99256d`). Both meters do the same two things. The claim is one
`INSERT … ON CONFLICT(key) DO UPDATE … WHERE …` on the day's meter row (`:718–739`), and when it is refused, one classify read:
- `:761` "SELECT value FROM holdings_pipeline_state WHERE key = ?"
- `:858` "Refused (0 rows written). Classify with one PK read"; run at `:862` (exposure) and `:347` (diff).

The refusal itself is ≈ 2 rows, 0 written. **But a refused Changes, Overlap or Compare request reads ≈ 7 rows (E-7):** before the meter it
looks up the fund (`:1136` "SELECT series_id, name, … FROM etf_master WHERE ticker = ?") and its served months (`:1143`
"env.DB.prepare(COMPLETE_MONTHS_SQL).bind(etfRow.series_id, 2)"), ≈ 5 rows, then ≈ 2 for the claim and the classify read. A refused
Exposure stock request adds only the alias look-up (`:841`, ≈ 1 row).
- **Ordinary refusals are immaterial** (1,000 ≈ 7,000 rows).
- **The flood case is excluded from the worst day as an accepted risk.** 100,000 refused requests in one day ≈ **0.7M rows**: the worst day would
  be 5,547,442 at the R0 gate, 5,473,824 at the Sat 12 R0 of 46,382, and 5,309,000 on Fri 25, all over 5M. Reasons to accept:
  1. it needs an attack or a runaway script, not normal use;
  2. all-off (§6.2 R-P) answers before any D1 call (`:1127`, `:1203`, `:1290`, `:1423`), so it stops the flood;
  3. **the Founder accepts it by name at release approval** (DML-1222-4).
- **0.7M is the one-fund (Changes) figure.** The look-ups are ≈ 5 rows **per symbol**, up to 3 symbols (HARDEN.REVIEW §4), so the same 100,000 requests
  could read ≈ 1.2M on Overlap (2 funds, ≈ 12 rows) and ≈ 1.7M on a three-fund Compare (≈ 17 rows). The reasons and the remedy are the same.

**N-6 — the worst day is not a bound for 08:45Z (S1) to ≈ 12:10Z (S5).** In that window the new site is served but the old
proxy `9253b611` still answers its unbounded `/api/etf-*` routes to anyone (D-9; one EEM Changes call measured 5,946,020 rows,
ROUTE.COST §3). The worst-day line counts only the new code's metered ceiling; it says nothing about a public call to the old
routes before S5. That risk is the one accepted in DML-1212-3/-7.

**Margins (v5.4).** Worst reads stay ≤ 4,850,000 (150k under 5M) only while **R0 ≤ 122,558** (4,850,000 −
4,556,442 − 171,000; 4,556,442 = 237,442 + 3,945,000 + 374,000); gate **120,000** (kept): 120,000 + 4,556,442 + 171,000 = 4,847,442.
Worst writes stay ≤ 95,000 while **W0 ≤ 92,869** (gate 90,000, unchanged). The v5 and v5.1 R0 figures are withdrawn (history in git). Measured Thursday-morning analogues: R0 ≈ 46k (Thu 17, ≈ 167k account after the tool's 121,378 at 07:18Z —
DML-1217-3) and 46,382 (Sat 12 08:42Z — stop2 §2); W0 70 (Sat 12). The country call C5-12 alone is 539,394 = 10.8 % of 5M.

**Per block (`TODAY` read before and after each; expected account increase, lagged 25–30 min):**

| Block | Steps | Planned reads | Planned writes |
|---|---|---|---|
| 0 | S0 | 11,133 | 0 |
| 1 | S1, S2, S3 | 172,711 | 4 |
| 2 | S8, S9, S11 | 250 | 100 |
| 3 | S4 | 3,866 | 24 |
| 4 | S5 | 893,194 (105,248 + 787,909 + 37) | 18 |
| 5 | S6, S6b, S6c, S7 | 49,415 | 179 |
| 6 | S10, S15-lite, S13 | 30 | 0 |
| | **Total** | **1,130,599** | **325** |

### 4.3 Go / no-go gates (hard limits 100k writes, 5M reads, account-wide, DML-1203-1)
- **At S0.6:** **GO if `W0` ≤ 90,000 and `R0` ≤ 120,000** (rounded down from 92,869 and 122,558; v5.4). Otherwise
  **NO-GO for every D1 step and route check** → fallback **Thu 31** (DML-1221-2).
- **Before S5 (Block 4):** worst case from here = account now (M3) + metered ceiling 3,945,000 (it contains the S5 calls) +
  unmetered go-live still to come 49,482 (S5u 37 + Block 5 49,415 + Block 6 30) + rest of day 374,000 + a second openfigi
  recount 171,000 (E-4) ≤ 4,850,000 → **GO for S5's checks while account ≤ 310,518** (use 310,000). Expected at that point
  ≈ R0 + 187,960 (Blocks 0–3) ≈ 0.23–0.26M; at the R0 gate, 307,960 ≤ 310,000.
  Otherwise deploy S5 but skip C5-10…C5-13 (Exposure checks) and decide at S17 (Exposure stays on unchecked, or R-P off).
  **Background allowance (RC-4):** Ops and site also read between S0.6 and S5 (≈ 07:20 → 12:10Z), so the gate passes while
  background ≤ 310,000 − 187,960 − R0 = **122,040 − R0**. At R0 = 46,382 that is 75,658; at the R0 gate only 2,040. Background expected in
  those 4.83 h: ≈ 18,816 at the measured rate (72,018 over 18.5 h, Fri 11) or ≈ 75,319 at the *est.* rate (374,000 a day). So with an R0 above
  ≈ 103,000 expect to skip the Exposure checks; that is the safe fallback above, not a failure.
- **Before each uncached Exposure call (C5-10, C5-12):** account (M3) + 780,000 ≤ 2,000,000 (the tool's gate for the same
  calls, CTRY2/E1D plans).
- **Before S14:** current writes + 17,500 + 1,802 ≤ 95,000 (→ W ≤ 75,698) and R0 ≤ 4,850,000 − 4,556,442 − 171,000 − 260,000
  = **−137,442** (the 260k *est.* and the E-4 recount added to the worst case; v5.4 base 4,556,442). **No R0 passes: S14 stays off on
  Thu 24.** (Any later reading would come from the Cloudflare dashboard, not Drift & Budget, E-4.)

### 4.4 Sources (short names)
MEASURE v4stop (`MA-DEC-DIFF.MEASURE_Report_v4stop.md`, XLE/C2 rungs) · v7stop (ONEQ) · **v8** (`…_Report_v8.md`
`f5f824378ccc4e04`, IVV/VOO) · **EXPO** (`MA-DEC-DIFF.MEASURE.EXPO_Report.md` `a387755221209033`, pairs) · **E1D**
(`MA-DEC-DIFF.MEASURE.E1D_Report.md` `69ede8a4d87e90e8`, 248,515) · **CTRY** (`MA-DEC-DIFF.MEASURE.CTRY_Report.md`
`2183b488cbdb5652`, 539,394; §8 conditions; ledger lines 61–66) · **SWITCHON.REVIEW** (`f827028596dabd7b`, R-1…R-5) ·
**EXP.SWITCHON.REVIEW** (`cc1ff38e038cc83e`, RF-1…RF-4) · **ROUTE.COST** (`3c763804be065e2e`) + `claude/MA-DEC-Route_Cost_Inventory.md`
· **GOLIVE stop2** (`8c953cc2232e61d7`) · **AUDIT.ML** (`2f2965cf58afbe83`, C-1…C-16) + C-17 (DML-1215-7) · W1R5
(`MA-NOV-EXP.W1R5_Report.md`) · BND.CHECK, BND.BUILD · REHEARSAL2, REHEARSAL.ONLINE · v4's review sources ([COST], [JOBS],
[SECURE], [DAYS], [CR.R], [UIT.R], [BND.S], … as cited in v4's header, `git show 1d58e8f:claude/packets/MA-DEC-GOLIVE_Runbook.md`).

### 4.5 Open items: O-1, O-2, O-5 closed by v5.3; O-3, O-4 stand as written
- **O-1 closed.** Rehearsal Tue 22 (done, DML-1222-1): figures in §4.1, §4.1a and §7.1. Still without a D1 figure: 3b, E4 and R3 (bounded in
  §4.1/§4.1a) and the S12 pre-check (measured on its own day).
- **O-2 closed.** This packet may not touch `tools/`, so no go-live plan file is added: the day uses D1R/D1Q with the §4.1 stops.
- **O-3** S14: **off on Thu 24** (reads unmeasured; v5.4 read gate −137,442, §4.3). The Fri 25 cron is its first measurement (§5.1).
- **O-4** The country bound (CTRY §8 (b)): 5,585 of 8,968 delta used; the Fri 25 cron (55k writes ≈ 6.1k rows at c ≈ 9.0)
  can use the rest, so **after Fri 25 04:00Z the 780,000 bound is no longer proven** until a new `served-set-check` (3,471 rows
  measured) runs — needs a new plan file (step ids cannot repeat). Until then a country miss is still charged its real cost,
  but one call could exceed the reserve by its excess (the meter reconciles after the call).
- **O-5 closed.** The six switch-off patches are built and tested (`91a36af`, D-12) and named in the `/change-request` as the proxy's rollback.
  On the day R-P applies one of them; it never writes a new edit.

---

## 5. Watch list after go-live

| When (UTC) | What | Pass / expected | Owner |
|---|---|---|---|
| Thu 24 22:00 London | health-check sweep; open sev1/sev2 cases (the Mac banner; not from Drift & Budget, E-4) | **the two B-4 cases only** (`cf.meridian-holdings` missed `2026-12-18T04:00Z` and `2026-12-23T04:00Z`): expected, leave them open; no other new false case | Founder (glance) |
| Thu 24 end of day | **Cloudflare dashboard D1 metrics only** (0 D1; **never** Drift & Budget on Thu 24 — a load after ≈ S2 + 12 h recounts openfigi, + ≈ 171,000, `ops-api.js:125–134`; E-4): day reads / writes vs §4.2 expected (≈ 1.20M / ≈ 2.3k) | inside worst case | Founder |
| **Fri 25 04:00** | **first new-code holdings run (cron, 55k)**: end event `ok`; `write_limit` 55000; counter `writes_today_2026-12-25` ≤ 57,500; `detail.cursor_fallback = 'unset'` (first run) and `etf_cursor_series` written; no `exceededCpu`; no false `job_frozen`; c ≈ 9.0 | as stated | Founder (alert), Main Lane (read Sat 26, §5.3) |
| Fri 25 06:00 | enrich: dead-man `HTTP 200`; expbf **skipped** (`out_of_window`, Friday) | as stated | Main Lane |
| **Fri 25 08:00 UK** (= 08:00Z), and whenever the 80 % notice arrives | **Cloudflare dashboard D1 usage: rows read since 00:00Z against L = 531,000** (§5.1) | ≤ 531,000 | Founder |
| Fri 25 / Sat 26 | exposure and diff meter rows of each day: `c` vs budget; any `busy` / `exhausted`; account reads (**source: Cloudflare dashboard**) | ≤ budgets | Main Lane |
| **Sat 26 or later** (RC-3) | **first signed-in Drift & Budget load** (proves the console still reaches the four paths protected at S13): record the date and the response's `rows_read` (one recount ≈ 171,000; never on Thu 24 or Fri 25) | loads; ≈ 171k recorded | Founder; Main Lane records |
| **Sat 26 or later**, same sitting as RC-3 | **Close the two B-4 cases** in the Ops console **Cases** tab: Dismiss, `false_positive`, note **"schedule change S8, DML-1222-4"**. They do not come back: the sweep never raises a slot it already has a case for (`ops-api.js`, the `dedupe_key` pre-check) | both `dismissed` | Founder |
| **Sat 26 06:00** | **first expbf on new code and first back-fill with the UIT links** ([UIT.R] G5): the 4 UIT holder-months; writes ≤ ≈ 1,050 for them | as stated | Main Lane |
| Sat 26 | country bound re-check needed (O-4) before relying on the 780,000 bound | decision | Main Lane |
| **Sun 27 04:00** | holdings cron at **80k**; Cloudflare 80 % writes alert expected; counter ≤ 82,500 | as stated | Founder (alert), Main Lane (Mon 28) |
| **Sun 27 11:00** | **first new-code FIRDS run** (observed since `2026-12-27T10:30:00Z`): one `success`; slot on_time; record `rows_read` (≈ 401k old counting; ≈ 212 expected new) | as stated | Founder glance ≈ 11:30Z; Main Lane Mon 28 |
| Sun 27 | account reads: exposure Sunday ceiling 1,780,000 + diff 665,000 = 2,445,000 (RF-3) + FIRDS + holdings; RF-3 asks to watch Sunday's account figure (**source: Cloudflare dashboard**; anonymous `d1-today` is behind Access after S13) | < 5M | Main Lane (Mon 28) |
| Mon 28 | S12 case clean-up (after the case read); entities-seed 04:00 | per S12 | Founder + lane |
| Wed 30 04:00 | first Wed cron at 55k | as Fri 25 | Main Lane |
| First run reaching SPY/DIA/MDY | [UIT.R] G6/G7: SPY/MDY 1 feed fetch + 2 reads, 0 writes, not in `no_filings`; DIA the same unless its Oct NPORT-P is filed (≈ 30 Dec) | as stated | Main Lane |
| Through the freeze | **S-3:** no manual mapper runs (KI-DEC-DUP-SEED) | none | Main Lane |

Expected and unexpected Ops cases and the `sweep_stale` kill switches: §5.2. January follow-ups (records, nothing to run): the list in v4 §5.3 (in git, §8.2), plus: January
precompute for large funds (DML-1217-4); placeholder CUSIPs (`N/A`, EEM's shared value) as keys; Exposure name matching
(IVV `Apple, Inc.`, Apple bonds) and `NVDA` ticker gap; country ranking and `a` row (CTRY §8 (c)); `/api/etf-holdings-stored`
and `/api/universe-changes` costs (inventory rows 18, 23); IVV at 63 % of the 2,000 pairs cap (1,260).

### 5.1 Fri 25 Dec — the first new-code holdings cron, unattended (C-4; O-3, O-4)
The first run of the new holdings code is the **Fri 25 04:00Z cron**, with nobody at the desk. Its reads are as unmeasured as
S14's would have been; the pipeline has no read cap.

**Worst day, Fri 25** (computed with `node`, 21 Dec):

| Part | Reads | Source |
|---|---|---|
| Background (Ops ≤ 74,000 + site ≈ 300,000 *est.* + enrich ≈ 30,000 *est.*; expbf 0, skipped Friday) | 404,000 | [DAYS] §3.2 Wed/Fri column (`MA-DEC-HLD.DAYS_Report.md`) |
| Metered ceiling (exposure 2,500,000 + 780,000 reserve; diff 500,000 + 165,000) | 3,945,000 | EXP.SWITCHON.REVIEW RF-3; `src/index.js:458`, `:464`, `:271`, `:276` |
| Holdings cron (bound per run, **est.**, never measured on new code) | 260,000 | [DAYS] §3.2 (≤ 0.26M) and per-run (3) |
| **Worst day** | **4,609,000** (92.2 % of 5M) | 404,000 + 3,945,000 + 260,000 |

The Ops line assumes no openfigi recount. Each Drift & Budget recount adds ≈ 171,000, at most 2 a day (`ops-api.js:125–134`):
4,609,000 + 342,000 = 4,951,000, still under 5M but with no margin, so Drift & Budget stays closed on Fri 25 as well; account
figures come from the Cloudflare dashboard. Writes: ≈ 64k worst ([DAYS] §3.1 Wed/Fri: holdings 57,500 + enrich, Ops, meters, site).

**The Fri 25 rule (RC-1 b–d, DML-1221-7).**
- **Notice:** Cloudflare automatically notifies the Founder at 80 % of a daily limit (reads: 4,000,000) and blocks at 100 %; it covers reads
  (received 12 and 15 Dec). The worst day (4,609,000) passes 80 %, so the notice is **a signal to look**, not proof of a fault.
- **Check [F]:** the Cloudflare dashboard D1 usage page (rows read since 00:00Z) at **08:00 UK on Fri 25**, and whenever the notice arrives.
  The Founder may change the time at release approval.
- **Act-line: L = 531,000.** If the page shows more than L at 08:00, apply Exposure off (all-off if any switch is already off).
  `L = 4,850,000 − reads that can still come after 08:00 with Exposure on`
  `  = 4,850,000 − (metered ceiling 3,945,000 + Ops 74,000 + site 300,000) = 4,850,000 − 4,319,000 = 531,000`
  - Sources: the table above. Holdings (260,000, 04:00Z) and enrich (30,000, 06:00 and 06:50Z) are over by 08:00, so they are not still to come.
  - Ops and site are counted for a full day, not 16 h: this covers the dashboard's 25–30 min lag. The whole metered ceiling is counted as unused,
    because the page cannot show how much of the figure is Exposure.
  - It should not trip by itself: without any metered use, worst reads by 08:00 are 260,000 + 30,000 + 374,000 × 8/24 = 414,667. Above 531,000
    means searches overnight or an unexpectedly large holdings run. A false trip costs only the Exposure search.
  - **Another time:** L stays 531,000 for any check from 07:30Z on; before that the enrich run may be missing from the page (− 30,000: 501,000),
    and a check before the 04:00Z run has ended is not useful.
- **Patch [L], under the standby packet MA-DEC-GOLIVE.RP25 (E-5).** The Main Lane issues it before the day. The Founder approves it **on Thu 24
  after the go-live lane has ended**, not at release approval (approved earlier, it would be eligible beside the go-live packet, which then refuses to
  start). It covers **Thu 24 evening and Fri 25**. **A second trigger** uses the second standby packet **MA-DEC-GOLIVE.RP25B (all-off only)**, which the
  Founder approves only after RP25 has ended. A lane runs it **only on a trigger** (above L at 08:00, or the 80 % notice): the Founder opens a fresh Claude Code session with that
  packet's fixed line and types no deploy command. Outside the §0 windows:
  1. Set the repo folder, `CLOUDFLARE_ACCOUNT_ID` and `W` (the block at the top of this runbook).
  2. Run **R-P (§6.2)**, which starts by restoring the two files to `c99256d`, with `exposure-off` (sha256 `4fe9ae53edbe90d137aba05c58cdf0ae6a563eccd4037d589073425864f69343`).
     **If any switch was already turned off on Thu 24, use `all-off`** (`c49e8e6a6a746319203636ff9571554acbc3d3b996f48c5eda33a5cb0571d1ad`).
  3. Record the version and the time. No route is called to check it. Kill-switch test red → do not deploy; tell the Main Lane.
- **What it buys:** `:34` off answers 503 before any D1 call. Still to come is then diff 665,000 + Ops and site 374,000 = 1,039,000, so the
  day stays ≤ 4,850,000 if the patch is live before the account passes **3,811,000**.
- **If the first sign is the 80 % notice (4,000,000):** Exposure off alone leaves a worst case of 5,039,000. Apply **all-off**
  instead (same steps): 4,000,000 + 374,000 = 4,374,000. It also works after an earlier Exposure off, because R-P restores first.
- **The same notice on Thu 24, after S5:** all-off as well (E-10; S5).
- Never `rollback 9253b611`. A holdings problem follows §6.2/§6.3 (trigger first). The Ops cases of the run (§5.2) are read by the Main Lane on Sat 26.
- **Record:** the end event's `rows_read` is the first D1 figure for the new holdings code (O-3); the Main Lane reads it Sat 26.
- **This cron ends the country-bound proof (O-4):** it can write ≈ 6.1k rows into the served set, which uses up the remaining
  3,383 of the 8,968 delta. After Fri 25 04:00Z the 780,000 bound for `?country=US` is no longer proven until a new
  `served-set-check` runs (Sat 26 row of §5).

### 5.2 Ops cases — expected or not
| Case | Expected? |
|---|---|
| `job_missed` on `cf.meridian-holdings` for **`2026-12-18T04:00Z`** and **`2026-12-23T04:00Z`** (sev2, from Thu 24 12:00) | **Expected (B-4)**: S8 changed the schedule and the sweep looks back 7 days. Not a stop, not an S8 rollback. The Founder dismisses both on Sat 26 or later (§5) |
| `job_missed` for any other Wed/Fri holdings slot | Not expected (DAYS F2 applied); if seen, check S8 |
| `job_frozen` on `cf.meridian-holdings` for a held-with-progress run, a tier run with progress, or a delete-only run with `stale_rows_deleted > 0` | Not expected |
| `job_frozen` for a held run with `w = 0`, or a budget stop before the first chunk (`stale_rows_deleted` absent) | Expected and correct |
| `job_missed` for `cf.meridian-bootstrap`, boost (paused), expbf 15–21 Nov | Not expected (registry #1, #3, #4) |
| `sweep_stale` sev2 | Expected if the Mac is off, asleep at 22:00 London past a 06:00Z check, or the health-check is paused. It clears itself at the first 06:00Z check after the sweep reports again |
| False `job_missed` after a boost resume (by 15 Jan) | Not expected if registry #4 and S11 are done before the flag is removed |

**Silencing `sweep_stale` on purpose** (planned Mac downtime), in order: (1) an `ops_job_pause` row for `local.health-check` covering the away window
(a D1 write: its own approved step, not in a window); (2) `OPS_DEADMAN_ENABLED = "false"` in `App/Ops/wrangler-ops.toml` `[vars]` + a meridian-ops
deploy; (3) accept the case and let it clear itself. `App/Ops/scripts/health-check-pause.sh` alone **raises** `sweep_stale` within ≤ 36 h.

### 5.3 Reading the first new-code holdings run (Fri 25 04:00Z; Main Lane, Sat 26, read-only)
```bash
D1R "SELECT event_type, rows_written, items_attempted, items_progressed, detail FROM ops_job_run WHERE job_id = 'cf.meridian-holdings' AND started_at >= '2026-12-25T03:55Z'"
D1R "SELECT key, value FROM holdings_pipeline_state WHERE key IN ('writes_today_2026-12-25','etf_offset','etf_cursor_series','etf_cursor_stall','etf_tier_state','last_run_status','hold_all_jobs')"
```
≈ 20 rows together, *est.* (not a Thu 24 call; not in §4.1). For Sun 27 and Wed 30 move the two dates.

| Check | Pass |
|---|---|
| Heartbeat `write_limit` = 55000 (Fri); counter `writes_today_2026-12-25` ≤ 57,500 | yes |
| `detail.tier` lists ≤ 10 tickers | yes |
| Cursor: `detail.cursor_fallback = 'unset'` (first new-code run; starts at the old `etf_offset`); `etf_cursor_series` is written and names the fund at the new `etf_offset` | yes; record |
| `detail.held` set ⇔ the next run starts on that fund | record `held` |
| No header for the held fund: `D1R "SELECT 1 FROM fund_snapshot_monthly WHERE series_id = '<series_id>' AND report_month = '<YYYY-MM>'"` (PK) for its `offset_*` key month | no row |
| c: for each fresh full month in `per_etf`, `w` / rows inserted | ≈ 9.0 (record each ratio) |
| Any of the N legacy months resumed: that month all `'complete'` and has a header | yes |
| R-EXP1 `newest_stored_month` for IYLD, MBB, EEM (as S0.10) | same or later than S0.10; never earlier |
| Ops cases of the run | as §5.2; a `job_frozen` with a logged `Not deleting the next … stale rows` and `stale_rows_deleted` = 0 is expected |
| `detail.no_filings` no longer lists SPY / DIA / MDY when the cursor or tier reaches them | recorded (usually not reached yet) |
| Account writes of the day (**Cloudflare dashboard**) | within §5.1 |

A fail other than "not reached" → Main Lane §6 decision the same day, outside 04:00–05:00Z and 05:50–07:10Z; the full holdings rollback is the default
for wrong months served or R-EXP1 going backwards. v4's proxy month check (`/api/etf-holdings-stored`) is not called: it has no D1 figure (C-17).

---

## 6. Abort and rollback

### 6.1 Point of no return
No hard one. Soft: **S10** (writer live — readers-only rollback forbidden; a full rollback needs the COST data step before any
old-code run, ≤ 2 writes per row of each header-less held month) and **Sat 26 06:00Z** (first back-fill with UIT links).

### 6.2 Full rollback order (to `November-2026` `/docs` + previous Workers + old cron; proxy switches off)
Outside 05:50–07:10Z, the windows and 04:00–05:00Z. Re-read each Worker's deployments list first. The third column says what differs from v4.

| # | Action | Change from v4 |
|---|---|---|
| 1 | If a holdings run is due before step 4 finishes: set the hold (§6.3) | — |
| 2 | Holdings trigger first: `mkdir -p "$GL/rb-b3a9be8" && git archive b3a9be8 "App/ETF Refresh" \| tar -x -C "$GL/rb-b3a9be8"`, then `"$W" triggers deploy -c "$GL/rb-b3a9be8/App/ETF Refresh/wrangler-holdings.toml"`; the output shows `0 4 * * sun` (`wrangler rollback` does not restore crons; `b3a9be8` is the source of `b12dc029`) | — |
| 3 | Holdings code: `"$W" rollback b12dc029-1da4-44be-925d-e459b8fc049b -c "App/ETF Refresh/wrangler-holdings.toml"` | — |
| 4 | COST data step before any old-code run (R0, R0b, R1, R2, R0b again), every statement **D1R**: the block under this table | no D1F |
| 5 | DAYS F2 rollback: `D1Q App/Ops/migrations/registry-2026-12-holdings-days-rollback.sql`, post-check | D1Q |
| 6 | **meridian-proxy — R-P with `all-off`** (the block below: restore the two files first, then the patch; D-12, E-2): `CHANGES_ENABLED`, `OVERLAP_ENABLED`, `COMPARE_ENABLED`, `EXPOSURE_ENABLED`, `EXPOSURE_COUNTRY_ENABLED` `false` (`src/index.js:31–35`), `SHIPPED_ON` empty. The header-gated readers stay (correct with the old writer, [CR.R] M2); `/api/ops-health` stays 410. **Never `rollback 9253b611`** (Control C-5) | was `rollback 9253b611` |
| 7 | entities-api: `"$W" rollback e35d7c55-013f-4bf5-8bb2-a7d75fe60eca -c "App/Corporate Atlas/wrangler-entities-api.toml"` | — |
| 7b | Bond rows: `D1Q "App/Corporate Atlas/bonds/apply/ptotal-rollback.sql"` → `[40,40,40,40,11]`; post-check (S6b step 4) n 0. Skip if S6b was never applied | — |
| 8 | Optional R3 (N headers from `$GL/cost-1b-headers.json`, D1Q) | D1Q |
| 9 | Access: remove the 4 paths | — |
| 10 | enrich: `"$W" rollback <enrich target> -c "App/Corporate Atlas/wrangler-entities-enrich.toml"` (only after step 2) | — |
| 11 | FIRDS agent back: `SEED_SCRIPT_REL=firds-local-seed.mjs "App/Corporate Atlas/scripts/firds-seed-install.sh"`; then `D1Q App/Ops/migrations/registry-2026-12-jobs-rollback.sql`; boost agent back: `RUN_SCRIPT_REL=entities-enrich-boost-run.mjs "App/Corporate Atlas/scripts/entities-enrich-boost-install.sh"` | D1Q |
| 12 | meridian-ops: `"$W" rollback d9c3c386-e6e1-45bd-afd9-26cc3a06d409 -c App/Ops/wrangler-ops.toml` | — |
| 13 | Pages → `November-2026` `/docs` (`7cdb345`, `rel-20261127`); its old ETF tab then gets 503 "temporarily unavailable" from the switched-off routes (accepted) | 503s instead of the old unbounded routes |
| 14 | Optional: UIT link `D1Q "App/Corporate Atlas/migrations/ma-dec-hld-uit-link-rollback.sql"` → `changes` 4; cases `D1Q App/Ops/migrations/cases-2026-12-cleanup-rollback.sql` (only if S12 ran) | D1Q |
| 15 | Ledger rows; CLAUDE.md DEPLOY_BRANCH back | — |

**#4 — the COST data step** (statements of `ma-dec-hld-cost-rollback.sql`, verbatim; stops: §4.1a). `R0B` is set at S0.7: set it again in a new shell.
```bash
D1R "SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset\`' ORDER BY key"        # R0
D1R "$R0B"                                                                                                           # R0b
# R1 then R2, once per pair of the UNION of R0 (key offset_<TICKER>_<YYYY-MM>; series_id from etf_master) and R0b (as returned):
SID='<series_id>'; MON='<YYYY-MM>'
D1R "UPDATE fund_holdings_monthly SET snapshot_status = NULL WHERE series_id = '$SID' AND report_month = '$MON' AND snapshot_status = 'complete' AND NOT EXISTS (SELECT 1 FROM fund_snapshot_monthly s WHERE s.series_id = '$SID' AND s.report_month = '$MON')"   # R1
D1R "SELECT COUNT(*) AS n FROM fund_holdings_monthly WHERE snapshot_status = 'complete' AND series_id = '$SID' AND report_month = '$MON' AND NOT EXISTS (SELECT 1 FROM fund_snapshot_monthly s WHERE s.series_id = '$SID' AND s.report_month = '$MON')"           # R2: n = 0
D1R "$R0B"                                                                                                           # again: no rows, else R1/R2 it and repeat
```

**R-P — turning proxy routes off** (a S5 stop, the 80 % notice, §5.1, or #6). **The patches do not stack:** each one applies only to the two files as
they are in `c99256d`. So R-P always restores first, then applies **one** patch.
- **Which patch:** no switch off yet → the failing route's (`changes-off`, `overlap-off`, `compare-off`, `exposure-off`, `country-off`).
  **Any switch already off → `all-off`**, whatever the route: a second single patch would turn the first route back on, and no two-route
  combination has been tested. Look first: `sed -n 31,35p "App/ETF Refresh/src/index.js"` and the release record.
- It is never a new edit on the day. Each patch sets only its constants to `false` (Changes `:31`, Overlap `:32`, Compare `:33`; **Exposure off = `:34` and
  `:35`**, because country cannot answer with `:34` off; country only `:35`) and takes the same names out of `kill-switch.test.mjs:48` `SHIPPED_ON`.
```bash
git restore --source c99256d -- "App/ETF Refresh/src/index.js" "App/ETF Refresh/tests/kill-switch.test.mjs"
PATCH=claude/packets/golive-patches/<name>.patch
shasum -a 256 "$PATCH"                                       # must equal claude/packets/golive-patches/MANIFEST.md
git apply --check "$PATCH" && git apply "$PATCH"
node --test "App/ETF Refresh/tests/kill-switch.test.mjs"     # 8/8 green; red → do not deploy
WRANGLER_SEND_METRICS=false "$W" deploy -c "App/ETF Refresh/wrangler.toml"
```
- **Use this block, not MANIFEST's own:** MANIFEST calls the patch path `P`, which is this runbook's proxy URL, and it does not restore first.
- Record the version and time; commit both files in S18. Roll forward = the `git restore` line alone, then deploy.

**Verification after a full rollback:** R2 = 0 for every pair and R0b returns no rows; R-EXP1 (IYLD, MBB, EEM) gives the same months as S0.10; schedule
`0 4 * * sun`; `/api/fi/coverage` with a new query parameter has no `totals.documents`; S6b post-check n 0.

**Left behind, and safe:** the N deleted headers unless R3 (those months were never served; the old writer re-fetches them) · `etf_cursor_series`,
`etf_cursor_stall`, `etf_tier_state`, `stall_*` keys (the old code ignores them) · complete months **with** headers written by the new writer · `diff_meter_<day>` /
`exposure_meter_<day>` rows (sort before `offset_`; no other reader) · `openfigi-status` snapshot rows · 1.2.1 `proceeds_total` rows if #7b is skipped (withheld by
the old entities-api) · registry and case audit events · UIT exposure rows once Sat 26 06:00Z has passed · an open `sweep_stale` case (resolve in the console).

### 6.3 Pausing and the hold switch
Safe stop points: before S4; after S10. Between S4 and S10, if the session must stop and cannot resume before the **old
writer's next run, Sun 27 04:00Z**: set the hold the same day — `D1R "UPDATE holdings_pipeline_state SET value = 'true' WHERE
key = 'hold_all_jobs' AND value = 'false'"` → `changes` 1 (it holds enrich/expbf and entities-seed too). Clear it as soon as S10
is done or the chain is rolled back: `D1R "UPDATE holdings_pipeline_state SET value = 'false' WHERE key = 'hold_all_jobs' AND value = 'true'"`. **Mid-way abort:** roll back
the steps done, in reverse order, with each step's rollback and the §6.2 order (trigger first; writer before readers; entities-api before the bond rows). If S10 will not happen on Thu 24, roll DAYS F2 back on Thu 24 (S8).

### 6.4 Branch: the holdings chain cannot go today
**Founder call on the day.** Triggers: a SCAN at S0.7/S0.8a; 1d `ok` = 0 at S0.8/S4; delete `changes` ≠ N or a failed hard gate at S4; S10 rejected. If S0.7/S0.8a shows a
SCAN or S0.8 shows `ok` = 0, skip S8 step 4 (DAYS F2); if DAYS F2 is already applied, roll it back the same day. Option (b): stop after S3 and re-plan. Option (a), preferred, ships the
readers (S5, S6) without the writer — plus the bond steps, Pages, Ops, enrich, JOBS, Access — without COST or DAYS F2; the proxy
checks C5-1…C5-14 still apply. Holdings stays on `b12dc029` (Sunday-only) until a new date.

---

## 7. Rehearsal checklist (C-10): Tue 22 (done, DML-1222-1)

Kept as the record of what was asked. Local parts R2, R4, R5/R13: done Mon 21 (RELEASE.BUILD §5–§8). D1 parts R6, R14: done Tue 22 (REH). R15: v5.3 itself.

v4 §7 R1–R13 hold with these changes:
- **R2** dry runs (`WRANGLER_SEND_METRICS=false "$W" deploy --dry-run --outdir … -c <toml>`) on the release commit for all five
  Workers; the proxy bundle must contain the five switches `true`. **Plus (E-2, D-12, review C-5):** for each of the six
  switch-off patches (Changes, Overlap, Compare, Exposure (`:34` + `:35`), country, all off), apply it to a scratch copy of the
  release commit, run the **full** proxy suites (§1.3 ETF line) → green, and build its own `--dry-run` bundle; record each
  patch sha256, suite result and bundle sha256 in the release packet.
- **R4** `node generate-docs.mjs --dry-run` → identical to `docs/`; 9 × `rel-20261224`.
- **R5/R13** every apply and rollback the day runs as **D1Q** (registry ×5, DAYS ×2, ptotal ×2, UIT ×2, cases ×2, COST R3 and
  the rollback file's statements) is rendered comment-stripped and run against a local node:sqlite copy: per-statement results
  and `changes` visible; no statement splits wrongly (no inline `--` was found after stripping on 21 Dec).
- **R6** The plans of the rows then unmeasured (0 rows): done. E1–E5 were last explained 11–12 Dec and run again on the day (S0.7, S0.8a).
- **New R14 (C-10):** each then-unmeasured read-only statement of §4.1 once on D1, smallest input first (C-17), `TODAY` before and
  after; record `rows_read`. The route calls of §4.1 are **not** rehearsed against production routes (the new proxy is not
  deployed before Thu 24; their figures are the MEASURE/E1D/CTRY measurements of the same statements).
- **New R15:** every §4.1 command line is printed from this runbook and diffed against the release packet's copy.

### 7.1 Rehearsal results, Tue 22 (done, DML-1222-1) — `MA-DEC-DIFF.MEASURE.REH_Report.md` §4–§6
08:14:12–08:15:59Z, 127 steps, no stop, 0 rows written. Every figure is **before** the applies.

| # | Statement(s) | Limit | Measured `rows_read` |
|---|---|---|---|
| M-1 | G2 `etf_master` (C10-1) | 20 | **6** |
| M-2 | registry pre-check 1 / 2, jobs post-check, DAYS post-check (C8-1) | 250; each 100 | **36 / 0 / 36 / 1** = 73 |
| M-3 | COST 3b on one fixed pair (AVEM 2026-05), plan only; helper pair read | 12 | **1** (the helper; 3b itself has no figure) |
| M-4 | S6b 1.2.0 / 1.2.1 / post-check (C6b-1) | 34,000 | **2,332 / 11,576 / 11,576** = 25,484; results 171 / 0 / 0 |
| M-5 | UIT P1 / P2 / P3 / P4 / P5 / G3 / Q1 / Q2 / Q3 / Q4 (C7-1) | 1,100 | **8 / 8 / 4 / 264 / 167 / 276 / 4 / 8 / 265 / 8** = 1,012 |
| M-6 | 88 apply and rollback plans | 0 | **0**; pass. Only scans: the `VALUES` lists and `fund_entity_link` (264). COST E4 and R3 are explained on the day |

- **Stops on Thu 24:** read-only statements §4.1; applies and rollbacks §4.1a.
- **S14** is not measurable without running the new holdings code; it **stays off on Thu 24** (§2 S14, §4.3).
- **S12 pre-check** (≈ 2–3k, *est.*) is measured **on its own day** (≥ Mon 28).

---

## 8. v4 → v5

### 8.1 Why v4 failed and what replaces it
- **Sat 12 (stop2):** S0.10 called the old proxy's `/api/etf-changes` for 5 funds with no per-call figure or stop rule; the lane
  retried after 500s; ≈ 861M rows read; D1 refused every query until 00:00Z. **v5:** no old-proxy `/api/etf-*` call at all; every
  route call has a measured figure and stops on the first unexpected status with no retry (M4, §4.1).
- **Tue 15 (ROUTE.COST):** an estimate from local SQLite (33,000) met a 5,946,020-row statement. **v5:** no local figure is used
  as a D1 cost; unmeasured statements were measured at the rehearsal on Tue 22 (done, DML-1222-1; C-17).
- **The full change list by step is in `claude/packets/MA-DEC-RUNBOOK5_Report.md` §1.**

### 8.2 History
v5.4 (this file): GOLIVE.PREP4, change list in the header; finding → line table and figures in `claude/packets/MA-DEC-GOLIVE.PREP4_Report.md`.
v5.3: `git show ec7996a:claude/packets/MA-DEC-GOLIVE_Runbook.md` (GOLIVE.PREP3); `claude/packets/MA-DEC-GOLIVE.PREP3_Report.md`.
v5.2: `git show f6b4ff7:claude/packets/MA-DEC-GOLIVE_Runbook.md` (D1TOOL.REH v2); `claude/packets/MA-DEC-D1TOOL.REH_Report.md`.
v5.1: `git show 79bf174:claude/packets/MA-DEC-GOLIVE_Runbook.md` (RUNBOOK5.FIX; item → line table in `claude/packets/MA-DEC-RUNBOOK5.FIX_Report.md`).
v5: `git show 74b64eb:claude/packets/MA-DEC-GOLIVE_Runbook.md`. v4 (Sat 12 plan): `git show 1d58e8f:claude/packets/MA-DEC-GOLIVE_Runbook.md`. v3: `397ff07`. v2: `39b2c73`. v1: `bc4ab7b`.
