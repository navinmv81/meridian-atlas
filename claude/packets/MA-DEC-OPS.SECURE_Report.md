# MA-DEC-OPS.SECURE — Report (build only)

```text
PACKET:     MA-DEC-OPS.SECURE · Control v1 136d6146…cb22 · Task v1 d737e9d6…8d9c (both verified)
RUN:        r-20261205T151344Z-f960 · interactive · Operations Lead · 2026-12-05 15:13Z →
COMMIT:     f9cb3ddd9725054f36509484394541d1f274a4e6 (parent 9281c50) = origin/December-2026 (ls-remote checked)
OUTCOME:    Built and tested. Nothing deployed, no dashboard change, no secret, no D1 query (not even EXPLAIN), no new cron.
RUNBOOK:    claude/packets/MA-DEC-OPS.SECURE_Runbook.md
REVIEW:     MA-DEC-OPS.SECURE.REVIEW (Architect; Entities PL eyes on the one entities-enrich call)
```

## Preconditions
No `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote` = `9281c504544db9bae2c39891f7e4beb5e8b735a3`; all 7 pins matched at start and again just before the commit; `dispatch.mjs check` → eligible exactly `MA-DEC-OPS.SECURE`, nothing running.

## What was built

| # | Item | Change | Files |
|---|---|---|---|
| 1 | ops-health behind Access (ASSESS.SEC F5) | New `opsHealth()` in meridian-ops, served as **`GET /api/ops/admin/jobs?view=health`** (folded into an existing admin route). Same 4 queries and response shape as the proxy route, plus `source`. Human-only: route id `other`, so service tokens get 403 before D1. meridian-proxy `/api/ops-health` → **410**, `Cache-Control: no-store`, no CORS, no D1 (FIX0 pattern); no other proxy route changed. `ma-ops.js` reads Health through `data_opsAdmin` (same-origin, Access cookie, `redirect: manual`), shows "signed out" / "health source not deployed yet" states. | `ops-api.js`, `ETF Refresh/src/index.js`, `App/ma-ops.js` |
| 2 | openfigi-status cache (ASSESS.OPS F8, SEC F4) | Result kept as a snapshot row in `ops_case_event` (`ops_control` / `openfigi-status` / `snapshot`, JSON payload, actor `service:meridian-ops`, `system`) — an Ops-owned table this Worker already writes; **no schema change**. Reused while < **N = 720 min**. Cache API not used: it is a no-op on `workers.dev`. Idempotency key = the 12-h bucket. Shape kept; adds `cached`, `snapshot_at`, `max_age_min`, `rows_read`. Read error → recount; write error → still answers. | `ops-api.js` |
| 3 | Access paths (SEC-02 option A) | Documentation only: the 4 paths, ingest stays outside, before/after anonymous expectations, rollback. | Runbook §4 |
| 4 | SEC-04 stamp (KI 22.53) | `console-page.js` loads `ma-data.js` and `ma-ops.js` with `?v=${CONSOLE_RELEASE_STAMP}`; **one constant** (`rel-20261127` today) that the release sets together with `App/index.html`'s 9 stamps (release path step 2; runbook §1.1); a test fails if they differ. CSP `connect-src` drops meridian-proxy. | `console-page.js` |
| 5 | Dead-man watcher (C1b D2) | entities-enrich's existing 06:00Z firing calls `deadmanPing()` — one fire-and-forget POST (2 s timeout, never awaited, never throws) to `POST /api/ops/ingest/sweep` with `X-Ops-Check: deadman`, same emitter and key as its heartbeats, URL derived from `OPS_INGEST_URL` (no new var). meridian-ops `deadmanCheck()` raises `sweep_stale` (sev2) when the newest `local.health-check` end event was received > 12 h ago (or never), clears open/acknowledged `sweep_stale` cases when fresh (not ones a human reopened). `sweep_stale` added to `EXCEPTION_TYPES` and to the console labels ("Alarm silent"). | `ops-api.js`, `cases.js`, `entities-enrich.js`, `ma-ops.js` |
| 6 | Runbook | Go-live order, checks, Access steps, rollback targets, kill switches, budget, failure modes. | Runbook |

**Route count (meridian-ops): 15 before, 15 after.** Health = a `view` on `GET /api/ops/admin/jobs`; dead-man = a header on `POST /api/ops/ingest/sweep`. Without the header the sweep endpoint behaves exactly as before (tested).

## Dead-man design statements (Control item 5)
- **No new cron:** rides the existing `0 6 * * *` firing of meridian-entities-enrich; cron slots stay 4 of 5.
- **Domain boundary:** entities-enrich only sends one HTTP call; it has no SQL on any `ops_*` table (static test). Only meridian-ops writes `ops_*`. The caller is authorised from the registry: the presented emitter must equal `ops_job_registry.emitter_id` of `cf.meridian-entities-enrich.phase1` (live: `entities-enrich-cf`).
- **Per day:** 1 call; ≈ 10–30 rows read (3 registry PK rows, a pause probe, the newest end event ≈ 2, the open-case lookup); 0 writes on a normal day; ≈ 11 row-writes on a raise or a clear. Enrich: +1 subrequest on the 06:00 firing (6 of 50).
- **Failure modes:** meridian-ops down → the call fails after ≤ 2 s, logged only, enrich unaffected, no case that day; key missing on enrich → inert with its heartbeats (0 subrequests); `OPS_INGEST_KEYS` missing on meridian-ops → 401 (fails closed); D1 error → 500 private, nothing written. Kill switches: `OPS_DEADMAN_ENABLED="false"` (0 reads, default on, no toml change today), an `ops_job_pause` row for `local.health-check`, registry held/retired/`ingest_enabled=0`.
- **Why no false alarm in the freeze:** sweep slots 08/12/18/22 Europe/London → longest planned gap 10 h (8 h at the 06:00Z check) < 12 h; sweep checkpoint is 2027-06-30 so it keeps running through the freeze; `hold_all_jobs` stops neither the sweep nor the check (the ping is sent before enrich's hold/budget exits); staleness uses meridian-ops' own `received_at`; planned stops (pause row, held/retired, ingest off) answer 202 and raise nothing. Tested on a freeze-period Sunday with `hold_all_jobs = true`.
- **Detection latency:** ≤ 36 h (first 06:00Z after the sweep has been silent 12 h).
- **Entities PL review point:** the only entities-enrich change is `deadmanPing()` + one call line in `scheduled()` under `isPhase1`, before `checkHold` (so a hold does not silence it). `fetch()` (/run, boost) never sends it.

## Budgets
| Route | Before | After |
|---|---|---|
| Drift-tab `openfigi-status` | ≈ 171k reads per load | hit ≈ 1–2 reads; miss ≈ 171k + ≈ 4 writes; **≤ 2 misses per UTC day (≤ ≈342k worst)** — test: 432 loads over 3 days → ≤ 2 recounts each day |
| Health | ≈ 491 reads per load on the anonymous proxy | same ≈ 491 on meridian-ops behind Access; proxy route 0 |
| Dead-man | — | ≈ 30 reads/day, 0 writes normally |
meridian-ops now also **reads** `etf_master` and `edgar_bootstrap_state` (Health; ETF domain, read-only). Comment header updated.

## Tests
| Suite | Result |
|---|---|
| `App/Ops/tests/ops-secure.test.mjs` (new) | **89/89** — [H] Health auth (401 no JWT, 403 service token), shape, no entity_master, no LIKE, exactly 4 queries, no write, private headers, fleet list unchanged, ma-ops path; [F] miss/hit, query count, index SEARCH plan, 12-h bound both sides, 3-day load loop ≤ 2 recounts/day, race, bad payload, read/write errors; [S] stamp = index.html stamps, both tags, bump, CSP; [D] 401/401/403/fail-closed/switch/400s, raise, dedupe, clear + audit event, 12-h boundary, start-only does not count, new spell → new case, human reopen not cleared, 5 planned stops, expired pause, freeze Sunday with hold, caller/registry/D1 error paths, sweep unchanged without header; [R] 15 routes |
| `App/Corporate Atlas/tests/ops-deadman-ping.test.mjs` (new) | 4/4 — request shape, 5 inert cases, never throws, placement / no ops_* SQL |
| `App/ETF Refresh/tests/ops-health.test.mjs` (rewritten: 410) | 15/15 (shape checks moved to ops-secure [H]) |
| `exp-backfill-wiring.test.mjs` (updated: ping routed to the real dead-man check; fetch budget 5 → 6, 3 → 4) | 7/7 |
| `console-shell.mjs` (CSP, stamped srcs) · `ops-console.test.mjs` (Health = same-origin admin read) · `ops-a.test.mjs` (Health path) | 12/12 · 58/58 · 40/41 |
| All other Ops suites; ETF `node --test` (71/71); Entities `node --test` (118 pass, 0 fail, 26 skipped as before) | unchanged vs baseline |

- **Only failure:** the known `ops-a` `[REL.GO M-2] docs/ mirror` item, now listing `ma-etf.js` (as at baseline) and `ma-ops.js` (this packet; `docs/` is regenerated at release, not in a build packet).
- `ingest-contract.mjs` is a live probe needing production keys: not run (as at baseline).
- **Mutation check against `9281c50`** (sources extracted to the scratchpad): ops-secure 34/89 (every [H]/[F]/[D] behaviour check fails on the old ops-api.js); proxy test 3/15; ops-deadman-ping 0/4.
- **Browser preview** (the console preview harness with fixtures, local static server): Health tab requests `GET /api/ops/admin/jobs?view=health` and renders; `?fail=health` shows "Couldn't load system health (HTTP 500)." with Try again.

## Commit
`f9cb3dd`, 24 paths, parent `9281c50`, pushed; `ls-remote` = `f9cb3ddd9725…`. Sources/tests (14), runbook, Control v1, Task v1, and the 7 pinned Main Lane records committed byte-identical. Not committed: this report, `MA-DEC-OPS.SECURE_Status.json` (dispatcher-owned).

## Notes for the review and the go-live packet
1. **Go-live order matters** (runbook §2): Pages → meridian-ops → meridian-proxy → entities-enrich (not 05:50–07:10Z) → Access paths. Pages before meridian-ops so the new `?v=` URL is never cached with the old file.
2. The release packet sets `CONSOLE_RELEASE_STAMP` with the `index.html` stamps; `patch-rel.test.mjs` still pins `rel-20261127`.
3. Option A protects the 4 metric GETs at the edge only (the Worker does not re-verify the JWT on them), as approved. With an expired Access session, Drift panels show "network error" until the console is reloaded.
4. `ma-data.js` still defines `data_proxyGet` (now unused by `ma-ops.js`); not edited — outside this packet's allowed paths.
5. The snapshot rows are append-only in `ops_case_event` (≤ 2/day, < 1 KB/day); a later packet may prefer a dedicated table.
6. Holiday absence of the Mac is a real alarm by design; declare it with an `ops_job_pause` row (a D1 write in its own approved step).
