# MA-DEC-OPS.SECURE.REVIEW — Report (independent review, Architect REVIEW-A + Entities PL view)

```text
PACKET:     MA-DEC-OPS.SECURE.REVIEW · Control v1 4180f199…79c3 · Task v1 79fbb1c4…ec3e (both verified)
RUN:        r-20261205T190541Z-a5d2 · interactive · session ab400a22… (≠ build session a90e5738…)
REVIEWED:   git diff 9281c50 f9cb3dd · MA-DEC-OPS.SECURE_Control_v1 (136d6146…cb22) · its Report (5f80c582…940a, matches the pin) · MA-DEC-OPS.SECURE_Runbook (667184d7…481a)
VERDICT:    PASS_WITH_NOTES
DONE:       read-only git/file reads; suites and experiments in temp copies (git archive f9cb3dd / 9281c50, scratchpad)
NOT DONE:   no D1, no wrangler, no live HTTP, no deploy, no commit, no secret/.env read, no install, no subagent
```

A PASS is not deploy, Access or secret permission.

## Preconditions
No `.git/*.lock`; branch `December-2026`; HEAD = `origin/December-2026` = `f9cb3ddd9725054f36509484394541d1f274a4e6` (contains `f9cb3dd`, parent `9281c50`); `dispatch.mjs check` → eligible exactly this packet, nothing running; `BEGIN` printed. Untracked `_to_delete/` ignored.

## Verdict
**PASS_WITH_NOTES.** All six Control items are built as specified. The route ceiling holds (15 before, 15 after). The Health data is no longer anonymous. The openfigi-status cost is capped. The stamp comes from one constant. The dead-man watcher uses no new cron, and only meridian-ops writes `ops_*`. The tests are real: the new ones fail on the old sources, and no existing test was weakened. Nothing found blocks the go-live. There is one small hardening item on the entities-enrich call (N1), and four documentation/process items for the release packet.

## Evidence

### Suites on `f9cb3dd` (temp copy)
| Suite | Result |
|---|---|
| `App/Ops/tests/ops-secure.test.mjs` | 89/89 |
| `console-shell.mjs`, `ops-console.test.mjs` (58), `sweep-contract`, `sweep-ext-contract` (34), `cases-contract` (66), `dq-contract`, `dq-page`, `dq-seeds`, `heartbeats-contract` (39), `schedules-contract` (24), `control-split` (101), `invocations-subrequests` (4), `migration-m1` (29), `boost-heartbeat-resilience`, `patch-rel` (8), `health-check`, `jobs-registry-cases`, `lateness`, `admin-jobs-lateness` | all pass |
| `ops-a.test.mjs` | 40/41. The only failure is the known `[REL.GO M-2] docs/ mirror` item (`ma-etf.js`, `ma-ops.js`). It clears at release with `generate-docs.mjs`. |
| `App/ETF Refresh/tests/ops-health.test.mjs`; ETF `node --test` | 15/15; 84 pass / 0 fail |
| Entities `node --test` | 254–255 pass, 26 skipped. 1–2 fail, all in `fi-009-worker.test.mjs`, and it fails the same way on `9281c50`. The cause is the temp copy: the test shells out to `git show acfd069:…`, and the copy is not a git repository. This is environmental and not caused by this packet. (The build report's "118 pass" was a narrower run.) |
| `ops-deadman-ping.test.mjs` + `exp-backfill-wiring.test.mjs` | 11/11 |

### Mutation check
Method: `f9cb3dd` tests run against the `9281c50` versions of all six changed sources (`ops-api.js`, `cases.js`, `console-page.js`, `ma-ops.js`, proxy `index.js`, `entities-enrich.js`).

| Suite | Pass on old sources |
|---|---|
| ops-secure | 27/89 |
| ops-health | 3/15 |
| ops-deadman-ping | 0/4 |
| exp-backfill-wiring | 4/7 |
| ops-console | 54/58 |
| ops-a | 34/41 |
| console-shell | crashes (imports the missing `CONSOLE_RELEASE_STAMP`) |

The 27 ops-secure checks that still pass on the old code are guards that old and new code should both satisfy: 401/403 before D1, bad keys and bodies, 15 routes, "sweep unchanged without the header", the index plan, and fallback paths. Every shape, cache, stamp and dead-man raise/clear check fails on the old code. (The build report says 34/89 because it swapped only `ops-api.js`.)

### Dead-man replay against the real sweep log
I replayed `App/Corporate Atlas/logs/health-check.log` (13 Oct → 5 Dec 2026, 211 sweep end lines, 53 daily 06:00Z checks).
- **0 of 53 days** would have raised `sweep_stale`, at a 12 h threshold or any higher one.
- The oldest sweep at a 06:00Z check was **9.0 h** old (the 21:00Z = 22:00 BST slot, October).
- Every 08/12/18/22 London slot fired in that period: the Mac was awake, or caught up on wake, at every slot.

### Other experiments
- `deadmanPing` with a fetch that never answers: it settles in **2.003 s** on `TimeoutError`, inside `ctx.waitUntil`, and is logged only.
- `deadmanPing` with a fetch that **throws synchronously**: the exception escapes the function (see N1).

## Findings

### Q1 — ops-health behind Access: PASS
1. `GET /api/ops/admin/jobs?view=health` is dispatched inside `handleAdmin`, after `verifyAccessJwt` and `serviceGate`. `adminRouteId` gives this path the id `other`, so every service token gets 403 before D1. The route is Access-covered at the edge by the existing `api/ops/admin` path. The handler runs the same four queries as the old proxy route. They are now an `env.DB.batch` rather than a `Promise.all`; same reads, same shape, plus `source`, served with `jsonPrivate` (no ACAO, no-store). Without `?view=health` the route is still the fleet list (tested).
2. In meridian-proxy, `/api/ops-health` returns 410 with `Cache-Control: no-store`, no CORS and no D1. The check is the first one inside the `try`, ahead of every other route, and it covers any method; OPTIONS keeps the proxy's generic preflight, which carries no data. No other proxy route changed. `ma-ops.js` is not loaded by `App/index.html`, so the only caller was the console.
3. **Route ceiling:** 15 before, 15 after (test `[R]`).
4. **Console:** Health now goes through `data_opsAdmin` (same origin, `credentials: 'same-origin'`, `redirect: 'manual'`). An old meridian-ops answers with the fleet list, which has no `pipeline` key; the console then shows "health source not deployed yet" instead of wrong data. CSP `connect-src` drops meridian-proxy.
5. Nit: stale comments in `App/ma-ops.js` (lines ~206, 210, 365) still name `/api/ops-health`, and `data_proxyGet` in `ma-data.js` is now unused (already noted by the build). Neither has any effect.

### Q2 — openfigi-status snapshot in `ops_case_event`: ACCEPTABLE for go-live; recommend a dedicated table later
6. **Integrity of case history:** not affected.
   - Both case timelines read only `subject_type = 'exception'` or `'dq_ticket'` by `subject_id` (`cases.js` 336, 365).
   - Every idempotency lookup is by exact key, and `snapshot:` is a new namespace.
   - `ops_control` is already in the table's documented `subject_type` vocabulary (registry changes). `actor_source = 'system'` passes the CHECK.
   - No export or other reader of `ops_case_event` exists in `App/` or `tools/`.
7. **Retention:** the table is append-only and never pruned (delete trigger), so snapshots stay forever. That is at most 2 a day: ≤ 730 rows and < 0.5 MB a year. The storage is negligible, but it is cache data in the audit trail. Any future "all `ops_control` events" audit view will need `event_type <> 'snapshot'`. **Recommendation (non-blocking):** a later packet moves this to a one-row `ops_snapshot(key PK, payload, at)` with UPSERT. That needs a migration and its own CR, which this Control did not allow.
8. **Staleness and reads:**
   - Bound: 720 min, stated in the response as `max_age_min`, `snapshot_at` and `cached`.
   - Hit: one probe on `idx_ops_case_event_subject` (≈ 1 row; the test checks the SEARCH plan).
   - Miss: ≈ 171k reads plus ≈ 4 row-writes.
   - The 12-h-bucket idempotency key cannot block a needed write. A row in bucket k has `occurred_at ≥ k·12h`, so it goes stale only in bucket k+1 or later, where the key is new.
   - That gives ≤ 2 recounts per UTC day (≈ 342k reads worst case), however often the tab is loaded.
   - This also caps an **anonymous** caller until the Access paths go in, at step E: today every anonymous hit costs ≈ 171k reads; after step B it costs ≈ 1 read.
9. **Concurrency:** two loads racing on a miss both recount, and one row is kept (tested). This is acceptable for a single operator.
   - Narrow edge: if the newest snapshot row were unreadable or malformed, every load in that bucket would recount and the INSERT would be ignored, for up to 12 h. Rows are written only by this code from numeric counts, so this is theoretical. A later fix could fall back to the second-newest row.
10. UX nit: the Drift panel does not show the openfigi `snapshot_at`, so counts up to 12 h old read as live. Show "as of" in a later UI touch.

### Q3 — stamp: PASS
11. There is one constant, `CONSOLE_RELEASE_STAMP` (`rel-20261127`), in `console-page.js`. Both `ma-data.js` and `ma-ops.js` load with `?v=`. Test `[S]` fails if the constant differs from `App/index.html`'s stamps. CSP `script-src` is path-scoped, and a query string does not affect matching. No other shell change.
12. **Process note:** every release that bumps `index.html` stamps now has to edit `console-page.js` (the test forces this) **and deploy meridian-ops** for the console to pick it up. If it is not deployed, the console keeps the old stamp, which means today's ≤ 10-minute mix window, not a lasting break. **Condition C2:** the Main Lane adds "set `CONSOLE_RELEASE_STAMP`; deploy meridian-ops after Pages" to the release path in `CLAUDE.md` / the release runbook.

### Q4 — dead-man watcher (Entities PL view on the enrich call)
13. **No new cron; domain boundary holds.**
   - The ping rides the existing 06:00Z firing: `isPhase1`, which is minutes < 50.
   - entities-enrich makes one HTTP call. It has no SQL on `ops_*` (static test), and only meridian-ops writes `ops_*`.
   - Auth:
     - the key goes through `authenticateEmitter`;
     - the presented emitter must equal the `ops_job_registry.emitter_id` of `cf.meridian-entities-enrich.phase1`;
     - the enrich key cannot run the real sweep (403, tested);
     - without the header, the sweep endpoint behaves exactly as before.
   - Reusing the same key and emitter as the heartbeats is correct, and no new secret is needed.
14. **Entities PL view — cannot delay enrich:**
   - The request is inside `ctx.waitUntil`, is never awaited, has a 2 s `AbortSignal.timeout`, and ignores the answer.
   - The probe settled in 2.003 s on `TimeoutError`, after `scheduled()` had already moved on.
   - Subrequests: +1 on the 06:00 firing, 6 of 50 (wiring test asserts ≤ 6 on every path). The 06:50 Phase 2/3 firing, `fetch()`/`/run` and boost never send it.
   - It is placed after `hb.start()` and before `checkHold`, so a global hold does not silence the watcher (tested).
   - **Entities PL accepts the call**, subject to N1.
15. **N1 (Entities PL, should-fix before step D):**
   - The problem: `deadmanPing(env, ctx)` is called outside any `try`, and `fetchImpl(...)` runs before `.then/.catch`. A **synchronous** throw from fetch (or from `AbortSignal.timeout` / `crypto.randomUUID`) would escape into `scheduled()` before Phase 1 and fail that day's enrich run. The probe showed this with an injected fetch.
   - Production risk is low:
     - workerd's `fetch` rejects rather than throws for a request it can build;
     - the URL is an env var already used by the heartbeats, and regex-checked;
     - `crypto.randomUUID` and `AbortSignal.timeout` exist in workerd.
   - But the Control's "never throws" is not strictly true.
   - Fix: wrap the function body in `try { … } catch (e) { console.log(…) ; return false; }`, and add one test: "fetchImpl throws synchronously → returns false, no throw". Either fold it into the go-live fix list, or the Main Lane records acceptance.
16. **Staleness rule:**
   - The check takes the newest `local.health-check` **end** event (`ORDER BY started_at DESC`, `idx_ops_job_run_job_at`) and ages it by meridian-ops' own `received_at`, so a Mac clock drift cannot trip it.
   - A local `skipped`/`failed` end still counts as alive, which is correct: the watchdog ran.
   - Raises are deduped per silent spell. Clears skip any case a human reopened. `sweep_stale` is validated in the Worker vocabulary, not by a DB CHECK (002 header), so no schema change is needed.
   - Detection latency is ≤ 36 h.
17. **False alarms:**
   - **Freeze:** none expected. The longest planned gap at the 06:00Z check is 8 h in winter and 9 h in BST. `hold_all_jobs` stops neither the sweep nor the check, and the sweep checkpoint is 2027-06-30. The 53-day replay agrees (0 raises, worst 9.0 h).
   - **Mac sleep:** this is where the margin is thin.
     - If the 22:00 slot is missed (lid closed before 22:00 London, catch-up only on wake after 06:00Z), the last end is the 18:00 slot. That is ≈ 12 h old in winter (raise or no raise decided by seconds) and ≈ 13 h in BST (raise).
     - If 18:00 is missed too, it always raises.
     - It has not happened in 53 days, but the build report's "cannot false-alarm" holds only while the Mac is awake at 22:00 London.
   - **Local pause:** `health-check-pause.sh`, the Founder's documented control, makes each fire exit with **no network activity**. A local pause therefore raises `sweep_stale` within ≤ 36 h.
   - Neither point is mentioned in the runbook.
18. **How the Founder silences it** when the Mac is off or the sweep is paused on purpose:
   - An `ops_job_pause` row for `local.health-check` (runbook §5 kill switch 1). It is a D1 write, done in its own approved step.
   - Or `OPS_DEADMAN_ENABLED="false"` plus a meridian-ops deploy.
   - Or accept the case: it auto-clears at the first 06:00Z check after the sweep reports again.
   - **Condition C3:** the runbook (or the pause script's message) says that a local pause or a Mac that stays off past one 06:00Z check raises a sev2 `sweep_stale`, and gives these three options.
19. **Auto-clear latency** (recommendation, non-blocking):
   - A raised case is cleared only by the next 06:00Z call, up to 24 h after the sweep has recovered.
   - Meanwhile the 18:00 London sweep's "Open sev1/sev2 cases: N" line counts it, which is noise while the alarm is in fact running.
   - A meridian-ops-only follow-up could clear open `sweep_stale` cases when a sweep or sweep end event arrives. No new cron, no other Worker writing.
   - Also inherent and acceptable: a raised case is visible only in the console. The push channel (macOS notification) lives on the Mac being watched.
20. **Budget (from the code paths):**
   - Registry: 3 PK rows. Pause probe: ≈ 1. Newest end: ≈ 2 index rows. Open-case lookup on `idx_ops_exception_job_cond`: ≈ 1.
   - That is ≈ 10–30 reads per day.
   - Writes: 0 on a normal day; ≈ 11 row-writes on a raise or a clear.
   - Failure modes are as the build states: meridian-ops down → logged, no case that day; missing key → inert, or 401 fails closed; D1 error → 500, nothing written.

### Q5 — tests: PASS
21. The new tests fail on `9281c50` (see the mutation check above).
22. Changes to existing tests are legitimate and none is weakened:
   - `ops-a`, `ops-console` and the preview `fixtures.js` only move the Health path from the proxy to `?view=health`. `ops-console` is **tighter**: `isHealthRead` also requires `credentials: 'same-origin'` and `redirect: 'manual'`.
   - `console-shell` updates the exact CSP (proxy removed) and the exact stamped script `src`s; still exact-match checks.
   - `exp-backfill-wiring`: the fetch budget goes 5 → 6 and 3 → 4 for the one real dead-man request. The stub routes it to the **real** meridian-ops handler, and it gains a new assertion that the ping is sent on every hold or budget exit.
   - `ops-health.test.mjs` is rewritten to the 410 contract, and its shape checks now live in ops-secure `[H]`.

### Q6 — runbook: PASS, with two cross-packet notes
23. The order is consistent with COST, UIT and JOBS: Pages → meridian-ops → meridian-proxy → entities-enrich (outside 05:50–07:10Z) → Access paths. Also:
   - not Sunday and not in freeze windows, matching COST §3 and JOBS;
   - rollback targets are re-read on the day;
   - the "do not probe openfigi before B" warning is correct;
   - the expected 401 (not 302) on `/api/ops/ingest/sweep` after step E proves that ingest stays outside Access.
   - Drift reads in the console use `fetchWithTimeout` (default same-origin credentials), so the Access cookie is sent after step E. An expired session gives "network error", as the build reported.
24. **Cross-packet note (condition C4):**
   - COST §4's full rollback returns meridian-proxy to `9253b611…`, which **reopens anonymous `/api/ops-health`**. The new console does not use it, but the F5 exposure returns until the proxy is re-deployed. The release packet records this with the COST rollback.
   - JOBS step 2 creates a new meridian-ops version (secret put). SECURE's meridian-ops rollback target must be the version read **immediately before SECURE's deploy**, not `d9c3c386…`, or the JOBS key change would be lost too. Runbook §1.4 already says to re-read; the release packet must follow it in that order.

## Go-live conditions (for the release packet; none is permission)
- **C1:** N1 is fixed before step D (one guard plus one test, review by diff), **or** the Main Lane records acceptance of the residual risk.
- **C2:** the release path gains "set `CONSOLE_RELEASE_STAMP` with the `index.html` stamps; deploy meridian-ops after Pages" (Main Lane record / `CLAUDE.md`).
- **C3:** the runbook or the pause script states that a local pause, or a Mac off past a 06:00Z check, raises `sweep_stale` sev2, and how to silence it (§5 kill switch 1 / `OPS_DEADMAN_ENABLED` / let it auto-clear).
- **C4:** rollback targets for meridian-ops, meridian-proxy and entities-enrich are re-read immediately before each deploy, after JOBS' secret put. A COST proxy rollback is recorded as reopening `/api/ops-health`.
- **C5:** as already in the runbook: `generate-docs.mjs` clears the `ops-a` docs-mirror item; Access paths go in only after step B; do not probe `openfigi-status` anonymously before step B.

## Recommendations (non-blocking, later packets)
- R1: a dedicated `ops_snapshot` table (UPSERT, one row) instead of snapshot rows in the audit trail (finding 7). Also fall back to the second-newest snapshot on a malformed row (finding 9).
- R2: clear `sweep_stale` in meridian-ops when the sweep reports again, rather than at the next 06:00Z (finding 19).
- R3: show "as of" for openfigi on the Drift panel; tidy the stale `/api/ops-health` comments and the unused `data_proxyGet`.
