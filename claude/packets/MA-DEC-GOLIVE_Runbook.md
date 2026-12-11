# MA-DEC-GOLIVE — Runbook v4: the single December go-live, Sat 12 Dec 2026

```text
VERSION:     v4 — Saturday 12 Dec, one sitting (DML-1211-6/-7). MA-DEC-REHEARSAL2 (Engineering Lead), run r-20261211T182130Z-ff84,
             Fri 11 Dec 2026, on 397ff07 (v3). Text only: applies MA-DEC-GOLIVE.PREP2.REVIEW (c3d95491…) MF-1 (bond decision at S6c,
             never entities-api alone after S10), MF-2 (its §4.5 Sat 12 date lines) and MF-3 (single sitting, laid on the Founder's
             DML-1211-8 schedule: Block 1 ≈ 08:45–09:40 = S0 only; Block 2 from ≈ 11:00; 11:40–12:10 and 17:40–18:10 as pauses), S14
             kept on Saturday (gated, after S15-lite), S12 moved to Mon 14 after the Sun 13 case read; re-adds the two lost citations
             ([EXP3.R] N9, [SECURE.R] C5 on P4; [JOBS.R] Q1 on S8.1). No other edits. v3 is at 397ff07; the v3 notes below are kept.
             v3 — MA-DEC-GOLIVE.PREP2 v2 (Engineering Lead), run r-20261211T082216Z-cec0, Fri 11 Dec 2026, on af9b951.
             Folds in: the v2 FALLBACK list (every Thu 10 line back to Thu 17, DML-1206-12); REHEARSAL X1–X11; REHEARSAL.ONLINE
             F1 (eight markers) and F4 (Founder-run EXPLAINs); DML-1210-7 (1)–(6), with (3) as corrected by DML-1211-1/-3
             (COST migration on the reworked files at af9b951: pre-check 1d, `{N}` delete, 3b/R3 for the day's set; COST.FIX.REVIEW
             N1–N4); the bond release steps (BND.BUILD §4, BND.SHOW §5, BND.SHOW.REVIEW N-2/N-4); EXP.DUP.APPLY S-3.
             Change list: §8. v2 (MA-DEC-GOLIVE.PREP, Thu 10 plan) is at commit 39b2c73; v1 at bc4ab7b.
             Documents only. Nothing here has been run, deployed, migrated or changed in any dashboard.
FOR:         the go-live release packet (MA-DEC-GOLIVE, issued Fri 11 Dec (evening, before the 21:00Z go/no-go) with its
             /change-request) and the final rehearsal before it (MA-DEC-REHEARSAL2, Fri 11 Dec after 12:10Z, §7). This runbook is not permission for anything. Every
             step runs only under that packet's Founder-approved Control and its /change-request (CLAUDE.md: Pages source,
             migrations, secret, LaunchAgents, Access).
BASE:        branch December-2026. Release-prep commits: MA-DEC-GOLIVE.PREP (8c363cd, rel-20261210, P5–P7) and
             MA-DEC-GOLIVE.PREP2 (the commit carrying this v3, on af9b951: stamp rel-20261217, docs/). The release HEAD is that
             commit or a later Main Lane head that contains it.
DECISION:    DML-1204-5 — every December production change ships in ONE go-live, following the reviewed COST runbook order
             inside it. DML-1206-12 — go-live **Thu 17 Dec** (supersedes DML-1206-6's Thu 10), single release, **bonds are a
             release prerequisite**. DML-1210-6 — plan Fri 11 – Thu 17 (Sat 12 walk-through + REHEARSAL2; Sun 13 no work;
             Wed 16 release packet + /change-request); **freeze from Fri 18 Dec** (DML-1128-2), watch Fri 18 04:00 and Sun 20.
             DML-1210-7 — the six decisions carried here (§8.1). **DML-1211-5/-6 (supersede the Thu 17 date):** go-live
             **Sat 12 Dec**, single sitting; go/no-go ≈ 21:00Z Fri 11, NO-GO → Sat 19; **freeze from Mon 14 after the Monday
             check**; watch Sun 13 04:00 (80k) and 11:00 (FIRDS), Mon 14, Wed 16 04:00 (55k). **DML-1211-7:** S14 kept on Saturday,
             S12 → Mon 14. **DML-1211-8:** the Saturday schedule (§0; clock times indicative, order and hard limits fixed).
SUPERSEDES:  for the go-live day, the step orders of MA-DEC-HLD.COST_Runbook.md §3, MA-DEC-OPS.JOBS_Runbook.md §1–§7 and
             MA-DEC-OPS.SECURE_Runbook.md §2. Their checks, files and rollback commands are used as written and cited per
             step as [COST §n], [JOBS §n], [SECURE §n]. Review sources: [CURSOR.R], [FROZEN.R], [CR.R], [COST.R], [COSTFIX.R],
             [EXP.R], [EXP2.R], [EXP3.R], [UIT.R], [JOBS.R], [SECURE.R], [DAYS.R], [PF.R], [PF2.R], [FIX0.R], [BND.B], [BND.S],
             [BND.S.R]; rehearsals [REH] (X1–X11), [ONLINE] (F1–F4); decisions [DML-…].
```

Who: **[F]** = Founder, in their own Terminal / dashboard (keys, secrets, LaunchAgents, Pages, Access, `/run`).
**[L]** = the go-live lane (interactive Claude Code on the Founder's Mac). **[F+L]** = lane prepares, Founder confirms.
All times UTC (= London in December). Commands run from the repo root unless a `cd` is shown.

```bash
cd "/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)"
W="$PWD/App/Corporate Atlas/node_modules/.bin/wrangler"     # pinned wrangler (FIX0.GO used npx 4.96.0 from the root; either works)
GL=~/MeridianAtlas-work/ma-dec-golive; mkdir -p "$GL" && chmod 700 "$GL"   # release-record scratch (outside repo and iCloud)
```

```bash
D1R() { "$W" d1 execute meridian-etf --remote --json --command "$1"; }                       # one statement, or a read-only batch
D1Q() { "$W" d1 execute meridian-etf --remote --json --command "$(grep -v '^[[:space:]]*--' "$1")"; }   # a whole file, per statement
D1F() { "$W" d1 execute meridian-etf --remote --yes --file "$1"; }                           # multi-statement APPLY only
```
**D1R "<SQL>"**, **D1Q <file>** and **D1F <file>** below are these three.

**M1 — which form, and what it can show** (wrangler 4.96.0: `--remote --file` goes through D1's import API and returns one
file-level row — `Total queries executed`, `Rows read`, `Rows written` — no SELECT rows and no per-statement `meta.changes`; it
also warns the DB is unavailable while it runs):
- **Every pre-check and post-check** runs as **D1R** (one statement) or **D1Q** (the whole read-only file; the query API
  returns each statement's rows). Never D1F: with D1F every `EXPECT` line is invisible. **Never D1Q a file that holds a
  template** (`{N}`, `{PAIRS}`, `{ROWS_FROM_1B}`): render it first (X2).
- **A single-statement apply whose `changes` is gated** runs as **D1Q <file>** (one statement, `--command`; X1): the S4.2
  rendered delete, the S7.3 link apply, the S7 link rollback.
- **A multi-statement apply whose per-statement vector is gated** runs as **D1Q <file>** too (the November bond batch method:
  comment lines dropped, statement lines byte-identical, each statement's `meta.changes` compared with the file's vector):
  S6b `ptotal-apply.sql` and its rollback.
- **Other multi-statement applies** (registry JOBS + DAYS F2, cases, rollbacks with several statements) may use **D1F**.
  Their gate is then the **D1R/D1Q post-check**, never the file total.

Every hand-run D1 statement follows the DML-1130-5 read rule: its rows are estimated in this runbook, none exceeds 50k,
and the go-live's hand-run SQL totals ≈ 20k rows read (stop at 80 % of any per-step estimate × 2).

---

## 0. What ships, and the order (with the conflicts resolved)

| Piece | Source commit | Worker / target |
|---|---|---|
| Header-gated writer, cursor by series, hold-on-partial, lookback 1, Sun/Wed/Fri + per-weekday limits (Sun 80k, Wed/Fri 55k, other days 15k), tiering, cap 88, R1 chunked budget-checked delete ending on a re-count, N4 `stale_rows_deleted`, CIK path for SPY/DIA/MDY | 4ef2203, daae367, e719501, a3473f1, ce2a544, 9006cbe; toml observability 8c363cd | meridian-holdings (code + cron `0 4 * * sun,wed,fri`) |
| Dual-condition readers, X1 exposure bound + cache, metered claim/reconcile budget (2.5M Mon–Sat / 1.0M Sun), F1 CUSIP bound, F2 apostrophes, gen `x3`, `/api/ops-health` → 410 | daae367, 0d0ff32, 1e966fe, e7a120e, f9cb3dd | meridian-proxy |
| R-EXP1 dual-condition probes, `EXP_CACHE_GEN` g4; **BND-02** coverage document counts (F3 `issuers[].documents`, `totals.documents`, additive); **`proceeds_total` no longer withheld** (`WITHHELD_FIELDS` loses `proceeds_total: 'row'`) | daae367; BND.BUILD (BND-02), b21aaa0 (patch applied in source) | meridian-entities-api |
| Frozen exemptions (held-with-progress, tier progress, stale-delete progress), Health behind Access, openfigi snapshot, console stamp, dead-man `sweep_stale`, FIRDS ledger ingest | f099080, f9cb3dd, 9281c50, ce2a544, 9006cbe | meridian-ops (one deploy) + `OPS_INGEST_KEYS` secret |
| expbf `SKIP_UTC_DAYS [0,1,3,5]`, `OPS` service binding for d1-today, `deadmanPing` (never throws) | a3473f1, ce2a544, f9cb3dd | meridian-entities-enrich |
| COST migration (**N** stranded headers, N read on the day by pre-check 1d — **8 on 11 Dec**), UIT link migration (4 rows), registry rows (JOBS #1–#5, #7 + DAYS F2), case clean-up | daae367, e719501, 9281c50, 8c363cd; **af9b951** (COST.FIX: 1d, `{N}` delete, 3b/R3 for the day's set) | D1 `meridian-etf` |
| **Bond `proceeds_total` rows** — 171 rows at `bonds-offering-1.2.1`, 5 statements `[40,40,40,40,11]` (`ptotal-apply.sql`) | BND.BUILD | D1 `meridian-etf` (`bond_offering_fact`) |
| ETF-tab exposure UI, console scripts via Ops, bonds "Proceeds, whole deal" row + `#/fi` document header (BND.SHOW), plain over-cap reason (EXP.CAP 35bd82d), `?v=rel-20261217` | e7a120e, f9cb3dd, b21aaa0, 35bd82d + PREP2 commit | GitHub Pages `December-2026` `/docs` |
| FIRDS seed on `scripts/`, boost runner on `scripts/` (boost stays paused) | 9281c50 | LaunchAgents on the Founder's Mac |
| Access paths for 4 Ops metric GETs | — | Cloudflare Zero Trust (dashboard) |

**Not a release step:** the 106 near-duplicate merges (MA-DEC-EXP.DUP.APPLY v2, applied 9 Dec, `db868c7`). Its **S-3** rule holds
through go-live and the freeze (DML-1210-7 (6)): **no manual `gate2-refresh`, `gate2-instrument-entity-map` or
`entities-figi /run`** until KI-DEC-DUP-SEED is fixed, unless the re-created ids are excluded. No step in this runbook runs one.

**Order used here** (Sat 12 Dec, one sitting with the Founder present throughout — DML-1211-6/-7; schedule DML-1211-8; review
MF-3). **The order and the hard limits are fixed; clock times are indicative.** Step numbers keep their v1 meaning; S6b and S6c
are the bond steps. None of S8, S9, S11, S13 depends on the COST chain, so the Founder runs **S11 and S13 in their own
Terminal/dashboard while the lane runs S4–S5**.

- **Block 1, ≈ 08:45–09:40Z — S0 only** [L], Founder present: all read-only gates, EXPLAINs (E1–E5), versions (S0.4) and the
  Founder's sign-in checks. **No production change before the break**, so the site is never left half-released over it.
- **Break ≈ 09:40–11:00Z.**
- **Block 2, from ≈ 11:00Z:** 5-minute **S0 refresh** (S0.1 HEAD, S0.4 deployments, S0.6 `W0`/`R0`; the S4 pre-check re-reads
  the COST set) → **S1 Pages** (the switch by ≈ 11:20 so the build and checks end before 11:40; otherwise wait until 12:10) →
  **11:40–12:10 freeze = break** (no D1, no deploy) → S2 meridian-ops → S3 `OPS_INGEST_KEYS` → S8 registry (JOBS #1–#5, #7 and
  DAYS F2; the #7 list is confirmed in the release packet, so S8.2 is a nod) → S9 entities-enrich → **S4 COST (hold starts)**
  ‖ Founder: S11 FIRDS + boost agent switch, then S13 Access paths → S5 meridian-proxy (then the S13 anonymous curls) →
  S6 meridian-entities-api (BND-02 + `proceeds_total`) → **S6b `ptotal-apply.sql`** → **S6c bond visual check + the bond
  decision (MF-1)** → S7 UIT link migration → **S10 meridian-holdings (hold ends)** → S15-lite → **S14 manual `/run`** (gated,
  §4.2) → S15 tail read and S17 end-of-day decision → **17:40–18:10 freeze = second pause** → S18 records. Estimated finish
  ≈ 18:30–19:00Z.
- **Hard limits:** no D1 or deploy inside 11:40–12:10, 17:40–18:10, or after 23:50Z; **any step that would straddle 17:40 waits
  until 18:10**; the COST hold (S4 → S10) closes the same day, before Sun 13 04:00Z; if S10 cannot happen on Saturday, roll
  DAYS F2 back the same day (S8).
- **If S14 is gated out:** it is not run; the **Sun 13 04:00Z cron (80k)** is then the first new-code run (with heartbeats, M2)
  — record which. **S12 (case clean-up) is not a Saturday step:** it runs **Mon 14** after the Main Lane's read of Sun 13's cases
  (or after the freeze). **S16 (manual FIRDS) is skipped** (DML-1210-7 (2), §4.4).

Pairwise order (review §2) still holds for every pair: Pages → Ops (S1 → S2); Ops → proxy (S2 → S5); Ops → holdings (S2 → S10);
key → registry → switches → cases (S3 → S8 → S11 → S12); registry F2 → enrich → holdings (S8 → S9 → S10); enrich binding and
Ops before Access (S2, S9 → S13); migration → readers → link → writer (S4 → S5/S6 → S7 → S10); entities-api → ptotal → visual
check (S6 → S6b → S6c).

**Ordering conflicts between the sources, and how they are resolved:**

| # | Conflict | Resolution — which source wins and why |
|---|---|---|
| O1 | The GOLIVE.PLAN Control lists the front end after holdings, and "meridian-ops after Pages (SECURE C2)" after that. But [FROZEN.R] Q5, [DAYS.R] §4 step 1 and [PF.R] Q7 require **meridian-ops before holdings** (else the first held / tier / stale-delete run raises a false `job_frozen`), and [SECURE §2] / [SECURE.R] C2 require **Pages before meridian-ops** (the console's new `?v=` stamp must not be requested before Pages serves the new file, or a 10-minute browser cache pins the old file under the new stamp). There is one meridian-ops deploy ([PF.R] Q7: the 9006cbe tree carries FROZEN + JOBS + SECURE + F1/N4). All three cannot hold with Pages last. | **Pages moves first (S1), then meridian-ops (S2), both before the COST chain.** The safety constraints (Ops before holdings; Pages before Ops) win over the Control's listing position, which carries no dependency: no December front-end file depends on the holdings writer, the new `ma-etf.js` works against the old proxy (same response shape; it only adds `busy`/`exhausted` handling the old proxy never sends), the new `ma-ops.js` against the old meridian-ops shows "health source not deployed yet" for the minutes until S2 ([SECURE §2] A), and the new `ma-entities.js` against the old entities-api hides the `#/fi` document line (`t.documents` absent) and the "Proceeds, whole deal" row (field withheld) until S6 ([BND.S] §5.1). |
| O2 | [SECURE §2] wants meridian-proxy (C) **after** meridian-ops (B), so the anonymous `/api/ops-health` closes only once the console has its new source. [COST §3] wants the readers (proxy) right after the migration, before the writer. | Satisfied by O1: S2 (ops) precedes S5 (proxy), and S5 still precedes S10 (writer). No source is overridden. |
| O3 | [COST §3] runs migration → proxy → entities-api → writer in one block; [UIT.R] G1 puts the link migration between the readers and the writer; [DAYS.R] §4 / [PF.R] put Ops → registry → enrich → holdings. | Merged as S4 → S5 → S6 → S7 → S8 → S9 → S10. Every pairwise order in every source holds. Holdings stays held from S4 to S10 ([COST.R] N5; [COSTFIX.R] N1). |
| O4 | [JOBS §2] records the meridian-ops version **before** the secret put as the put's rollback target, and [FROZEN.R] N7 / [SECURE.R] C4 say a secret change re-bases the code rollback target. With S2 before S3 the code deploy comes first. | S2 records `d9c3c386…` (expected) as the **code** rollback target; S3 records the S2 version as the **secret** rollback target. Rolling back to `d9c3c386…` undoes both. Each target is re-read immediately before its own change ([SECURE.R] C4). |
| O5 | [COST §5] / [CURSOR.R] §7 schedule the first-run checks for the first Sunday after the deploy, and [JOBS §0, §9] date the first new FIRDS run on a Sunday. Under DML-1204-5 the new code first runs on go-live day. | Sat 12 shows the deployed code and schedule (S10), the state (S15-lite) and, if gated in, the **first new-code run as the S14 manual `/run`** (tail evidence, M2). The **Sun 13 04:00Z cron (80k)** is the first scheduled new-code run (heartbeat checks, the S15 full table, read Mon 14); then **Wed 16 04:00Z** (55k). New FIRDS code first runs **Sun 13 Dec 11:00Z**, before the freeze, and it is observed (DML-1210-7 (2)). [COST §5]'s "after" becomes **S15, Mon 14 (reads of Sun 13), Wed 16**. |
| O6 | [DAYS.R] §4 says to start "after 06:00 enrich has finished unless expbf is paused"; [SECURE §1.5] / [PF.R] C2 forbid the enrich deploy 05:50–07:10Z; [COST §3] avoids 06:00Z. | The session starts at **≈ 08:45Z** (DML-1211-8; S0 only until the break, first production change ≈ 11:05Z), after both enrich firings and outside every window. No expbf pause is needed: R2 caps a Saturday `/run` at 15k (DML-1206-1). On Sat 12 the old enrich (skip set `[0,1]`) still fires at 06:00 and 06:50; the back-fill finished Wed 9 Dec, so expbf only computes holder-months that landed since (since Sun 6's run). |
| O7 | The Control's step list does not name the DAYS F2 registry write's file; none exists in 9006cbe. | The release-prep commit (§1.3 P7, 8c363cd) adds `App/Ops/migrations/registry-2026-12-holdings-days-{apply,postcheck,rollback}.sql` with the test `App/Ops/tests/registry-days-f2.test.mjs`; applied in S8 with the JOBS registry files. |
| O8 | [BND.S] §5 lets `ptotal-apply.sql` run before or after the entities-api deploy (inert while withheld); DML-1210-7 (5) lists deploy → apply → visual check. | **S6 → S6b → S6c.** The apply after the deploy lets S6c see the rows at once; the deploy alone is safe (the field is served only where a 1.2.1 row exists — none before S6b — and the row hides itself when absent). |
| O9 | v2 deferred S12/S14 to a pre-freeze weekday after a Thu 10 go-live; v3 put both on Thu 17. | **S14 runs on Sat 12 after S15-lite**, gated (§4.2), with the Founder present; else S14 is skipped (Sun 13 04:00Z cron first). **S12 runs Mon 14** after the Main Lane's read of Sun 13's cases, or after the freeze (review §4.3, DML-1211-7). The back-fill has finished, so `W0` is small and S14 is likely gated in (§4.2). |

None of these needs a Founder decision. §6.4 (readers without the writer) stays a Founder call on the day; the S6c fail path is a Founder call **at S6c**, before S7/S10 (MF-1).

---

## 1. Preconditions

### 1.1 Rehearsal complete (Mon 7 – Fri 11 Dec; no D1 on Sunday, DML-1206-5)
§7 done and recorded: the offline rehearsal (MA-DEC-REHEARSAL, `39b2c73`), the read-only online part (MA-DEC-REHEARSAL.ONLINE),
and **MA-DEC-REHEARSAL2 (Fri 11) on the release commit**; every `--dry-run` matches §7; the DML-1211-6 go/no-go ≈ 21:00Z Fri 11
passes (a)–(c) (R8's timed walk-through is folded into the sitting).

### 1.2 The day before (Fri 11 Dec, by the 21:00Z go/no-go)
| # | Check | Pass |
|---|---|---|
| D-1 | MA-DEC-GOLIVE release packet issued with its Control, Task, Start Approval (= release approval) and a `/change-request` covering: Pages source switch, COST migration (N headers) + UIT migration, **bond `ptotal-apply.sql` (171 rows)**, registry + case writes, `OPS_INGEST_KEYS` put, two LaunchAgent reinstalls, holdings cron change, Access paths, **entities-api deploy with BND-02 and `proceeds_total` served** | Founder-approved |
| D-2 | Release HEAD pushed; `git rev-parse HEAD` = `git ls-remote origin refs/heads/December-2026`; it contains the PREP2 commit and `af9b951` (`git merge-base --is-ancestor af9b951 HEAD`) | equal; ancestor |
| D-3 | `git diff af9b951 HEAD --stat -- App/ docs/` lists only the PREP2 stamp files and `docs/` (§1.3 P1–P4, P8) — or the release packet names any later `App/` change and re-bumps the stamp | nothing else under `App/` or `docs/` |
| D-4 | Suites (§1.4) green on HEAD | all pass |
| D-5 | Cron three-point check for the holdings expression change is on record (count stays 4 of 5; budget proof [DAYS] §3; trigger-first rollback §6.2) — CLAUDE.md non-negotiable | present |
| D-6 | Comparison facts captured: the **Sun 6 Dec** holdings end event (old code) and the **Thu 10 / Fri 11** expbf write figures (`empty_input` on 10 Dec). The back-fill finished Wed 9 (`remaining_holder_months 0`); expect small expbf figures | recorded |
| D-7 | Founder usage: no weekly usage reset before Saturday; the Founder confirms usage room for the heaviest session of the month (DML-1211-6 (c)); **no credit deadline** (DML-1206-11, X10). **Working target: S18 records done before 18:00 London on go-live day** (DML-1206-11; on the DML-1211-8 schedule S18 runs after the 17:40–18:10 pause, finish ≈ 18:30–19:00Z). Safe pause points: before S4, and after S10 (§6.3) | Founder confirms |
| D-8 | Founder can sign in to: GitHub (Settings → Pages), Cloudflare dashboard, Zero Trust (the existing meridian-ops Access app), the Ops console; `$W whoami` shows `workers_scripts` and `d1` | confirmed |
| D-9 | No exposure searches on the ETF tab until S5 on **Sat 12** (live proxy `9253b611` ≈ 1.9–4M rows per uncached search; DML-1204-4, [EXP.R] N7) | Founder aware |
| D-10 | **DML-1211-6 gate:** (a) PREP2.REVIEW and REHEARSAL2 pass with nothing needing code; (b) the Founder's sign-in check passes; (c) Claude usage has room; the S8 #7 list is confirmed in the release packet | all true, else NO-GO → Sat 19 |
| D-11 | **COST pre-read for the record:** done Fri 11 07:52Z by COST.FIX.REVIEW (N = 8, `ok` = 1); S0.8 is the binding read on the day | recorded |

### 1.3 Release-prep commits (not part of the go-live packet)
MA-DEC-GOLIVE.PREP (`8c363cd`, built Sun 6, review MA-DEC-GOLIVE.PREP.REVIEW) and MA-DEC-GOLIVE.PREP2 (the commit carrying this v3,
on `af9b951`, review MA-DEC-GOLIVE.PREP2.REVIEW).
| # | Change | Source |
|---|---|---|
| P1 | `App/index.html`: the 9 local `<script src>` stamps → `?v=rel-20261217` (PREP set `rel-20261210`; PREP2 moved it, since `App/` changed after 10 Dec: bonds, duplicate wording, the over-cap reason — DML-1210-7 (1)) | CLAUDE.md release path |
| P2 | `App/Ops/src/console-page.js`: `CONSOLE_RELEASE_STAMP = 'rel-20261217'` (same value; `ops-secure.test.mjs` [S] fails if they differ) | [SECURE §1.1], [SECURE.R] C2 |
| P3 | `App/Ops/tests/patch-rel.test.mjs`: the pinned stamp → `rel-20261217` | [SECURE §1.1] |
| P4 | `node generate-docs.mjs`; commit `docs/` (11 files); `docs/.nojekyll` stays | release path; clears `ops-a` M-2 ([EXP3.R] N9, [SECURE.R] C5) |
| P5 | `App/ETF Refresh/wrangler-holdings.toml`: `[observability]` `enabled = true` (PREP) | [CURSOR.R] Q7(d), DML-1203-3 |
| P6 | `App/Corporate Atlas/tests/firds-ops-seed.test.mjs`: `[installer path]` — prints which path the installed plist runs (PREP; C1 same-second wait added at `39b2c73`) | [JOBS.R] F2, G4; [REH] C1 |
| P7 | DAYS F2 registry write as files `App/Ops/migrations/registry-2026-12-holdings-days-{apply,postcheck,rollback}.sql` + `App/Ops/tests/registry-days-f2.test.mjs` (PREP; N-e cases at `39b2c73`). The post-check is **one statement for D1R/D1Q** | [DAYS.R] F2 |
| P8 | `App/Ops/tests/ops-secure.test.mjs`: the "[S] a bumped stamp reaches both tags" probe value `rel-20261217` → `rel-20991231` (its old probe equalled the new real stamp, so it no longer proved a bump; test-only) | PREP2 v1 report §3 |

### 1.4 Suites (D-4, and again at S0 on the release HEAD)
```bash
for f in App/Ops/tests/*.mjs; do case "$f" in *ingest-contract.mjs|*boost-heartbeat-resilience.mjs) continue;; esac; node "$f" || echo "FAIL $f"; done
node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs
node --test "App/Corporate Atlas/tests/"*.test.mjs
node --test "App/Corporate Atlas/bonds/tests/"*.test.mjs
node --test tools/factory/test
BOOST_RUNNER="App/Corporate Atlas/scripts/entities-enrich-boost-run.mjs" node App/Ops/tests/boost-heartbeat-resilience.mjs
```
Expected: all green. `ops-a` 41/41 (after P4), `ops-secure`, `patch-rel` (9 × `rel-20261217`), `registry-days-f2` (P7) and
`preflight-*` in the first loop; `hld-cost-migration` (**17 tests**, N = 6, 8, 9 and the fail-closed cases), `holdings-days`,
`holdings-cursor`, `uit-build` 13/13 in the second line; `bnd-02`, `bnd-show`, `bond-ui`, `exp-cap`, `exp-ui`, `fi-009-worker`
(passes in the repo tree, [PF2.R] Q5) in the third; the bonds suite in the fourth; `boost-heartbeat-resilience` runs once, with
`BOOST_RUNNER` (X6). `ingest-contract.mjs` is skipped (live endpoint). `firds-ops-seed` prints
`installed FIRDS agent runs: … (old path)` at S0.3 and `(new path)` after S11 (X7).

### 1.5 Step 0 on the day — S0 (Block 1, ≈ 08:45–09:40Z; 5-minute refresh at ≈ 11:00Z) [L], Founder present
| # | Action | Expected / pass | Stop rule |
|---|---|---|---|
| S0.1 | `ls .git/*.lock`; `git branch --show-current`; `git fetch`; HEAD = `ls-remote origin refs/heads/December-2026` = the release HEAD (D-2) | no lock; `December-2026`; equal | any difference → STOP |
| S0.2 | Day and time: **Sat 12 Dec**; not Sun/Wed/Fri; now ≥ 07:10Z; the plan avoids 11:40–12:10, 17:40–18:10, 23:50–00:10Z and 04:00–05:00Z | true | otherwise STOP |
| S0.3 | Suites §1.4 | green; `firds-ops-seed` `(old path)` | any red → STOP |
| S0.4 | **Rollback targets, re-read now** ([COST §2], [COST.R] §10.2, [SECURE §1.4], [FROZEN.R] note 1, [FIX0.R] §6). For each: `"$W" deployments list -c <toml> --json` (works, [ONLINE] F3) and record the latest **full** version UUID in `$GL/targets.txt`. Re-read again right before each deploy step. | meridian-holdings **`b12dc029-1da4-44be-925d-e459b8fc049b`** · meridian-proxy `9253b611-341b-4c70-8e24-d2b3bc642553` · meridian-entities-api `e35d7c55-013f-4bf5-8bb2-a7d75fe60eca` · meridian-ops `d9c3c386-e6e1-45bd-afd9-26cc3a06d409` (the 5 Nov Secret Change version; no secret change since) · meridian-entities-enrich: record as read · meridian-control `0b832475…` (not touched; recorded only) | meridian-holdings ≠ `b12dc029…` → **STOP** (cursor fix and COST would not ship together, [COST §2]). Any other differs → record the new id as its target and continue |
| S0.5 | Hold method for S4–S10 ([COST §3], [COST.R] N5, [COSTFIX.R] N1): record **"no `/run` caller active"**: holdings cron is Sunday-only until S10; nobody calls `/run`; `"App/Corporate Atlas/scripts/entities-enrich-boost-status.sh"` shows **Paused: YES** and the `ops_job_pause` row (pause_id 4, to 15 Jan) is open; `"App/Corporate Atlas/scripts/firds-seed-status.sh"` shows no run in progress; **S-3: no manual mapper run planned** (§0) | recorded in `$GL/hold.txt` | boost not paused → STOP. If the session must stop between S4 and S10 and cannot resume before **Sun 13 04:00Z**, set the switch (§6.3) — the same day |
| S0.6 | **D1 budget so far today.** Take it **after 07:10Z**, so the 06:50 enrich has reported (analytics lag a few minutes). `curl -s https://meridian-ops.navinmv1981.workers.dev/api/ops/cf/d1-today` (anonymous until S13; account-wide `rowsWritten`, `rowsRead`; 0 D1 reads). **Expected `W0` on Sat 12: small** — the back-fill finished Wed 9 (`remaining_holder_months 0`), so the 06:00 expbf only computes holder-months landed since (≈ 1.6k writes each; Sun 6's holder-months were done by Thu 10; 10 Dec found `empty_input`): **≈ 1–20k**. **Do not open the console's Drift & Budget tab before S2**: on the old meridian-ops each load recounts `openfigi-status` (≈ 171k rows read, [SECURE §4]). | `W0` = rowsWritten, `R0` = rowsRead recorded | **Go/no-go §4.2** |
| S0.7 | **EXPLAINs required by the reviews** (0 rows read each; [PF.R] C1, [PF2.R] §3, [COST §3a].1). Run each as `D1R "EXPLAIN QUERY PLAN <statement>"` with literals `'S000000000'` / `'2026-09'`: **E1** `SELECT COUNT(*) AS n FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ?` · **E2** `DELETE FROM fund_holdings_monthly WHERE rowid IN (SELECT rowid FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ? LIMIT 1000)` · **E3** the R0b statement from `ma-dec-hld-cost-rollback.sql` (the `WITH x AS MATERIALIZED …` block, verbatim). **E4/E5 after S0.8** (they need N and the 1a pairs). **F4 fallback (DML-1210-7 (4)):** if the lane's auto-mode classifier gives no verdict, the **Founder runs the same command in their own Terminal** and pastes the JSON back — **read-only statements only** (`EXPLAIN …`, `SELECT …`); never an apply | E1: `SEARCH fund_holdings_monthly USING COVERING INDEX idx_holdings_series_month (series_id=? AND report_month=?)` · E2: the subquery on `idx_holdings_series_month` (covering) + a rowid/`INTEGER PRIMARY KEY` lookup on the outer DELETE · E3: `SCAN e` (etf_master) + `SEARCH f USING COVERING INDEX idx_holdings_status_series_month (snapshot_status=? AND series_id=?)` + `SEARCH s USING COVERING INDEX idx_snapshot_series (series_id=?)` | **Any `SCAN` of `fund_holdings_monthly`** (E1/E2/E4) → do not deploy holdings: take branch §6.4. E3 differs → the full rollback's R0b cost is unknown: STOP before S4 |
| S0.8 | **Holdings state and the day's COST set** ([CURSOR.R] §7.2, [ONLINE] F1/F2, DML-1211-3): (a) `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key IN ('hold_all_jobs','etf_offset','last_run_status','etf_cursor_series','etf_cursor_stall','etf_tier_state')"` (PK, ≈ 6 rows); (b) COST pre-check **1c** (= R0 of the rollback file, `key >= 'offset_' AND key < 'offset\`'`, ≈ 9 rows) and **1d** (≈ 0.8k reads, measured 791 on 11 Dec), one D1R each, statement text verbatim from `ma-dec-hld-cost-1-precheck.sql`; (c) **1a** (≈ 0.75k reads) saved to `$GL/cost-1a.json` | `hold_all_jobs` = `false`; `etf_offset` = **169** expected ([ONLINE] F2; no holdings run since Sun 6); no `etf_cursor_series`, no `etf_tier_state`; **1d `ok` = 1** and **N = `n_headers`**, with 1a ↔ 1c one to one. On 11 Dec N was **8**: AVEM 2026-05 · BND 2026-06 · BNDX 2026-07 · IGLB 2026-08 · MBB 2026-08 · ONEQ 2026-08 · SPAB 2026-09 · SPDW 2026-09 ([COSTFIX.R] §4). **N = 8 expected** (no old-code run since Sun 6); still read on the day. Record N and all rows in `$GL/state-before.json` | `hold_all_jobs` = `true` → find out why first. **1d `ok` = 0 → the COST migration does not run** (a strand the CR did not analyse, M6): take branch §6.4 before S8.4. N = 0 → S4 steps 2 and 3b are skipped (§2 S4) |
| S0.8a | **EXPLAINs of the rendered COST statements** ([COSTFIX.R] N3; 0 rows read; F4 fallback as S0.7): **E4** `EXPLAIN QUERY PLAN` + the step-2 delete rendered with S0.8's N (S4.2 shows the render); **E5** `EXPLAIN QUERY PLAN` + 3b rendered with S0.8's 1a pairs (S4.3). Skip both if N = 0 | E4: as on 11 Dec — the delete target a PK seek on `sqlite_autoindex_fund_snapshot_monthly_1`; `MATERIALIZE st` with `SCAN s` (header table, [COSTFIX.R] N2 — expected) + `SEARCH f … COVERING INDEX idx_holdings_status_series_month`; `MATERIALIZE go`; key probes on `sqlite_autoindex_holdings_pipeline_state_1`. E5: PK probes on `fund_snapshot_monthly` (no SCAN). Record both | D1 rejects E4/E5 → STOP before S4 (the statement would fail on the day). A `SCAN f` (`fund_holdings_monthly`) in E4 → STOP before S4 |
| S0.9 | **R-EXP1 before values** ([COST §5], [COST.R] Entities cond. 2): for the 5 sampled funds **SPY, QQQ, AGG, BND, MBB**: `curl -s https://meridian-entities-api.navinmv1981.workers.dev/api/exposure/etf/<T> \| jq -r .newest_stored_month` | recorded in `$GL/rexp1-before.txt` | — |
| S0.10 | **Proxy months before** ([COST §5]): for the same 5 funds, `/api/etf-holdings-stored?symbol=<T>` `report_month` and `/api/etf-changes?symbol=<T>` months (meridian-proxy) | recorded | — |
| S0.11 | Ops console baseline (Cases tab only; counts of open `job_missed` / `job_frozen` / `schedule_drift`) | recorded | — |
| S0.12 | **Bond before values** (entities-api, still `e35d7c55`): `curl -s https://meridian-entities-api.navinmv1981.workers.dev/api/fi/coverage \| jq -c '.totals'` (≈ 1.5k reads uncached, or a cache hit) — expect **no `documents` key** (pre-BND-02) | recorded in `$GL/bonds-before.txt` | — |
| S0.13 | Founder present, both terminals open (lane session + Founder's own Terminal), §2 printed | yes | — |

---

## 2. The step list (Sat 12 Dec; run in the §0 order — step numbers are labels, not sequence; clock times indicative)

Format per step: **Who · When · Command · Expected · Record · Check · Stop rule · Rollback.** Before every Worker deploy:
re-run `"$W" deployments list -c <toml> | tail -5`; the latest must equal the target recorded at S0.4 (or at the previous
step that changed it). If not, STOP and record. Rollback commands are those of §6 unless the step says otherwise.

### S1 — Front end: Pages → `December-2026` `/docs` (Block 2, ≈ 11:05Z, ≈ 30 min; switch by ≈ 11:20, else after 12:10) — [SECURE §2] A, CLAUDE.md release path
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
- **Expected:** 11 × OK, 200, 9. Site home loads (hard refresh; `cache-control: max-age=600`). Ops console (still old meridian-ops) loads Cases / DQ; its Health tab shows "health source not deployed yet" — expected until S2 ([SECURE §2] A). Bond pages show no "Proceeds, whole deal" row and `#/fi` no document line until S6 (O1).
- **Record:** time switched, source commit, the 11 hashes → `$GL/pages.txt`.
- **Stop rule:** any DIFF after 15 min, or the site serves `README.md` (Jekyll; check `.nojekyll`) → roll back.
- **Rollback:** [F] Pages → `November-2026` `/docs` (live since 27 Nov at `7cdb345`, stamp `rel-20261127`). Deeper source: `October-2026` `/docs` at `98e830e`.

### S2 — meridian-ops (≈ 12:10Z, after the 11:40–12:10 break, ≈ 25 min) — [SECURE §2] B, [FROZEN.R] release notes 1–4, [PF.R] F1/N4, [JOBS] code
- **Who:** [L]. **When:** only after S1 serves the new files (the console's new `?v=` stamp must not be requested earlier).
- **Before:** `"$W" deployments status -c App/Ops/wrangler-ops.toml` → `d9c3c386…` live; `"$W" versions list -c App/Ops/wrangler-ops.toml` still lists it; no secret change since 5 Nov ([FROZEN.R] N7). Record as **ops code target**.
- **Command:** `"$W" deploy -c App/Ops/wrangler-ops.toml`
- **Expected output:** `env.DB (meridian-etf)` + the 14 `OPS_*`/`CF_*` vars, no routes; bundle size as in the rehearsal dry run (§7 R2).
- **Record:** new version id = **ops-v1** (`$GL/targets.txt`).
- **Checks** ([SECURE §3] B, signed-in console, then anonymous curl; no hand D1):
  1. Health tab renders; DevTools: one `GET /api/ops/admin/jobs?view=health` (same origin, 200, `source: "meridian-ops"`, `rows_read` ≈ 491), no request to meridian-proxy.
  2. Drift & Budget: first load `openfigi-status` `cached: false` (≈ 171k reads, once), reload → `cached: true`, `rows_read` 1–2.
  3. `curl -s -o /dev/null -w '%{http_code}\n' https://meridian-ops.navinmv1981.workers.dev/api/ops/admin/jobs?view=health` → **302**.
  4. `curl -s -X POST https://meridian-ops.navinmv1981.workers.dev/api/ops/ingest/sweep -H 'X-Ops-Check: deadman' -d '{}'` → **401** `unauthorized`.
  5. Console script tags carry `?v=rel-20261217` (page source); hard refresh after 10 min if an old script was cached.
- **Stop rule:** any check fails after one re-run 60 s later (edge rollout lag, seen in FIX0.GO) → roll back.
- **Rollback:** `"$W" rollback d9c3c386-e6e1-45bd-afd9-26cc3a06d409 -c App/Ops/wrangler-ops.toml` (restores code **and** the 5 Nov secret set; no data step). The new console's Health tab then shows "not deployed yet" — also roll back Pages (S1) or accept that. Leaves ≤ 1 `openfigi-status` snapshot row (append-only, harmless).

### S3 — `OPS_INGEST_KEYS` with `firds-local` (≈ 12:35Z, ≈ 30 min) — [JOBS §2], [JOBS.R] G1.1–G1.3
- **Who:** [F] for every key step (the key is never printed, pasted or shown to Claude; the secret holds hashes only); [L] reads deployments.
- **Before [L]:** `"$W" deployments list -c App/Ops/wrangler-ops.toml | tail -5` → latest = **ops-v1**. Record ops-v1 as the **secret target**.
- **Commands [F]:** [JOBS §2] steps 1, 2 and 4 verbatim — key file `~/.meridian-secrets/firds-ops-ingest.env`; canonical map = the 7-entry 002b map + `firds-local` (the `node -e` checks print `old list plus one: [ 'firds-local' ]`); one put: `"$W" secret put OPS_INGEST_KEYS -c App/Ops/wrangler-ops.toml < "$W_JOBS/ops-ingest-keys.canonical-map.jobs.json"` (`W_JOBS=~/MeridianAtlas-work/ma-dec-ops-jobs`; note `$W` here is the wrangler path, the JOBS runbook's `$W` is the work folder).
- **Expected:** the put prints success; a new meridian-ops version (Secret Change). Record **ops-v2**.
- **Check [F]:** [JOBS §2] step 5: `OPS_JOB_ID=local.firds-weekly-seed node App/Ops/tests/ingest-contract.mjs auth` (wrong/missing key → 401) and `… validation` (`firds-local` key, invalid bodies → **400**; nothing written); re-probe each old emitter from its own key file (K-3: still authenticates). Never run `idempotency`.
- **Stop rule:** the canonical map and the key files disagree, or any old emitter fails auth → roll back the put.
- **Rollback:** `"$W" rollback <ops-v1> -c App/Ops/wrangler-ops.toml` (or re-put the 7-entry 002b map); delete the key file. FIRDS then runs unreported (one warning per run).

### S4 — COST migration, holdings held (after S9, ≈ 13:55Z, ≈ 25 min; Founder runs S11/S13 in parallel) — [COST §3] steps 1–3, [COST §3a].3–4, [CR.R] M6, [COST.R] R3, [COSTFIX.R] N1–N4, DML-1211-3
- **Who:** [L]. **Hold:** S0.5 record in force **from step 1 here to S10** ([COSTFIX.R] N1: it makes a same-size swap of the set between steps 1 and 2 practically impossible; the `3c = 1c` gate catches one anyway).
- **1 — pre-check** `App/ETF Refresh/migrations/ma-dec-hld-cost-1-precheck.sql`, statements **1a, 1b, 1c, 1d**, one **D1R** each, text verbatim (≈ 0.75k, 0.75k, ≈ 10, ≈ 0.8k rows read; measured 750 / – / 9 / 791 on 11 Dec). Save the **1a JSON** to `$GL/cost-1a.json`, the **1b JSON** to `$GL/cost-1b-headers.json` (the R3 header backup) and its sha256 to the release record, the **1d JSON** to `$GL/cost-1d.json`, and **N**:
  ```bash
  N=$(jq -r '.[0].results[0] | if .ok == 1 then .n_headers else "STOP" end' "$GL/cost-1d.json"); echo "N=$N"
  ```
  - **Expected:** 1d `ok` = **1**; N = `n_headers` = `n_header_keys` = `n_keys`, `n_headers_without_key` = 0; 1a and 1c one to one (each 1a row's `offset_<ticker>_<report_month>` is a 1c key, and no other key). N equals S0.8's N — if it differs, the set changed since S0: record both and continue only with `ok` = 1, re-rendering E4/E5 (S0.8a) for the new N. On 11 Dec N = 8 (S0.8 list).
  - **Stop:** `ok` = 0 or `N=STOP` → STOP ([CR.R] M6; a month in one list but not the other is a strand the CR did not analyse). Nothing has changed; take branch §6.4.
  - **N = 0** ([COSTFIX.R] N4): there is nothing to delete. **Skip steps 2 and 3b** (3b's empty `VALUES` cannot be rendered); run 3a (n 0) and 3c (= 1c) and record "COST: N = 0, no delete". The hard gate is then 3a n = 0 and 3c = 1c.
- **2 — delete** (one statement, `changes` gated → **D1Q** of the rendered file, i.e. `--command`; M1, X1). Render `{N}` — all three occurrences, nothing else edited:
  ```bash
  sed "s/{N}/$N/g" "App/ETF Refresh/migrations/ma-dec-hld-cost-2-delete.sql" > "$GL/cost-2-delete.N$N.sql"
  grep -c '{N}' "$GL/cost-2-delete.N$N.sql"            # 0
  shasum -a 256 "$GL/cost-2-delete.N$N.sql"             # record
  D1Q "$GL/cost-2-delete.N$N.sql"
  ```
  Fail-closed: it deletes only while the set still has exactly N members, each with its own key, and exactly N `offset_*` keys exist.
  - **Expected:** `meta.changes` = **N**; `meta.rows_written` ≈ **3 × N** (24 at N = 8) — both from the `--json` output. **Record** both.
  - **Stop:** `changes` ≠ N (0 means the guard refused: the set changed since step 1) → STOP; run the pre-check again and report.
- **3 — post-check** `ma-dec-hld-cost-3-postcheck.sql`, one **D1R** per statement — **never D1Q this file** (3b is a template; X2) (≈ 0.75k + N + 10 rows):
  ```bash
  D1R "SELECT COUNT(*) AS n FROM fund_snapshot_monthly s WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f WHERE f.snapshot_status IS NULL AND f.series_id = s.series_id AND f.report_month = s.report_month)"   # 3a
  PAIRS=$(jq -r --arg q "'" '.[0].results | map("(\($q)\(.series_id)\($q), \($q)\(.report_month)\($q))") | join(", ")' "$GL/cost-1a.json")
  D1R "SELECT COUNT(*) AS n FROM fund_snapshot_monthly WHERE (series_id, report_month) IN (VALUES $PAIRS)"            # 3b (N pairs, 1a order)
  D1R "SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset\`' ORDER BY key"        # 3c
  ```
  - **HARD GATE** ([COST.R] R3, [COST §3a].4, [COSTFIX.R] N1): **3a n = 0 and 3b n = 0, and 3c = 1c** (same N keys and values). Otherwise STOP: no reader and never the writer deploys after a failed gate.
- **Rollback:** optional R3 — restore the N headers from `$GL/cost-1b-headers.json` (rollback file R3, one `INSERT OR IGNORE … VALUES {ROWS_FROM_1B}` rendered per the file's TEMPLATE note; ≈ 3 × N writes, expect `changes` = N). Not needed for correctness: with the old writer and old readers those months stay unserved and are re-fetched from row 0 on a later pass.

### S5 — meridian-proxy (≈ 14:20Z, ≈ 40 min) — [COST §3] 4a, [EXP.R] ETF cond. 2, [EXP3.R] §10, [SECURE §3] C
- **Who:** [L]. **Before:** deployments list → `9253b611…` (or the S0.4 record).
- **Command:** `"$W" deploy -c "App/ETF Refresh/wrangler.toml"`. **Expected:** `env.DB`; vars/routes as the dry run. **Record** proxy-v1.
- **Checks (all before S10 — there is no proxy-only rollback once the writer is live, [EXP.R] N6):** base `P=https://meridian-proxy.navinmv1981.workers.dev`; use `curl -s -D - -o /dev/null` for headers (a GET, not `-I`).
  1. [COST 4a] `$P/api/etf-holdings-stored?symbol=SPY` → `report_month` = SPY's newest header month. `$P/api/etf-changes?symbol=QQQ` → `current_month` / `previous_month` are header months. `$P/api/etf-holdings-stored?symbol=MBB&month=2026-08` → **404** (MBB 2026-08 is in the 11 Dec set; if it left the set by Sat 12, use any month from S4's 1a).
  2. [EXP3.R] §10.1 cold miss `$P/api/etf-exposure?stock=NVIDIA&meta=fc` → 200, `x-exposure-cache: miss`, `x-exposure-budget: <n>/2500000`. Record n (real `rows_read`, ≈ 0.25M expected).
  3. §10.2 broad term `stock=A&meta=fc`, cold → record Δn. **If Δn > 750,000** (N4): the meter's ceiling is no longer a hard bound for the rest of the day — **skip check 7** (the L'OREAL miss), and recompute the R-gate (§4.2) with ceiling = 2.5M + Δn + 0.2M before S14. Raising `EXPOSURE_CLAIM_RESERVE` ([EXP3.R] N2) is a code change: record it and open it as a follow-up; do not change code in the go-live.
  4. [EXP.R] ETF cond. 2: `$P/api/etf-exposure?country=US&meta=fc` → 200, expected shape (≈ 0.24–0.39M).
  5. §10.3 repeat of check 2 → `x-exposure-cache: hit`, **no** `x-exposure-budget` header, same body bytes. (Double `miss` = edge cache absent: report it, do not roll back for it.)
  6. §10.4 meter row: `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key = 'exposure_meter_2026-12-12'"` → `f = {}` and `c` ≈ the sum of the n values.
  7. §10.5 F2: `$P/api/etf-exposure?stock=L%E2%80%99OREAL&meta=fc` → 200, `"query":"L'OREAL"` (one more miss, ≈ 0.25M). **Skipped if check 3's Δn > 750k (N4).**
  8. [SECURE §3] C: `curl -si $P/api/ops-health | head -5` → **410**, no `access-control-allow-origin`, body `gone: moved behind Access (MA-DEC-OPS.SECURE)`. Home page and ETF tab load; BND / AGG / MBB / VXUS show the plain over-cap reason (EXP.CAP).
  9. §10.6: never force a 503 — no burst, no meter edit.
- **Freeze:** if the checks would run into a freeze window (17:40Z on the §0 schedule), pause at its start and resume at its end (no request in the window).
- **Cost note:** checks 2–7 use ≈ 1.5M of Saturday's 2.5M exposure budget (≈ 1.0M stays for the public today). Each miss is metered, so this cannot breach the account limit beyond the meter's ceiling (§4).
- **Stop rule:** any of 1–5, 7 (if run), 8 fails → roll back the proxy **now** (the writer is not live).
- **Rollback:** `"$W" rollback 9253b611-341b-4c70-8e24-d2b3bc642553 -c "App/ETF Refresh/wrangler.toml"`. **This target is pre-daae367** (correlated-MAX exposure route, **≈ 1.9–4M rows per uncached exposure search** (N1), and it **reopens anonymous `/api/ops-health`**) — [EXP.R] N7 wording, [SECURE.R] C4. Founder avoids ETF-tab exposure searches while it is live.

### S6 — meridian-entities-api: R-EXP1 + bonds BND-02 and `proceeds_total` (≈ 15:00Z, ≈ 20 min) — [COST §3] 4b, [BND.S] §5.3, DML-1210-7 (5)
- **Who:** [L]. **Before:** deployments list → `e35d7c55…` (record as **api target**).
- **Command:** `"$W" deploy -c "App/Corporate Atlas/wrangler-entities-api.toml"`. Record **api-v1**. It bundles `WITHHELD_FIELDS` from `bonds/bonds-offering.mjs` (b21aaa0: `proceeds_total` no longer withheld) and BND-02's coverage counts. `EXP_CACHE_GEN` = `g4` → exposure edge cache starts cold.
- **Checks** (`E=https://meridian-entities-api.navinmv1981.workers.dev`):
  1. `curl -s $E/api/exposure/etf/SPY` → 200; `newest_stored_month` same as or later than S0.9. Spot-check the other 4 sampled funds the same way.
  2. **BND-02:** `curl -s -D "$GL/fi-cov.h" "$E/api/fi/coverage?golive=1" | jq -c '.totals'` → 200, `x-fi-cache: miss` (the extra query parameter makes a new cache key; a plain `/api/fi/coverage` may serve the pre-deploy body from the Worker cache for ≤ 1 h, `FI_CACHE_TTL` 3600), `totals.documents` present with `filings`, `shown`, `drafts_replaced`, `drafts_open`, `could_not_read`, `not_covered`, `unknown_reason`; `totals.issuers` / `linked` / `finals` as at S0.12. ≈ 1.5k rows read. Record.
- **Stop rule:** 404/500, any `newest_stored_month` earlier than S0.9, or no `totals.documents` on a `miss` → roll back.
- **Rollback:** `"$W" rollback e35d7c55-013f-4bf5-8bb2-a7d75fe60eca -c "App/Corporate Atlas/wrangler-entities-api.toml"` (allowed while the old writer is live). It also restores the withholding: `proceeds_total` is not served again (S6b rows, if applied, become inert; §6.2 #7b). Repo-side revert is a separate, later change ([BND.S.R] N-2; §6.2 #7b).

### S6b — Bond `proceeds_total` apply (≈ 15:20Z, ≈ 15 min) — [BND.B] §4, [BND.S] §5.4, DML-1210-7 (5)
- **Who:** [L]. After S6 (O8). Not 06:00–07:10Z, not in a freeze window.
- **1 — files** (pinned by BND.BUILD; any mismatch → STOP): `shasum -a 256 "App/Corporate Atlas/bonds/apply/ptotal-"{apply.sql,rollback.sql,rows.tsv}` → `1a33b65f1350f36b…`, `75d9165bb944b698…`, `58525df454a9525e…` (full values in `ptotal-summary.json`).
- **2 — precondition** (read-only; the apply's own guard is `EXISTS (a tranche-0 fact of the filing at bonds-offering-1.2.0)`):
  ```bash
  ACC=$(tail -n +2 "App/Corporate Atlas/bonds/apply/ptotal-rows.tsv" | cut -f1 | sed "s/.*/'&'/" | paste -sd, -)
  D1R "SELECT COUNT(DISTINCT accession_number) AS n FROM bond_offering_fact WHERE tranche_seq = 0 AND parser_version = 'bonds-offering-1.2.0' AND accession_number IN ($ACC)"   # EXPECT 171
  D1R "SELECT COUNT(*) AS n FROM bond_offering_fact WHERE field = 'proceeds_total' AND parser_version = 'bonds-offering-1.2.1'"                                                       # EXPECT 0
  ```
  ≈ 171–520 rows read (estimate; BND.BUILD did not measure on D1). **Stop:** first ≠ 171 → do not apply (a statement would fall short of its vector); record and take the bond decision at S6c (MF-1). Second = 171 → already applied: skip step 3, record.
- **3 — apply** (5 statements, per-statement vector gated → **D1Q**, the November batch method; M1): `D1Q "App/Corporate Atlas/bonds/apply/ptotal-apply.sql" > "$GL/ptotal-apply.json"`; then `jq -c '[.[].meta.changes]' "$GL/ptotal-apply.json"` → **`[40,40,40,40,11]`** (171 row-writes; WITHOUT ROWID, PK only).
  - **Stop:** any statement short of its vector → STOP; run the rollback (below) and record. A re-run changes `[0,0,0,0,0]`.
- **4 — post-check:** `D1R "SELECT COUNT(*) AS n, SUM(value_text LIKE '%before expenses%') AS before_exp FROM bond_offering_fact WHERE field = 'proceeds_total' AND parser_version = 'bonds-offering-1.2.1'"` → n **171**, `before_exp` **89** (81 "before expenses" + 8 "approximately, before expenses"; 82 "approximately, after expenses").
- **Rollback:** `D1Q "App/Corporate Atlas/bonds/apply/ptotal-rollback.sql"` → `[.[].meta.changes]` = `[40,40,40,40,11]` (deletes exactly the 1.2.1 `proceeds_total` rows); the step-4 post-check then gives n 0.

### S6c — Bond visual check and the bond decision (≈ 15:35Z, ≈ 10 min) — MF-1 — [BND.S.R] N-4, DML-1210-7 (5)
- **Who:** [L] in the browser pane, or [F]; hard refresh (Pages `max-age=600`).
- **Checks:**
  1. `https://navinmv81.github.io/meridian-atlas/#/fi` → the directory header reads "`<n>` SEC filings · `<n>` bonds shown · …" (BND-02, BND.SHOW N1 wording) and issuer rows show their document line.
  2. One bond page of a filing in `ptotal-rows.tsv` — e.g. Southern Co `0000092122-24-000083` (USD 744,015,000, "before expenses"), reached from `#/fi/cik/92122` → a bond from that filing — shows **"Proceeds, whole deal"** directly after "Proceeds to the issuer before expenses", with "(before expenses)" and a source link. Optional second page: one of the 8 F4 rows (e.g. Pfizer `0001193125-25-120844`, "about; after the bank fee, before other expenses").
  3. `use_of_proceeds` still reads "Not read yet" (still withheld).
- **Record:** screenshot(s) → `$GL/bonds-visual/`; the bond page URL.
- **Stop rule:** row absent → check the F2 response (`/api/fi/bonds/<accession>/<tranche_seq>` of the same page, DevTools) for `proceeds_total`: served but not shown → front-end cache (hard refresh after 10 min); not served → S6 or S6b did not take. If the `#/fi` document line is missing, check that response for `x-fi-cache: hit` before treating it as a fail (a plain `/api/fi/coverage` can serve the pre-deploy body for ≤ 1 h). **The bond decision is taken here, at S6c — Founder call, before S7 and S10** (bonds are a release prerequisite, DML-1206-12; [CR.R] M4):
  - **Before S10** (always the case at S6c): either (i) roll back **S6b only** (`ptotal-rollback.sql` via D1Q, vector `[40,40,40,40,11]`) and keep the rest, or (ii) roll back **S6 + S6b** (entities-api to `e35d7c55…`, allowed while the old writer is live), or the §6.2 full rollback.
  - **After S10** (a bond fault found later): only (i) S6b alone — safe: api-v1 serves `proceeds_total` only where a 1.2.1 row exists, the row hides itself when absent, and BND-02's counts are additive — or the §6.2 full rollback. **Never roll back entities-api alone once the new writer is live** ([CR.R] M4).

### S7 — UIT link migration (≈ 15:45Z, ≈ 20 min) — [UIT.R] G1, G3, G4
- **Who:** [L]. Not 06:00–07:10Z, not in a freeze window. Holdings hold unchanged.
- **1 — pre-check** `D1Q "App/Corporate Atlas/migrations/ma-dec-hld-uit-link-1-precheck.sql"` (P1–P5, read-only, ≈ 30 rows; one result set per statement). Expect every EXPECT line (P1 n 4 / nulls 4; P2 DIA/MDY/QQQ/SPY with `series_id` NULL — **record P2**; P3 n 4; P4 n 0; P5 index list = the `etf_symbol` PK autoindex only — as seen in REHEARSAL2's read, X9).
- **2 — G3 (Entities PL condition):** `D1R "SELECT entity_id, COUNT(*) n, GROUP_CONCAT(etf_symbol) s FROM fund_entity_link WHERE entity_id IN (SELECT entity_id FROM fund_entity_link WHERE etf_symbol IN ('SPY','QQQ','DIA','MDY')) GROUP BY entity_id"` → exactly **4 rows, each n 1**.
- **3 — apply** (one statement, `changes` gated → M1) `D1Q "…/ma-dec-hld-uit-link-2-apply.sql"` → `meta.changes` = **4**.
- **4 — post-check** `D1Q "…/ma-dec-hld-uit-link-3-postcheck.sql"` (Q1–Q4; Q2 equals P2 row for row except `series_id`).
- **Stop rule:** any EXPECT fails, or G3 ≠ 4 × n 1 → **do not apply** (it would merge holders); record and continue with S10 (the link is independent of the holdings chain).
- **Rollback:** `D1Q "…/ma-dec-hld-uit-link-rollback.sql"` (one statement) → `meta.changes` 4. It does not remove exposure rows written by a later back-fill ([UIT.R] N5, accepted).

### S8 — Registry: JOBS #1–#5, #7 and DAYS F2 (after S3, ≈ 13:05Z, ≈ 30 min; must not straddle 17:40Z) — [JOBS §3], [JOBS.R] G1.4, G2, [DAYS.R] F2
- **Who:** [L] runs; [F] confirms the #7 list (already confirmed in the release packet, D-10: a nod on the day).
- **1 — pre-check** `D1Q App/Ops/migrations/registry-2026-12-jobs-precheck.sql` (read-only, ≈ 50 rows): `needs_change = 1`, `applied_events = 0` on all 18 rows; FIRDS `observed_since` it would set = **2026-12-13T10:30:00Z** (correct for any apply on Sat 12 before Sun 13 10:59Z; verified `date('2026-12-12 HH:MM','-11 hours','+1 day','weekday 0')` = 2026-12-13 at 08:45, 13:05 and 23:59) ([JOBS.R] Q1).
- **2 — [F] confirms the #7 list** (13 completed one-offs in the file header). To keep one, delete its block in `registry-2026-12-jobs-apply-manual.sql` first (and say so in the record).
- **3 — apply** `D1F App/Ops/migrations/registry-2026-12-jobs-apply.sql`, then `D1F App/Ops/migrations/registry-2026-12-jobs-apply-manual.sql` (multi-statement; the gate is step 5, not the file totals).
- **4 — DAYS F2:** `D1F App/Ops/migrations/registry-2026-12-holdings-days-apply.sql` (P7a) → `cf.meridian-holdings` `intended_schedule.exprs` = `["0 4 * * sun,wed,fri"]`, one audit event. **Skip if S0.8 1d `ok` = 0 or S0.7 showed a SCAN** (§6.4: the writer will not deploy today).
- **5 — post-check** `D1Q App/Ops/migrations/registry-2026-12-jobs-postcheck.sql` → `done = 1`, `events = 1` on every applied row; `D1Q App/Ops/migrations/registry-2026-12-holdings-days-postcheck.sql` → `exprs` `["0 4 * * sun,wed,fri"]`, `done` 1, `events` 1, `rollback_events` 0.
- **Stop rule:** any row not `done` → run the rollback for the whole step and STOP the JOBS chain (S11, S12). If DAYS F2 fails, do not deploy holdings (S10) until it is fixed.
- **Rollback:** `D1F App/Ops/migrations/registry-2026-12-jobs-rollback.sql` (restores each field from its event's pre-image, only on rows still holding this packet's values; rolling back #5 means FIRDS events get 403 → also roll back S11's FIRDS switch), then its post-check with D1Q. DAYS F2: `D1F App/Ops/migrations/registry-2026-12-holdings-days-rollback.sql` (whole-value guard, rollback event first), then the DAYS F2 post-check → `exprs` `["0 4 * * sun"]`, `rollback_events` 1. **If holdings is not deployed today, DAYS F2 must be rolled back the same day** (else Wed 16 04:00 is expected and becomes a false `job_missed`; Sunday is expected under both values).
- **Sweep check** ([JOBS §4], passive): at the next health-check sweep (12:00 or 18:00 London) — bootstrap has no slots and no new `job_missed`; FIRDS slots before `observed_since` are `unobserved`; expbf 15–21 Nov `unobserved`.

*Freeze 11:40–12:10Z: no action (the break between S1 and S2, §0). The 12:00 London health-check sweep runs.*

### S9 — meridian-entities-enrich (after S8, ≈ 13:35Z, ≈ 20 min) — [SECURE §2] D, [PF.R] C2, [DAYS.R] §4 step 3, [PF] F3/N1
- **Who:** [L]. **Window:** never 05:50–07:10Z. **Before:** deployments list → record as **enrich target** (re-read now, after S3, [SECURE.R] C4).
- **Command:** `"$W" deploy -c "App/Corporate Atlas/wrangler-entities-enrich.toml"`
- **Expected output:** bindings include **`env.OPS (meridian-ops)`** (service binding), `env.DB`, and the vars `OPS_INGEST_URL`, `OPS_EMITTER`, `OPS_D1_TODAY_URL` (X3); crons `0 6 * * *`, `50 6 * * *` (unchanged; account still 4 of 5). Record **enrich-v1**.
- **Checks:** now — none live (it runs at 06:00/06:50). Next 06:00Z (**Sun 13**, observe only, read Mon 14, §5): `[entities-enrich] dead-man check: HTTP 200` (or 201 raised); expbf skipped (`out_of_window`, Sunday in both skip sets); Phase 1 and heartbeats unchanged. First expbf on new code: **Tue 15 06:00**.
- **Stop rule:** `env.OPS` missing from the output → roll back now, and **S10 does not deploy today** (N2: without the new enrich, Wed 16 06:00 would run the old skip set after the 04:00 55k cron and reopen the ≈ 114k Wed/Fri path); roll back DAYS F2 the same day (S8).
- **Rollback:** `"$W" rollback <enrich target> -c "App/Corporate Atlas/wrangler-entities-enrich.toml"` outside 05:50–07:10Z. **Never while holdings runs Wed/Fri** ([DAYS.R] Q6: it reopens the ≈ 114k Wed/Fri write path) — roll back the holdings trigger first (§6.2). After S13, an older enrich without the binding cannot read `d1-today` through Access and skips expbf (fails closed): remove the Access paths first if expbf must run.

### S10 — meridian-holdings: code + cron (after S7, ≈ 16:05Z, ≈ 30 min; must not straddle 17:40Z) — [COST §3] 5, [DAYS.R] §4 steps 4–5, [UIT.R] G2, [CURSOR.R] §7.3
- **Who:** [L]. **Gates that must already be green:** S0.7 E1/E2 and S0.8a E4 (no SCAN of `fund_holdings_monthly`), the S4 hard gate (or the recorded N = 0 path), S5 and S6 checks, S8 DAYS F2 done (post-check `done` 1), **S9 enrich-v1 live with `env.OPS` shown in its deploy output and not rolled back** (N2).
- **Before:**
  1. Deployments list → **`b12dc029…`** still latest (else STOP).
  2. **G2 (ETF PL condition):** `D1R "SELECT ticker, cik, series_id FROM etf_master WHERE ticker IN ('SPY','DIA','MDY') ORDER BY ticker"` → DIA `0001041130|C0001041130`, MDY `0000936958|C0000936958`, SPY `0000884394|C0000884394`. Mismatch → deploy only if the Main Lane accepts those 3 funds erroring each pass (fail closed, no data harm); record the decision.
  3. Pipeline file sha256 = `PREFLIGHT2_PIPELINE_SHA` (`a66883a4…ca24`, `uit-build.test.mjs`); `git diff 9006cbe HEAD -- "App/ETF Refresh/src/holdings-pipeline.js"` empty (true at `af9b951`).
- **Command:** `"$W" deploy -c "App/ETF Refresh/wrangler-holdings.toml"`
- **Expected output:** `env.DB (meridian-etf)`, `OPS_INGEST_URL`, `OPS_EMITTER ("holdings-cf")`; schedule **`0 4 * * sun,wed,fri`**; observability enabled (P5). Record **holdings-v1**.
- **Checks:**
  1. **F5:** the deploy output and the Ops console Schedules view show `0 4 * * sun,wed,fri`; the account still has **4 of 5** cron triggers.
  2. Anonymous: `GET /` → 200 `Holdings Pipeline Worker`; `GET /status` → 200 with body `Holdings Pipeline Worker` and **no aggregates** (GO2 removed the `/status` route; unknown paths fall through to the banner — N3); `GET /run` → 401. Do not call `/run` here (S14 is its own gated step).
  3. The hold ends here (clear `hold_all_jobs` only if §6.3 set it). Record the time.
- **Stop rule:** the deploy is rejected (bad cron) → the old trigger and code are still live: STOP the holdings chain, roll back DAYS F2 (S8), keep the readers (M2 correct with the old writer). Any check fails → full holdings rollback §6.2.
- **Rollback:** §6.2 (trigger first, then code, then the COST data step before any old-code run). **Readers-only rollback is now forbidden** ([CR.R] M4).
- **Soft point of no return:** from here a rollback needs the COST data step (§6.1).

### S11 — FIRDS agent and boost agent switch ([F], after S9, in parallel with S4, ≈ 13:55Z, ≈ 20 min) — [JOBS §5, §6], [JOBS.R] G1.5–G1.6, G2, G6
- **Who:** [F] (own Terminal). Never while a FIRDS run is in progress; never on a Sunday before 11:00 London. **Same session as S8 #5 and before Sun 13 10:30Z** ([JOBS.R] G2).
- **FIRDS:** `"App/Corporate Atlas/scripts/firds-seed-status.sh"` (idle) → `"App/Corporate Atlas/scripts/firds-seed-install.sh"` → `plutil -p ~/Library/LaunchAgents/com.meridianatlas.firds-weekly-seed.plist | grep -E 'firds-local-seed|OPS_TRIGGER'`.
  Expected: `Ops reporting: key file present`; ProgramArguments end `scripts/firds-local-seed.mjs`; `OPS_TRIGGER => launchd`; schedule unchanged (Sunday 11:00 local).
- **Boost (stays paused):** `ls -la "App/Corporate Atlas/.entities-enrich-boost-paused"` (exists) → `"App/Corporate Atlas/scripts/entities-enrich-boost-install.sh"` → `plutil -p ~/Library/LaunchAgents/com.meridianatlas.entities-enrich-boost.plist | grep -E 'boost-run|Hour'` → runner `scripts/entities-enrich-boost-run.mjs`, hours 11 and 17 at :50; the flag still exists after. (The installer refuses unless the Mac's zone is `Europe/London`.)
- **Check:** the P6 test passes against the new plist and prints `installed FIRDS agent runs: scripts/firds-local-seed.mjs (new path)`: `node --test "App/Corporate Atlas/tests/firds-ops-seed.test.mjs"` (the whole file; C1 is in the tree since `39b2c73`).
- **Stop rule:** wrong path or missing key line → roll back that agent. A Saturday S11 rollback means the observed Sun 13 11:00 FIRDS slot raises `job_missed` sev2 after Sun 13 23:00Z unless S8 #5 is rolled back with it ([JOBS §3]).
- **Rollback:** `SEED_SCRIPT_REL=firds-local-seed.mjs "App/Corporate Atlas/scripts/firds-seed-install.sh"`; `RUN_SCRIPT_REL=entities-enrich-boost-run.mjs "App/Corporate Atlas/scripts/entities-enrich-boost-install.sh"`.

### S12 — Case clean-up (**Mon 14, after the Monday check's case read**, ≈ 30 min; or after the freeze — not a Saturday step) — [JOBS §7], [JOBS.R] G1.7, G3, O9, DML-1211-7
- **Who:** [L] runs; [F] confirms counts. Bookkeeping only (no release evidence value); needs same-day counts. Run it after the Main Lane has read Sun 13's cases, so genuine new cases from the first new-code runs are not swept up with the false ones. Mon 14: after 05:00Z (the entities-seed 04:00 run) and outside 05:50–07:10Z and the freeze windows; if the Main Lane declares the freeze first, after the freeze (Main Lane dates it) — record that.
- **1 — pre-check** `D1Q App/Ops/migrations/cases-2026-12-cleanup-precheck.sql` (read-only, ≈ 2–3k rows). First result: per group `n` and refs; second: real boost misses (stay open). Expect G1 ≥ 73 and G2 ≥ 24 (more since 1 Dec: boost slots 1–2 Dec; bootstrap 6 a day until S8 #1), G3 7, I1–I4 as listed.
- **2 — [F] confirms** the counts and which of I1–I4 to apply (I1 → fixed, I2 → superseded, I3/I4 → transient). I1/I2 only because S8 #1 is applied.
- **3 — render and apply:** `node App/Ops/tools/case-cleanup.mjs --apply --G1 <n> --G2 <n> --G3 <n> --I3 <n> --I4 <n> --with I1,I2,I3,I4 --out App/Ops/migrations/cases-2026-12-cleanup-apply.sql` then `D1F App/Ops/migrations/cases-2026-12-cleanup-apply.sql`. **Pass `--I3`/`--I4` from the pre-check** (N5): without them the tool defaults to the 1 Dec counts (`case-cleanup.mjs:183–185`) and a changed group writes nothing, silently. A group whose live count changed writes nothing: re-run the pre-check and re-render. (The rendered file is a release artefact: commit it in S18.)
- **4 — post-check** `D1Q App/Ops/migrations/cases-2026-12-cleanup-postcheck.sql` → G1–G3 `dismissed/false_positive = n`; I1–I4 `resolved/<code>`.
- **Rollback:** `D1F App/Ops/migrations/cases-2026-12-cleanup-rollback.sql`, then the post-check with D1Q (reopens exactly these cases with a `reopened` event; they then need closing by hand).

### S13 — Access paths ([F], after S11, in parallel with S4/S5, ≈ 14:15Z, ≈ 15 min; the anonymous curls after S5) — [SECURE §4], [SECURE.R] C5, [DAYS.R] F3
- **Who:** [F] dashboard. **Only after S2** (and after S9, so expbf reads `d1-today` through the `OPS` binding, not the URL).
- **Action:** Zero Trust → Access → Applications → the existing **meridian-ops** app → add the 4 paths on `meridian-ops.navinmv1981.workers.dev`: `api/ops/budget-risk`, `api/ops/openfigi-status`, `api/ops/cf/d1-today`, `api/ops/cf/invocations`. Do **not** add `api/ops/ingest`, `api/ops` or the bare host.
- **Checks [L]** (anonymous curl, no cookie): the 4 GETs → **302**; `POST /api/ops/ingest/sweep` and `/api/ops/ingest/run-event` with no key → **401 JSON** (proves ingest stays outside Access); `GET /api/ops/admin/console` → 302. Signed-in console: Drift & Budget loads all four panels.
- **Note:** from here S0.6's anonymous `d1-today` curl returns 302: read budget figures from the signed-in console (the openfigi snapshot is cached ≤ 720 min, ≈ 1 read).
- **Rollback:** remove the 4 paths (instant).

### S14 — Manual holdings `/run` — the first new-code run (**Sat 12, after S15-lite, ≈ 16:50Z**, ≈ 30 min; gated; start by ≈ 17:05 so it ends before 17:40, else after 18:10) — DML-1204-5, DML-1211-7, [DAYS.R] §4 step 6, G-CPU, [UIT.R] G7, O9
- **Why on Sat 12:** it is the only new-code run the Founder watches live before the unattended **Sun 13 04:00Z cron (80k)**, and it writes `etf_cursor_series` so Sun 13 starts without `cursor_fallback`; the back-fill has finished, so `W0` is small and the W-gate likely passes (§4.2). If gated out, it is **not run**: the Sun 13 04:00Z cron (80k) is then the first new-code run (M2), read Mon 14 — record which.
- **Gate first (§4.2 W-gate and R-gate at this moment).** Saturday limit is **15,000** (R2); expected writes ≤ 17.5k.
- **Who:** [L] starts the tail; [F] sends the request.
- **[L]:** `"$W" tail meridian-holdings --format pretty | tee "$GL/holdings-run-tail.txt"` (leave running).
- **[F]:** load the run secret from `App/ETF Refresh/.env.holdings-run` in your own Terminal (`set -a; . "App/ETF Refresh/.env.holdings-run"; set +a`), then
  `curl -s -X POST -H "X-Holdings-Run-Secret: $<RUN_SECRET_VAR>" https://meridian-holdings.navinmv1981.workers.dev/run` → `{"ok":true,"message":"Pipeline triggered"}`; `unset` the variable.
- **Expected:** the run ends within ≈ 1–2 min ([DAYS.R] Q3); tail shows outcome **`ok`**, no `exceededCpu` (G-CPU), no `EDGAR submissions fetch failed: 403` (G7); `Holdings cursor: series unset` (first new-code run).
- **Stop rule:** `exceededCpu`, an exception outcome, or no `Batch done` line in the tail within 15 min → hold (§6.3) and take the holdings rollback decision at S17. (A manual `/run` writes **no** `ops_job_run` row — M2 — so "end event" here means the tail.)

### S15 — Run checks: **S15-lite on Sat 12** (after S10, ≈ 16:35Z, ≈ 15 min), the **S14 tail read** (if S14 ran) and the **full table for the first cron, Sun 13 04:00Z, read Mon 14** (no D1 on Sunday; M2) — [DAYS.R] §4 step 6, [CURSOR.R] §7.5, [FROZEN.R] note 5, [COST §5], [UIT.R] G6, [PF.R] N4

**M2 — where the run evidence is.** The manual `/run` branch (`holdings-pipeline.js:95–113`) calls `runHoldingsPipeline(env)` with
no `heartbeat()` wrapper; only `scheduled()` (`:85–91`) emits the end event. So **after a manual `/run` an empty `ops_job_run`
result is expected, not a failure**. No code changes for this (the pipeline sha stays pinned).

**S15-lite (Sat 12, before S14, [L]):** `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key IN ('writes_today_2026-12-12','etf_offset','etf_cursor_series','etf_cursor_stall','etf_tier_state','last_run_status','hold_all_jobs')"` (≈ 7 rows) and the 1c / R0 read `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset\`'"` (≈ 9 rows).
Pass: `hold_all_jobs` = `false` (or cleared per §6.3); `etf_offset` and the N `offset_*` keys as at S4 3c (S4 deletes headers, not the resume keys; no holdings run has happened); no `etf_cursor_series` yet; the S10 deploy output and the Ops Schedules view show `0 4 * * sun,wed,fri`.
**S14 tail read (Sat 12, if S14 ran):** `$GL/holdings-run-tail.txt` — `tier N due …, cursor from O of T, P planned, limit L` (`:277`), `Holdings cursor: series unset` (`:169`), `Batch done … Held: … No filings: …` (`:342`) — and the state keys above again (`writes_today_2026-12-12` ≤ 17,500; `etf_cursor_series` now written and names the fund at the new `etf_offset`); the tail stands in for the heartbeat rows below.

**Full table — first cron Sun 13 04:00Z (Main Lane, Mon 14 morning; read-only):**
`D1R "SELECT event_type, rows_written, items_attempted, items_progressed, detail FROM ops_job_run WHERE job_id = 'cf.meridian-holdings' AND started_at >= '2026-12-13T03:55Z'"` and
`D1R "SELECT key, value FROM holdings_pipeline_state WHERE key IN ('writes_today_2026-12-13','etf_offset','etf_cursor_series','etf_cursor_stall','etf_tier_state','last_run_status','hold_all_jobs')"` (≈ 20 rows). [CURSOR.R] §7.5 "an end event exists" and the [FROZEN.R] note-5 live check are satisfied here.

| Check | Pass |
|---|---|
| Heartbeat `write_limit` = 80000 (Sun); counter `writes_today_2026-12-13` ≤ 82,500 | yes |
| `detail.tier` lists ≤ 10 tickers | yes |
| Cursor: **if S14 ran**, the run starts exactly at `etf_cursor_series` (no `cursor_fallback`); **if not**, `detail.cursor_fallback = 'unset'` (first new-code run; starts at the old `etf_offset`) and `etf_cursor_series` is written and names the fund at the new `etf_offset` | yes; record (if `etf_master` order changed since the old save, the first run inherits the old position once — note it) |
| `detail.held` set ⇔ the next run starts on that fund | record `held` |
| No header for the held fund: `SELECT 1 FROM fund_snapshot_monthly WHERE series_id = ? AND report_month = ?` (PK) for its `offset_*` key month | no row |
| c: for each fresh full month in `per_etf`, `w` / rows inserted | ≈ 9.0 (record each ratio) |
| Any of the N legacy months resumed: that month all `'complete'` and has a header | yes |
| P1 / P3 / P6 months = newest header month with complete rows, for the 5 sampled funds (proxy, as S0.10) | equal |
| R-EXP1 `newest_stored_month` for the 5 funds (entities-api) | same or later than S0.9; never earlier |
| Ops: no `job_frozen` for a held-with-progress, tier-progress or stale-delete-progress run. A `job_frozen` with a logged `Not deleting the next … stale rows` and `stale_rows_deleted` = 0 is **expected** ([PF.R] N4); a held run with `w = 0` raising a case is **correct** ([FROZEN.R] note 5) | as stated |
| `detail.no_filings` no longer lists SPY / DIA / MDY when the cursor or tier reaches them; surrogates absent from `errors` ([UIT.R] G6/G7). Usually **not reached** yet: record the expected run from `etf_cursor_series` | recorded |
| Account writes now (signed-in Drift & Budget) | within §4 projection |

- **Stop rule:** S15-lite or the S14 tail read fails → §6 decision at S17. A full-table fail on the Mon 14 read other than "not reached" → Main Lane §6 decision the same day (the freeze starts after the Monday check), outside 04:00–05:00Z and 05:50–07:10Z (full holdings rollback is the default for wrong months served or R-EXP1 regressing).

### S16 — Manual FIRDS run — **skipped** (DML-1210-7 (2)) — DML-1205-6, [JOBS.R] F1/G5
- **Sat 12:** not run. The PLAN §4.4 default holds (worst-case read model, §4.4).
- **First new-code FIRDS run: Sun 13 Dec 11:00Z (scheduled)** — before the freeze; it is **observed** (§5.1 Sun 13 11:00). A failure gives a `job_failed` sev3 / `job_missed` sev2 case: Main Lane decision on **Mon 14**.

### S17 — End-of-day decision (≈ 17:20Z, after S15 / the S14 tail read; before the 17:40 pause, or after 18:10) [F+L]
Keep or roll back, using S1–S11, S13, S15-lite, S6c and (if run) S14 results. Keep = all hard checks passed. Roll back = §6 (full or partial), always **before 23:50Z** and never in 17:40–18:10Z. If keeping, write the watch-list owners (§5) into the release record. The bond decision was taken at S6c (MF-1); a bond fault found after S10 allows only S6b alone or the §6.2 full rollback — never entities-api alone ([CR.R] M4).

*Freeze 17:40–18:10Z: no action.*

### S18 — Records (≈ 18:10Z, after the 17:40–18:10 pause, ≈ 45 min; working target before 18:00 London, DML-1206-11 — on the DML-1211-8 schedule ≈ 18:30–19:00Z; no D1 or deploy) [L], per the release packet's Control and write ownership
1. **Release Ledger December** rows (one per production change, with old → new version, UTC time and rollback): Pages; meridian-ops code (ops-v1) and secret (ops-v2); COST migration (**N** headers; 1b backup sha; rendered delete sha); meridian-proxy; meridian-entities-api (api-v1: R-EXP1 + BND-02 + `proceeds_total` served); **bond `proceeds_total` (171 rows, vector, post-check)**; UIT link (4 rows); registry (JOBS #1–#5, #7; DAYS F2); meridian-entities-enrich; meridian-holdings code + cron; FIRDS + boost LaunchAgents; Access paths; S14 `/run` if run; S12 cases on the day they run (Mon 14 or after the freeze).
2. **CLAUDE.md Environment Truth:** DEPLOY_BRANCH → `December-2026` `/docs` (source commit, stamp `rel-20261217`), rollback source `November-2026` `/docs` at `7cdb345`; release path gains "set `CONSOLE_RELEASE_STAMP` with the `index.html` stamps; deploy meridian-ops after Pages" ([SECURE.R] C2); holdings cron line `0 4 * * sun,wed,fri`, count 4 of 5 ([DAYS.R] F8); the December Worker versions and rollback ids; LOCAL_MASTER branch line.
3. Commit the records (explicit paths, never `git add -A`); push; `ls-remote`. The rendered `cases-2026-12-cleanup-apply.sql` is committed on the day S12 runs (Mon 14 or after the freeze).
4. Release report: every recorded id, count and check result; the S0.4 targets; N and the COST set; the bond vector; open follow-ups (§5.3).

---

## 3. Per-step summary (who · version/id to record · rollback)

| Step | Who | Record | Rollback (detail in the step / §6) |
|---|---|---|---|
| S1 Pages | F, L | switch time, 11 hashes | Pages → `November-2026` `/docs` |
| S2 meridian-ops | L | ops-v1 (target `d9c3c386…`) | `rollback d9c3c386…` (code + 5 Nov secrets) |
| S3 OPS_INGEST_KEYS | F | ops-v2 (target ops-v1) | `rollback <ops-v1>` or re-put 002b map; delete key file |
| S4 COST migration | L | 1a/1b/1c/1d, **N**, rendered delete sha, changes N, 3a/3b/3c | R3 from 1b backup (optional, ≈ 3 × N writes) |
| S5 meridian-proxy | L | proxy-v1, n values, meter row | `rollback 9253b611…` **only before S10** |
| S6 meridian-entities-api | L | api-v1, R-EXP1 values, `totals.documents` | `rollback e35d7c55…` **only before S10** (restores the withholding) |
| S6b bond `proceeds_total` | L | file shas, precondition 171/0, vector `[40,40,40,40,11]`, post-check 171/89 | `ptotal-rollback.sql` via D1Q (vector `[40,40,40,40,11]`) |
| S6c bond visual check + bond decision | L or F | screenshots, page URL, decision | at S6c (before S10): S6b only, or S6 + S6b, or §6.2; after S10: S6b only or §6.2 — never entities-api alone |
| S7 UIT link | L | P2, G3, changes 4 | link rollback SQL (changes 4) |
| S8 registry | F+L | #7 list, done/events | jobs rollback SQL; DAYS F2 rollback SQL |
| S9 enrich | L | enrich-v1, `env.OPS` | `rollback <enrich target>` (never alone while holdings is Wed/Fri) |
| S10 holdings | L | holdings-v1, schedule, G2 | §6.2 trigger-first |
| S11 LaunchAgents | F | plist lines | `SEED_SCRIPT_REL=…` / `RUN_SCRIPT_REL=…` installs |
| S12 cases (Mon 14 or after the freeze) | F+L | n per group | cases rollback SQL |
| S13 Access | F | 4 paths | remove the 4 paths |
| S14 `/run` (Sat 12, gated) | F, L | tail, counter | holdings → §6 |
| S15-lite (Sat 12); Sun 13 cron table | L; Main Lane Mon 14 | state; heartbeat, counter | none (observation); holdings → §6 |

---

## 4. Budget sheet — Sat 12 Dec

S16 does not run (DML-1210-7 (2)). S14 runs on Sat 12 if gated in (§0, O9); S12 runs Mon 14 (DML-1211-7). Without S14 the go-live's own cost is ≈ 0.32k
writes and ≈ 0.22M non-exposure reads.

### 4.1 Per step (estimates; "inside meter" reads are bounded by the exposure meter's own ceiling)
| Step | Writes | Cum. writes | Reads | Cum. reads (non-exposure) | Source |
|---|---|---|---|---|---|
| S0 (state, 1c/1d/1a, EXPLAINs E1–E5, R-EXP1 ×5, proxy months ×10, bonds before, G-reads) | 0 | 0 | ≈ 17k | 17k | EXPLAIN 0 rows ([COST.R] Q3); 1d/1a measured 791/750 |
| S1 Pages | 0 | 0 | 0 | 17k | — |
| S2 meridian-ops (openfigi first load, Health) | ≈ 4 | 4 | ≈ 172k | 189k | [SECURE §6] |
| S3 secret + probes | 0 | 4 | 0 | 189k | `auth`/`validation` record nothing |
| S4 COST migration (N = 8 shown) | ≈ 3 × N = **24** | 28 | ≈ 4k (1a/1b/1d ≈ 0.75–0.8k each, delete ≈ 0.8k, 3a ≈ 0.75k) | 193k | [COSTFIX.R] §4, N2 |
| S5 proxy checks (NVIDIA, A, US, L’OREAL misses; months; meter) | ≈ 10 (meter) | 38 | ≈ 1.5M **inside meter** + ≈ 5k | 198k | [EXP3.R] §6, [EXP.R] §3.3 |
| S6 entities-api checks (R-EXP1 cold, F3 coverage miss) | 0 | 38 | ≈ 10k + ≈ 1.5k | 209.5k | [CR.R] §4; BND.CHECK §5 |
| S6b bond `proceeds_total` (precondition, apply, post-check) | **171** | 209 | ≈ 0.7–1k | 210.5k | [BND.B] §4 (not measured on D1) |
| S6c bond visual check | 0 | 209 | ≈ 2k | 212.5k | F3 (≤ 1.5k), F5/F2 pages |
| S7 UIT link | ≈ 8 | 217 | ≈ 50 | 212.5k | [UIT.R] Q4 |
| S8 registry (JOBS + F2) | ≈ 100 | 317 | ≈ 250 | 213k | [JOBS §8] |
| S9 / S10 deploys (+ G2) | 0 | 317 | ≈ 5 | 213k | — |
| S11 LaunchAgents | 0 | 317 | 0 | 213k | — |
| S13 Access probes | 0 | 317 | 0 | 213k | 302 before the Worker |
| S15-lite | 0 | 317 | ≈ 20 | 213k | — |
| S14 holdings `/run` (if gated in) | ≤ 15,000 + 2,000 overshoot + 500 uncounted = **17,500** | 17,817 | ≤ 260k | 473k | [DAYS] §3.1–3.2, [PF.R] Q2 |
| S15 tail read | 0 | 17,817 | ≈ 20 | 473k | — |
| S12 cases — **Mon 14, not Saturday** (G1/G2 above ASSESS's 73/24) | (≤ 1,500 on Mon 14) | 17,817 | (≈ 3k on Mon 14) | 473k | [JOBS §8] (≈ 2 rows/case with indexes); DML-1211-7 |
| S16 FIRDS | — skipped | | — | | DML-1210-7 (2) |
| Sun 13 cron table (Main Lane, Mon 14) | 0 | — | ≈ 20k | — | — |
| **Go-live total (Sat 12)** | **≈ 17.8k** (≈ 0.32k without S14) | | **≈ 0.47M non-exposure + ≈ 1.5M inside the meter** | | |

Other writers the rest of the day after S0 (not go-live): Ops ingest/sweep ≤ 600, exposure meter ≤ 2,500, site/admin ≤ 200 → **3.3k**.
Other readers after S0: exposure meter ceiling **3.25M + 0.2M refusals** for the whole day (our S5 checks count inside it), Ops ≤ 74k, site ≈ 0.3M (estimate) → **≈ 0.374M non-exposure** ([DAYS] §3.2 Tue/Thu/Sat column).

### 4.2 Go / no-go gates (hard limits 100k writes, 5M reads, account-wide, DML-1203-1)
- **W-gate at S0:** `W0` (rows written so far today, after the 06:00 expbf) + 17.8k (go-live; S12 moved to Mon 14) + 3.3k (rest of day) + 5k margin ≤ 100k → **GO if `W0` ≤ 72,000** (kept from v3; the arithmetic gives ≈ 73.9k, so ≈ 1.9k extra margin).
  - 72,000 < `W0` ≤ 88,000 → GO **without** S14 (−17.5k); the first new-code run is the Sun 13 04:00Z cron (80k).
  - `W0` > 88,000 → **NO-GO** for every D1 step (S4, S6b, S7, S8, S14). NO-GO → **Sat 19** (DML-1211-6).
  - **Expected `W0` on Sat 12: ≈ 1–20k** — the back-fill finished Wed 9 (`remaining_holder_months 0`); the 06:00 expbf only computes holder-months landed since (≈ 1.6k writes each; Sun 6's done by Thu 10). **S14 is therefore expected to pass the W-gate.**
- **R-gate at S0 and before S14:** let `N_R` = rows read so far today minus the exposure meter's committed `c` (non-exposure reads so far). Worst case for the rest of the day = `(3.45M − c)` + 0.374M + the step costs still to come. Proceed only if **`N_R` + remaining non-exposure go-live reads ≤ 1.026M** (= 4.85M − 3.45M − 0.374M; 0.15M margin under 5M).
  - At S0: remaining go-live non-exposure ≈ 0.46M → **GO if `N_R` ≤ 0.56M** (expected ≈ 0.1–0.3M: expbf small after the back-fill, site morning).
  - Before S14: `N_R` + 0.26M ≤ 1.026M. If S5 check 3 measured Δn > 750k (N4), recompute: ceiling = 2.5M + Δn + 0.2M in place of 3.45M.
- **W-gate before S14:** current `rowsWritten` + 17.5k + 3.3k ≤ 95k (S12 is not on Saturday, so its term is 0). Read the figures from the signed-in console (S13 put `d1-today` behind Access).

### 4.3 Saturday worst case, for the record
Saturday uses the same DAYS Tue/Thu/Sat column and the same 2.5M exposure day as Thursday. Writes: DAYS Tue/Thu/Sat worst ≈ 81.3k (expbf at its 75k total-day bound) + go-live 17.8k ≈ **99.1k** → near 100k **only** if expbf wrote at its bound today, which needs ≈ 47 new holder-months on one morning; after the back-fill's end the expected Saturday is ≈ 25–45k in total. The S0 W-gate measures the real figure first. Reads: DAYS ≈ 4.15M + go-live non-exposure 0.47M ≈ **4.62M**.

### 4.4 The manual FIRDS run — skipped (DML-1210-7 (2))
With S16, Saturday's worst-case reads are ≈ 5.03M: the exposure meter at its full ceiling (3.45M) + DAYS's other readers + go-live 0.88M (with FIRDS ≤ 0.40M of unmeasured ingest reads). The PLAN §4.4 default (skip) is kept on the worst-case read model. The first new-code FIRDS run is the **scheduled Sun 13 11:00Z** run: before the freeze, and observed (§5.1). Its `rows_read` is the first real measurement ([JOBS §9.3]).

### 4.5 Sunday 13 Dec (first Sunday on new code) — for the watch list
Writes ≈ 89.8k worst ([DAYS] §3.1: holdings 82.5k + enrich 3k + FIRDS 1k + Ops 0.6k + meter 2.5k + site 0.2k) → the **Cloudflare 80 % writes alert is expected on Sun 13** (it fired on 6 Dec too, DML-1206-4). Reads ≈ 3.01M worst; exposure Sunday ceiling **1.75M** ([EXP3.R] N1).

---

## 5. Watch list after go-live (freeze from **Mon 14 after the Monday check**, DML-1211-6: observation; any change, a rollback included, is a recorded Main Lane / Founder decision)

### 5.1 Dated checks
| When (UTC) | What | Pass / expected | Owner |
|---|---|---|---|
| Sat 12 22:00 London | health-check sweep runs; open sev1/sev2 count | no new false case | Founder (glance) |
| **Sun 13 04:00** | first **scheduled** new-code run, at **80k** (the second new-code run if S14 ran) ([DAYS.R] §4 step 7, [CURSOR.R] §7.5–§7.6): starts exactly at `etf_cursor_series` if S14 ran (else `cursor_fallback = 'unset'`); **Cloudflare 80 % writes alert expected** (do not act on it alone); counter ≤ 82.5k; account writes < 100k — **the S15 full table, read Mon 14 (M2)**: end event `ok`; `write_limit` 80000; cursor as in the S15 table; tail/Workers Logs: no `exceededCpu` (G-CPU); no false `job_frozen`; c ≈ 9.0 | as stated | Founder (alert), Main Lane (Mon 14) |
| Sun 13 06:00 | entities-enrich: dead-man `HTTP 200` (or 201); expbf **skipped** (`out_of_window`, Sun in both skip sets); Phase 1 heartbeats unchanged ([SECURE §3] D). From here expbf runs only Tue/Thu/Sat | as stated | Main Lane (Mon 14) |
| **Sun 13 11:00** | **first scheduled FIRDS run on new code** ([JOBS §9], [JOBS.R] G5; DML-1210-7 (2)): one `success` line; `start`/`success` HTTP 201; outbox empty; slot `2026-12-13T11:00Z` **on_time**; **record `rows_read`** (compare ≈ 401k old counting; ≈ 212 expected new); no FIRDS case. Not run → `job_missed` sev2 after Sun 13 23:00Z | as stated | Founder glance ≈ 11:30Z if available (log file + console, 5 min); Main Lane Mon 14 |
| Sun 13 | exposure meter `c` vs the Sunday ceiling **1.75M** ([EXP3.R] N1) | ≤ 1.75M | Main Lane (Mon 14) |
| Mon 14 04:00 | entities-seed (needs 65k counter headroom; holdings does not run Monday); S-2 watch after 05:00Z (DML-1211-6) | runs | Main Lane |
| **Mon 14** (day after) | Sat's `exposure_meter_2026-12-12` `c` vs `d1-today` rows read (signed-in, Access since S13); any `exhausted` / route 500 ([EXP3.R] §10.8, N3); ETF tab: one search, `localStorage.maEtfExposureTermsToday` holds today's term (§10.7); one bond page still shows "Proceeds, whole deal"; R-EXP1 `newest_stored_month` for the 5 funds vs S0.9 ([COST §5]); P1/P3/P6 = header months | consistent; same or later; equal | Main Lane |
| Mon 14 | S12 case clean-up after the Main Lane's read of Sun 13's cases (§2 S12), then the freeze starts | per S12 | Founder + lane |
| **Tue 15 06:00** | **first expbf on new code and first back-fill day after the link migration** ([UIT.R] G5): expbf lists the 4 UIT holder-months (and any holder-months from S14 / Sun 13); coverage rows for the 4 `entity_id`s; writes ≤ ≈ 1,050 for the UITs | as stated | Main Lane |
| **Wed 16 04:00** | first **Wed cron** at **55k**: `write_limit` 55000; counter ≤ 57.5k | as stated | Main Lane |
| Fri 18 04:00 | Fri cron at 55k: `write_limit` 55000; counter ≤ 57.5k | as stated | Main Lane |
| First run reaching SPY/DIA/MDY (named at S15) | [UIT.R] G6/G7: SPY/MDY 1 feed fetch + 2 reads, 0 writes, not in `no_filings`; DIA same unless its Oct NPORT-P is filed (≈ 30 Dec); QQQ loads 2026-09 on EFTS | as stated | Main Lane |
| After the freeze | S12 case clean-up if not run on Mon 14 (§2 S12) | per S12 | Founder + lane |
| Every Wed/Fri/Sun | per-run c ≈ 9.0; tier ≤ 10; counter within limit + 2.5k; [PF.R] N6: Tue/Thu/Sat 15k margin rests on expbf ≈ 75k — watch Drift & Budget | as stated | Main Lane |
| Through the freeze | **S-3:** no manual `gate2-refresh`, `gate2-instrument-entity-map` or `entities-figi /run` (KI-DEC-DUP-SEED; DML-1210-7 (6)) | none run | Main Lane |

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
COST R2 (resume offset from stored count) · **COST.FIX N1** (optional January hardening: also render the 1a pairs into the delete as `AND (series_id, report_month) IN (VALUES {PAIRS})`) · CURSOR C3 (repeatable D1a orphan-key / NULL-row check) and F5 header comment · EXPOSURE N4 totals, January `entity_exposure_monthly`, raise `EXPOSURE_CLAIM_RESERVE` if S5 Δn > 750k, dashes/look-alikes (EXP2 N6) · EXP.CAP N1 (ticker repeated in the chip), N2 (`holdings_count` in the size-cap sentence) · BND.SHOW.REVIEW N-1 (`CAD: 'C$'`), N-2 (repo-side revert of `bnd-show.test.mjs` with the patch) · KI-DEC-DUP-SEED (S-3; 6 empty seed shells re-created Mon 14) · UIT N1/N2/N3 · JOBS §10 root-copy deletion + `firds-wrangler-cause` repoint + registry `source_path` · SECURE R1 (`ops_snapshot` table), R2 (clear `sweep_stale` on sweep), R3 (Drift "as of", stale comments, `data_proxyGet`) · FIX0 N5 dead hops · DAYS F7 Monday seed reads · PF2 N-a, N-c · the 4 deferred index drops (January, DML-1203-8) · boost resume decision by 15 Jan.

---

## 6. Abort and full rollback

### 6.1 Point of no return
There is **no hard point of no return**: every change has a rollback. Two **soft** points narrow the options:
1. **S10 (holdings writer live).** From here a readers-only rollback is forbidden ([CR.R] M4), and a full rollback needs the COST data step (R0/R0b/R1/R2) before any old-code run. Its write cost is ≤ 2 writes per row of each header-less held month (≤ 8,800 rows per held fund-month at cap 88; typically 1–2 held months ≈ ≤ 35k writes): plan it on a day with headroom, or set the hold and run it the next UTC day — always before the next old-code run.
2. **Tue 15 06:00Z (first back-fill with UIT links).** After it, the 4 UITs' exposure rows exist; the link rollback does not remove them ([UIT.R] N5); a separate reviewed DELETE would.

### 6.2 Full rollback order (to `November-2026` `/docs` + previous Workers + old cron)
Run outside 05:50–07:10Z, the freeze windows and 04:00–05:00Z. Re-read each Worker's deployments list first.

| # | Action | Why this position |
|---|---|---|
| 1 | If a holdings run is in progress or due before step 4 finishes: set the hold (§6.3) | [DAYS.R] §4 rollback 1 |
| 2 | **Holdings trigger first:** `mkdir -p "$GL/rb-b3a9be8" && git archive b3a9be8 "App/ETF Refresh" \| tar -x -C "$GL/rb-b3a9be8"` then `"$W" triggers deploy -c "$GL/rb-b3a9be8/App/ETF Refresh/wrangler-holdings.toml"`; confirm the schedule shows `0 4 * * sun` | `wrangler rollback` does not restore crons ([DAYS.R] F6); the old 80k code must never fire on Wed/Fri ([DAYS.R] §4). `b3a9be8` is the source of `b12dc029` |
| 3 | **Holdings code:** `"$W" rollback b12dc029-1da4-44be-925d-e459b8fc049b -c "App/ETF Refresh/wrangler-holdings.toml"` | writer before readers ([CR.R] M4, [COST §4]) |
| 4 | **COST data step, before any old-code run** (pre/post reads with D1R/D1Q, M1): rollback file R0 and R0b (record the form, R0b-C; R0b-D only if an older header-less month is suspected), R1 once per pair of the union (≈ 2 writes/row), R2 for the same union (expect 0 each), re-run R0b (expect no rows; else R1/R2 it and repeat) | [COST.R] R1, [COST §4] |
| 5 | Registry DAYS F2 rollback: `D1F App/Ops/migrations/registry-2026-12-holdings-days-rollback.sql`, then its post-check with D1Q (`exprs` `["0 4 * * sun"]`, `rollback_events` 1) | [DAYS.R] §4 rollback 4 |
| 6 | **meridian-proxy:** `"$W" rollback 9253b611-341b-4c70-8e24-d2b3bc642553 -c "App/ETF Refresh/wrangler.toml"` — reopens anonymous `/api/ops-health` and the ≈ 1.9–4M-row uncached exposure route (N1); Founder avoids ETF-tab exposure searches | [COST §4] 3, [SECURE.R] C4, [EXP.R] N7 |
| 7 | **meridian-entities-api:** `"$W" rollback e35d7c55-013f-4bf5-8bb2-a7d75fe60eca -c "App/Corporate Atlas/wrangler-entities-api.toml"` — also removes BND-02's counts and restores the `proceeds_total` withholding | after the proxy ([COST §4] 3); live equivalent of [BND.S] §5.5 "revert patch → redeploy" |
| 7b | **Bond rows:** `D1Q "App/Corporate Atlas/bonds/apply/ptotal-rollback.sql"` → `[40,40,40,40,11]`; post-check (S6b step 4) n 0. Skip if S6b never applied. **Repo side** (a later, separate change, not a live step): `git apply -R "App/Corporate Atlas/bonds/apply/ptotal-withheld.patch"` reverts the source line and three test files but **not** `bnd-show.test.mjs`, whose `WITHHELD_FIELDS` deepEqual then fails — revert b21aaa0's test file with it, or record that red as expected ([BND.S.R] N-2) | after #7 ([BND.S] §5.5: the rows are inert once withheld again) |
| 8 | Optional R3: restore the N migration headers from `$GL/cost-1b-headers.json` (≈ 3 × N writes; `changes` N) | [COST §4] 4, [COSTFIX.R] §2 |
| 9 | Access: remove the 4 paths | must precede 10 (an old enrich reads `d1-today` by URL) and 12 |
| 10 | **meridian-entities-enrich:** `"$W" rollback <enrich target> -c "App/Corporate Atlas/wrangler-entities-enrich.toml"` | only after step 2 ([DAYS.R] Q6) |
| 11 | FIRDS agent back (`SEED_SCRIPT_REL=firds-local-seed.mjs …/firds-seed-install.sh`), then registry rollback (JOBS #1–#5, #7); boost agent back (`RUN_SCRIPT_REL=…`) | #5 and the FIRDS switch go together ([JOBS §3]) |
| 12 | **meridian-ops:** `"$W" rollback d9c3c386-e6e1-45bd-afd9-26cc3a06d409 -c App/Ops/wrangler-ops.toml` (code and 5 Nov secrets; the `firds-local` key goes) | after the FIRDS switch-back (else its events 403 and spool); false `job_frozen` noise returns, harmless with the old holdings code ([FROZEN.R] Q5) |
| 13 | **Pages:** [F] → `November-2026` `/docs`; verify 11 hashes vs `7cdb345` and the `rel-20261127` stamp | last: the new console needs the new Ops ([SECURE §5]) |
| 14 | UIT link rollback (optional; with the old holdings code SPY/DIA/MDY return to `no_filings`, the links are harmless) and case rollback (optional; the clean-up is bookkeeping — reopen only if it was wrong) | independent |
| 15 | Ledger rows for every rollback; CLAUDE.md DEPLOY_BRANCH back | records |

**Verification after a full rollback** ([COST §4]): R2 = 0 for every pair of the union and R0b returns no rows; P1 and R-EXP1 give the same months as S0.9/S0.10 for the 5 funds; schedule `0 4 * * sun`; the next Sunday run marks complete as before (old code); `/api/fi/coverage` (with a new query parameter) has no `totals.documents`; S6b post-check n 0.

**Data that stays after a full rollback, and why it is safe:**
| Left behind | Safe because |
|---|---|
| The N deleted headers (unless R3) | those months were all-NULL and never served; the old writer re-fetches them from row 0 (cost only) |
| `etf_cursor_series`, `etf_cursor_stall`, `etf_tier_state`, `stall_*` keys | the old code ignores them and reads `etf_offset`, which the new code kept correct ([CURSOR.R] §1, [DAYS.R] §4 rollback 5) |
| New-writer complete months **with** headers | complete and correct under the old readers |
| `exposure_meter_<date>` rows | sort before `offset_`; no other reader ([EXP2.R] §3.4) |
| `openfigi-status` snapshot rows in `ops_case_event` | append-only, ≤ 2/day, harmless ([SECURE §5]) |
| 1.2.1 `proceeds_total` rows (only if #7b is skipped) | the old entities-api withholds the field ([BND.B] §4: inert while withheld) |
| Registry / case audit events | the audit trail of what was applied and rolled back |
| UIT exposure rows (if Tue 15 06:00 passed) | accepted by the Entities PL ([UIT.R] N5) |
| An open `sweep_stale` case | resolve in the console |

### 6.3 Pausing mid-way and the hold switch
- **Safe stop points:** before S4 (nothing in the COST chain has run); after S10 (all Workers consistent).
- **Between S4 and S10**, if the session must stop and cannot resume before **Sun 13 04:00Z**: set the hold ([COST §3]) the same day —
  `D1R "UPDATE holdings_pipeline_state SET value = 'true' WHERE key = 'hold_all_jobs' AND value = 'false'"` → `changes` 1. It holds **every job that checks the switch** (also enrich/expbf and entities-seed): clear it (`… SET value = 'false' WHERE key = 'hold_all_jobs' AND value = 'true'`) as soon as S10 is done or the chain is rolled back.
- **Mid-way abort, by the last step reached:** roll back the steps done, in reverse order, using each step's rollback and the §6.2 constraints (trigger first; writer before readers; entities-api before the bond rows; Access before an old enrich; FIRDS switch with registry #5; Ops before Pages only if the new console must keep working).

### 6.4 Branch: the holdings chain cannot go today (S0.7/S0.8a SCAN, S0.8/S4 1d `ok` = 0, S4 delete `changes` ≠ N or failed hard gate, S10 deploy rejected) — **Founder call on the day**
With the §0 order S1–S3, S8 and S9 are already done when the holdings chain starts (S11 and S13 run alongside S4–S5). If S0.7/S0.8a shows a SCAN or S0.8 shows 1d `ok` = 0, skip S8.4 (DAYS F2). Options, in order of preference: (a) ship the readers (S5, S6) without the writer — correct with the old writer by design ([CR.R] M2) and it removes the live ≈ 1.9M-row exposure risk — plus the bond steps (S6b, S6c; independent of holdings), Pages, Ops, enrich, JOBS, Access; do **not** run the COST migration or DAYS F2 without the writer (and roll DAYS F2 back if applied); or (b) stop after S3 and re-plan. Holdings then stays on `b12dc029` (Sunday-only, positional cursor) until a new date.

---

## 7. Rehearsal checklist (Mon 7 – Fri 11 Dec; nothing touching D1 on Sunday) — no production writes

Done: offline rehearsal (MA-DEC-REHEARSAL, Sun 6, `39b2c73`; R1, R2, R4, R5, R7, R11–R13 PASS, X1–X11) and the read-only online
part (MA-DEC-REHEARSAL.ONLINE, Mon 7; R3, R6, R9, R10 — F1–F4). **Remaining: MA-DEC-REHEARSAL2 (Fri 11) on the release commit,
and the DML-1211-6 (b) sign-in check (replaces R8)** (DML-1211-6).

| # | Item | Pass |
|---|---|---|
| R1 | Repo at the release commit (§1.3); suites §1.4 green; `ops-a` 41/41 | green |
| R2 | **`WRANGLER_SEND_METRICS=false "$W" deploy --dry-run --outdir "$GL/dry/<worker>" -c <toml>` for every Worker** (no Cloudflare call at all): meridian-proxy, meridian-entities-api, meridian-ops, meridian-entities-enrich, meridian-holdings. Record bundle size and the binding list. **M3:** the dry run returns before `triggersDeploy` and never prints crons or observability — check those from the toml text: `grep -A1 '^\[triggers\]' <toml>` and `grep -A1 '^\[observability\]' <toml>`. The S9 and S10 deploy outputs stay the live check (F5) | proxy: `env.DB`; entities-api: `env.DB`; ops: `env.DB` + the 14 `OPS_*`/`CF_*` vars, no routes; enrich: `env.DB` + **`env.OPS (meridian-ops)`** + `OPS_INGEST_URL`, `OPS_EMITTER`, `OPS_D1_TODAY_URL` (X3); holdings: `env.DB`, `OPS_INGEST_URL`, `OPS_EMITTER`. From the toml: enrich crons `0 6 * * *`, `50 6 * * *` (unchanged); holdings `crons = ["0 4 * * sun,wed,fri"]`, `[observability] enabled = true`. Any other binding/var/route change → stop and report |
| R3 | `"$W" deployments list --json` (read-only) for the 6 Workers; compare with S0.4's expected targets. **Not offline** (a Cloudflare API read, no D1); not Sunday | match, or record the drift |
| R4 | `node generate-docs.mjs --dry-run` (writes to a fresh `os.tmpdir()` folder): `for f in <dry>/*; do cmp "$f" "App/${f##*/}" && cmp "$f" "docs/${f##*/}"; done`; `diff -rq <dry> docs` → only `Only in docs: .nojekyll` (X5); 9 × `rel-20261217` | identical |
| R5 | Every SQL file of S4, S6b, S7, S8 (incl. P7), S12 and the rollback files: syntax and guards **locally** — the node:sqlite tests (`hld-cost-migration` 17 tests at N = 6, 8, 9 + fail-closed cases; `hld-uit-link`; `jobs-registry-cases`; `registry-days-f2`; the bonds suite for `ptotal-*`). A throwaway remote D1 only if the Founder approves | all guards behave as the files' EXPECT lines |
| R6 | EXPLAINs E1–E3 (S0.7), **E4/E5** (S0.8a, rendered with that day's N and pairs; [COSTFIX.R] N3) and **S7.1 P5** (X9) once in advance (0 rows read / ≈ 1 row; remote D1, so **not offline**; not Sunday). The lane may need the F4 Founder-run fallback | expected plans; P5 = the autoindex only |
| R7 | LaunchAgent scripts: `bash -n` on `firds-seed-install.sh`, `entities-enrich-boost-install.sh`; `plutil -p` the current plists (old paths); the Mac's zone is `Europe/London`; `~/MeridianAtlas-work/ma-oct-002b/ops-ingest-keys.canonical-map.002b.json` exists (its 7-entry count is the Founder's check, R8; X8) | as stated |
| R8 | **Replaced by the DML-1211-6 (b) sign-in check** (the timed walk-through is folded into the Saturday sitting). Checked items: dashboard access (GitHub Pages settings, Zero Trust app, Cloudflare D1 metrics), where `.env.holdings-run` is, `ingest-contract.mjs auth/validation` usage, the S11 commands, the S0.7 F4 fallback (running a read-only `EXPLAIN` in their own Terminal), **the 002b map's 7-entry count** (X8). Fri 11 evening; feeds the ≈ 21:00Z go/no-go (DML-1211-6) | done |
| R9 | Budget inputs: the Cloudflare D1 metrics page (Founder) for the last 7 days by weekday, plus the expbf heartbeats for **Thu 10 / Fri 11**; a Saturday morning `W0`/`R0` pattern (Sat 5 Dec). **Not offline** | §4 gates still hold |
| R10 | **Sun 6 Dec** holdings run (old code) recorded as the comparison baseline (c ≈ 11, `partial` at the guard), with any new stranded month it left (→ N) | recorded |
| R11 | `$W whoami` scopes; `git push` rights; `jq` and `curl` available | ok |
| R12 | This runbook v3 reviewed (MA-DEC-GOLIVE.PREP2.REVIEW) before the 21:00Z go/no-go | reviewed |
| R13 | **M1 dry check:** run each pre-check and post-check the lane will read (S4 1a–1d / 3a–3c with 3b rendered, S6b precondition / post-check, S7 P1–P5 / Q1–Q4, S8 JOBS + DAYS F2 post-checks, S12 pre/post) against a local node:sqlite copy in the form the lane will use (one statement per D1R; D1Q = comment-stripped whole file), and confirm every `EXPECT` row is visible; the S4.2 rendered delete and S6b apply show per-statement `changes` in the D1Q form | every EXPECT visible |

---

## 8. v3 change list (MA-DEC-GOLIVE.PREP2 v2)

### 8.1 Source → where it is in v3
| Source ID | Change | Where in v3 |
|---|---|---|
| **DML-1206-12** / v2 FALLBACK | every Thu 10 line back to Thu 17 (the v2 §8.2 list), freeze from Fri 18, watch list Fri 18 04:00 (first Wed/Fri cron, 55k) and Sun 20 (80k + the expected write alert; FIRDS 11:00Z first new-code run) | title; header; §0 order, O5, O6; §1.1, §1.2 (Wed 16; D-6 Sun 13 / Tue 15 / Wed 16; D-7 Wed 16 08:00; D-9 Thu 17); S0.2, S0.5 and §6.3 (Sun 20 04:00Z); S0.8 (169 + Sun 13); S5.6 (`exposure_meter_2026-12-17`); S8.1 (`2026-12-20T10:30:00Z`); S8 rollback note and S9 (Fri 18); S11 (before Sun 20 10:30Z); S15 SQL (`2026-12-17`, `2026-12-18T03:55Z`, `2026-12-18`); §4 title, §4.5 (Sun 20); §5 heading and §5.1 (Thu 17 22:00 … Mon 21); §6.1 and §6.2 table (Sat 19); R9, R10 (Sun 13) |
| **DML-1210-7 (1)** | stamp `rel-20261217` (P1–P4, done in PREP2 v1, verified) and the `ops-secure` probe (P8) | §1.3 P1–P4, P8; S1 Before/check; S2 check 5; S18.2; R4 |
| **DML-1210-7 (2)** | S16 skipped, with the Sun 20 observation (a scheduled run is not a change) | §0 order, O5; S16; §4.4; §5.1 Sun 20 11:00 |
| **DML-1210-7 (3)** as corrected by **DML-1211-1/-3** | S0.8/S4 on the reworked COST files: pre-check 1a/1c/**1d**, **N** from 1d (`ok` = 1), the `{N}` delete rendered with `changes` = N and ≈ 3 × N writes; 3b rendered from 1a; R3 for the day's set; N = 8 on 11 Dec, may change after Sun 13 | §0 table; S0.8, S0.8a; S4 (all steps); S15-lite; §3; §4.1; §6.2 #8; §6.4; D-11; R5, R6, R13 |
| **[COSTFIX.R] N1** | hold from S4 step 1 to S10; `3c = 1c` hard gate kept | S0.5; S4 Who / step 3; O3 |
| **[COSTFIX.R] N2** | `SCAN s` on the header table is the expected plan (reads 750–791) | S0.8a E4 expected; §4.1 S4 |
| **[COSTFIX.R] N3** | EXPLAIN of the rendered delete **and** the rendered 3b at S0 | S0.8a (E4, E5); R6 |
| **[COSTFIX.R] N4** | N = 0 → skip steps 2 and 3b | S0.8 stop rule; S4 step 1 |
| **DML-1210-7 (4)** / [ONLINE] F4 | S0.7 Founder-run EXPLAIN fallback, read-only only | S0.7; S0.8a; R6; R8 |
| [ONLINE] F1 / F2 / F3 | the eight markers (S0.8 list); `etf_offset` 169; `deployments list --json` works | S0.8; S0.4 |
| **DML-1210-7 (5)** / [BND.S] §5 / [BND.B] §4 | entities-api deploy carries BND-02 and the un-withheld `proceeds_total`; then `ptotal-apply.sql` (171 rows, vector `[40,40,40,40,11]`, the 1.2.0-rows precondition) and its rollback (revert → redeploy → `ptotal-rollback.sql`) | §0 table, O1, O8; D-1; S0.12; S6; S6b; §3; §4.1; §6.2 #7, #7b; §6.3; §6.4 |
| **[BND.S.R] N-2** | a source rollback leaves `bnd-show.test.mjs` red | §6.2 #7b; §5.3 |
| **[BND.S.R] N-4** | visual check of `#/fi` and one bond page with "Proceeds, whole deal" | S6c; §5.1 Fri 18 |
| **DML-1210-7 (6)** / EXP.DUP.APPLY S-3 | no manual mapper runs through go-live and the freeze | §0 (not a release step); S0.5; §5.1; §5.3 |
| Back-fill finished 9 Dec (Coverage Matrix) | S0 expectations: `W0` small on Thu (≈ 1–20k); S14 likely passes its gate | S0.6; §4.2; §4.3; O6, O9; S14 |
| v2 §8.2 last rows / freeze | S14 and S12 on Thu 17 (Founder back ≈ 13:45–15:00Z), else Fri 18 cron first and S12 after the freeze | §0 order, O9; S12; S14; S15; S17; S18; §5.1 |
| **DML-1206-11** (X10) | no credit deadline; working target: S18 records before 18:00 London | D-7; §0; S18 |
| [REH] **X1** | M1 rule: gated single-statement applies run as D1Q (`--command`) | M1 rule |
| [REH] **X2** | rendered 3b command in S4.3; never D1Q a template file | M1 rule; S4 step 3 |
| [REH] **X3** | enrich's three vars; ops' 14 vars | S2 expected; S9 expected; R2 |
| [REH] X4 | none (either location is outside the repo) | — |
| [REH] **X5** | R4 compare form | R4 |
| [REH] **X6** | boost runs once, with `BOOST_RUNNER` | §1.4 loop |
| [REH] **X7** | `firds-ops-seed` `(old path)` at S0.3, `(new path)` after S11 | §1.4; S0.3; S11 |
| [REH] **X8** | 002b map count → Founder, R8 | R7; R8 |
| [REH] **X9** | S7.1 P5 read once remotely | R6; S7.1 |
| [REH] **X11** | the "Until then, re-run the file alone" sentence dropped (C1 in tree since `39b2c73`); S11 fallback form dropped | §1.4; S11 |
| §4 budget sheet | re-added for Thu 17 with the bond and ptotal steps, COST at 3 × N, S14/S12 on the day | §4.1–§4.3 |
| Rollback table / §6 | S6b row; §6.2 #7 note, #7b bond rows; #8 N headers; verification and data-left rows | §3; §6.2; §6.3; §6.4 |

### 8.2 History
v2 (Thu 10 plan with Thu 17 fallback; its §8 lists the v1 → v2 review fold-in and the 31 date lines): `git show 39b2c73:claude/packets/MA-DEC-GOLIVE_Runbook.md`.
v1: `git show bc4ab7b:claude/packets/MA-DEC-GOLIVE_Runbook.md`. Appendix A of v2 (the DAYS F2 SQL text) is superseded by the committed files (§1.3 P7) and is not repeated here.
