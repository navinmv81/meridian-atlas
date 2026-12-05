MA-DEC-ETF.EXPOSURE3.REVIEW — Report: independent review of reserve-before-compute + ETF-tab handling; closes EXPOSURE2 R1

```text
PACKET:     MA-DEC-ETF.EXPOSURE3.REVIEW · Control v1 (b6c7b925…9047) · Task v1 (3bb3abf8…f93b)
RUN:        r-20261205T092433Z-f66f · Architect (REVIEW-A) + ETF PL sign-off · interactive, LANE_OPENER_v4 (fc17f98b…b707)
SESSION:    97f50d52… (≠ build 68598bd5…, ≠ EXPOSURE2 review fbcaa2bf…)
REVIEWED:   git diff 1e966fe e7a120e · EXPOSURE3 Control v1 + Report (654e5c0d…c976c) · EXPOSURE2.REVIEW R1 · DML-1204-8
VERDICT:    PASS_WITH_NOTES — R1 CLOSED. A PASS is not deploy permission.
```

## 1. Summary

1. **Atomicity and bound hold.** The claim is one `INSERT … ON CONFLICT(key) DO UPDATE … WHERE … RETURNING` on one PK row. Its admission test and its write are the same SQLite statement, so on D1's single writer no other claim or reconcile can run between them. My own experiments (mixed terms, claims during reconcile, two days at once) all stay within `admitted ≤ ⌈(B − c₀)/R⌉` and `end ≤ max(c₀, B + R) + Σ(actual − R)⁺`.
2. **Classification is right at every boundary I tried.** Refusals write 0 rows, leave the row byte-identical and are `no-store`.
3. **Stale claims are bounded.** A crashed isolate blocks for at most 120 s. A late finisher's rows are counted once, and the total never goes negative.
4. **Budgets and reserve match DML-1204-8.** Fail-closed is preserved and hits are untouched. An admitted miss costs 2 writes; a refusal costs 0 writes and 2 D1 calls.
5. **ETF tab:** the change is confined to the exposure search. It is vanilla JS with no imports, and nothing else in the UI changed.
6. **Tests:** ETF 64/64. Golden 22/22 is byte-equal and the golden file is unchanged. Mutation 17/25 + 7/9 reproduced. The `ops-a` failure is exactly `docs/ma-etf.js` and is cleared by `generate-docs.mjs`; all 19 Ops files pass after a regeneration in a temp copy.
7. **Findings:** 9 notes, none blocking (§8). The one the Founder should know: the **effective daily ceiling is budget + one reserve**, i.e. 3.25M Mon–Sat and **1.75M on Sunday**, not 1.0M (N1). **ETF PL: SIGNED.**

## 2. Preconditions (Task step 1)

- No `.git/*.lock`. Branch `December-2026`. `HEAD` = `origin/December-2026` = `e7a120ee3eb028e62745f9fc496b07238e63401a`, which contains `e7a120e`.
- LANE_OPENER_v4 sha256 matches. `dispatch check`: eligible = [MA-DEC-ETF.EXPOSURE3.REVIEW], running = []. `begin` printed `BEGIN MA-DEC-ETF.EXPOSURE3.REVIEW run r-20261205T092433Z-f66f`.
- Control `b6c7b925…` and Task `3bb3abf8…` match `_Status.json`. EXPOSURE3 report sha256 = `654e5c0d…c976c`, as the Control names.
- Method: `git archive e7a120e` (whole tree) and `git archive 1e966fe App` were extracted to the session scratchpad. All suites and experiments ran there (node v24.14.1, node:sqlite, the suite's own fixture and `d1` adapter).

## 3. Q1 — Atomicity and bound

### 3.1 Why the claim is atomic

- **One statement.** It runs as one `.first()` call, so D1 receives one statement on one PK row (`holdings_pipeline_state.key`). The `DO UPDATE … WHERE` is evaluated on the stored row inside the statement that writes it. SQLite runs it as one implicit transaction.
- **One writer.** D1 serialises writes on its primary. Two isolates' claims are therefore totally ordered, and the second one sees the first one's reserve in `f`. Two isolates cannot both be admitted past the budget.
- **No hidden duplication.** D1 retries only read-only queries automatically, so a claim is never replayed. If a claim commits but its response is lost, the Worker returns 503 (fail closed). The orphan claim then counts as one reserve for at most 120 s, which is the safe direction.
- **Live acceptance of the SQL:** the build's live EXPLAIN (0 rows) shows that D1 accepts `json_each` correlated subqueries in the upsert `WHERE` and `SET`, plus `RETURNING`. No live concurrency test was run; the Control prohibits it.

### 3.2 Experiments (scratch `exp/q123.mjs`, against the real `src/index.js`)

| # | Case | Result |
|---|---|---|
| E1 | 30 parallel, mixed (every 3rd broad 720k, others 40k), all computes held until all 30 claims ran; start 0 / 0.9M / 1.76M / 2.4M | admitted **4 / 3 / 1 / 1** = the bound each time; end 1.52M / 1.70M / 2.48M / **3.12M** (≤ B + R = 3.25M); every refusal `busy`; `f = {}` at the end |
| E2 | Claims arriving while reconciles are held (start 1.0M, 2 in flight, 600k each) | claim during → `busy` (1.0M + 1.5M is not < 2.5M); after one reconcile → admitted; final c = 2.8M, `f = {}`; next miss → `exhausted`, header `2800000/2500000` |
| E3 | Two days at once: Sat 23:59:59.9 claim held across midnight, Sunday burst of 3 at 00:00:00.1 | Sat claim reconciles into **Saturday's** key (c 2.4M → 3.1M), Sat second claim `busy`. Sunday (B = 1.0M): 2 admitted + 1 `busy`, c = 1.4M, header `…/1000000`. The days are fully independent |
| — | Reproduction of the review's 10-parallel case | the suite's test passes: 2 admitted, 8 `busy`, end 2,939,999 |
| — | Old build `1e966fe` under the same experiment | never claims, so the gate never opens: the burst cannot even complete (exit 13). The suite's concurrency tests fail against it |

**Bound statement (verified):** `end ≤ max(c₀, B + R)` when every actual ≤ R. In general, `end ≤ c₀ + k·max(actual)` with `k ≤ ⌈(B − c₀)/R⌉ ≤ 4` (Mon–Sat) or `≤ 2` (Sunday).

## 4. Q2 — Classification

E4 (single request, no other traffic; `f` = in-flight claims, live):

| committed | in flight | result |
|---|---|---|
| 2,499,999 | 0 | 200 (admitted) |
| 2,500,000 | 0 | `exhausted` |
| 2,500,005 | 0 | `exhausted` |
| 1,750,000 | 1 × 750k | `busy` (sum = B, not < B) |
| 1,749,999 | 1 × 750k | 200 |
| 2,499,999 | 1 × 750k | `busy` |
| 2,500,000 | 1 × 750k | `exhausted` |
| 0 | 4 × 750k | `busy` |

- **Every refusal:** `total_changes()` delta 0, row byte-identical, `Cache-Control: no-store`. `busy` gives `Retry-After: 5` and `retryAfterSec: 5`; `exhausted` gives `resumesAt` = next 00:00Z and `Retry-After` to midnight.
- **Race between refusal and classify read (E5):** a claim refused while claims were in flight, whose in-flight claims reconcile over budget before the classify read, is reported `exhausted`. That is the true state by then. A manual reset in that gap gives `busy`, and the retry is then admitted. Both are harmless.
- **Malformed rows** fail closed (suite: 11 values). An `f` entry that is not JSON makes the claim statement throw (→ 503 `EXPOSURE_METER_ERROR`, `Retry-After: 60`).

## 5. Q3 — Stale claims

- **Expiry:** a claim counts while `expires_at > now`, which is strict. E7 (Sunday, two isolates die holding both slots): `busy` at +1 s and +119.999 s, admitted at +120 s.
- **Pruning:** every admitted claim rebuilds `f` from live claims only. E6b: an expired, unpruned entry is dropped on the next admission.
- **Late finisher (E6):** claim at T (start 2.0M), compute held for 200 s. At +60 s → `busy`. At +121 s a new miss is admitted and prunes the old claim (c 2.3M). The late finisher's reconcile at +200 s removes a claim that is no longer there (`json_remove` on a missing path is a no-op) and adds its 500k once: c = **2.8M**, `f = {}`. There is no double count, and the total cannot go negative, because `exposureRowsRead` only accepts finite values ≥ 0.
- **A reset mid-flight:** the reconcile recreates the row with `c = rows` (suite and builder §8).

## 6. Q4 — Budgets, reserve, writes

- **Budget:** `getUTCDay() === 0` → 1,000,000, otherwise 2,500,000. These are named constants citing DML-1204-8 and ASSESS.OPS F6. The key and the budget both come from the same `nowMs`. The suite's Sun 23:59:59 / Mon 00:00 edges pass, and E3 confirms them.
- **Reserve 750,000 vs the broad-term worst case:** 0.72M is the EXPOSURE.REVIEW **estimate** for `stock=A` when temp-table reads are billed. It has not been measured, so the margin is 4% (N2). Go-live check 2 measures it.
- **Fail-closed preserved:** claim throws → 503/60. Classify throws → 503/60. Reconcile throws → 503 with an isolate latch until 00:00Z. Compute throws → reserve kept, then 500. All are covered by the suite and re-run green.
- **Hits untouched:** a hit makes 0 D1 calls, including when the meter is over budget or unreadable (suite).
- **Writes:** an admitted miss is 2 statements (claim, reconcile) at about 1 row each (2 on the day's first insert). A refusal is 0 rows written, 2 D1 calls and ≈ 2 rows read. This matches EXPOSURE2.REVIEW's R1 sizing.

## 7. Q5 / Q6 — ETF tab, same answers, tests

### 7.1 Front end (`App/ma-etf.js`)

- **Scope:** three hunks, all in the exposure section: new helpers before `runExposureSearch`, the sequence guard, and the fetch/retry block. `node --check` passes. There is no `import` or `export` and no reference to another domain file. `index.html` and the stamp are untouched.
- **busy:** the loop fetches at most 3 times, i.e. 2 retries. It waits `retryAfterSec`, clamped to 1–10 s (5 if missing), and the "Searching…" markup stays up. After that it shows the short busy note. The fail-closed text (`busy: exposure search is unavailable…`) is not equal to `'busy'`, so it is shown as before and never retried.
- **exhausted:** shows the message, a 1 s countdown from `resumesAt` (a local midnight fallback if that cannot be parsed) and today's terms. The terms are HTML-escaped buttons that rerun the search.
- **Storage:** every `localStorage` access is in try/catch, with an in-memory fallback. A list from an earlier UTC day is ignored and replaced. The list is capped at 50. It holds only `{day, terms:[{mode,q}]}` in the user's own browser, with no other PII.
- **Robustness:** a newer search, or closing the panel, ends an older search's retry loop. A new search stops the countdown.
- **Tests:** `etf-exposure-ui` 9/9 pass. Against `1e966fe` 7/9 fail; the 2 that pass are the no-regression cases.

### 7.2 Suites (temp copy of `e7a120e`)

| Suite | Result |
|---|---|
| `App/ETF Refresh/tests/*.mjs` | **64 / 64** |
| `App/ETF Refresh/uit/tests/*.mjs` | 13 / 13 |
| `App/Ops/tests/*.mjs` (minus `ingest-contract.mjs`), as committed | `ops-a` 40/41: the only failure is **[REL.GO M-2] → `["ma-etf.js"]`**. `cmp` over `docs/*` finds only `docs/ma-etf.js` different |
| same, after `node generate-docs.mjs` **in the temp copy** | `ops-a` **41/41**, and all 19 Ops files pass |
| Golden | 22/22 byte-equal. `golden-daae367.json` is not in the diff |
| Mutation (`PROXY_SRC`/`ETF_SRC` = `1e966fe`) | server **17/25 fail**, UI **7/9 fail**, the same split the builder reported |

**D1 (`ops-a`) confirmed:** it is only the `docs/` copy of `ma-etf.js`, and the go-live's docs regeneration clears it. The repo's own `docs/` was not touched.

## 8. Findings

| # | Type | Finding | Blocks go-live? |
|---|---|---|---|
| **N1** | **note — Founder awareness** | **The effective ceiling is budget + one reserve.** The last claim is admitted while `c + in-flight < B`, so the day can end at up to **3.25M Mon–Sat and 1.75M on Sunday** (E1: 3.12M). This is the design the Control specifies ("total ≤ budget + one reserve"). But DML-1204-8's "1.0M on Sundays" was chosen against FIRDS' unmeasured 1.5–3M, and 1.75M + 3M leaves ≈ 0.25M for everything else on a Sunday. If the Founder wants 1.0M to be a hard Sunday ceiling, set the Sunday budget to 0.25M (1 claim admitted) or a smaller Sunday reserve in a later packet. Otherwise record the effective figures in the Decisions Log | No |
| N2 | note | The reserve margin is 4% over an **estimate** (0.72M, not measured). If a broad term reads more, the ceiling grows by Σ(actual − R) over ≤ 4 admitted claims. Go-live check 2 decides; raise `EXPOSURE_CLAIM_RESERVE` if `stock=A` reads > 750k | No |
| N3 | note | A compute that throws keeps the full 750k (x2 charged 250k). A term that reliably errors, such as a D1 timeout, exhausts the weekday budget after 4 failed misses (Sunday: 2). This is the safe direction but visible to users. Watch the day-after check | No |
| N4 | note — copy | "Searches already made today still return instantly" is usually true, not guaranteed. The edge cache is **per colo**, results live 12 h, and empty results only 5 min. A listed term can be a miss and get `exhausted` again. Acceptable for December; consider "usually" in a later copy pass | No |
| N5 | note | Unmetered reads: a crashed isolate's compute (≤ R each, Control-accepted, builder D4), and the P14/alias statements of every miss (pre-existing since x2, small) | No |
| N6 | note | The refusal/classify race (§4 E5) reports the state at read time. Correct and harmless | No |
| N7 | nit | Front end: if `getItem` works but `setItem` throws (quota), the list shows the stored copy, not the in-memory newest. Reruns go by index at click time, so another tab rewriting the list in between could rerun a neighbouring term. Cosmetic | No |
| N8 | note | Atomicity is shown by statement structure, D1's single writer, local serial execution and the live EXPLAIN acceptance. It is not shown by a live concurrent test, which is correctly prohibited. Go-live check 4 (`f = {}`) is the production signal that claims reconcile | No |
| N9 | confirmed | `ops-a` [REL.GO M-2] fails only on `docs/ma-etf.js`. The go-live's `generate-docs.mjs` (with the stamp bump) clears it; verified in a temp copy | No (release step) |

**R1 from EXPOSURE2.REVIEW: CLOSED.** The fix is the recommended one: an atomic conditional reserve before compute plus a reconcile, 2 writes per admitted miss and 0 per refusal. The concurrency test R1 asked for exists, and it fails against `1e966fe`. My own bursts never exceed `B + R` when actuals are ≤ R. 10 parallel broad misses from 1,499,999 now end at 2,939,999 instead of 8,699,999.

## 9. ETF Product Lead sign-off — **SIGNED**

- **Answers:** all 22 golden queries are byte-identical. The cache generation moves to `x3`, so no build serves another build's cache.
- **User-visible changes are the intended ones:**
  - `busy` is retried silently (≤ 2 × 5 s), then a short note;
  - `exhausted` shows a friendly message, a countdown to 00:00 UTC and this browser's terms from today.
- **Domain rules:** the meter lives in the ETF domain's own state table, under a key (`exposure_meter_`) that sorts before `offset_` and `writes_today_`. There is no schema change, binding, cron or secret. The front-end change stays inside `ma-etf.js`'s exposure view.
- **EXPOSURE2.REVIEW conditions:** condition 1 (R1 decided) is met by this build. Condition 2 (go-live checks in runbook step 4a) carries forward with the list below.

## 10. Go-live checks (runbook step 4a; supersede EXPOSURE2.REVIEW §9)

The builder's §8 checks 1–8 are endorsed, with these refinements:

1. **Cold miss** `stock=NVIDIA&meta=fc`: 200, `x-exposure-cache: miss`, `x-exposure-budget: <n>/2500000` (`/1000000` on Sunday).
2. **Broad term** `stock=A`, cold: record the change in `n`. **If it is > 750,000, raise `EXPOSURE_CLAIM_RESERVE` before relying on the bound** (N2).
3. **Repeat of check 1:** a hit, no budget header, same bytes.
4. **Meter row:** one PK read of `exposure_meter_<UTC date>`. Expect `f = {}` and `c` ≈ the sum of the `n` values (N8).
5. **F2:** `stock=L%E2%80%99OREAL` → 200.
6. **Never force a 503 in production:** no bursts and no meter edits to ≥ budget. The busy, exhausted, expiry and fail-closed paths are proven by tests and by §3–§5.
7. **ETF tab:** after the docs regeneration, hard-refresh (Pages `max-age=600`), run one search, and confirm `localStorage.maEtfExposureTermsToday` holds today's term. `ops-a` must be 41/41 after `generate-docs.mjs`.
8. **Day after:** compare `c` with Ops `cf/d1-today`, and note any `exhausted` or route-500 occurrences (N3). On the first Sunday, check how close `c` came to 1.75M (N1).

**Manual reset and rollback:** as builder §8. Deleting the day's key clears both committed rows and claims; it is verified harmless mid-flight.

## 11. Non-actions

- **D1:** none. No EXPLAIN was needed: the build's live EXPLAIN covers the three new statements, and the exposure SQL is unchanged. No table or system-table reads.
- **No** live HTTP calls, deploys, commits, pushes, secrets or `.env*`, installs or subagents. `docs/` in the repo is untouched; the regeneration ran only in the scratch copy. `13F Seed/gleif-seed.js` is untouched.
- **Repo writes:** this report only. Experiments are in the session scratchpad (`rv3/exp/q123.mjs`; archives `rv3/tree`, `rv3/old`).
