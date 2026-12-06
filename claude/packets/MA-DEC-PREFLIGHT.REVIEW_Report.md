# MA-DEC-PREFLIGHT.REVIEW — Report (independent review of `ce2a544`, pre-go-live fixes R1, R2, F1, F3, N1)

```text
PACKET:     MA-DEC-PREFLIGHT.REVIEW · Control v1 (30819c02…e5b0) · Task v1 (2eefbd99…d47c) — both match _Status.json
RUN:        r-20261206T094833Z-07a6 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   Independent Architect reviewer, with ETF PL, Entities PL and Ops views (did not build MA-DEC-PREFLIGHT)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD = origin/December-2026 = ce2a544cd9b4… ·
            pins matched: MA-DEC-PREFLIGHT_Report.md ee175c87…c5ed (prefix ee175c87cab581e4), December_Decisions_Log.md f9ee03ce…7c9d,
            MA-DEC-PREFLIGHT_Status.json e3d1604e…0d50
SCOPE:      diff a3473f1..ce2a544 (14 code/test files + 9 packet records), build report, PREFLIGHT Control/Task, DAYS.REVIEW §3–§4, OPS.SECURE.REVIEW N1
ACTIONS:    read only. No D1 (Sunday), no deploy, no Cloudflare call, no secret, no subagent. Suites and mutations ran in scratch trees
            (git archive of ce2a544 / a3473f1) outside the repo. The only file written in the repo is this report.
VERDICT:    PASS_WITH_NOTES. Two go-live conditions (C1, C2) and one should-fix-or-accept item (C3, R1 loop termination on meta.changes).
```

## 1. Verdict

**PASS_WITH_NOTES.**
- All five fixes are built as asked. The one deviation (D1, a per-chunk pre-check for R1) is correct and is **accepted**.
- The new tests are real: 12 of my 14 targeted mutations are caught. The two that survive are explained in Q6 and change no safety property.
- No cross-domain import, no new cron, and no change to the holdings or ops toml.
- The go-live order in PREFLIGHT §4 is consistent with DAYS.REVIEW §4 and with the COST, UIT and SECURE runbooks, with the two additions in Q7.
- One item needs a decision before the holdings deploy (step 4), see **C3**: the R1 delete loop decides it is finished from D1's self-reported `meta.changes`, which this project has already recorded as untrustworthy elsewhere.

A PASS is not deploy permission.

## 2. Answers

### Q1 — R1 (budget-checked, chunked orphan delete): PASS, with C1 and C3

**No un-budgeted delete path remains.**
- The only rows DELETE on `fund_holdings_monthly` in `storeHoldings` is the chunked one (`holdings-pipeline.js:736–740`). Each chunk runs only after the pre-check at `:723`: `writesSoFar + next × 10 ≥ limit` → return `budgetStopped`, without deleting.
- The header DELETE (`:730–734`) runs only after the first pre-check passes. A stop before the first chunk therefore deletes nothing.
- The resume path (`insertOffset > 0`) skips the block, as before.
- The insert loop and the pre-header check are unchanged (`:771–866`).

**`budgetStopped` is propagated correctly.**
- `processEtfHoldings` returns at `:560` before any key save, so the next visit is a first visit and re-counts what is left.
- `visit()` maps it to `'budget'` (`:238`). Both phases then set `budgetStop` and break (`:257`, `:282`).
- The stopped fund is not pushed to `tierVisited`, not added to `doneThisRun`, gets no tier "checked" mark, no `held`, and no stall count. The cursor stays on it.
- My mutation that ignored `budgetStopped` in `visit()` failed 4 tests.

**Deviation D1 (per-chunk pre-check): accepted.**
- The Control's literal all-n form (`n × 10` for n = 8,800 → 88,000) is above every day's limit (Sun 80k), so that fund would stop the pipeline for good. The build's metered test reproduced this.
- The per-chunk form is the same check for n ≤ 1,000. It keeps the property that matters: no delete statement starts unless its estimated cost fits under the limit.
- Progress is monotonic: every run that reaches the fund with ≥ 10k headroom deletes at least one chunk. So a large stale month finishes in a bounded number of runs.

**Header-last and the dual-condition question: PASS.**
- **Order.** The header is deleted before the first row chunk (`:730`) and written only after all inserts and the legacy sweep (`:875`).
- **No new "stale header + partial rows" state.**
  - A stop *before* chunk 1 leaves the month exactly as it was.
  - A stop *after* chunk 1 leaves no header.
  - Readers serve only months with a header, so a half-deleted month is unserved, never served as complete.
- **The next visit.** It sees no key and no header. It is a first visit: it re-counts the rows and deletes the rest.
- **Dual-condition resolution** (`:510–525`: header present **and** stored ≥ `holdings_count` → complete).
  - It still classifies such a month as "re-fetch", never as "complete".
  - A month that is *already* "header + fewer rows" (legacy or a pre-existing incident) stays served as before until a run has headroom for its first chunk. That is unchanged behaviour, not introduced here.

**Index and bound.**
- **Index.** The COUNT and the chunk subquery use `(series_id = ? AND report_month = ?)`, the `idx_holdings_series_month` predicate in the prior EXPLAIN evidence. The outer `rowid IN (…)` is a rowid lookup. The new statement text has **not** been EXPLAINed: see **C1**.
- **Chunk subquery bound.** `LIMIT ${ORPHAN_DELETE_CHUNK}` (a constant 1,000, not user input).
- **D1-call bound: holds, and more generally than the report states.**
  - Each chunk is 3 calls: DELETE, counter read, counter upsert.
  - A "re-fetch" month (header present, rows short) can hold more than 8,800 rows (e.g. a 13k-row bond fund), so it is not limited to 9 chunks by row count.
  - But each chunk needs ≥ 10k headroom and actually costs ≈ 9k writes. So chunks per run are bounded by the budget: ≤ ≈ 9 on Sunday, ≤ 6 on Wed/Fri, ≤ 1–2 on 15k days.
  - Even at 3 writes/row (≈ 26 chunks) the run stays ≈ 611 + 40 + 78 < 1,000.

### Q2 — R2 (limits): PASS

- `DAILY_WRITE_LIMITS = [80k, 15k, 15k, 55k, 15k, 55k, 15k]` (`holdings-pipeline.js:37`), indexed by `getUTCDay()`: Sun 80k, Mon 15k, Tue 15k, Wed 55k, Thu 15k, Fri 55k, Sat 15k.
- holdings-days DAYS (1) asserts the table. My mutation of Tue → 55k failed it.
- **Go-live `/run` budget line:** 15,000 + 75,000 (expbf) + 6,300 (others) + 2,500 (overshoot) = **98,800 < 100,000**.
  - The margin is only 1,200. It holds only while the expbf ≈ 75k figure holds. See note N6.
  - On Monday the seed's writes go through the same counter, so the 15k guard sees them.

### Q3 — F1 (tier progress is not frozen): PASS

- **One rule.** `tierProgress(detail, items_progressed)` (`lateness.js:198`) is pure and import-free. It is true only for a non-empty `detail.tier` **and** `items_progressed > 0`.
- **All three sites use it:**
  - `lateness.js:201/209` (both the cursor×3 branch and the F4 branch);
  - `sweep-ext.js:38/45`;
  - `etf-cycle.js:29`. Its SELECT adds `items_progressed` (`:50`): same row, same index, no extra reads.
- **A genuinely stuck run is still frozen.**
  - No tier, an empty tier, or a tier with 0 progressed → frozen as before.
  - Tested in `preflight-f1` and `sweep-contract` C1 vii, and a `>= 0` mutation is caught by both.
  - The masking window is bounded: a fund is due for the tier only once per `TIER_RECHECK_DAYS` (7). Once the tier is done, the cursor-frozen rule applies again in full.
- **Imports.** `sweep-ext.js` and `etf-cycle.js` import only `./lateness.js`, all Ops files in the meridian-ops bundle. There is no import between domain files, and control-split passes (101/101).

### Q4 — F3 (service binding for d1-today): PASS

- **The binding call** (`entities-enrich.js:63–68`) is `env.OPS.fetch('https://ops/api/ops/cf/d1-today', { redirect: 'manual', signal: timeout 2 s })`. It is a GET (no method set), which matches the route.
- **Fail-closed.**
  - `!r || !r.ok` → null. That covers every 3xx (redirect is manual, so the Access 302 surfaces as itself), 4xx and 5xx.
  - A non-JSON body, `ok` false, or a non-integer `rowsWritten` → null.
  - A throw → null (`catch`).
- **No URL retry after a binding answer.** The URL is used only when OPS is unbound, so there is one fetch at most. My "retry URL after binding failure" mutation was caught by 2 tests.
- **No in-Worker auth on the route.** In `App/Ops/src/ops-api.js` `fetch()`, only `/api/ops/admin/*` (→ `handleAdmin`/`verifyAccessJwt`) and `/api/ops/ingest/*` are gated. `/api/ops/cf/d1-today` GET is matched later, by `url.pathname` only (`:1310`), and goes straight to `cfD1WritesToday`. The `ops` host is irrelevant, and a binding call meets nothing that would fail it.
- **Binding target.** `wrangler-ops.toml` name = `meridian-ops`, which matches `service = "meridian-ops"` (`wrangler-entities-enrich.toml:47–49`).
- **Plan.** Service bindings are available on the Workers Free plan. They add no cron and do not count against the Worker-script limit. The build's dry run lists the binding as the only binding change.
- **Rollback compatibility.**
  - An older enrich (no binding) falls back to the URL.
  - Rolling meridian-ops back keeps the route, which has existed since before December, so the binding stays valid.
  - Deploying enrich needs meridian-ops to exist; it does.

### Q5 — N1 (`deadmanPing` never throws): PASS

- The whole body is inside `try … catch → return false` (`entities-enrich.js:662–678`). That covers synchronous throws from the env reads, `fetchImpl`, `AbortSignal.timeout`, `crypto.randomUUID`, `now()` and `ctx.waitUntil`.
- **It cannot reject either.** The promise handed to `waitUntil` has `.then(ok, err).catch(() => {})`, and the function itself is not async.
- My "rethrow" mutation was caught by 3 tests across `preflight-enrich` and `exp-backfill-wiring`.
- This closes OPS.SECURE.REVIEW condition C1 (N1 fixed before step D).

### Q6 — Tests: PASS (with notes N1–N3)

**Reruns on a full `git archive ce2a544` tree (Node v24.14.1):**

| Suite | Result |
|---|---|
| ETF `node --test` (incl. uit-build) | 99/99 |
| Entities `node --test` | 263 pass, 26 skip, 1 fail. The fail is `fi-009-worker`: it shells out to `git show acfd069:…`, so it cannot run in an archive tree. It fails the same way on `a3473f1`, and it passes in the repo checkout (1/1). Environmental, not a regression. |
| Ops `*.test.mjs` | all pass except `ops-a` 40/41. That is the known `[REL.GO M-2] docs/ mirror` item (`ma-etf.js`, `ma-ops.js`), which clears at release with `generate-docs.mjs`. |
| Ops contract scripts | all pass: boost, cases 66, console-shell, control-split 101/101, dq ×3, heartbeats 39/39, invocations 4, migration-m1 29, schedules 24, sweep, sweep-ext 34 |

**Mutation check A (the build's new tests on the old code).** I copied the 8 changed test files onto `git archive a3473f1`:
- holdings-days 5 fail, holdings-cursor 1 fail, preflight-enrich 6/6 fail, exp-backfill-wiring 2 fail, preflight-f1 4/6 fail, sweep-contract FAILED;
- uit-build 13/13 pass (a3473f1 is an accepted earlier state) and heartbeats 39/39 pass (its regex accepts both forms).

This matches the build report.

**Mutation check B (my own, on the ce2a544 code):**

| Mutation | Caught? |
|---|---|
| R1 pre-check removed | yes (4) |
| R1 delete unchunked (no `LIMIT`) | yes (4) |
| R1 `visit()` ignores `budgetStopped` | yes (4) |
| R1 `>=` → `>` in pre-check | yes, by the UIT sha pin only (2); behaviourally not (N2) |
| R1 **post-chunk guard removed** | **no** (N1) |
| R1 `meta.changes` forced to 0 | yes (4), but only because the mocks report `changes` truthfully (C3) |
| R2 Tue → 55k | yes |
| F1 sweep-ext drops tier rule | yes (preflight-f1 + sweep-contract) |
| F1 etf-cycle drops tier rule | yes (2) |
| F1 `> 0` → `>= 0` | yes |
| F3 URL retry after a binding failure | yes (2) |
| F3 `redirect: 'manual'` removed | yes (3) |
| F3 **3xx treated as ok** | **no** (N3) |
| N1 rethrow in catch | yes (3) |
| heartbeats C-1: measurement read moved before saves | yes (38/39) |

**`heartbeats-contract` regex.**
- The change only widens `getTodayWriteCount(db)` to `getTodayWriteCount(db(, budget.day)?)` (`:188`).
- The property is intact: the read must still come after all ≥ 4 `etf_offset`/`last_run_status` saves and sit inside try/catch. My mutation that breaks the read was caught.
- No weakening.

**UIT seventh state.**
- `holdings-pipeline.js` sha256 = `8b0f35696c86cadd…2689`, equal to `PREFLIGHT_PIPELINE_SHA` (`uit-build.test.mjs:53`).
- The slice and R1-block pins are present, and uit-build is 13/13.
- The guard catches the `>=` → `>` change. Correct.

### Q7 — Go-live inputs: PASS, with conditions C1 and C2

- **PREFLIGHT §4 keeps the DAYS.REVIEW §4 order** (Ops → registry → enrich → holdings → F5 → manual `/run` → Fri/Sun watch → Main Lane). It adds the EXPLAIN at step 0, the binding check at step 3, and the R2 note at step 6.
- **Ops before holdings: yes** (step 1 before step 4). That way the first tier run with progress is judged by the F1 rule.
- **The enrich binding needs meridian-ops deployed first: yes** (step 1 before step 3).
- **Enrich before the first Wed/Fri holdings cron, and before SECURE step E (Access paths): yes.**
  - This is consistent with the OPS.SECURE.REVIEW order: Pages → meridian-ops → meridian-proxy → entities-enrich → Access paths.
  - Ingest stays outside Access, so heartbeats and the dead-man ping are unaffected.
- **There is one meridian-ops deploy.** The ce2a544 tree carries SECURE (`f9cb3dd`), JOBS (`9281c50`) and F1 together, so one deploy covers all three. Per SECURE.REVIEW §23, its rollback id must be the version read **immediately before** that deploy.
- **COST / UIT conditions still apply unchanged** (UIT G2, G3, G7; COST runbook). Nothing in ce2a544 touches the UIT migration or the COST header-last writer, apart from the R1 block that sits in front of it.

## 3. Go-live conditions

- **C1. EXPLAIN at step 0** (read-only, on a non-Sunday). Run it on `SELECT COUNT(*) … WHERE series_id=? AND report_month=?` and on the chunk `DELETE … WHERE rowid IN (SELECT rowid … LIMIT 1000)`.
  - EXPECT `idx_holdings_series_month` (covering) on the subquery, plus a rowid lookup.
  - If it is a SCAN, stop before step 4. This is the same as PREFLIGHT §4 step 0.
- **C2. The enrich deploy (step 3) runs outside 05:50–07:10Z** (SECURE runbook window), and the deploy output must list `env.OPS (meridian-ops)`.
  - The SECURE window is not restated in PREFLIGHT §4. The go-live packet should carry it.
- **C3. R1 loop termination relies on `meta.changes`: fix, or Main Lane accepts, before step 4.**
  - **The issue.** The loop decides the stale rows are gone from `meta.changes` (`holdings-pipeline.js:741, :752`): `changes < 1000` or `staleLeft − changes ≤ 0` → break → go on to insert.
  - **What could go wrong.** If D1 ever under-reports `changes`, the loop stops with stale rows still present. The fresh rows are then inserted next to them, and the header is written. The month is then served with duplicate holdings, and the dual-condition check (`stored ≥ holdings_count`) would treat it as complete for good. If D1 over-reports, the same thing happens.
  - **Why it matters.** The old unchunked DELETE had no such dependence. And this project's own records say self-reported `meta.changes` from D1 was wrong in MA-SEP-003 and MA-SEP-007 (`App/Corporate Atlas/sprintboard_update_ma_sep_007_tier1_exceptions.sql`, "the meta.changes lesson"; that case was a batched UPDATE, while this is a single `.run()`, so the risk is lower but not ruled out).
  - **Suggested fix** (≈ 1 read on first visits only; for the Engineering Lead): after the loop, re-run the COUNT, and if it is > 0, return `budgetStopped` (or loop again under the same pre-check). Better still, terminate on the re-count rather than on `changes`. Add a test where the mock reports `changes: 0` with rows left.
  - **Alternative.** The Main Lane records acceptance of the residual risk. In that case, add a go-live check after the first first-visit delete is observed: for that fund/month, stored COUNT = `holdings_count`.

## 4. Notes (none blocks go-live)

- **N1 — the post-chunk guard is not pinned by a behavioural test.**
  - Removing `:745–751` leaves every test green.
  - It only matters after the **last** chunk. Otherwise the next pre-check trips anyway.
  - Without it, one insert batch (≈ 900 writes) runs over the limit and a resume key is saved instead of `budgetStopped`. Both are safe, but the build report's claim "guard … after (real cost)" is not actually exercised. Add a test later.
- **N2.** R1 `>=` vs `>` is held only by the UIT sha pin, not by a boundary test. Acceptable while the pin stays, but worth a direct test.
- **N3.** The F3 "3xx" test fixtures have empty or non-JSON bodies, so `!r.ok` is never the deciding check: `r.json()` throws first. The behaviour is still fail-closed. A 302 with a valid-looking JSON body would pin it.
- **N4 — false `job_frozen` (F4 branch) after an R1 budget-stop.**
  - **When.** A run whose first visited fund stops in the stale-row delete ends with `items_attempted > 0`, `items_progressed = 0`, and no `tier` entry for that fund. The event is `partial`, and the F4 branch raises `job_frozen`, even though up to ≈ 70k writes of deletes were done.
  - **How often.** Only when a stale or orphan month exists. It clears on the next run that progresses.
  - **Go-live impact.** Go-live step 6 "no false `job_frozen`" can trip for this reason. The go-live packet should treat a `job_frozen` with a logged "Not deleting the next … stale rows" line as expected, or read beforehand whether any header-less months with rows exist.
  - **Later.** Reporting the delete as progress (or as a `held`-like detail) is a small later fix.
- **N5.** The R1 pre-check leaves out the header DELETE's own cost (a few writes). This is a nit, covered by the 10/row rounding.
- **N6.** The non-cron-day budget line has 1,200 of margin. If the expbf back-fill's real cost moves above ≈ 76k, 15k is no longer safe on Tue/Thu/Sat. The Drift & Budget panel should keep watching this.
- **N7.** The build report says the R1 call bound is "9 chunks × 3". As Q1 shows, the real bound comes from the budget, not from 8,800 rows: "re-fetch" months can be larger. The conclusion (< 1,000) still holds.

## 5. Sign-offs (views)

- **ETF PL:** R1 and R2 accepted, subject to C1 and C3. D1 accepted.
- **Entities PL:** F3 and N1 accepted, subject to C2. OPS.SECURE.REVIEW C1 is satisfied.
- **Ops:** F1 accepted. The three sites agree, and a genuinely stuck run still raises `job_frozen`. N4 needs to be in the go-live checks.

## 6. Non-actions

- No D1 of any kind, no Cloudflare API call, no deploy, no secret, no `.env*`, no subagent.
- No edits other than this report.
- No commit or push. I did not touch any Status, board, Tower, LANE_OPENER, config, Main Lane record, `13F Seed/gleif-seed.js` or `_to_delete/`.
- Scratch trees (`git archive` of ce2a544 and a3473f1, plus the mutation copies) and `mutate.mjs` are in the session scratchpad, outside the repo.
