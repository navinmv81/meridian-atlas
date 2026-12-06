# MA-DEC-PREFLIGHT — Report (pre-go-live code fixes R1, R2, F1, F3, SECURE N1 — build only)

```text
PACKET:     MA-DEC-PREFLIGHT · Control v1 (8313efb2…a4b8) · Task v1 (aea59974…b368) — both match _Status.json
RUN:        r-20261206T084552Z-32e3 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   Engineering Lead (ETF, Entities and Ops domain rules, each for its own files)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD a3473f1237de… = origin · all 7 Task pins matched (before work and again before commit)
COMMIT:     ce2a544cd9b4ed87557942b9167849e220890dfe on a3473f1 · pushed · ls-remote origin December-2026 = ce2a544c…
DEPLOYED:   nothing. No D1 (Sunday), no Cloudflare API call, no secret, no .env, no subagent.
OUTCOME:    all five fixes built, each with tests that fail on a3473f1. One deviation (D1, R1 pre-check per chunk) for the reviewer.
```

## 1. Fixes

### R1 — budget-checked, chunked orphan delete (`App/ETF Refresh/src/holdings-pipeline.js`, `storeHoldings`)
- **First visit (`insertOffset === 0`).** The month's stale rows are counted first:
  `SELECT COUNT(*) … WHERE series_id = ? AND report_month = ?`.
- **Chunked delete.** The rows go in ≤ `ORPHAN_DELETE_CHUNK` (1,000) row chunks:
  `DELETE FROM fund_holdings_monthly WHERE rowid IN (SELECT rowid … WHERE series_id = ? AND report_month = ? LIMIT 1000)`.
- **Before each chunk.** If `writesToday + rows_in_chunk × ORPHAN_DELETE_WRITES_PER_ROW (10) ≥ limit`, the function returns `{ done: false, nextOffset: 0, budgetStopped: true }` without deleting.
- **After each chunk.** The chunk's `rows_written` is counted, and the guard is checked again (`runningTotal ≥ limit` → budgetStopped).
- **What a stop does.**
  - `processEtfHoldings` returns `budgetStopped` and saves **no** resume key, so the next visit is a first visit again and re-counts what is left.
  - `visit()` maps it to `'budget'`: the same path as the per-fund guard.
  - The run stops starting funds. There is no hold, no stall count, and no tier "checked" mark. The cursor stays on the fund, and the tier fund stays due.
- **Ordering is kept (header-last).** The header DELETE still runs before the first rows DELETE, and that before the first insert. On a stop before the first chunk, nothing is deleted at all. The resume path (`insertOffset > 0`) is untouched.
- **Index.**
  - The COUNT and the chunk subquery use the predicate `(series_id = ? AND report_month = ?)`. The prior live-schema EXPLAIN evidence gives `SEARCH fund_holdings_monthly USING … idx_holdings_series_month (series_id=? AND report_month=?)` for that predicate (`MA-DEC-HLD.COST.BUILD_Report.md:75`; `MA-DEC-ASSESS.DATA_Report.md:20`, covering).
  - The outer `rowid IN (…)` is a rowid lookup (`id` is `INTEGER PRIMARY KEY`, a rowid alias).
  - **The exact plan of the new statements is not re-EXPLAINed (no D1 today). Mark it "EXPLAIN at go-live step 0".**
- **D1 calls.**
  - Fresh month: +2 per first visit (count + counter read).
  - An 8,800-row orphan month: 9 chunks × 3 calls.
  - Per run that is ≤ ≈ 611 + 40 + 27 ≈ 680 < 1,000.

**Deviation D1 (for the reviewer).**
- **What the Control says.** The pre-check is "if `writesToday + n × 10 ≥ limit` … without deleting" for all `n` rows at once.
- **Why that fails.** n can reach `MAX_BATCHES_PER_RUN × 100` = 8,800, and 8,800 × 10 = 88,000 is above **every** day's limit (Sunday 80,000).
  - Such a month could never be deleted.
  - Every run would budget-stop on that fund, in the tier phase or the cursor phase, so the holdings pipeline would stall for good.
  - The metered test PREFLIGHT R1 (5) showed this on its first run.
- **What I built.** The same check, applied per chunk (n = the chunk's rows, ≤ 1,000). For n ≤ 1,000 it is identical to the Control's formula.
- **What stays the same.** The safety property is unchanged: no delete starts unless its estimated cost fits under the limit, and the guard is re-checked after each chunk. A large orphan month is now deleted over one or more runs.

### R2 — 15,000 on non-cron days (`DAILY_WRITE_LIMITS`)
- The limits are `[80000, 15000, 15000, 55000, 15000, 55000, 15000]`: Sun 80k, Wed/Fri 55k, Mon/Tue/Thu/Sat 15k.
- The header comment carries the derivation: 100k − 75k expbf − 6.3k others − 2.5k overshoot ≈ 16k.
- holdings-days (1) is updated to match, and it asserts `limit + 75,000 + 6,300 + 2,500 < 100,000` on Tue/Thu/Sat.
- **Projection delta** (the DAYS report §3 projection; the report itself is pinned and unedited):
  - A manual `/run` on a non-cron day, including the go-live run, is capped at 15k instead of 55k.
  - That is about 40k fewer holdings writes on go-live day, ≈ 4.4k rows at ≈ 9 writes/row, roughly one Wed/Fri run's share.
  - It moves the top-50 projection by **≈ +4 days** (DAYS.REVIEW R2).
  - Sunday and Wed/Fri cron projections are unchanged.
- F4 is closed by code. A Thursday go-live `/run` needs no expbf pause for budget reasons: 15k + 75k + 6.3k + 2.5k < 100k.

### F1 — Ops: tier runs with progress are not frozen (`App/Ops/src/lateness.js`, `sweep-ext.js`, `etf-cycle.js`)
- **One shared rule.** `export function tierProgress(detail, itemsProgressed)` in `lateness.js` is pure and has no imports. It returns true only when `detail.tier` is a non-empty array and `items_progressed > 0`.
- **The three call sites:**
  - `lateness.js`: `groupRuns()` adds `tier_progress`, and `jobState()` treats held-with-progress **or** tier-progress as progress, on both the cursor×3 branch and the F4 branch.
  - `sweep-ext.js`: `frozenBranches()` uses the same rule, so it keeps parity with `jobState`.
  - `etf-cycle.js`: `cycleFrom()` `frozen` excludes tier-progress runs. Its one SELECT now also reads `items_progressed`: same row, same `idx_ops_job_run_job_at` search, no extra reads.
- **Imports.** `sweep-ext.js` and `etf-cycle.js` import only `./lateness.js`. All three are Ops files, already in meridian-ops' bundle via `ops-api.js`. There are no imports between domain files.
- control-split `[writers]` still passes: lateness.js writes nothing.

### F3 — service binding for d1-today (`App/Corporate Atlas/wrangler-entities-enrich.toml`, `entities-enrich.js`)
- **toml.** It adds `[[services]] binding = "OPS" service = "meridian-ops"`. `OPS_D1_TODAY_URL` is kept, and the crons are unchanged.
- **Which path `analyticsWritesToday` takes.**
  - When `env.OPS.fetch` exists, it calls `env.OPS.fetch("https://ops/api/ops/cf/d1-today", { redirect: "manual", signal: timeout 2 s })`.
  - Otherwise it calls the URL with the same `redirect: "manual"`.
  - A binding failure is **not** retried over the URL: one fetch at most, since Phase 1 has room for one.
- **Failures.** Any non-2xx response (3xx Access login, 4xx, 5xx), a bad body (non-JSON, `ok` false, non-integer `rowsWritten`), or a throw returns `null`. The caller then falls back to the `writes_today` counter, failing closed as before. The back-fill gets no U and does not run (tested).
- **Route auth confirmed.** In `App/Ops/src/ops-api.js` `fetch()`, `/api/ops/admin/*` → `handleAdmin` (Access JWT) and `/api/ops/ingest/*` are dispatched first. `/api/ops/cf/d1-today` is matched afterwards (`:1310`) and goes straight to `cfD1WritesToday(env)`, with no `verifyAccessJwt`, `serviceGate` or header check.
  - Dispatch is by `url.pathname` only, so the host `ops` in the binding URL is irrelevant.
  - A binding call never meets the edge Access app, needs no secret, and has nothing in-Worker that would fail it.
- **Rollback.** An older enrich version without the binding still uses the URL. Deploying this one needs meridian-ops to exist, and it does.

### SECURE N1 — `deadmanPing` never throws (`entities-enrich.js`)
- The whole body is in `try { … } catch (e) { console.log('[entities-enrich] dead-man check not sent: <name>'); return false; }`.
- This covers synchronous throws from `fetchImpl`, `AbortSignal.timeout`, `crypto.randomUUID`, `now()` and `ctx.waitUntil`.

## 2. Tests

| Fix | Test (new or changed) | On a3473f1 (mutation check: new tests copied onto `git archive a3473f1`) | Now |
|---|---|---|---|
| R2 | `holdings-days` DAYS (1), updated | fails | pass |
| R1 | `holdings-days` PREFLIGHT R1 (1)–(4): next chunk over budget → nothing deleted, no key/hold/stall, cursor stays; chunking and per-chunk counting; guard between chunks, before (est.) and after (real cost); tier fund not marked checked | 4/4 fail | pass |
| R1 | `holdings-cursor` PREFLIGHT R1 (5): live-schema meter, 8,800-row orphan month: Wed 7 chunks < 55k, Thu 1 chunk < 15k, Sun finishes; Sun-from-0 does 9 chunks in one run; counter never over the limit | fails | pass |
| R1 | `holdings-cursor` `meteredD1`: models the chunk DELETE, and now **throws** on an unmodelled rows DELETE (it had silently priced it as 0 via NaN) | — | pass |
| F1 | `App/Ops/tests/preflight-f1.test.mjs` (6): tier runs with progress not frozen in all three sites; no progress → frozen; no or empty tier → frozen as before; `tierProgress` edge cases; shared-import check | 4/6 fail (the 2 that pass are the unchanged-behaviour guards) | 6/6 |
| F1 | `sweep-contract.mjs` C1 vi and vii: parity, plus the **real sweep** raises no / one `job_frozen` | vi fails (2 checks) | pass |
| F3 | `Corporate Atlas/tests/preflight-enrich.test.mjs` F3 (1)–(4): binding path, URL fallback, 3xx/4xx/5xx/bad body/throw → null on both paths, no URL retry after a binding answer, toml binding | 4/4 fail | pass |
| F3 | `exp-backfill-wiring` PREFLIGHT F3: real `scheduled()`. With OPS bound there is 1 binding call (redirect manual) and 0 URL fetches, and the back-fill uses the binding's U. A binding 302/403 → Phase 1 on the counter, no back-fill, no URL fallback. | fails | pass |
| N1 | `preflight-enrich` N1 (1)–(2): sync throw from fetchImpl / now() / waitUntil → false, no throw | 2/2 fail | pass |
| N1 | `exp-backfill-wiring` PREFLIGHT N1: real `scheduled()` with a fetch that throws synchronously for `/sweep`: no throw, Phase 1 start+success accepted by the real ingest | fails | pass |

**Full suites at `ce2a544`:**

| Suite | Result |
|---|---|
| ETF `node --test` (App/ETF Refresh, incl. uit-build) | 99/99 |
| Entities `node --test` (App/Corporate Atlas) | 264 pass, 26 skipped, 0 fail |
| Ops `*.test.mjs` | all pass except `ops-a` (40/41) |
| Ops contract scripts | all pass: boost, cases 66, console-shell, control-split 101, dq ×3, heartbeats 39, invocations 4, migration-m1 29, schedules 24, sweep, sweep-ext 34 |

- **`ops-a`.** The only failure is the known `[REL.GO M-2] docs/ mirror` item (`ma-etf.js`, `ma-ops.js`). It clears at release with `generate-docs.mjs`.
- `ingest-contract.mjs` is a live-endpoint script (it needs `OPS_INGEST_URL` …) and was not run.

**A failure that was already there at a3473f1 (fixed in the tests, not in the code).**
- **What failed.** `heartbeats-contract.mjs` [ETF-PL C-1] fails at `a3473f1` (38/39).
- **Why.** MA-DEC-HLD.DAYS changed the holdings call to `getTodayWriteCount(db, budget.day)`, but this static regex still expected `getTodayWriteCount(db)`. The DAYS build and review did not run this suite.
- **The fix.** The regex now accepts either form. The property it checks still holds at `ce2a544`: the measurement read comes after all 4 cursor/status saves and sits inside try/catch.
- This is a test change inside `App/Ops/tests/`, and no assertion was weakened.

**UIT guard re-pin** (`App/ETF Refresh/uit/tests/uit-build.test.mjs`, 13/13):
- **The seventh accepted state.**
  - `PREFLIGHT_PIPELINE_SHA` `8b0f3569…2689`.
  - `PREFLIGHT_STORE_HOLDINGS_SLICE_SHA` `58f90a56…3c1b`.
  - The R1 block is pinned on its own (`PREFLIGHT_R1_BLOCK_SHA` `1ebd282b…8fa1`).
- **The undo check.** Swapping the R1 block back for the DAYS block gives the DAYS slice exactly (`d451ed33…`). Undoing the DAYS budget threading after that gives the COST slice.
- **Negative experiment.** The file was edited temporarily, then restored and its sha re-checked (`8b0f3569…`):
  - `>=` → `>` in the R1 pre-check → the guard fails (2 tests);
  - header `INSERT OR REPLACE` → `INSERT` → it fails (2 tests).

## 3. Dry runs (no deploy)

Command: `wrangler deploy --dry-run --outdir <scratch>` (wrangler 4.96.0) on the working tree and on `git archive a3473f1`. Exit 0 on all six.

| Worker | Bindings and vars versus a3473f1 |
|---|---|
| meridian-holdings | identical: DB, OPS_INGEST_URL, OPS_EMITTER |
| meridian-entities-enrich | one addition: `env.OPS (meridian-ops) Worker`; DB and the 3 vars unchanged |
| meridian-ops | identical: DB + 14 vars |

The toml diff is only the `[[services]]` block in `wrangler-entities-enrich.toml`. The holdings and ops toml files are unchanged, so the crons are unchanged.

## 4. Go-live inputs (checklist text; updates DAYS.REVIEW §4, for the go-live packet)

0. **Preconditions.** PREFLIGHT `ce2a544` is reviewed (MA-DEC-PREFLIGHT.REVIEW) and pushed. The account's writes today are known. There is no `.git` lock.
   - **EXPLAIN at step 0, read-only.** Run EXPLAIN on the two R1 statements:
     - the COUNT;
     - `DELETE FROM fund_holdings_monthly WHERE rowid IN (SELECT rowid FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ? LIMIT 1000)`.
   - EXPECT `idx_holdings_series_month` on the subquery, plus a rowid lookup. Do not run D1 on a Sunday.
1. **Deploy meridian-ops (F1) first**, before any new-code holdings run. Record the new version id and the previous (rollback) id.
2. **F2 registry.** Make a guarded write of `cf.meridian-holdings.intended_schedule` = `{"exprs":["0 4 * * sun,wed,fri"]}`. Keep the old value for rollback.
3. **Deploy meridian-entities-enrich** (`SKIP_UTC_DAYS [0,1,3,5]`, F3 binding, N1). Record the new and previous ids.
   - Check the deploy output lists `env.OPS (meridian-ops)`.
   - After the next 06:00 firing, the Phase 1 heartbeat or the expbf `analytics_U` should be non-null.
   - This step must come before the first Wed/Fri holdings cron.
   - It is independent of OPS.SECURE step E, but must precede it.
4. **Deploy meridian-holdings** (R1, R2, code and cron in one `wrangler deploy`). Record the new and previous ids.
5. **F5.** Confirm the schedules show `0 4 * * sun,wed,fri` and the account still has 4 of 5 cron triggers. If the deploy was rejected, stop: the old trigger and code are still live.
6. **Manual `/run`** on a non-cron day.
   - `write_limit` = 15,000 (R2). No expbf pause is needed for budget; F4 is closed by code.
   - Check:
     - `tier` lists ≤ 10 tickers;
     - the counter ≤ 15,000 + 2.5k;
     - outcome `ok`, with no `exceededCpu` (**G-CPU**);
     - no false `job_frozen` (F1).
7. **Watch Fri 04:00** (55k) **and Sun 04:00** (80k), with the same checks (**G-CPU**: `wrangler tail` or the Ops invocations view).
8. **Main Lane.** Record it in CLAUDE.md (F8), and resume expbf if it was paused.

**Versions to record:** meridian-ops, meridian-entities-enrich and meridian-holdings, each with its new id and the previous id it replaced.

**Rollback (F6, unchanged order).**
1. Restore the holdings trigger from the `f9cb3dd` tree (`0 4 * * sun`).
2. Run `wrangler rollback <prev>` for holdings.
3. Restore the registry `intended_schedule`.
4. Leave `etf_tier_state` in place.
5. Never roll entities-enrich back to `[0, 1]` alone while holdings is on Wed/Fri.

A meridian-ops rollback only restores the old frozen rule, so a tier run with progress may again raise a false `job_frozen`.

## 5. Notes for the reviewer
- **D1.** The R1 pre-check is per chunk (see §1). It is a deliberate departure from the Control's literal all-n formula, which would stall the pipeline on any orphan month of ≥ 8,000 rows.
- **F3 design choice.** The URL is a fallback only when OPS is **unbound**, not after a failed binding call. That keeps Phase 1 at one d1-today fetch.
- **R1 edge.** If the guard trips right after the **last** chunk, the run still returns budgetStopped. The next visit re-counts 0 rows and costs one no-op delete. That is cheap and correct.
- **Not done.** `getTodayWriteCount` / `incrementWriteCount` still read-modify-write the counter. That was already so and is out of scope.

## 6. Non-actions
- No D1 of any kind, no Cloudflare API call, no deploy, no secret, no `.env*`.
- I did not touch the exposure route, the front end, other Workers, Status, board, Tower, LANE_OPENER, config or Main Lane records. The 7 pinned records were committed unedited.
- No `git add -A`/`.`/directory, amend, reset, rebase, pull, force, delete or subagent.
- I did not open `13F Seed/gleif-seed.js` or `_to_delete/`.
- Scratch trees and dry-run bundles are in the session scratchpad, outside the repo.
