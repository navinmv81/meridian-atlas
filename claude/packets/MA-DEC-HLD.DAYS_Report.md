# MA-DEC-HLD.DAYS — Report (holdings Sun/Wed/Fri, per-day budgets, top funds first, batch cap — build only)

```text
PACKET:     MA-DEC-HLD.DAYS · Control v1 (6bd31e72…1b8e) · Task v1 (268cc495…bb8) — both verified against _Status.json
RUN:        r-20261205T205941Z-f773 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   Engineering Lead under ETF PL domain rules; Entities PL view for the expbf skip days (§5)
WINDOW:     Sat 5 Dec 2026, 20:59Z → 21:20Z. EXPLAINs 21:06Z (Saturday, outside every freeze window)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD f9cb3ddd9725…74e6 = origin (ls-remote) · 7 pins matched
COMMIT:     a3473f1237ded543bae866352a305e772e2a87a6 (parent f9cb3dd) = origin/December-2026 (ls-remote after push)
D1:         3 EXPLAIN QUERY PLAN statements, 0 rows read, 0 written. No table read or write.
DEPLOYED:   nothing. No cron change on Cloudflare, no secret, no other Worker or route.
OUTCOME:    built, tested, committed and pushed; ready for MA-DEC-HLD.DAYS.REVIEW
```

## 1. Summary

- **Cron:** `App/ETF Refresh/wrangler-holdings.toml` now reads `crons = ["0 4 * * sun,wed,fri"]`. It is still one trigger, so the account stays at 4 of 5. Only named days are used.
- **Per-day write limit:** `DAILY_WRITE_LIMIT` is replaced by `DAILY_WRITE_LIMITS`, indexed by UTC weekday (`getUTCDay()`, 0 = Sunday). Sunday stays at 80,000. Every other day is 55,000: Wed/Fri are scheduled runs, and other days apply only to a manual `/run`. The limit is threaded through the run-level, per-fund, mid-loop and pre-header checks, and through the counter date.
- **Account-level guard:** the guard is the shared `writes_today_<date>` counter, which entities-seed also increments. On top of that, the limits are fixed with the margins shown in §3. `d1-today` was **not** used: it goes behind Access at go-live step E (§7 F3).
- **Proof:** the budget proof (§3) shows writes under 100k with an explicit margin on every day, and reads under 5M on every day. Sunday has the smallest write margin, ≈ 10k; it is unchanged from today.
- **expbf skip days:** expbf now skips Wednesday and Friday as well, giving `SKIP_UTC_DAYS = [0, 1, 3, 5]`, so it never shares a day with holdings (§5).
- **Tiering:** a tier phase visits the top 50 funds first, up to 10 per run, and only those whose next quarterly filing should already be public. The series cursor then continues. A run still starts at most 20 funds in total. The cursor, hold-on-partial, stall breaker, latest-only and header invariants are unchanged; the existing suites pass (§4).
- **Batch cap:** `MAX_BATCHES_PER_RUN` goes from 35 to 88, re-derived from the settled subrequest model (Q2) and the write guard. The header comment `:9–15` is corrected (§6).
- **Projection:** the top 50 are current by about Sun 3 Jan, roughly 2.5 weeks after go-live. All funds are current by about 17 Feb. A full sweep takes 11.4 weeks, so the pipeline keeps pace (§8).
- **Go-live items:** four need action at go-live and are listed in §7. **F1** Ops `jobState` would raise false "frozen" cases while tier runs leave the cursor in place. **F2** the registry schedule for holdings must change. **F3** Access breaks expbf's analytics input. **F6** rolling back the Worker does not roll back the cron.

## 2. What changed (commit a3473f1)

| File | Change |
|---|---|
| `App/ETF Refresh/wrangler-holdings.toml` | `crons = ["0 4 * * sun,wed,fri"]` plus a 3-line comment citing DML-1202-1. No other line changed (diff checked). |
| `App/ETF Refresh/src/holdings-pipeline.js` | Item 2: `DAILY_WRITE_LIMITS` and `dailyWriteLimit(now)`; `runHoldingsPipeline(env, { measure, now })` uses that day's `{ limit, day }`; `processEtfHoldings`/`storeHoldings` take a `budget` param, defaulting to now; the counter helpers take the day. Item 5: tier phase plus cursor walk (§4). Item 6: `MAX_BATCHES_PER_RUN = 88` and the new header. Event: `tier` (≤ 10 tickers) and `metrics.write_limit` added **inside `detail` only**. |
| `App/Corporate Atlas/src/exp-backfill.js` | `SKIP_UTC_DAYS = [0, 1, 3, 5]` and its comment. Nothing else. |
| `App/ETF Refresh/tests/holdings-days.test.mjs` | **New**, 10 tests (§4). |
| `App/ETF Refresh/tests/holdings-cursor.test.mjs` | The harness runs on a fixed Sunday (`now` = 2026-12-20T04:00Z, counter key of that day), because the limit now depends on the weekday. Before this, the suite read the real clock. Big-fund sizes are derived from `MAX_BATCHES_PER_RUN × 100`: 4000 becomes CAP + 500 and 7200 becomes 2 × CAP + 200, so each hold/resume test keeps its shape. The subrequest probe allows +2 D1 calls (tier read and tier-state write), asserts the big partial run is < 1,000 D1 calls, and asserts it makes exactly 2 fetches. No assertion about the cursor, hold, stall, header or latest-only logic was changed. |
| `App/Corporate Atlas/tests/exp-backfill.test.mjs`, `exp-backfill-wiring.test.mjs` | Wednesday and Friday are now `out_of_window`. Run-day examples moved from Wed to Thu, and the B9 day list to Tue/Thu/Sat. B7's run token date moved to 20261126, since the test now runs on Thu. |
| `App/ETF Refresh/uit/tests/uit-build.test.mjs` | Re-pinned: sixth accepted state `DAYS_PIPELINE_SHA b7fe190b…69c9`, slice `d451ed33…59f0`, and a check that the slice equals the COST slice `6e74ab15…e9ee8d` once exactly the budget threading is undone (§4.4). |
| Main Lane records (pinned, unedited) | `December_Decisions_Log.md`, the four OPS.SECURE.REVIEW files, and OPS.SECURE Report and Status: all seven sha256 values matched the Task before `git add`. This Control and Task were also committed. |

`git add` named every path. There was no `-A`, `.`, directory add, amend or force push.

## 3. Budget proof (item 3) — per UTC weekday

**Sources.**
- Holdings: guard 80k/55k. Overshoot: observed Sunday counters ran 80,361–81,809 at c = 11 (DATA2 §7.1), so the overshoot was ≤ 1,809. At c ≈ 9.0 (COST.BUILD) one batch is ≤ 900 writes plus the header. I allow **2,000**, plus **500** for the state and counter upserts the counter does not count (≈ 2 rows each, ≈ 90 batches + ≈ 25 state saves + the tier state).
- expbf: measured 190,818 writes over 7 days, about 37k per run (ASSESS.OPS §8). It is bounded by `B = min(cap 40k, 60,000 − U)`, `HARD_CEILING` 50k, `OVERRUN_FACTOR` 1.25 (code).
- entities-seed: empirical worst case ≈ 61.4k (`entities-enrich.js` comment); Monday counters show 34–37k (DATA2 §7.3).
- enrich: Phase 1 ≤ 100 rows a day (ASSESS.OPS §4); Phase 2/3 has made 0 progress since 9 Nov. I allow 1k + 2k.
- FIRDS: 200–1,000 (ASSESS.OPS §8); OPS.JOBS measured tens of rows.
- Ops ingest, sweep and dead-man: sweep 0–33 writes a call × 4 (ASSESS.OPS §8); events ≈ 25 a day × ≤ 10; SECURE dead-man 0 writes normally. I allow 600.
- Exposure meter: 2 writes per admitted miss, 0 per refusal (EXPOSURE3.REVIEW). Admitted misses ≤ the day's budget ÷ the per-miss floor, and the `lm` pass alone reads ≈ 1.5–2k rows a miss, so ≤ ≈ 1,250 misses a day. I allow 2,500.
- Site and admin writes (entities-api exceptions, openfigi snapshot ≤ 2 rows a day): allow 200.
- Manual production work is governed by the 58k rule (no Sunday D1 work).

### 3.1 Writes (hard limit 100,000)

| Writer | Sun | Mon | Tue / Thu / Sat | **Wed / Fri** |
|---|---|---|---|---|
| holdings guard + overshoot + uncounted | **80,000 + 2,000 + 500** | 0 (no cron) | 0 (no cron) | **55,000 + 2,000 + 500** |
| entities-seed (Mon 04:00) | — | ≤ 61,400 | — | — |
| expbf (06:00) | 0 (skip) | 0 (skip) | ≤ 75,000 total-day bound* | **0 (skip, §5)** |
| enrich Phase 1 + Phase 2/3 | ≤ 3,000 | ≤ 3,000 | (inside *) + 3,000 | ≤ 3,000 |
| FIRDS (Sun) | ≤ 1,000 | — | — | — |
| Ops ingest/sweep/dead-man | ≤ 600 | ≤ 600 | ≤ 600 | ≤ 600 |
| Exposure meter | ≤ 2,500 | ≤ 2,500 | ≤ 2,500 | ≤ 2,500 |
| Site/admin | ≤ 200 | ≤ 200 | ≤ 200 | ≤ 200 |
| **Total (worst case)** | **≈ 89,800** | **≈ 67,700** | **≈ 81,300** | **≈ 63,800** |
| **Margin to 100k** | **≈ 10,200 (10%)** | ≈ 32,300 | ≈ 18,700 | **≈ 36,200 (36%)** |

\* expbf's own guard holds the account at ≤ 60,000 + 25% of the last batch: U + 1.25 × B with B ≤ 60,000 − U, so ≤ 75,000. This applies while its analytics input works; after go-live step E it skips (F3).

**Reading.**
- **Sunday is unchanged** from today: same 80k guard, same writers, and the boost is paused, so the margin is the one already in production.
- **Wed/Fri** reach about 64k with the expbf skip. **Without** the skip, a lagged analytics reading could let expbf add up to about 50k after holdings: 57.5 + 50 + 6.3 ≈ 114k, **over 100k**. That is the reason for §5.
- **Go-live day** (Thu 17 Dec, manual `/run`) is an expbf day: see F4.
- **Pre-04:00 writes:** there is no scheduled writer between 00:00 and 04:00Z (sweep slots 08/12/18/22 London; boost paused; bootstrap cron removed), and the meter and site writes are inside the day totals above.

### 3.2 Reads (hard limit 5,000,000)

Holdings per run, upper bound:
- list query ≈ 0.5k (`idx_etf_master_nport`, ≈ 264 rows ×2);
- state ≈ 8;
- tier headers ≈ 1.5k (≈ 735 headers ×2);
- `coverage_depth` `COUNT(DISTINCT)` over the funds completed this run, ≤ (8.9k rows this run + one resumed fund ≤ 17.4k) × ≤ 5 stored months ≈ 132k;
- "already complete" `COUNT(*)` for current funds the cursor re-checks, ≤ the 20 largest funds' rows ≈ 120k (17 large funds = 50.4% of 237k, DATA2).

That gives ≈ **0.26M** per run at most; a typical run is far lower. The exposure meter ceiling is budget + 1 reserve: **3.25M Mon–Sat, 1.75M Sun** (EXPOSURE3.REVIEW N1). Refusals add ≤ 0.2M (EXPOSURE3 D6).

| Reader | Sun | Mon | Tue/Thu/Sat | Wed/Fri |
|---|---|---|---|---|
| Exposure meter (budget + 1 reserve) + refusals | 1.75M + 0.2M | 3.25M + 0.2M | 3.25M + 0.2M | 3.25M + 0.2M |
| holdings (bound) | 0.26M | — | — | 0.26M |
| expbf (`EXPBF_MAX_ROWS_READ_PER_RUN`; measured 114–244k) | 0 | 0 | ≤ 0.30M | 0 |
| FIRDS (measured ≈ 401k old code; ≈ 212 new, OPS.JOBS) | ≤ 0.40M | — | — | — |
| enrich (boost paused: Phase 1 ≈ 3k + Phase 2/3 ≈ 25k, est.) | 0.03M | 0.03M | 0.03M | 0.03M |
| Ops (Health poll ≤ 70.7k, sweep 2.6k, dead-man 30, openfigi capped) | 0.074M | 0.074M | 0.074M | 0.074M |
| Site, non-exposure (**estimate, unmeasured**) | 0.30M | 0.30M | 0.30M | 0.30M |
| entities-seed (**not reported**, see F7) | — | ? | — | — |
| **Total** | **≈ 3.01M** | ≈ 3.85M + seed | ≈ 4.15M | **≈ 4.11M** |
| **Margin to 5M** | ≈ 1.99M | — | ≈ 0.85M | **≈ 0.89M (18%)** |

**Reading.** Wed/Fri reads do not rise: holdings (≤ 0.26M) takes the place of expbf (≤ 0.30M) on those days. Monday is not a holdings day and this packet does not change it. Its seed reads are unmeasured (F7).

## 4. Tiering (item 5) and the invariants

### 4.1 Definition

- **Most used / largest.** Rank by `etf_master.net_assets`. When that is NULL (≈ 155 funds), use the newest stored header's `net_assets`, which is the NPORT-P netAssets the writer stores. A fund with neither ranks last. Ties keep the list order.
- **Tier.** The top `TIER_SIZE = 50` funds.
- **Due.** A tier fund is due when it has a stored header with month M and the date is on or after the end of month M + 3 plus `TIER_PUBLIC_LAG_DAYS = 60`. That is when the next quarterly public NPORT-P should be out (DATA2 §5). For example, M = 2026-06 is due from 29 Nov, and M = 2026-09 from 1 Mar 2027.
- **Never-stored funds.** Funds with no stored header are left to the cursor.
- **Per run.** At most `TIER_MAX_PER_RUN = 10` due tier funds are visited first: a tier fund held partial last run comes first, then the rest largest first.
- **Recheck.** A tier fund that is done or errored is recorded as checked. The tier does not visit it again for `TIER_RECHECK_DAYS = 7`, so a late filer costs one discovery fetch a week.
- **State.** One row, `etf_tier_state = {"c":{series:date},"h":series}`. It is read in the existing cursor `IN` query (+0 statements) and written once per run only when it changed (+1). Entries outside the tier or older than 7 days are dropped.
- **Cost.** One new read per run (`TIER_HEADERS_SQL`).

### 4.2 Run order

1. The tier phase visits up to 10 due tier funds, each behind the same per-fund write guard.
2. The cursor phase then walks from the cursor:
   - Funds this run already finished are passed and count as moved past.
   - New funds start only while nothing is held, the guard allows it, and **total funds this run ≤ `PIPELINE_BATCH_SIZE` (20)**. That keeps fetches ≤ 20 × 2 + 2 = 42.
   - The first unfinished fund stops the walk, and the cursor stays on it.

### 4.3 Why a pass still visits every fund

1. The cursor phase always gets ≥ 10 of the 20 slots, unless the write guard or a hold ends the run.
2. Tier work is finite. Each tier fund is visited by the tier at most once per 7 days unless it is held. A held fund is resumed, and either finishes or stalls after 3 zero-progress runs. Once done, a fund is not due again until its next quarter, about 13 weeks.
3. Per quarter, therefore, the tier adds at most the top-50 newest filings (≈ 58.7k rows, ≈ 2.5 weeks of capacity). For the rest of the quarter the whole budget goes to the cursor.
4. Test DAYS (5) checks this. There are 60 funds, all due, none with a newer filing. Every fund is visited and the pass completes, with 10 tier funds on each of Sun/Wed/Fri.

### 4.4 Guarantees kept

| Guarantee | How | Evidence |
|---|---|---|
| Series cursor (`etf_cursor_series`) | Resolution unchanged (`resolveCursor`). Positions moved past stay contiguous, because the walk stops at the first unfinished fund. A tier hold leaves the cursor where it was. | cursor suite (a)–(c), (g); DAYS (4), (6) |
| Hold-on-partial | A held fund (tier or cursor) ends the run with its resume key. A tier hold is recorded in `h` and resumed first. | (a), COST (2), UIT (3); DAYS (3), (6) |
| Stall breaker | Same count per series. A stalled **tier** fund is recorded as checked, and the cursor moves past it only if it is the cursor's fund. | (d), UIT (3); DAYS (7) |
| Latest-only | `processEtfHoldings` per-month logic unchanged (lookback 1) | (f) |
| Header invariant | `storeHoldings` write statements and their order are unchanged. The slice differs from COST's **only** by the budget threading, and the UIT guard checks that by undoing exactly those edits. | COST (1)–(7); uit-build re-pin |

**UIT guard negative experiments:**
- **N1:** appending 1 byte to `holdings-pipeline.js` makes the guard fail, 11 pass and 2 fail. The file was then restored from a byte copy, and the sha re-checked as `b7fe190b…`.
- **N2:** changing the INSERT's `'complete'` to `NULL` in the slice breaks both the DAYS slice pin and the undo-equals-COST check. This was computed on a copy; the file was not touched.

## 5. expbf skip days (item 4) — Entities PL view

**Choice: skip Wednesday and Friday** (`SKIP_UTC_DAYS = [0, 1, 3, 5]`). Reasons:

1. **Budget (§3.1).** On Wed/Fri the only path over 100k is expbf running after holdings while its analytics `U` lags (25–30 min, ML-1012-1), for example after a late or manual holdings run. The skip removes that path.
2. **N6 correctness.** No candidate → batch race can happen against a month that holdings is re-fetching, because they never share a day.
3. **Nothing lost.** With holdings at 57.5k, expbf's own guard would skip Wed/Fri anyway (60,000 − U < `MIN_ROOM` 5,000). The skip turns a `budget` skip into a clean `out_of_window`, which Ops already handles: the step runs and reports daily.
4. **Throughput.** After the back-fill ends (≈ 10–11 Dec, on the old code), steady state is at most 21k new holdings rows a week. At the measured ≈ 2.3 writes per snapshot holding (37k / 16.1k), that is ≈ 49k expbf writes a week over Tue/Thu/Sat, about 16k a run, under the 40k cap.

**Dry run of meridian-entities-enrich: done.** The bundle carries `SKIP_UTC_DAYS = [0, 1, 3, 5]`. Bindings are unchanged (DB, OPS_INGEST_URL, OPS_EMITTER, OPS_D1_TODAY_URL), and the enrich toml is untouched.

## 6. Batch cap (item 6)

**Model (CURSOR.REVIEW Q2).**
- **fetch:** 50 per invocation. It is ≤ 20 funds × (1 discovery + 1 XML) + 2 heartbeats = 42, unchanged.
- **D1 binding calls:** 1,000 per invocation (internal services).

**Per run.** Each 100-row batch is 3 D1 calls and ≈ 900 writes (c = 9.0). The write guard ends a run after ≈ 89 full batches on Sunday and ≈ 61 on Wed/Fri. That gives `MAX_BATCHES_PER_RUN = ⌊80,000 ÷ 900⌋ = 88`: it never binds before Sunday's guard, and on Wed/Fri the guard binds first.

**D1-call bound.** At a pessimistic c = 8: 9 fixed + 2 tier + ≈ 12 × 20 per fund + 3 × (100 full + 20 partial) batches ≈ **611 < 1,000**. Measured in the harness, the big partial run is **284** D1 calls plus 2 fetches (it was 124 at cap 35). Two complete funds: 20 (was 19). Two new funds: 51 (was 49). Empty run: 9.

**Effect.** One fund can now take a full Sunday, 8,800 rows. That removes CURSOR.REVIEW's "head-held runs use ≤ 40% of the guard" loss. The header comment `:9–15` is rewritten, and the stale "subrequest limit" comment in `storeHoldings` is corrected.

## 7. Findings for the review and the go-live (not fixed here; outside this packet's write paths)

| # | Severity | Finding | Owner / where |
|---|---|---|---|
| **F1** | **Go-live condition** | **Ops `jobState()` false "frozen"** (`App/Ops/src/lateness.js:196–203`, and the same logic in `sweep-ext.js` `frozenBranches()` and `etf-cycle.js` `frozen`). It flags three done runs with the same `cursor_after` and no held-with-progress. A run whose budget goes to tier funds (most runs in the first ≈ 2.5 weeks) can finish 10 funds and leave the cursor where it was. Fix: like CURSOR.REVIEW C1, exempt runs with `detail.tier` non-empty and `items_progressed > 0`. | Ops packet before or with the go-live |
| **F2** | **Go-live condition** | **Registry schedule.** `ops_job_registry` `cf.meridian-holdings.intended_schedule` is `{"exprs":["0 4 * * sun"]}` (registry-load-2026-10-12). Wed/Fri runs would be unmatched, and a **missed** Wed/Fri run would never alarm. Update to `"0 4 * * sun,wed,fri"` with a guarded registry write in the go-live. | Main Lane go-live (registry writes) |
| **F3** | **High (cross-packet)** | **Access step E breaks expbf's analytics input.** The OPS.SECURE runbook puts `GET /api/ops/cf/d1-today` behind Access (302 for anonymous callers). entities-enrich calls it anonymously (`analyticsWritesToday`). The 302 is followed to the login page, `r.json()` throws, and the result is `null`. Phase 1 then falls back to the counter, which is fine. **expbf gets `U = null` and skips with `budget` on every run day: the exposure refresh stops.** It fails closed (no budget risk), but it is a functional regression. Options: a service token or bypass for the Worker caller, or an expbf fallback. This is also why holdings does not use d1-today. | Ops/Entities, before go-live step E |
| F4 | Medium | **Go-live day manual `/run` (Thu 17 Dec) is an expbf day.** The holdings guard counts only `writes_today_*`, not expbf. Under the 58k rule, check the account's writes (console Drift & Budget, `d1-today` with Access) before the run, or pause expbf for 17 Dec (`ops_job_pause`). | Go-live runbook |
| F5 | Medium | **Cron syntax is validated only at deploy.** A dry run does not send triggers. If Cloudflare rejects `sun,wed,fri` (code 10100, precedent 30 Aug), the deploy fails and the old trigger stays. Go-live check: the schedules API shows `0 4 * * sun,wed,fri`. Locally the expression parses with the Ops Cloudflare-semantics parser to Sun/Wed/Fri 04:00 (DAYS (9)). | Go-live |
| **F6** | **Go-live condition** | **Rollback.** `wrangler rollback` restores code, not cron triggers. Rolling holdings back while the trigger is still `sun,wed,fri` would run the **old** code, with an 80k guard, on Wed/Fri. A rollback must also redeploy the trigger `0 4 * * sun` (or put the cron back through the schedules API). `etf_tier_state` is ignored by older code, so it is harmless. Also revert `SKIP_UTC_DAYS` if expbf is rolled back alone. | Go-live runbook |
| F7 | Low | Monday's entities-seed reads are not reported, so the Monday read total is unproven. This packet does not change Monday. | Ops |
| F8 | Info | CLAUDE.md Environment Truth ("holdings 1" cron, Sunday) should record Sun/Wed/Fri at go-live. This packet may not edit CLAUDE.md. | Main Lane |
| F9 | Info | `firds-ops-seed.test.mjs` failed once (1 of 9) in the first full run, then passed 9/9 twice. It shells out with real timings, so it looks flaky. It is unrelated to this change. | — |
| F10 | Info (process) | To measure the subrequest baseline I ran `git stash` / `git stash pop` once. That also stashed the Main Lane's uncommitted tracked files (decisions log, control-tower, transitions, board) for a few seconds. They were restored at once: `git stash list` is empty, the decisions-log pin sha `4246f57d…` matched, and transitions and the lease were intact. Later baselines used `git show f9cb3dd:<file>` into the scratchpad. | — |

## 8. Projection (item 7)

**Basis.**
- c = 9.0 writes per holding (COST).
- Per run, (limit − 1k state and headers) ÷ 9: Sunday ≈ 8.8k rows, Wed/Fri ≈ 6.0k. That is ≈ **20.8k rows a week**.
- Backlog from DATA2 §5 (1 Dec, latest-only): top-50 58,717 rows; all funds 206,430 rows. Two old-code Sundays (6, 13 Dec) take ≈ 14.6k from the tail, since the cursor is at pos ≈ 163+. They do not touch the top 50.
- The first run on the new code is the manual go-live run on Thu 17 Dec (55k).

| Milestone | Date | Weeks after 17 Dec | D1b (as adjusted, DML-1203-8) |
|---|---|---|---|
| Top 50 current (latest filing) | **≈ Sun 3 Jan** | ≈ 2.4 | 2–3 weeks ✔ |
| Top 50 incl. the 2026-10 period wave (≈ 1/3 of them, public ≈ 30 Dec, ≈ +19.6k rows) | ≈ Sun 10 Jan | ≈ 3.4 | — |
| All funds (each newest filing stored at least once) | **≈ Wed 17 Feb** | ≈ 9 | ≈ early March ✔ (about 2 weeks earlier) |
| Full sweep length (V = 237,261 rows) | 11.4 weeks | — | keeps pace (≤ 13) ✔ |

These are **estimates.** They are capacity-bound, assume EDGAR availability, and use DATA2's backlog as of 1 Dec. The tier changes the order, not the total, so the all-funds date depends only on capacity. Under the go-live pause in F4 the first run would slip a day.

## 9. Tests

| Suite | Result |
|---|---|
| `App/ETF Refresh/tests/holdings-days.test.mjs` (new) | **10/10.** (1) limits by weekday incl. UTC edges; (2) guard at the limit, Wed vs Sun, counter key = run day, mid-batch stop; (3) Wed mid-fund stop and resume; (4) tier order, NULL net_assets fallback, not-due and never-stored left to the cursor, 20 funds a run, detail ≤ 2 KB; (5) full-pass coverage and the 7-day recheck; (6) tier hold resumed first, cursor untouched; (7) tier stall; (8) helpers, due dates, garbage state; (9) cron line: one trigger, named days, parses to Sun/Wed/Fri 04:00; (10) expbf skips every holdings day. |
| `holdings-cursor.test.mjs` | **21/21** |
| `uit/tests/uit-build.test.mjs` | **13/13** (re-pinned; negative experiments in §4.4) |
| `exp-backfill.test.mjs` / `exp-backfill-wiring.test.mjs` | **21/21 / 7/7** |
| **All 49 test files in the repo** | **450 pass, 1 fail.** The fail is the known `ops-a` `[REL.GO M-2] docs/ mirror` (`ma-etf.js`, `ma-ops.js`), cleared by `generate-docs` in the go-live. |

**Mutation check against `f9cb3dd`** (old files from `git show` into the scratchpad):
- `holdings-days` on the old pipeline: **9 of 10 fail**. Only (10) passes, because it reads `exp-backfill.js` and not the pipeline.
- Old `exp-backfill.js`: `SKIP_UTC_DAYS [0,1]`, Wednesday not a skip day, so (10) would fail.
- Old toml: `["0 4 * * sun"]`, so (9) would fail.
- Edited cursor suite on the old pipeline: 5 of 21 fail, namely (d), (h), COST (5), COST (6) and UIT (3). All of them preset the run-day counter, which the old code keys by the real date.

## 10. Checks (three-point check)

**(1) Index audit.** EXPLAIN QUERY PLAN on live `meridian-etf`, Sat 5 Dec 21:06Z. 3 statements (≤ 30), **0 rows read** each.

| Query | Change | Live plan |
|---|---|---|
| list (`etf_master`) | `net_assets` added to SELECT | `SEARCH etf_master USING INDEX idx_etf_master_nport (has_nport=?)` + `USE TEMP B-TREE FOR ORDER BY`, same as before |
| state `IN (…)` | `etf_tier_state` key added | `SEARCH holdings_pipeline_state USING INDEX sqlite_autoindex_holdings_pipeline_state_1 (key=?)` |
| `TIER_HEADERS_SQL` (new) | `SELECT series_id, MAX(report_month), net_assets FROM fund_snapshot_monthly GROUP BY series_id` | `SCAN fund_snapshot_monthly USING INDEX idx_snapshot_series` |

**(2) Single-execution read estimate.** List ≈ 0.5k; state ≈ 8; tier headers ≈ 1.5k (≈ 735 headers × 2, + ≈ 0.5k a quarter). All are well under 50k.

**(3) Per invocation and per day.** Per run: writes ≤ limit + 2.5k; D1 calls ≤ ≈ 611 (< 1,000); fetches ≤ 42 (< 50); reads ≤ ≈ 0.26M. Per day: §3.

**Dry runs** (`wrangler deploy --dry-run`):
- **meridian-holdings:** bindings `DB (meridian-etf)`, `OPS_INGEST_URL`, `OPS_EMITTER ("holdings-cf")`, unchanged. The toml diff is the cron line plus comment only.
- **meridian-entities-enrich:** see §5.

## 11. Non-actions

- No deploy, no Cloudflare cron change, no D1 table read or write (3 EXPLAINs only), no secret.
- Not touched: `.env*`, other Workers or routes, the exposure route, R-EXP1, the front end.
- Not edited: Status, board, Tower, LANE_OPENER, config and Main Lane records (pinned files committed unedited).
- No subagent. No amend, reset, rebase, pull, force or delete.
- `13F Seed/gleif-seed.js` and `_to_delete/` were not opened.
- Scratch files (old-file copies, dry-run bundles, test lists) are in the session scratchpad, outside the repo.
- This report is the only file written after the commit.
