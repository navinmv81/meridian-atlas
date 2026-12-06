# MA-DEC-HLD.DAYS.REVIEW — Report (independent review of `a3473f1`)

```text
PACKET:     MA-DEC-HLD.DAYS.REVIEW · Control v1 (a60145d7…ba9) · Task v1 (faf34e73…9df) — both match _Status.json
RUN:        r-20261206T083645Z-82b4 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   Independent Architect reviewer, with the ETF PL and Ops/Tech-Ops view. I did not build MA-DEC-HLD.DAYS.
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD a3473f1237de… = origin/December-2026
            build report sha ebb37c84…46d5 = Control · decisions-log e9a27408…7350 and HLD.DAYS Status 5fe3cc24…3548 = Task pins
ACTIONS:    read only. No D1, no Cloudflare, no deploy, no subagent. Tests ran locally. The mutation copy is in the session scratchpad.
VERDICT:    PASS_WITH_NOTES. Go-live is conditional on §3: 3 code fixes for MA-DEC-PREFLIGHT, plus the runbook items.
```

## 1. Answers

### Q1 Budget proof — **NOTE**

- **Re-add of §3.1.** Each writes column re-adds exactly from the cited inputs:
  - Sun: 82,500 + 3,000 + 1,000 + 600 + 2,500 + 200 = 89,800.
  - Mon: 61,400 + 6,300 = 67,700.
  - Tue/Thu/Sat: 75,000 + 3,000 + 3,300 = 81,300.
  - Wed/Fri: 57,500 + 6,300 = 63,800.
- **§3.2 reads** re-add the same way (≈ 3.01M, ≈ 4.15M, ≈ 4.11M).
- **Writer coverage.** I checked the coverage against `claude/MA-OCT-000_job_manifest.json` and ASSESS.OPS §2.
  - Every live writer appears: the 4 cron triggers, the three LaunchAgents, Ops ingest and sweep, the exposure meter, and the site and admin writers.
  - `local.financialfact-backfill` is retired; its plist was moved out on 27 Nov (ASSESS.OPS:38). The boost is paused, and bootstrap's cron was removed.
  - No writer is missing.
- **Sunday is unchanged. PASS on that point.**
  - The guard is still 80,000 (`DAILY_WRITE_LIMITS[0]`, `holdings-pipeline.js:54`).
  - The per-batch overshoot is unchanged: one ≤ 100-row batch.
  - DATA2 §7.1 already shows Sunday counters at the guard (80,361–81,809). The cap rise makes reaching the guard more frequent, but it does not raise the worst case. The ≈ 10.2k margin is the production margin.
- **The 55k limit on non-run days matters (new finding R2).** `/run` calls `runHoldingsPipeline(env)` with the real clock (`:103`), so it uses that weekday's 55k.
  - **Tue/Thu/Sat (expbf days).** The holdings guard counts only `writes_today_*`. expbf's writes are not in that counter.
    - Case 1, `/run` after expbf: expbf can write `1.25 × min(40k, 60k − U)` ≈ 50k when U is small. 50k + 57.5k + 6.3k ≈ **114k**.
    - Case 2, `/run` < 30 min before 06:00: the analytics lag gives the same path.
    - Both are over the hard limit, which means a site-wide D1 outage for the rest of the UTC day.
    - The old code was worse here (80k on every day), so this packet improves it, but it does not close it.
  - **Monday.** It is safe for the budget. entities-seed requires 65,000 of counter headroom (`entities-seed.js:174–178`), so it skips if holdings ran first. That is a functional loss of the week's seed, not a budget breach.
  - F4 (go-live Thu 17 Dec) is one instance of R2.

### Q2 Guard — **PASS**

- **Where the limit applies.** `budget = budgetFor(now)` is computed once per run (`:87`), and the same `{limit, day}` reaches every check:
  - run-level (`:151–152`);
  - per-fund, in `visit()` for **both** phases (`:195–198`);
  - the mid-loop batch checkpoint (`storeHoldings`, `:757`, with `DAILY_WRITE_LIMIT = budget.limit` at `:432`);
  - the pre-header check (`:797`);
  - every counter read and write (`:441`, `:457`, `:475`, `:484`).
- **Tier phase.** A `'budget'` result sets `budgetStop`. The cursor loop then only passes funds already done and breaks (`:235`, `:258`). No new fund starts at the limit on any weekday.
- **Overshoot allowance of 2,000 is correct at cap 88.** Overshoot is bounded per batch, not per run.
  - The worst case is the batch that crosses the limit: ≤ 100 rows × c, ≤ 1,100 at the observed c = 11.
  - Then the header (pre-checked) and the counter and state upserts (inside the +500).
  - The cap change does not alter this.
  - **Exception: see R1.** The first-visit `DELETE` is not pre-checked, and the cap raises its size.

### Q3 Batch cap 35 → 88 — **NOTE** (the build report omitted CPU and wall time; this review derives them, and a go-live gate closes the rest)

- **fetch ≤ 42 < 50. PASS, from code.**
  - One discovery fetch per fund: EFTS (`:460`) or submissions (`:584`).
  - `REPORT_MONTH_LOOKBACK` (1) XML fetch per fund (`:539`).
  - The run's funds are ≤ `PIPELINE_BATCH_SIZE` 20 in total: `visitsLeft = 20 − tierVisited.length` (`:250`), and the tier is ≤ 10 (`tierDue … slice(0, 10)`, `:380`).
  - Plus ≤ 2 heartbeats.
- **D1 calls < 1,000. PASS, from code plus schema.** Rows are inserted with plain `INSERT`, not `OR IGNORE` (`:718`).
  - So every 100-row batch either throws or writes ≥ 100 × (1 + number of indexes) rows.
  - Run batches are ≤ limit ÷ (100c) + 20 partial batches, and each costs 3 calls.
  - 251 + 3 × (800/c + 20) < 1,000 holds for any c ≥ 3.5. The measured c is 9.0.
  - The harness measured 284 calls.
  - Note: `MAX_BATCHES_PER_RUN` is per fund-month (`batchesUsed` is local to `storeHoldings`, `:710`). The run bound comes from the write guard, not the cap.
- **Wall time, derived here.** The scheduled limit for a weekly cron is 15 min.
  - ≤ 20 funds × (2 fetches + 2 × `SLEEP_MS` 200 ms) gives ≈ 8 s of sleeps, plus fetch latency.
  - ≤ ≈ 611 D1 calls at roughly 50–150 ms each.
  - That is roughly 1–2 min, well under the limit.
- **CPU, derived here as a delta only.** `storeHoldings` parses the **whole** XML before slicing (`:644–681`), so parse CPU per fund does not depend on the cap.
  - The cap adds only statement construction for ≤ 53 more batches (≤ 5,300 binds) in a fund's run. The number of funds parsed per run does not rise.
  - The absolute CPU per invocation is not provable from code on the Free plan, and no report measures it. This account has had a cpuTime rollback before (MA-NOV-EXP.C1, ASSESS.OPS:257).
  - **Go-live gate G-CPU:** the go-live run and the first Fri and Sun runs show outcome `ok`, with no `exceededCpu` (`wrangler tail`, or the Ops invocations view). Otherwise, roll back (§4).

### Q4 Tiering — **PASS** (one Low note)

- **Contiguity.** The cursor loop walks from `offset`. It counts done-this-run funds as moved past (`:257`), and stops at the first unfinished fund (`:258`). So `newOffset = offset + completedCount` is still the first unfinished position. A tier fund finished **beyond** that position is not counted, and the cursor later re-checks it cheaply (the `existing` and `COUNT` path, `:500–512`).
- **No double visit.** A fund finished by the tier is in `doneThisRun` and is only passed by the cursor. A tier hold sets `held`, and the cursor phase starts nothing (`:258`). The cursor's own held fund, if it is also due in the tier, is resumed by the tier through the same resume key; it is not visited twice.
- **Hold-on-partial.** A tier hold is recorded as `h` and goes first next run (`:293`, `:378–379`). Its header is still absent, so the fund stays "due".
- **Stall breaker.** The stalled tier fund is marked checked. The cursor moves past it only if it is the cursor's fund (`:287–288`), and the index arithmetic is right when done funds were passed before it.
- **Latest-only and header-last.** These are unchanged (`:476–480`, `:796–835`). The UIT guard verifies the slice equals COST's once the budget threading is undone.
- **Starvation.** The tier takes ≤ 10 of 20 slots, but on Wed/Fri 10 large due funds can use the whole 55k guard. The cursor then waits until the quarter's top-50 work drains: ≈ 58.7k rows, ≈ 2.5 weeks per quarter. That is bounded and accepted. It is also exactly the F1 condition.
- **Low note R4.** The stall counter has a single slot (`etf_cursor_stall`). A tier hold overwrites a cursor fund's count, and the other way round. This only delays a stall verdict and never makes one wrong.
- **Index.** The report's live EXPLAIN (§10) gives `SCAN fund_snapshot_monthly USING INDEX idx_snapshot_series`. It is an ordered index scan for the GROUP BY, ≈ 2 reads per header (≈ 1.5k a run), growing ≈ 241 headers a quarter. It is indexed and acceptable. It is not covering (`net_assets` comes from the table), and it does not need to be.

### Q5 `etf_tier_state` — **PASS**

- It is one key in the existing ETF-domain key/value table `holdings_pipeline_state`. It is read in the existing `IN (…)` query (`:121`) and written with `setPipelineState` only when it changes (`:320–321`).
- It is pruned to series in the list and to entries inside the 7-day window (`:395–403`).
- The diff has no `CREATE`/`ALTER`, so there is no new table or column. Older code ignores the key.

### Q6 expbf skip days — **PASS** (Entities PL: accept `[0, 1, 3, 5]`)

- **What changes.** The only change is `exp-backfill.js:39`. The skip is enforced by `isSkipDay` (`:116`).
- **Finish date.**
  - The back-fill is projected to end ≈ 10–11 Dec on the deployed (old) code. The new skip days ship with entities-enrich at go-live (≥ 17 Dec), so they do not move that date.
  - If the back-fill is not done by then, it continues 3 days a week instead of 5: ≈ +⅔ elapsed time on the remainder.
  - Steady state is ≈ 16k a run, under the 40k cap.
- **Ops lateness.** `out_of_window` is already a recognised skipped reason (`App/Ops/src/ops-api.js:543`), and the enrich trigger still fires daily. No false late case is expected.
- **Rollback coupling.** entities-enrich must **not** be rolled back to `[0, 1]` while holdings runs Wed/Fri. That would reopen the ≈ 114k Wed/Fri path.

### Q7 Tests — **PASS**

Re-run here, at `a3473f1`:

| Suite | Result |
|---|---|
| holdings-days | 10/10 |
| holdings-cursor | 21/21 |
| uit-build | 13/13 |
| exp-backfill | 21/21 |
| exp-backfill-wiring | 7/7 |

- **Mutation check.** I ran the `f9cb3dd` tree (`git archive` into the scratchpad) with the new `holdings-days` suite, and **10 of 10 fail**.
  - The build report said 9 of 10. It kept the new `exp-backfill.js` for test (10), and the old file fails (10) too.
  - The tests are real.
- **UIT re-pin is correct.** It adds the sixth accepted state and the slice pin, and it asserts that undoing exactly the budget threading yields the COST slice. A header-order or status change would fail it (the build's N2).

### Q8 Findings F1–F8, plus the new ones

| # | Build severity | Review | Fix type / when |
|---|---|---|---|
| F1 Ops false "frozen" | Go-live condition | **Agree.** Exempt runs with non-empty `detail.tier` and `items_progressed > 0` in `lateness.js:196–203`, `sweep-ext.js frozenBranches()` and `etf-cycle.js`. | **Code**, Ops. Deploy **before** the first new-code holdings run. |
| F2 registry schedule | Go-live condition | **Agree.** | Runbook: guarded registry write at go-live; reverse it on rollback. |
| F3 Access breaks expbf's `U` | High | **Agree, High.** It fails closed, but the exposure refresh stops. **Fix:** a service binding. In `wrangler-entities-enrich.toml` add `[[services]] binding = "OPS" service = "meridian-ops"`. In `analyticsWritesToday` (`entities-enrich.js:56`), call `env.OPS.fetch("https://ops/api/ops/cf/d1-today", { redirect: "manual" })` when `env.OPS` is bound, and keep the URL only as a fallback. A binding call goes straight to the Worker and never meets the edge Access app. The route has no in-Worker JWT check (`ops-api.js:1310`, outside `handleAdmin`), so no secret is needed. Service bindings are on the Free plan. Add `redirect: "manual"` on the URL path too, so a 302 reads as "no data" explicitly. This also lets holdings use the account total later. | **Code**, Entities and Ops. Before OPS.SECURE step E, independent of this go-live. |
| F4 go-live `/run` on an expbf day | Medium | **Raise to go-live condition; it is part of R2.** | Pause expbf for that day (`ops_job_pause`), or use the R2 code fix. |
| F5 cron syntax validated only at deploy | Medium | **Agree.** | Runbook check after deploy: the schedules show `0 4 * * sun,wed,fri`. |
| F6 rollback does not restore cron | Go-live condition | **Agree.** Sequence in §4. | Runbook. |
| F7 Monday seed reads unmeasured | Low | **Agree.** Not changed here. | Ops follow-up. |
| F8 CLAUDE.md cron line | Info | **Agree.** | Main Lane at go-live. |
| **R1 (new)** | — | **Medium; code before go-live.** The first-visit `DELETE` of orphan rows is not budget-checked (`:695–703`). The resume key is saved only after `storeHoldings` returns (`:558`), never per batch. An invocation killed mid-fund (CPU kill, platform limit, deploy during a run) leaves up to `MAX_BATCHES_PER_RUN × 100` rows with no key and no header. The next visit (`insertOffset 0`) deletes them in **one** statement, counted only afterwards. At cap 35 that was ≤ 3,500 rows ≈ 31.5k writes. **At 88 it is ≤ 8,800 rows ≈ 79k writes,** enough to push a 55k day over 100k (site outage). **Fix:** before the rows `DELETE`, read `COUNT(*)` for (series, month) (indexed, ≤ 8.8k reads). If `writesToday + n × 10 ≥ limit`, return as budget-stopped without deleting. Otherwise delete in ≤ 1,000-row chunks (`WHERE rowid IN (SELECT rowid … LIMIT 1000)`), counting and checking the guard between chunks. Add a test where orphan rows exceed the remaining budget. | **Code**, PREFLIGHT |
| **R2 (new)** | — | **Medium; code or gate before go-live.** A manual `/run` on Tue/Thu/Sat can exceed 100k (Q1). **Recommended code:** limit 15,000 on non-cron days. Mon, Tue, Thu and Sat → 15,000 (100k − 75k expbf-day bound − 6.3k others − 2.5k overshoot ≈ 16k). Sun stays 80,000, Wed/Fri 55,000. The go-live run is then capped at 15k: projection +≈ 4 days on the top-50 date. To keep 55k on go-live day instead, pause expbf for the day **and** record that as a go-live condition. Update test DAYS (1). | **Code** (recommended) or runbook gate |
| R3 (new) | — | **Note.** CPU and wall time were not in the build report. Wall time is derived in Q3; CPU is shown only as a delta. | Go-live gate G-CPU |
| R4 (new) | — | **Low.** The stall counter's single slot is shared by the tier and the cursor (Q4). | None needed; record it |

### Q9 Cron change and rollback — **PASS** (sequence agreed below)

The sequence is in §4.

## 2. Verdict

**PASS_WITH_NOTES.**

- The design is sound:
  - the per-weekday guard is threaded through every check;
  - the tiering keeps the cursor's contiguity, hold, stall, latest-only and header-last invariants;
  - the fetch and D1 bounds hold from code;
  - the tests are real;
  - Sunday's margin is unchanged.
- Three code items must land in MA-DEC-PREFLIGHT before go-live: **R1**, **R2** (or its gate), and **F1**.
- **F3** must land before OPS.SECURE step E.

## 3. Code fixes for MA-DEC-PREFLIGHT

1. **R1:** budget-check and chunk the orphan `DELETE` in `storeHoldings` (`App/ETF Refresh/src/holdings-pipeline.js:695–703`), plus a test.
2. **R2:** lower `DAILY_WRITE_LIMITS` on Mon, Tue, Thu and Sat to 15,000 (`:54`), and update holdings-days (1). If the Main Lane prefers to keep 55k, it is a go-live condition instead: expbf paused for any manual-run day.
3. **F1:** the Ops frozen-exemption for tier runs (`App/Ops/src/lateness.js:196–203`, `sweep-ext.js`, `etf-cycle.js`), plus a test.
4. **F3** (before step E, separate lane is fine): add a service binding `OPS` → `meridian-ops` in entities-enrich, and use `redirect: "manual"` in `analyticsWritesToday`.

## 4. Go-live sequence and rollback

**Go-live**, on a Thu or another non-Wed/Fri/Sun day, after 06:00 enrich has finished unless expbf is paused:

0. Confirm the preconditions: PREFLIGHT items 1–3 are merged, tested and pushed. The account's writes today are known (console Drift & Budget). There is no `.git` lock.
1. Deploy the **Ops** F1 fix. Record the version id and its rollback id.
2. **Registry (F2):** with a guarded write, set `cf.meridian-holdings.intended_schedule` to `{"exprs":["0 4 * * sun,wed,fri"]}`. Keep the old value for rollback.
3. Deploy **meridian-entities-enrich** (`SKIP_UTC_DAYS [0, 1, 3, 5]`). Record the versions. This must come **before** the first Wed/Fri holdings cron.
4. Deploy **meridian-holdings** (code and cron in one `wrangler deploy`). Record the new and previous version ids.
5. **F5:** confirm the schedules show `0 4 * * sun,wed,fri` and the account still has 4 of 5 cron triggers. If the deploy was rejected, stop: the old trigger and code are still live.
6. **Manual `/run`** (F4/R2: expbf paused or limit 15k). Check the heartbeat:
   - `write_limit` equals the day's limit;
   - `tier` lists ≤ 10 tickers;
   - the counter ≤ limit + 2.5k;
   - outcome `ok`, with no `exceededCpu` (G-CPU);
   - no false frozen case.
7. Watch Fri 04:00 (the first Wed/Fri cron, 55k) and Sun 04:00 (80k), with the same checks.
8. Main Lane records it in CLAUDE.md (F8) and resumes expbf if it was paused.

**Rollback of holdings** (the order matters: the trigger first, so the old 80k code never fires on Wed/Fri):

1. Optional: set the hold if a run is in progress or due.
2. Restore the trigger: run `wrangler triggers deploy -c "App/ETF Refresh/wrangler-holdings.toml"` from the `f9cb3dd` tree (`crons = ["0 4 * * sun"]`). Confirm the schedules show `0 4 * * sun`.
3. Roll back the code: `wrangler rollback <previous version id> -c "App/ETF Refresh/wrangler-holdings.toml"`.
   - Alternative to steps 2 and 3: one `wrangler deploy` from the `f9cb3dd` tree restores the code and the cron together.
4. Restore the registry `intended_schedule` to `0 4 * * sun`.
5. Leave `etf_tier_state`: older code ignores it, and resume keys are compatible.
6. Leave entities-enrich on `[0, 1, 3, 5]`: it is safe with Sunday-only holdings, only slower. Never roll enrich back alone while holdings is on Wed/Fri.

## 5. Non-actions

- No D1, Cloudflare call, deploy, commit or push.
- The only file written in the repo is this report. The scratch mutation tree is in the session scratchpad, outside the repo.
- No subagent.
- I did not open `13F Seed/gleif-seed.js` or `_to_delete/`.
