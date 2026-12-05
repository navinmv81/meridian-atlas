MA-DEC-ETF.EXPOSURE3 — Report: reserve-before-compute exposure budget with ETF-tab handling (EXPOSURE2.REVIEW R1) — build only

```text
PACKET:     MA-DEC-ETF.EXPOSURE3 · Control v1 (b0e864d5…e185) · Task v1 (acaed5cc…4fb)
RUN:        r-20261205T083439Z-02cd · Engineering Lead (ETF PL domain rules) · interactive, LANE_OPENER_v4
COMMIT:     e7a120e (parent 1e966fe) on December-2026 · pushed · ls-remote = e7a120ee3eb028e62745f9fc496b07238e63401a
DEPLOY:     none (ships in the go-live: meridian-proxy deploy + docs/ regeneration with the release stamp)
```

## 1. Summary

1. **The atomic claim is built.** A miss now makes one conditional UPSERT on a single PK row before it computes. The UPSERT is admitted only if `committed + live in-flight reserves < budget`. After the compute, one UPSERT reconciles the claim to `meta.rows_read`. In the review's 10-parallel case, the old build (`1e966fe`, reproduced here) admits **10 of 10 and ends at 8,699,999**. This build admits **2 of 10 and ends at 2,939,999**, which is within budget + one reserve.
2. **Budget by UTC weekday:** 2,500,000 Mon–Sat and 1,000,000 Sunday, as named constants citing DML-1204-8 and ASSESS.OPS F6. The reserve is 750,000.
3. **The two refusals are distinct.**
   - `busy` (only in-flight claims block): 503 `{ok:false,error:"busy",retryAfterSec:5}` with `Retry-After: 5`.
   - `exhausted` (committed ≥ budget): 503 `{ok:false,error:"exhausted",resumesAt:"<next 00:00Z>"}` with `Retry-After` set to 00:00 UTC.
   - Neither is ever cached. Both write 0 rows.
4. **Stale claims expire after 120 s.** A test kills an isolate mid-compute. Its claim blocks at +60 s and +119.999 s, then stops counting at +120 s, and the next claim prunes it.
5. **ETF tab:** on `busy` it keeps "Searching…" and retries up to 2 times, then shows a short busy note. On `exhausted` it shows a friendly message, a live countdown and today's terms for this browser (clickable, served from the edge cache). Nothing else in the UI changed.
6. **Tests:**
   - ETF suite **64/64** (exposure 25, UI 9). Golden **22/22 byte-equal**, and the golden file is unchanged.
   - Mutation against `1e966fe`: server **17/25 fail**, UI **7/9 fail**.
   - Live EXPLAIN: 3 statements, 0 rows read and 0 written. The dry run shows `env.DB` only.
   - **One expected check failure:** `ops-a.test.mjs` [REL.GO M-2] (`docs/ma-etf.js` ≠ `App/ma-etf.js`). See §7 D1.

## 2. Preconditions (Task step 1)

- No `.git/*.lock`. Branch `December-2026`. `HEAD` = `ls-remote` = `1e966fe843746ebc4e85c446802130da41fdde06`.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` matches. `dispatch check`: eligible = [MA-DEC-ETF.EXPOSURE3], running = []. `begin` printed `BEGIN MA-DEC-ETF.EXPOSURE3 run r-20261205T083439Z-02cd`.
- Control `b0e864d5…` and Task `acaed5cc…` match `_Status.json`. All 7 pinned Main Lane records match the Task's sha256 values, checked at start and again just before the commit.
- Saturday, 08:35–08:49Z: not Sunday, and outside the freeze windows (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z).

## 3. Server design (`App/ETF Refresh/src/index.js`, exposure route only)

### 3.1 State

There is **one row per UTC day** in `holdings_pipeline_state`:

- **Key:** `exposure_meter_YYYY-MM-DD`. It sorts before `offset_` (rollback R0 range) and before `writes_today_` (Ops guard range); a test asserts both. The key is new rather than `exposure_rows_`, so its format can never clash with the never-deployed x2 integer counter.
- **Value (JSON):** `{"c": <committed rows>, "f": {"<claim id>": [<reserve>, <expires_at_ms>], …}}`.
  - Claim id: `q` + 16 random hex characters.
  - `f` holds at most ⌈budget / reserve⌉ live claims (4 Mon–Sat, 2 Sunday), plus any expired ones until the next claim prunes them.

### 3.2 Statements per miss

| Step | Statement | Rows written | D1 calls |
|---|---|---|---|
| Claim (admitted) | `INSERT … VALUES (key, {c:0,f:{id:[R,exp]}}) ON CONFLICT(key) DO UPDATE SET value = {c, f: live claims + id} WHERE c is integer ≥ 0 AND f is object AND c + Σ live reserves < budget RETURNING key` | 1 (2 on the day's first insert: row + PK autoindex) | 1 |
| Compute | unchanged: P14 + alias + exposure statement | 0 | 2–3 |
| Reconcile | `INSERT … ON CONFLICT DO UPDATE SET value = json_set(json_remove(value,'$.f.<id>'), '$.c', c + rows) RETURNING c`. If the key was deleted mid-flight, the INSERT recreates it with `c = rows`. | 1 | 1 |
| **Admitted miss total** | | **2** | **5 stock / 4 country** (same counts as x2) |
| Claim (refused) | the same claim statement; the `WHERE` is false | **0** (asserted with `total_changes()`) | 1 |
| Classify (refused only) | `SELECT value … WHERE key = ?` (PK) | 0 | 1 |
| **Refusal total** | | **0** | **2** |

- **Reconcile amount:** `meta.rows_read` of the exposure statement. If `meta` is absent, or the compute throws, the **reserve is kept**: 750,000 is committed. This replaces x2's 250,000 fallback.
- **Rows read by the meter itself:** about 1 per statement (the PK row). `json_each` iterates the row's own JSON, not a table.

### 3.3 Concurrency proof

- **Atomic check-and-add.** D1 executes each statement atomically on its database's single writer. The claim's admission check (`WHERE`, evaluated on the stored row) and its write (`SET`) are one SQLite statement on one PK row, so no other claim or reconcile can interleave between them. All claims are therefore totally ordered.
- **The admission invariant.** Each admission requires `c + L < B` before it adds `R`, where `L` is the sum of live reserves. Reconciles only ever lower `L + c` relative to the reserve when `actual ≤ R`, and the reserve is set at or above the broad-term worst case.
- **Bound 1 (admitted count).** Within one burst against committed `c₀`, the k-th admitted claim saw `c₀ + (k−1)R < B`. So k ≤ ⌈(B − c₀)/R⌉.
- **Bound 2 (end total).** The end total is at most `max(c₀, B + R)` when every actual is ≤ R. In general it exceeds that only by Σ(actual − R) over the admitted claims.
- **Tested** (`etf-exposure.test.mjs`, every admitted compute held at a gate until all N claims have run):
  - Review case: N = 10, 720k each, start 1,499,999 → admitted 2, 8 × `busy`, end 2,939,999. The next miss gets `exhausted`.
  - Grid: N ∈ {1, 3, 10, 25} × start ∈ {0, 1.0M, 2,249,999, 2,499,999, 2.5M}. Admitted = min(N, ⌈(B − start)/R⌉) exactly, and the end is ≤ max(start, B + R).
  - Three overlapping waves of 20 with random actuals (0–750k) and random compute times: the meter never exceeds B + R, and all claims are reconciled.
  - Old build, same burst (scratch reproduction, integer meter): 10/10 admitted, end 8,699,999.
- **The same SQL runs on live D1.** EXPLAIN (§6.1) confirms that D1 accepts `json_each` correlated subqueries in the upsert `WHERE` and `SET`, plus `RETURNING`.

### 3.4 Stale claims

- **Expiry:** `expires_at = claim time + EXPOSURE_CLAIM_TTL_MS (120 s)`. A claim counts only while `expires_at > now`, and every later claim prunes expired entries in the same write.
- **Bounded blocking:** a crashed isolate blocks for at most 120 s, and only to the extent of its reserve. Tested at +60 s and +119.999 s (`busy`), then +120 s and +120.001 s (admitted, claim pruned).
- **Trade-off, as the Control specifies ("stops counting"):** rows read by a compute that never reconciles are not metered. That is at most one reserve per crashed isolate.
- **Clock:** expiry compares Worker clocks (`Date.now()`) across isolates. Normal NTP skew of well under a second is negligible against 120 s.

### 3.5 Fail closed and unchanged behaviour

- **Claim throws:** 503 `EXPOSURE_METER_ERROR`, `Retry-After: 60`, no compute.
- **Claim refused and classify read throws:** the same 503.
- **Malformed stored values** all give 503 with no compute: `abc`, `''`, `123`, `null`, `[]`, string `c`, negative `c`, real `c`, missing `c`, string or array `f`. The `json_type` guards make the claim refuse instead of admitting, and the classify parser then throws. This closes x2's N1 (a blank or negative value read as 0).
- **Reconcile throws:** 503, nothing served or cached, and the isolate latches until 00:00 UTC (as x2).
- **Compute throws:** the reserve is kept and the route returns 500.
- **Cache hits:** untouched. A hit is served when over budget and when the meter is unreadable (0 D1 calls).
- **Headers:** `x-exposure-budget: <committed>/<budget>` on admitted misses and on busy/exhausted refusals. It is never stored with the cached copy.
- **Cache generation:** `x3`.

## 4. Front end (`App/ma-etf.js`, exposure search only)

- **busy:** the "Searching…" spinner stays up. The tab waits `retryAfterSec`, clamped to 1–10 s (5 if missing), then retries, up to **2** times. Then it shows "Exposure search is busy right now — please try again in a few seconds."
- **exhausted:**
  - It shows "Today's limit for new exposure searches has been reached", then "Searches already made today still return instantly. New searches resume at 00:00 UTC — in 13h 58m 59s". The countdown updates every second from `resumesAt` and changes to "now — search again" at 00:00 UTC.
  - Below that it lists the terms this browser searched today. Each term is a button that reruns it (switching to Country if needed), and the edge cache answers it.
- **Term list:**
  - Stored in `localStorage` key `maEtfExposureTermsToday` as `{day: <UTC date>, terms: [{mode, q}]}`. A term is added after any answered (200) search.
  - Duplicates move to the front, and the list is capped at 50.
  - A list from an earlier UTC day is ignored and replaced.
  - All storage access is wrapped in try/catch, with an in-memory fallback.
  - Terms are HTML-escaped.
- **Robustness:**
  - A newer search, or closing the panel, ends an older search's retry loop, so it never overwrites the screen.
  - A new search stops the countdown.
  - Other errors (400 text, the fail-closed meter message) display as before and are not retried.
- **Scope:** vanilla JS with no imports. New globals are prefixed `etfExp`/`ETF_EXP_` so they do not clash with `ma-entities.js` `exp_*`. `App/index.html` and its stamp are not touched. `docs/` is not regenerated.

## 5. Tests

| Suite | Result |
|---|---|
| `App/ETF Refresh/tests/*.mjs` | **64 / 64** (etf-exposure 25, etf-exposure-ui 9, hld-cost-migration 6, holdings-cursor 16, holdings-proxy 7, ops-health 1) |
| `App/ETF Refresh/uit/tests/*.mjs` | 13 / 13 |
| `App/Corporate Atlas/tests/*.test.mjs` | 124 tests: 98 pass, 26 skipped (environment-gated, unrelated to ETF files), **0 fail** |
| `App/Ops/tests/*.mjs` minus `ingest-contract.mjs` | 18 / 19 files; **`ops-a.test.mjs` fails one check:** [REL.GO M-2] docs/ mirror → `["ma-etf.js"]` (§7 D1) |
| `tools/factory/test/*.mjs` | 79 / 79 |

**Golden:** 22/22 byte-equal. `golden-daae367.json` is unchanged (sha256 `09d902e9…1899`).

**Server tests (new or rewritten under EXPOSURE3):**
- under-budget claim → reconcile;
- no-meta keeps the reserve;
- reconcile below and above the reserve;
- exhausted (0 rows written, `resumesAt`, `Retry-After`);
- busy (`Retry-After` 5, 0 rows written, the retry is admitted after reconcile);
- Sunday/Saturday/Monday budgets, including the 23:59:59 Sunday and 00:00 Monday edges;
- sequential misses never refused below budget;
- the 10-parallel review case;
- the N × start grid;
- random waves;
- stale-claim expiry;
- fail closed (claim error, classify error, 11 malformed values);
- hits served when over budget or the meter is unreadable;
- reconcile-failure latch;
- day rollover.

**Changed assertions (not weakened):**
- **Key prefix:** `x2` → `x3`.
- **Budget header:** `/1500000` → the day's budget.
- **Charge on a failed compute:** 250,000 → 750,000, plus a new assertion that the claim is gone.
- **Bounded-plan test:** its allowed-SCAN list gains `j VIRTUAL TABLE INDEX n:`, which is `json_each` over the meter row's own JSON, not a table. The `fund_holdings_monthly` assertions are unchanged.

**UI tests (`etf-exposure-ui.test.mjs`):** the real `ma-etf.js` runs in a vm with a fake DOM, fetch, storage and timers, as the `exp-ui` tests do. They cover:
- busy then OK;
- busy × 3;
- retry clamp;
- the exhausted message, countdown ticks and stop, list and escaping;
- rerun from the list;
- the UTC-day reset, dedupe and cap;
- storage that throws;
- a superseded search;
- other errors unchanged.

**Mutation (`1e966fe` sources):**
- `PROXY_SRC`: **17/25 fail**. Every meter test fails, plus the gen-key tests. The 8 that pass are golden, abuse guard, bounded plan, trend, D2, F1 ×2 and hit-over-budget, all unchanged behaviour.
- `ETF_SRC`: **7/9 fail**. The 2 that pass are "superseded" (the old code never retries) and "other errors unchanged", which is the no-regression check.

## 6. Checks

### 6.1 Live EXPLAIN

The run was D1 `meridian-etf --remote --json`, one call at 08:47:56Z. Statements were generated from the committed source constants with literals inlined.

| # | Statement | rows read / written | Plan |
|---|---|---|---|
| 1 | Claim (reserve 750000, budget 2500000) | 0 / 0 | `CORRELATED SCALAR SUBQUERY 3` → `SCAN j VIRTUAL TABLE INDEX 3:`; `CORRELATED SCALAR SUBQUERY 2` → `SCAN j VIRTUAL TABLE INDEX 3:` (json_each over the one row's value; PK conflict check) |
| 2 | Reconcile | 0 / 0 | empty plan (single-row VALUES insert, PK conflict) |
| 3 | Classify read | 0 / 0 | `SEARCH holdings_pipeline_state USING INDEX sqlite_autoindex_holdings_pipeline_state_1 (key=?)` |

- The local plan (node:sqlite) is identical.
- The exposure statement SQL is unchanged since `1e966fe`, so it was not re-EXPLAINed.

### 6.2 Dry run and config

- `npx wrangler deploy --dry-run -c "App/ETF Refresh/wrangler.toml"` (wrangler 4.96.0): upload 99.94 KiB / gzip 21.80 KiB.
- Bindings: `env.DB (meridian-etf)` only.
- `wrangler.toml` is unchanged. Bindings, vars, routes and secrets are not touched.

### 6.3 Hashes at `e7a120e`

| File | sha256 |
|---|---|
| `App/ETF Refresh/src/index.js` | `34755918e509914d188932327906ad1b4e3c087b3e26cd4e9f55313bcea27b37` |
| `App/ma-etf.js` | `0e639edb0121663ab095c4f73ed8d613768e13e322ecc01af525318aec2ba92c` |
| `App/ETF Refresh/tests/etf-exposure.test.mjs` | `46cac99d6bcd48f322f3f944169e62aa23bb9dbb5729a65c678c4454a100edae` |
| `App/ETF Refresh/tests/etf-exposure-ui.test.mjs` | `875b3e1c51dac30baf3b96d70add993eaea5588a29169720ce11b019efb82420` |

## 7. Deviations and notes for the reviewer

| # | Type | Note |
|---|---|---|
| **D1** | **expected failing check — reviewer to confirm** | `ops-a.test.mjs` [REL.GO M-2] requires `docs/` to mirror `App/` byte for byte. This Control both changes `App/ma-etf.js` and forbids regenerating `docs/`, and DML-1204-8 says "docs regenerated then" (at the go-live). The check therefore fails on exactly `ma-etf.js` until the go-live runs `generate-docs.mjs`. Every other Ops check passes. The live site is not affected: Pages serves `November-2026` `/docs`. I treated this as Control-mandated rather than a stop gate. If the reviewer reads it as a gate, the remedy is the go-live's own docs step, not a change here. |
| D2 | design choice | The new key name `exposure_meter_` (not `exposure_rows_`) keeps a JSON value from ever meeting x2's integer parser. x2 was never deployed, so no rows exist under either key. |
| D3 | design choice | `busy` uses `Retry-After: 5` (Control ≤ 10). With 2 retries, a user waits at most about 10 s before the busy note. A typical compute is a few seconds. |
| D4 | Control-specified trade-off | An expired claim's rows are not metered (≤ one reserve per crashed isolate). The alternative, committing the reserve on expiry, would change the Control's "stops counting" and was not done. |
| D5 | note | A busy refusal does not prune expired claims, because its write is a no-op. The next admitted claim does. Expired claims never count either way. |
| D6 | note | A refused miss costs 2 D1 calls (1 no-op write, 1 PK read). x2 cost 1. Workers Free caps requests at 100k/day, so refusals stay ≤ 0.2M meter reads/day in the worst case. |
| D7 | note | Product effect: at 2.5M/day with a 750k reserve, up to 4 broad or about 10 normal uncached searches can run concurrently before `busy`. Sundays allow 2 concurrent. Re-examine with a week of go-live data (EXPOSURE2.REVIEW N11). |

## 8. Release notes for the go-live packet (runbook step 4a)

**Deploy order:**
- meridian-proxy `e7a120e` (or later) with `wrangler deploy -c "App/ETF Refresh/wrangler.toml"`;
- then `node generate-docs.mjs` with the release `?v=` stamp bump, which also clears D1 above;
- then the Pages switch.

**Go-live checks** (replace EXPOSURE2.REVIEW §9 checks 1–4 and 8):
1. **Cold miss:** `curl -sI '<proxy>/api/etf-exposure?stock=NVIDIA&meta=fc'` → 200, `x-exposure-cache: miss`, `x-exposure-budget: <n>/2500000` (`/1000000` on a Sunday). `n` is the committed total after this miss.
2. **Broad term:** `stock=A`, cold. Record the change in `n`, which is that term's real `rows_read`. If it is above 750,000, raise `EXPOSURE_CLAIM_RESERVE` in a follow-up.
3. **Repeat of check 1:** `x-exposure-cache: hit`, no `x-exposure-budget` header, same body bytes.
4. **Meter row:** one PK read, `SELECT key, value FROM holdings_pipeline_state WHERE key = 'exposure_meter_<UTC date>'`. Expect `{"c":<≈ sum of n>,"f":{}}`. An empty `f` means every claim reconciled.
5. **F2** as before: `stock=L%E2%80%99OREAL` → 200.
6. **No forced 503s in production:** no burst test and no meter edits to ≥ budget. The busy, exhausted, expiry and fail-closed paths are proven by tests.
7. **ETF tab (front end):** after the docs regeneration, run one normal search in the Exposure Explorer. Confirm results, and that `localStorage.maEtfExposureTermsToday` holds today's term.
8. **Day after:** compare `c` with Ops `cf/d1-today` rows read, and check how often `exhausted` was reached.

**Manual reset (N1):**
- `DELETE FROM holdings_pipeline_state WHERE key = 'exposure_meter_<UTC date>'` (one PK delete) clears both the committed rows and any in-flight claims for that day.
- A compute that is mid-flight at that moment recreates the row with its own rows on reconcile, which is harmless.
- Old day keys accrue one per day. A later packet can drop them with one PK-range DELETE on the `exposure_meter_` prefix.

**Rollback:**
- Proxy: roll back to the pre-go-live version as runbook §3a. The x3 meter rows can stay, and x2/x1 never read them.
- Front end: Pages rollback, as for the release. The old `ma-etf.js` shows a 503's `error` text (`busy`/`exhausted`) verbatim.

## 9. Non-actions

- **D1:** 1 call, 3 `EXPLAIN QUERY PLAN` statements, 0 rows read and 0 written. No table reads or writes, no system tables, no DDL, `--file` or PRAGMA.
- **No** deploys, `docs/` regeneration, `index.html` stamp change, secrets or `.env*`, installs or subagents. Status, board, Tower and LANE_OPENER files are not edited. `13F Seed/gleif-seed.js` is untouched.
- **Commit:** one commit, `e7a120e`, holding the 4 source/test files, this packet's Control and Task, and the 7 pinned Main Lane records, added by explicit path. Pushed `December-2026`. No amend, reset, rebase, pull or force.
- Scratch experiments are in the session scratchpad only (`exp3/`).
