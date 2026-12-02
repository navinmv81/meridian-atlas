# MA-DEC-ASSESS.OPS — Report (read-only job health, cost and resilience assessment)

```text
PACKET:     MA-DEC-ASSESS.OPS · Control v2 (b85ce3dc…7dd) · Task v2 (07991d59…ea1eac) — both verified against _Status.json
RUN:        r-20261201T184551Z-7054 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   Operations Lead
WINDOW:     Tue 1 Dec 2026. Begin 18:45:51Z (after the 18:10Z freeze). D1 work 18:47:04Z → 18:49:33Z. Not Sunday, not 04–05Z, no freeze window.
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD 0681d2f = origin/December-2026 (fetched 18:45Z) · dispatch check: eligible = [MA-DEC-ASSESS.OPS], running = []
INPUTS:     MA-DEC-ASSESS.SEC, .DATA, .DATA2 and MA-NOV-DIAG.HEALTH reports (reused, not re-queried)
D1 READS:   30,930 rows in 10 queries (budget 150k, stop 120k). Largest query 17,169. No gate tripped.
D1 WRITES:  0
OUTCOME:    complete. Every work item delivered; the gaps are listed in §12.
```

## 1. Summary

- **3 of 9 scheduled jobs can fail without anyone being told.**
  - The FIRDS weekly seed has no emitter. It failed 5 Sundays in a row (4 Oct → 1 Nov) and raised nothing.
  - The health-check sweep is the only alarm, and nothing watches it. It runs on the Founder's Mac, and it is coded to **unload itself on 31 Dec 2026**.
  - The boost's real missed slots are hidden among false ones (next point).
- **104 of 137 Ops cases are false `job_missed` cases from three registry or labelling faults:**
  - 73 boost cases. Every boost slot since the 25 Oct clock change is marked missed because the runner labels its runs with BST UTC times. The 3 earlier boost cases (7, 8, 12 Oct) are real.
  - 24 bootstrap cases. Since its cron was removed on 27 Nov, the registry still expects it every 4 hours. The stale registry also raised a `schedule_drift` case, which is a correct signal.
  - 7 expbf cases for days before the job went live.
  - Each sweep now raises 1–3 new false cases, so the macOS banner fires on almost every run.
- **The enrich phases are stuck.**
  - Phase 1 picks the same 100 queue rows every day. Unmatched rows are never stamped, so the head of the queue never moves: 26 of 26 runs attempted 100 and populated 0.
  - Phase 2 and 3 have found nothing to do since 9 Nov. The boost calls them twice a day anyway, for about 25k D1 reads a call (estimate).
- **Cost.** The exposure back-fill is the largest consumer by far: 1.04M reads and 191k writes over the last 7 days (its own ledger). The second is the Sunday holdings run, at about 81k writes. Five of the eight emitting jobs report no row counts at all.
- **Resilience.** Only one Worker rollback has ever been run for real (entities-api, MA-NOV-EXP.C1). No D1 restore, Time Travel or otherwise, has ever been tested. No scheduled D1 export exists.

## 2. JOB-02 — inventory of scheduled jobs

Sources: `ops_job_registry` (R01, 52 rows), `ops_job_run` (R04), the plists, and read-only `launchctl list` and `launchctl print`. The `wrangler-*.toml` cron lines were cross-checked.

**Cron slots: 4 of 5** (holdings 1, entities-seed 1, entities-enrich 2). Bootstrap has `crons = []` since MA-NOV-PATCH.REL.

**LaunchAgents loaded: 3.** `com.meridianatlas.{entities-enrich-boost, firds-weekly-seed, health-check}`, all with last exit 0. `com.meridianatlas.financialfact-backfill.plist` was moved to `~/Library/LaunchAgents/_retired-meridian/` on 27 Nov and is not loaded. There is no crontab and no other `com.meridian*` agent.

**Alert path, for every job:** the health-check sweep raises an `ops_exception`. That case is visible only in the Access-gated console. A macOS banner appears on the Founder's Mac when a sweep raises a **new** sev1–3 case. There is no e-mail, push or off-machine alert.

| Job | Schedule (effective) | Emitter | Max dur. (registry) | Last runs (ledger / log) | Can fail silently? |
|---|---|---|---|---|---|
| `cf.meridian-holdings` | `0 4 * * sun` | holdings-cf | 900 s | 29 Nov partial, rw 81,149 | **No.** `job_failed`/`job_missed` (sev2, weekly). It still needs the Mac sweep. |
| `cf.meridian-entities-seed` | `0 4 * * mon` | entities-seed-cf | 900 s | 30 Nov success (118 s) | **No** |
| `cf.meridian-entities-enrich.phase1` | `0 6 * * *` | entities-enrich-cf | 900 s | daily success, attempted 100, progressed 0 | **No.** It reports "success" while doing nothing. `job_frozen` (F4) is open and catches it. |
| `cf.meridian-entities-enrich.phase23` | `50 6 * * *` | entities-enrich-cf (end-only) | 900 s | daily success, all metrics 0 since 9 Nov | **No.** A crash before the end heartbeat shows up as `job_missed` after 1 h. |
| `cf.meridian-entities-enrich.expbf` | `0 6 * * *` (shared) | entities-enrich-cf | 900 s | 1 Dec partial (Sun/Mon skipped by design) | **No**, but **mislabelled**. A Phase 1 exception skips the back-fill with no heartbeat (carry note N1), so it appears as `job_missed`, not `job_failed`. |
| `cf.meridian-bootstrap` | **none** since 27 Nov | bootstrap-cf | 900 s | last 27 Nov 16:00 | n/a. No work. **The registry is stale**: 6 false `job_missed` cases a day (§5, §6). |
| `local.entities-enrich-boost` | launchd 11:50 and 17:50 London (now 11:50Z and 17:50Z) | boost-local | 120 s | 1 Dec 11:50 and 17:50 success (HTTP 200) | **Partly: masked.** `job_failed` works. A genuinely missed fire (Mac asleep) looks the same as the 73 false `job_missed` cases (§6). |
| `local.firds-weekly-seed` | launchd Sun 11:00 London | **none** | 3600 s | 29 Nov success (+55 instruments) · log only | **YES.** No emitter, so its slots are `unobserved` and never `missed`. 5 failures in a row (4 Oct → 1 Nov) raised nothing. Fix in §3. |
| `local.health-check` (the sweep) | launchd 08/12/18/22 London | health-check-local | 120 s | 1 Dec 18:00 success, rows_read 613 | **YES.** Nothing watches the watcher. If the Mac is off or asleep, TCC/PATH breaks, or the agent is unloaded, no case is raised by anyone. It also **unloads itself on or after 2026-12-31** (`CHECKPOINT_DATE`, `13F Seed/check-pipeline-health.js:51`). |
| `local.financialfact-backfill` | not loaded (plist retired 27 Nov) | none | 3600 s | none since Aug | n/a. Registry still says `held` (§5). |
| `cf.meridian-entities-delta` | none (cron commented) | none | — | never ran | n/a (held) |
| `cf.meridian-firds` | none (Worker not deployed) | none | — | — | n/a (retired) |
| `cf.meridian-entities-{figi,api}`, `-ops`, `-proxy`, `-13f`, `-filings` | on request | none | — | not in ledger | n/a, not scheduled. If meridian-ops itself is down, the health-check logs it and shows a banner (Mac on). |
| `local.bonds-ingest`, `manual.gleif-reconcile-011`, 28 other `manual.*` | manual | 2 of 30 have emitters | — | Oct only | n/a, not scheduled |

**Silent-failure count: 3** (FIRDS and health-check fully silent; boost missed slots masked).

## 3. JOB-01 — how the FIRDS weekly seed would report to the ledger

**Why it is silent today.** Its registry row has `emitter_id = NULL`. `computeLateness` marks every slot of an emitter-less job `unobserved` (`App/Ops/src/lateness.js`: "cannot report → never missed"), and the sweep only evaluates `reg.filter(j => j.emitter_id …)`. A local replay with the live row proves it: Sun 29 Nov is `unobserved` with no run; the same row with an emitter and no run is `missed` (§7, row F).

**The contract to follow.** It is the boost runner's pattern (`entities-enrich-boost-run.mjs` `runEvent`) plus `App/Corporate Atlas/lib/ops-outbox.mjs`. POST `/api/ops/ingest/run-event` with headers `X-Ops-Emitter` and `X-Ops-Ingest-Key`, body v1:
`{v:1, run_id, job_id:'local.firds-weekly-seed', event:'start'|'success'|'failed'|'skipped', trigger:'launchd'|'manual', started_at, ended_at, duration_ms, items_attempted, items_progressed, error:{class,summary}, detail:{slot, publication_date, deltas}}`.

**Ingest key.**
- A **new emitter id** is needed, e.g. `firds-local`. Ingest rejects a job whose `emitter_id` differs from the authenticated emitter (`ops-api.js:603`, 403), so the boost key cannot be shared.
- Add `sha256(key)` to the `OPS_INGEST_KEYS` secret on meridian-ops. That is a secret change, so it needs its own CR.
- Put the key in `~/.meridian-secrets/firds-ops-ingest.env` (`OPS_INGEST_URL`, `OPS_EMITTER=firds-local`, `OPS_INGEST_KEY`), the same pattern as `health-check-ops-ingest.env` (ML-1011-2: outside the repo and outside iCloud).

**Where in `App/Corporate Atlas/firds-local-seed.mjs`.**

| Point | Line (today) | Event |
|---|---|---|
| Pause check | 173–177 | No network, same as the boost. A paused Sunday therefore needs an `ops_job_pause` row, or it will read as `job_missed` sev2. Document this in `firds-seed-pause.sh`. |
| Right after the pause check, before `getCounts()` | ~179 | `start` (concurrent, 2 s ceiling, spool on timeout/5xx) |
| After `appendRunLog('success', …)` | 252 | `success`. `items_attempted` = records filtered; `items_progressed` = `firdsRefWritten + firdsRefRefreshed` (above 0 every week so far, so F4 `job_frozen` will not misfire); `detail.deltas` = the row deltas. Then `ob.replay()`. |
| `main().catch` | 256–264 | `failed`, with `error.class` from the existing `wranglerCause()` (e.g. `CF_API_10000`). It **must await the send or spool before `process.exit(1)`**; today it exits synchronously. |

**Registry change** (with JOB-04): `emitter_id = 'firds-local'`, plus `observed_since` set to the first live slot in `intended_schedule`.

**Cases the sweep would then raise:**

| Failure | Case |
|---|---|
| Terminal `failed` | `job_failed` sev3; sev2 if the last 3 terminals all failed (the Oct pattern) |
| No run by slot + 12 h (`grace_s` 43,200) | `job_missed` **sev2** (`WEEKLY_JOBS` already lists the job), dedupe `job_missed:local.firds-weekly-seed:<YYYY-MM-DD>T11:00Z` |
| A start with no end after 3,600 + 300 s | `job_lost` sev2 |
| Same cursor on the last 3 runs, or attempted > 0 with progressed = 0 | `job_frozen` sev3 |

Every one also triggers the macOS banner. DST is not a problem here: launchd and the registry both use 11:00 London.

## 4. JOB-03 — why the enrich phases show no progress

**Evidence.**
- **Ledger (R04).** Phase 1: 26 of 26 end events since 6 Nov have `items_attempted 100, items_progressed 0`. Phase 2/3: every run since 9 Nov has `phase2_matched 0, phase3_processed 0`. The last progress was 9 Nov (phase 3 processed 41).
- **Queue (R07, R08), capped probes.**
  - `pending` ≥ 4,000, `failed` 1,218, `in_progress` 1, `complete` ≥ 1,000.
  - In the first 3,000 pending/failed rows: 1,618 are pending operating with no ISIN (Phase 1's pool); 164 are pending operating **with** an ISIN; 911 are failed operating with an ISIN (last attempt 31 Aug).
- **`entity_pipeline_state`** has no rows (R06: `MAX(rowid)` is NULL). Nothing is tracked there.

**Causes** (code: `App/Corporate Atlas/src/entities-enrich.js`):
1. **Phase 1 head-of-queue stall.** Lines 123–131 select `… WHERE type_hint='operating' AND isin_hint empty AND status IN ('pending','failed') … LIMIT 100` with no ORDER BY and no progress marker. When the holdings lookup (lines 141–146) finds no ISIN, the row is **not touched** (no `retry_after`, no status). The index walk returns the same 100 rows every day. (The lookup itself is cheap: `idx_holdings_security_name` on `UPPER(TRIM(security_name))` exists, R05.)
2. **Phase 2 has nothing it can take.** It needs `status='pending'`, an `isin_hint` and `entity_master.lei IS NULL`. The 164 pending-with-ISIN rows return 0, so they evidently already have an LEI (inferred from 0 matches; not probed row by row). They will stay `pending` forever. The 911 `failed`-with-ISIN rows are never retried, because Phase 2 reads only `pending`.
3. **Phase 3 is drained.** Every entity with an LEI that lacks parents already carries `direct_parent_exception`. New FIRDS entities (+20 to +145 a week) have not produced work since 9 Nov.

**Cost of the idle runs (estimates, labelled).**
- An empty Phase 3 query walks the partial covering index `idx_entity_master_phase3`: **≈ 17.2k reads a call** (R10: 17,169 entities have an LEI).
- Phase 2 walks the `pending` index range plus a PK join: **≥ 8k reads a call** (pending ≥ 4,000, at about 2 reads per row; not measured).
- Phase 1 walks the failed and pending index range until it has 100 rows, plus 100 expression-index probes: **≈ 2–3k reads a day**.
- Phase 2/3 runs 3 times a day (the 06:50 cron plus 2 boosts), so **≈ 75k reads a day for zero work**, 0 writes. The rows_read is not reported by these emitters (§9).

**Recommendation.**

| Part | Recommendation | Cost / effect |
|---|---|---|
| Boost (2 × Phase 2/3 a day) | **Pause now** with its own `entities-enrich-boost-pause.sh` (Founder) and add an `ops_job_pause` row. Retire it at C1b unless a GLEIF backlog returns. | Saves ≈ 50k reads/day (est.) and stops 2 false cases a day (until the §6 fix lands) |
| Phase 1 | **Fix (small):** on no match, set `retry_after = now + 30 days` (or `status='no_isin'`) so the head moves on. Alternative: retire Phase 1 if ISIN discovery from holdings names is no longer wanted. | +≤ 100 writes/day; clears the ≥ 1,618-row pool in about 16+ days, then idles cheaply |
| Phase 2/3 (06:50 cron) | **Keep** (it catches new FIRDS/GLEIF entities). Separately decide whether the 911 `failed`-with-ISIN rows should get one retry (a Data-Identity decision). | ≈ 25k reads/day (est.) |
| Emitters | Report `rows_read`/`rows_written` from the Worker's `meta` in the phase1/phase23 end events | Gives cost attribution (§9) |

## 5. JOB-04 — registry rows that no longer match November

These are **proposed statements only; none were run.** Apply them through the registry-sync convention (one guarded `UPDATE` plus an `ops_control` audit row in `ops_case_event`) in an Ops packet with its own CR.

| # | Row | Today | Change | Why |
|---|---|---|---|---|
| 1 | `cf.meridian-bootstrap` | `execution_mode cron`, `status active`, intended `0 */4 * * *` | `status='retired'`, `execution_mode='retired'`, `intended_schedule='{"kind":"none"}'` | Cron removed 27 Nov (MA-NOV-PATCH.REL). The sweep skips `retired`; this ends 6 false cases a day and the `schedule_drift` case. |
| 2 | `local.financialfact-backfill` | `status held`, launchd 09:00 | `status='retired'`, `execution_mode='retired'`, `intended_schedule='{"kind":"none"}'` | Plist moved to `_retired-meridian/` 27 Nov; not loaded |
| 3 | `cf.meridian-entities-enrich.expbf` | no `observed_since` | add `"observed_since":"2026-11-22T05:50:00Z"` | 7 false `job_missed` cases (15–21 Nov) were for days before go-live |
| 4 | `local.entities-enrich-boost` | `installed_utc_offset "+01:00"`, `utc_targets ["10:50","16:50"]` | Remove `utc_targets` (stale since 25 Oct, and misleading); set `installed_utc_offset` to the offset at the next reinstall. Or `status='held'` if paused (§4). | The registry text claims 10:50/16:50Z; it fires at 11:50/17:50Z |
| 5 | `local.firds-weekly-seed` | `emitter_id NULL` | `emitter_id='firds-local'`, add `observed_since` = the first live slot | JOB-01 (§3) |
| 6 | `cf.meridian-entities-enrich.phase1` | active | none now; `held` if Phase 1 is retired (§4) | — |
| 7 | 28 `manual.*` one-off seed rows (e.g. `manual.gleif-seed-4a`, `gate1-*`, `seed-ops-tables`) | `status active` | `status='retired'` for completed one-offs (Founder list) | Noise only; no alerting effect |

**Case clean-up** (a console action, not a registry change). Resolve as "false positive (registry/labelling)":
- 73 boost `job_missed` cases (25 Oct → 1 Dec);
- 24 bootstrap `job_missed` cases (27 Nov 20:00Z onward);
- 7 expbf `job_missed` cases (15–21 Nov).

Review the rest on their merits:
- `EXC-S-763F2D4EEA43` (`schedule_drift`): close it after registry #1;
- the 2 bootstrap misses of 6 Nov 00:00Z and 04:00Z (around its redeploy);
- `EXC-S-AD855D22978A` (bootstrap `job_frozen`: true, it did no work);
- the 3 October boost misses.

`OPS_SWEEP_AUTORESOLVE` only resolves *replayed* missed slots, so it will not clear these.

## 6. The boost's `job_missed` false positives (MA-NOV-CARRY, 8–9 Nov)

**Cause: confirmed in code and data.**

`entities-enrich-boost-run.mjs:85` hard-codes `SCHEDULED_SLOT_HOURS_UTC = [10, 16]`, and `scheduledSlot()` (lines 106–117) labels each fire with the latest `10:50Z`/`16:50Z` at or before the fire time.

The install script converted 10:50/16:50 UTC into **local** launchd hours (11/17) using the BST offset at install time. Since 25 Oct (GMT), launchd fires at **11:50Z and 17:50Z**, but the runner still labels them `…T10:50Z` and `…T16:50Z`. The ledger shows this: the 1 Dec 11:50:05Z run has `detail.slot "2026-12-01T10:50Z"`.

`lateness.js` builds the expected slots from the registry's London schedule (`…T11:50Z`). It matches first on `r.slot === key`, and falls back to a time window **only for runs with no slot** (`!r.slot`). So every run is left unmatched, and every slot becomes `missed` once its 3 h grace passes.

**Evidence.**
- R03: 76 open boost `job_missed` cases. 73 of them, 2 a day from 25 Oct to 1 Dec, carry `11:50Z`/`17:50Z` keys. The 3 earlier `10:50Z` cases (7, 8, 12 Oct) are real (pre-reset).
- The same day's heartbeat log shows `start` and `success` delivered (HTTP 201) for every fire.
- The DST test (`lateness.test.mjs` §5) checks slot generation across 25 Oct, but **never matches a run that carries a stale slot label**. That is the gap.
- The "fired with the day over the 80k guard" part of the carry note is separate and benign. `headroom_80k` is informational; the gating headroom is against 100k (e.g. 29 Nov: writes 82,726, headroom 17,274 ≥ 5,000, so it fired).

**Fix (code, small).**
- Compute the slot from the local schedule at fire time: the latest London 11:50/17:50 at or before now, converted with `Intl`, as `lateness.js` `zonedToUtc` already does. Or omit `detail.slot` and let the time-window match work.
- Add a lateness test: "run labelled with the pre-DST UTC slot".
- The local replay in §7 shows the fix turns all 4 slots `on_time`.

## 7. JOB-05 — proving the sweep raises a case, without touching production

**Existing local suites.** They were run in a scratch copy of the repo outside the repo tree. They use in-memory `node:sqlite` with the real migrations, stubbed `fetch`, and local HTTP stubs; no network or remote D1.

| Suite | Result |
|---|---|
| admin-jobs-lateness 13 · boost-heartbeat-resilience (all) · cases-contract 66 · console-shell 12 · control-split 101 · dq-contract 68 · dq-page 19 · dq-seeds 32 · health-check 18 · heartbeats-contract 34 · invocations-subrequests 4 · lateness 42 · migration-m1 29 · ops-a 41 · ops-console 58 · patch-rel 8 · schedules-contract 24 · sweep-contract 27 · sweep-ext-contract 34 | **19 of 19 suites pass, 0 failures** |
| `ingest-contract.mjs` | **Not run.** It is a live contract test that needs `OPS_INGEST_URL/KEY` and posts to production. |

**Local replay (new, scratchpad only).** This feeds the **live** registry rows (R01) and runs (R04) into the real `App/Ops/src/lateness.js` `computeLateness`:

| # | Case | Result |
|---|---|---|
| A | Boost as live, 30 Nov–1 Dec | 11:50Z, 17:50Z, 11:50Z all **missed** (17:50Z pending): reproduces the false positives |
| B | Boost with the runner fix (slot = local slot) | all 4 **on_time** |
| C | Bootstrap as live (registry cron, no runs) | 6 of 6 four-hourly slots **missed** |
| D | Bootstrap with `intended {"kind":"none"}` | no slots |
| E | FIRDS as live (no emitter), no run on 29 Nov | **unobserved** (silent) |
| F | FIRDS with `emitter_id` set, no run | **missed**, so a sev2 case |
| G | expbf before go-live, no `observed_since` | 3 of 3 **missed** |
| H | expbf with `observed_since` | **unobserved** |
| I | Phase 1 live (3 days) | slots on_time; `job_state` **frozen**, so `job_frozen` fires |

**Coverage per monitored job class.**

| Class | `job_missed` | `job_failed` | `job_lost` | `job_frozen` | Gap |
|---|---|---|---|---|---|
| CF cron, Worker-emitted (holdings, seed, enrich ×3) | sweep-contract, replay C | heartbeats / cases-contract | lateness unit only (no sweep-level test) | sweep-ext-contract, replay I | No test for the "Phase 1 throws → expbf has no heartbeat" path (N1). No `job_lost` assertion through `/sweep`. |
| launchd local with emitter (boost, health-check) | lateness, health-check.test | boost-heartbeat-resilience | lateness `[lost]` | — | **No test for a stale slot label after DST** (§6) |
| launchd local without emitter (FIRDS) | — | — | — | — | Silent by design until JOB-01; then add a FIRDS heartbeat test modelled on boost-heartbeat-resilience |
| The sweep itself (health-check) | — | health-check.test (sweep unreachable → notify) | — | — | **No out-of-band watchdog.** Nothing can test "the sweep never ran". Needs a design decision (§11 F2). |
| Schedule drift (CF API) | schedules-contract | — | — | — | OK |

**How to prove the rest without production.**
- Extend `sweep-contract.mjs` with fixtures for: a stale-label boost run; FIRDS with an emitter and no run; expbf missed with Phase 1 failed; `job_lost` through `/sweep`.
- Optionally, a one-off replay harness that loads a read-only export of `ops_job_registry` and `ops_job_run` (≈ 1.1k rows) into local SQLite and runs the real `sweep()` against it, with stubbed analytics.

## 8. AUD-02 — cost: largest read and write consumers

Sources: `ops_job_run` end events from the last 7 days (R04), code, and prior reports. No Cloudflare analytics were called.

| Consumer | Reads | Writes | Basis |
|---|---|---|---|
| `expbf` back-fill (06:00, Tue–Sat) | **1,044,543 / 7 days** (114k–244k a run day) | **190,818 / 7 days** (≈ 37k a run) | ledger, measured |
| Holdings (Sun 04:00) | not reported | 81,149 (29 Nov) | ledger |
| **FIRDS seed** (Sun 11:00), 2 × `getCounts()` = 10 × `COUNT(*)` over 5 tables incl. `entity_master` (max id 711,387) and `entity_enrichment_queue` (max id 711,387) | **up to ≈ 1.5–3M on the same Sunday as holdings** (upper-bound estimate from max ids plus `instrument_master` ≈ 72.8k; not counted, since a count would breach the 50k cap) | ≈ 200–1,000 | code `firds-local-seed.mjs:156–163`; **verify first** with `meta.rows_read` logging. Replace with `MAX(rowid)` or deltas. |
| Enrich Phase 2/3 idle (3 calls a day) | ≈ 75k/day (est., §4) | 0 | code + R10 |
| Console **Health tab** poll `/api/ops-health` | 491 a call; worst case **144 polls a day ≈ 70.7k/day** per visible console | 0 | `ma-ops.js:14,204–220` (10 min, only while visible and on Health) |
| Console **Drift & Budget** tab: `openfigi-status` | **≈ 171k a load** (4 full `COUNT(*)`) | 0 | SEC report O2. No poll, but loaded on every tab open and refresh, and **anonymous** (SEC F4), so the worst case is unbounded |
| Health-check sweep (4 a day) | 613–667 a call ≈ 2.6k/day | 0–≈ 33 a call (raises) | ledger `detail.metrics.rows_read` |
| Phase 1 | ≈ 2–3k/day (est.) | 0 | §4 |
| entities-seed (Mon), boost, bootstrap | not reported | not reported | the emitters send nulls |
| holdings `GET /status` (2–4M a call) | **closed**: 401/410 since MA-DEC-SEC.FIX0.GO2 (`b12dc029`, 30 Nov) | — | GO2 report |

**Reading.**
- On a back-fill weekday, known reads are about 250–320k: 5–6% of the 5M/day allowance. That rises by 1.7× for every Drift-tab load.
- Sunday stacks holdings (about 81k writes) with FIRDS's `COUNT(*)` snapshots, which are an unmeasured but potentially multi-million read.
- The single cheapest large saving is replacing FIRDS `getCounts()`. Next is gating or caching `openfigi-status`, then pausing the boost.

## 9. AUD-03 — dead code and unused paths

| Item | Where | State | Recommendation |
|---|---|---|---|
| `MOVED_GET_PATHS` (302 to control for sprint-board, release-ledger, events, drift) | `App/Ops/src/ops-api.js:1008,1048` | The target now answers **410** (SEC.FIX0, control `0b832475`), so it is a dead redirect chain | **Remove** (ops redeploy; answer 410 directly or 404) |
| meridian-control `RETIRED_GET_PATHS` (410) and `LEGACY_POST_RE` (401) | `control-api.js:410–431` | Tombstones, 0 D1 | **Keep** to the end of December, then remove with the Worker |
| meridian-control admin POSTs (sprint-board, release-ledger writes) | `control-api.js:392–405` | Write to frozen legacy tables; no caller | **Remove**, then retire meridian-control entirely |
| Console CSP `connect-src https://meridian-control…` | `App/Ops/src/console-page.js:14,18`; `ma-data.js:177` comment | The console makes no control calls since MA-NOV-UI | **Remove** (and update `console-shell.mjs` `[M-1]`, which asserts the exact CSP) |
| Tables `sprintboarditems` (19 rows), `releaseledger` (12), `operationalevents` (13) | D1 (R06) | Frozen legacy; no reader | **Keep for now** (≈ 44 rows, negligible storage). Export to the repo, then drop in a schema CR (SEC F3 email-in-payload risk ends with the drop) |
| Seeder `App/Ops/seed-ops-tables.js` + registry `manual.seed-ops-tables` | repo + registry | Writes to retired tables, and its POST paths return 401 | **Remove** (and retire the registry row) |
| meridian-ops legacy POST 401 paths | `ops-api.js` | Tombstones | Keep until the next ops cleanup, then remove |
| meridian-bootstrap Worker (`4e417f40`) | deployed; every path 404; no cron | Complete since 2026-06-11 | **Delete the Worker** after the registry retire (§5 #1). Keep its source for history. |
| meridian-entities-delta (held, never ran) | deployed `47c216c0` | Unused, holds `RUN_AUTH_SECRET` | **Retire** (delete Worker) or keep if delta updates are planned in 2027. Founder call. |
| `App/Corporate Atlas/src/firds.js` + `wrangler-firds.toml` (unauth `/run`, SEC F8) | repo only; not deployed | Superseded by the local seed | **Remove**, or add auth before any redeploy |
| `13F Seed/seed-financialfact.js` (+ retired plist) | repo; plist in `_retired-meridian/` | Agent retired 27 Nov | **Keep the file** (13F history), mark it retired in the registry (§5 #2) |
| `ADMIN_EXCEPTIONS_SECRET` on entities-api; `__BOND_RUNNER_CLIENT_ID__` in `OPS_SERVICE_ACTORS` | secrets/config | Orphans (SEC F7, F10) | **Remove** in the same Ops cleanup packet |
| Console `OPS_CRON_SCRIPTS` | `ma-ops.js:630` | Already excludes bootstrap | Keep |
| Proxy `/api/ops-health` | proxy | Used (Health tab) | Keep (SEC-02 handles auth) |

## 10. AUD-05 — resilience: restore and rollback evidence

| Component | Restore / rollback mechanism | Documented? | Ever run? |
|---|---|---|---|
| **D1 `meridian-etf`** | Time Travel (point-in-time restore). Cloudflare documents it on all plans, with **7-day retention on Workers Free** (from Cloudflare's documentation; **not verified this session**, because Cloudflare API and dashboard calls are prohibited) | Mentioned only as a lookup tool (MA-SEP-016/017). **No restore runbook.** | **Not evidenced.** No restore or bookmark has ever been run. |
| D1 exports | `wrangler d1 export`; ad-hoc table exports exist (MA-OCT-006, 29 Sep; MA-OCT-013 R3; `logs/ma-sep-015b-pre-migration-backup-20260905-*.json`) | Per-packet only | **No scheduled export.** MA-OCT-013's delta check says deleted rows can only be reconstructed by hand. |
| D1 schema changes | rollback SQL files (e.g. `ma-nov-bond-idx1-rollback.sql`) | yes, per change | not run |
| **meridian-entities-api** | `wrangler rollback` | yes (each release) | **Evidenced:** MA-NOV-EXP.C1 rolled back to `4e7ee20b` on a cpuTime trigger |
| meridian-holdings | `wrangler rollback 888af088…` | yes (SEC.FIX0.GO2) | not run |
| meridian-control | `wrangler rollback c442209c…` | yes (SEC.FIX0.GO) | not run |
| meridian-entities-enrich | rollback `2e4c3fc6` / `5c64e54e` recorded (BFS.GO, BFS.ON) | yes | not run (no trigger fired) |
| meridian-bootstrap | rollback `b2ab8f09` or re-add the cron (PATCH.REL) | yes | not run |
| meridian-ops, -proxy, -13f, -filings, -entities-seed, -figi, -delta | `wrangler rollback` (generic) | **No per-Worker record** of the current rollback id in December records | not run |
| GitHub Pages | Switch the source back to `October-2026` `/docs` at `98e830e` | yes (CLAUDE.md) | not run |
| LaunchAgents | install, pause, resume, uninstall, status scripts per agent | yes | **Evidenced** in use (boost pause #2 ended 7 Nov; financialfact retired 27 Nov) |
| Ops cases / ledger | none beyond D1 | — | — |

**Verdict.**
- Worker rollback works and has been exercised once.
- **D1 has no tested restore path.** D1 is the single store for every domain, and Time Travel, if it is 7 days on Free, is the only safety net.
- Recommend a one-off drill on a **throwaway** D1 database, not `meridian-etf`:
  - `wrangler d1 time-travel info` and a bookmark restore;
  - a monthly `wrangler d1 export` of the small, high-value tables (ops_*, registry, entity_master deltas) to a local, non-iCloud folder.
- The drill needs its own CR.

## 11. Ranked findings

| # | Severity | Finding | Owner | Disposition |
|---|---|---|---|---|
| F1 | **High** | **The health-check sweep (the only alarm) unloads itself on 2026-12-31** (`check-pipeline-health.js:51,110`). After that, no job failure raises a case. | Ops Lead / Founder | **Fix now:** decide at C1b: extend the checkpoint (code edit) or accept a planned review. Do not let it lapse silently. |
| F2 | **High** | Nothing watches the watcher. The sweep runs only on the Founder's Mac; if the Mac is off or the agent fails, nothing alerts, and the only alert surface is a local banner. | Ops Lead | **Schedule:** a dead-man check inside Cloudflare (e.g. the holdings or enrich Worker raises `sweep_stale` when no health-check end event exists for over 12 h), with no new cron (4 of 5 in use) |
| F3 | **High** | FIRDS weekly seed is silent (no emitter); 5 failures in a row went unnoticed in Oct | Data-Identity Lead + Ops | **Fix now:** JOB-01 (§3) plus registry #5; needs the `OPS_INGEST_KEYS` secret change CR |
| F4 | **Medium** | 104 of 137 cases are false `job_missed` positives: boost slot label 73, bootstrap registry 24, expbf `observed_since` 7. There is a banner on almost every sweep (alert fatigue), and real boost misses are masked. | Ops Lead | **Fix now:** boost runner slot fix (§6), registry #1, #3, #4, case clean-up |
| F5 | **Medium** | Enrich Phase 1 head-of-queue stall (0 of 2,600 attempts in 26 days); Phase 2/3 idle since 9 Nov; the boost spends ≈ 50k reads/day on nothing (est.) | Entities Lead | **Fix now:** pause the boost. **Schedule:** Phase 1 `retry_after` fix, and a decision on the 911 failed-with-ISIN rows. |
| F6 | **Medium** | FIRDS `getCounts()` runs 10 × `COUNT(*)` over tables of up to ≈ 711k rows each Sunday: possibly 1.5–3M reads on holdings day (estimate, unmeasured) | Data-Identity Lead | **Schedule:** measure with `meta.rows_read`, then replace with deltas or `MAX(rowid)` |
| F7 | **Medium** | No tested D1 restore and no scheduled export; Time Travel retention on Free (7 days per Cloudflare's docs) is unverified here | Ops Lead / Founder | **Schedule:** a restore drill on a throwaway DB, plus a monthly export (CR) |
| F8 | Medium | `openfigi-status` costs ≈ 171k reads per Drift-tab load and is anonymous (SEC F4) | Ops Lead | **Schedule** with SEC-02 (gate + cache) |
| F9 | Low | 5 of 8 emitting jobs report no `rows_read`/`rows_written` (phase1, phase23, seed, boost, bootstrap), so cost attribution is blind | Ops Lead | **Schedule:** add `meta` totals to the end events |
| F10 | Low | Stale registry rows (financialfact `held`, 28 one-off `manual.*` `active`) | Ops Lead | **Schedule** (§5 #2, #7) |
| F11 | Low | Dead paths: ops `MOVED_GET_PATHS`, control admin POSTs, console CSP control allowance, seeder, bootstrap and firds Worker source | Ops Lead | **Schedule:** one Ops cleanup packet (§9) |
| F12 | Info | Positives: 19 of 19 local Ops suites pass; cron slots 4 of 5 match the tomls; no lost runs (every start has an end); `job_frozen` correctly caught Phase 1; the entities-api rollback has been exercised; holdings `/status` is closed | — | — |

## 12. Query ledger

How to read it:

- Every query was a single `SELECT` run through a scratchpad helper. The helper refuses non-SELECTs, any estimate above 50k, and any query that would push the total past 120k. It sets a stop flag on actual > 2× estimate **and** > 1,000, or on > 50k.
- `EXPLAIN QUERY PLAN` ran first each time (0 rows).
- Two attempts failed at prepare and read nothing: R01's first try (wrong column name) and an `sqlite_stat1` probe (not readable through D1). Neither reached the ledger.

| # | Time (UTC) | Est. | Plan | rows_read | Running |
|---|---|---|---|---|---|
| R01 | 18:47:04 | 60 | SCAN ops_job_registry | 52 | 52 |
| R02 | 18:47:34 | 10 | 4 × MAX(id) SEARCH (ops_exception, ops_job_run, ops_case_event, ops_job_pause) | 4 | 56 |
| R03 | 18:47:44 | 150 | SCAN ops_exception (< 50k, allowed) | 137 | 193 |
| R04 | 18:47:56 | 1,100 | SCAN ops_job_run (< 50k, allowed) | 1,003 | 1,196 |
| R05 | 18:48:25 | 400 | SCAN sqlite_master (schema for queue, holdings indexes, legacy tables) | 167 | 1,363 |
| R06 | 18:48:38 | 6 | 6 × MAX(rowid) SEARCH (queue, legacy tables, entity_pipeline_state) | 6 | 1,369 |
| R07 | 18:48:51 | 8,010 | COVERING INDEX idx_enrich_queue_status, 4 capped counts (4k/2k/1k/1k) | 6,221 | 7,590 |
| R08 | 18:49:03 | 6,100 | INDEX idx_enrich_queue_status, first 3,000 pending/failed rows, GROUP BY | 6,003 | 13,593 |
| R09 | 18:49:26 | 120 | SCAN sqlite_master (entity_master indexes) + MAX(entity_id) | 168 | 13,761 |
| R10 | 18:49:33 | 20,002 | COVERING INDEX idx_entity_master_phase3 (lei > ?), LIMIT 20,000 | 17,169 | **30,930** |

- No actual exceeded its estimate.
- No correlated per-fund subquery was run.
- No query touched `fund_holdings_monthly` or `entity_exposure_monthly`.

## 13. Not delivered, and non-actions

**Not delivered.**
- The real FIRDS `getCounts()` read cost (it would need `COUNT(*)` over about 711k-row tables, above the 50k cap). Get it from `meta.rows_read` in the next FIRDS run.
- Exact pending-queue size (capped at 4,000).
- Time Travel retention on this account (needs the dashboard or API, which are prohibited).
- `ingest-contract.mjs` (live).

**Non-actions.**
- No D1 write, `--file` or PRAGMA. No `/run` or replay against production. No deploy, rollback or secret change.
- No `launchctl load`, `unload`, `bootout` or `kickstart`, and no pause or resume script. LaunchAgents were inspected with `launchctl list|print` and plist reads only.
- No registry, cron or toml change. No Cloudflare API or analytics call.
- No `.env*` read; plists were read for schedule and paths, and environment *keys* only.
- No git write. No subagent.
- Test suites ran in a scratchpad copy of the repo (excluding `.git`, `.env*`, logs and `13F Seed/gleif-seed.js`); the helper, raw outputs and replay harness are in the session scratchpad, outside the repo.
- **Files written: this report only.** Status files, board, factory files, LANE_OPENER files and Main Lane records were not touched. `13F Seed/gleif-seed.js` was not opened.
