# MA-DEC-OPS.SECURE — Go-live runbook (Ops security + the alarm's watcher)

```text
WRITTEN BY:   Operations Lead (MA-DEC-OPS.SECURE build, run r-20261205T151344Z-f960), 2026-12-05
FOR:          The single December go-live, Thu 17 Dec (DML-1204-5). Nothing here was deployed, run or changed in the dashboard.
BASE:         December-2026 9281c50 → this packet's commit
WORKERS:      meridian-ops (App/Ops/wrangler-ops.toml) · meridian-proxy (App/ETF Refresh/wrangler.toml) · meridian-entities-enrich (App/Corporate Atlas/wrangler-entities-enrich.toml)
DASHBOARD:    Cloudflare Zero Trust → Access → the existing meridian-ops application (Founder)
NO CHANGE TO: crons (4 of 5 stay in use), bindings, secrets, vars in any toml, D1 schema, holdings, the exposure route, R-EXP1
```

## 0. What ships

| # | Change | Where | Live effect |
|---|---|---|---|
| 1 | System Health moves behind Access | meridian-ops `GET /api/ops/admin/jobs?view=health` (new view on an existing route); meridian-proxy `/api/ops-health` → **410**, no CORS, no D1; `ma-ops.js` reads Health through `data_opsAdmin` (same-origin, Access cookie) | Health tab needs a signed-in console; anonymous health data gone |
| 2 | `openfigi-status` snapshot | meridian-ops; snapshot row in `ops_case_event` (`ops_control` / `openfigi-status` / `snapshot`), reused while < **720 min** old | Drift-tab load ≈ 1 read (hit) instead of ≈ 171k; ≤ 2 recounts a UTC day |
| 3 | Access paths for the 4 metric GETs | dashboard only (§4) | anonymous callers get the Access login redirect |
| 4 | `ma-ops.js` / `ma-data.js` load with `?v=<release stamp>` (SEC-04, KI 22.53) | `App/Ops/src/console-page.js` `CONSOLE_RELEASE_STAMP`; CSP `connect-src` drops meridian-proxy | no mixed old/new console scripts after a release |
| 5 | Dead-man check on the health-check sweep (C1b D2) | entities-enrich 06:00Z firing sends one POST (`X-Ops-Check: deadman`) to meridian-ops `POST /api/ops/ingest/sweep`; meridian-ops raises / clears `sweep_stale` | a silent sweep (> 12 h) becomes a sev2 case from Cloudflare |

Route count on meridian-ops: **15 before, 15 after** (both new behaviours fold into existing endpoints).

## 1. Before the go-live (release packet)

1. **Release stamp — one place in this packet.** The release that bumps the nine `?v=rel-YYYYMMDD` stamps in `App/index.html` (release path step 2) also sets `CONSOLE_RELEASE_STAMP` in `App/Ops/src/console-page.js` to the same value (e.g. `rel-20261217`). `App/Ops/tests/ops-secure.test.mjs` `[S]` fails if they differ; `App/Ops/tests/patch-rel.test.mjs` pins the November stamp and is updated by the release packet as usual.
2. `node generate-docs.mjs`, commit `docs/` (brings the new `ma-ops.js`; clears the `ops-a` docs-mirror item).
3. Suites: `node App/Ops/tests/ops-secure.test.mjs`, `console-shell.mjs`, `ops-console.test.mjs`, `ops-a.test.mjs`, `sweep-contract.mjs`; `node "App/ETF Refresh/tests/ops-health.test.mjs"`; `node --test "App/Corporate Atlas/tests/ops-deadman-ping.test.mjs" "App/Corporate Atlas/tests/exp-backfill-wiring.test.mjs"`.
4. Record the live version of each Worker **before** deploying (rollback targets): `npx wrangler deployments list -c <toml>` for meridian-ops, meridian-proxy, meridian-entities-enrich. Last recorded: meridian-ops `d9c3c386…` (2026-11-05, ASSESS.SEC §1.1); meridian-proxy `9253b611…` (2026-10-26); the release packet re-reads them on the day, since other December packets deploy the same Workers in the same go-live.
5. Not inside a freeze window (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z) and not Sunday. **entities-enrich must not be deployed 05:50–07:10Z** (its 06:00/06:50 firings).

## 2. Go-live order (inside the single go-live; follow the COST runbook's overall order)

| Step | Action | Check | Why this order |
|---|---|---|---|
| A | Pages release (new `ma-ops.js` in `docs/`) | console Drift & Budget, Cases, DQ load as before | the new `ma-ops.js` asks meridian-ops for `?view=health`; until step B the old Worker answers with the fleet list, and the Health tab shows "Couldn't load system health (health source not deployed yet)" — no wrong data |
| B | `npx wrangler deploy -c App/Ops/wrangler-ops.toml` (meridian-ops) | §3 B-checks | the shell's new `?v=` stamp must not be requested before Pages serves the new file (a 10-min browser cache would pin the old file under the new stamp) |
| C | `npx wrangler deploy -c "App/ETF Refresh/wrangler.toml"` (meridian-proxy) | §3 C-check | the anonymous route closes only after the console has its new source |
| D | `npx wrangler deploy -c "App/Corporate Atlas/wrangler-entities-enrich.toml"` (outside 05:50–07:10Z) | §3 D-checks (next 06:00Z) | the dead-man needs meridian-ops step B first, or its call answers 403 (old sweep route, wrong emitter) — harmless, logged only |
| E | Founder: Access paths (§4) | §4 before/after | any time after B; the console sends the Access cookie same-origin |

## 3. Checks

**B — meridian-ops** (signed-in console, then anonymous `curl`; no D1 query is run by hand):
- System Health tab renders the pipeline card; DevTools shows one `GET /api/ops/admin/jobs?view=health` (same origin, 200, `source: "meridian-ops"`, `rows_read` ≈ 491) and no request to meridian-proxy.
- Drift & Budget: first load after deploy returns `openfigi-status` with `cached: false`; reload → `cached: true`, `rows_read` 1–2, same numbers.
- `curl -s -o /dev/null -w '%{http_code}\n' https://meridian-ops.navinmv1981.workers.dev/api/ops/admin/jobs?view=health` → **302** (Access, as for every admin path).
- `curl -s -X POST https://meridian-ops.navinmv1981.workers.dev/api/ops/ingest/sweep -H 'X-Ops-Check: deadman' -d '{}'` → **401** `unauthorized` (0 D1).
- The next health-check sweep (08/12/18/22 London) still records its run (console Cases unchanged; health-check log line shows HTTP 200).

**C — meridian-proxy:** `curl -si https://meridian-proxy.navinmv1981.workers.dev/api/ops-health | head -5` → **410**, no `access-control-allow-origin`, body `gone: moved behind Access (MA-DEC-OPS.SECURE)`. Product routes unchanged (home page and ETF tab load).

**D — entities-enrich** (next 06:00Z firing, observe only):
- `npx wrangler tail meridian-entities-enrich` around 06:00Z (or Workers Logs): one line `[entities-enrich] dead-man check: HTTP 200` (sweep fresh) or `HTTP 201` (raised). `HTTP 403` = registry emitter of `cf.meridian-entities-enrich.phase1` is not `entities-enrich-cf`; `401` = key mismatch; `202` = planned stop / switch.
- Phase 1, back-fill and their heartbeats unchanged (same events in the Ops fleet view).
- If the sweep is healthy: no `sweep_stale` case. A deliberate test is not required; `ops-secure.test.mjs` `[D]` covers raise/clear.

## 4. Access paths (SEC-02 option A) — Founder, dashboard only

Zero Trust → Access → Applications → the existing **meridian-ops** self-hosted application (the one covering `meridian-ops.navinmv1981.workers.dev/api/ops/admin`) → Configure → add these four public hostname/path entries, same policy as the app:

| Domain | Path |
|---|---|
| `meridian-ops.navinmv1981.workers.dev` | `api/ops/budget-risk` |
| `meridian-ops.navinmv1981.workers.dev` | `api/ops/openfigi-status` |
| `meridian-ops.navinmv1981.workers.dev` | `api/ops/cf/d1-today` |
| `meridian-ops.navinmv1981.workers.dev` | `api/ops/cf/invocations` |

Do **not** add `api/ops/ingest` (or `api/ops`, or the bare hostname): the cron Workers, local jobs and the health-check LaunchAgent post to `/api/ops/ingest/*` with emitter keys and cannot pass Access. System Health is already covered (it is under `api/ops/admin`).

| Anonymous request (curl, no cookie) | Before | After |
|---|---|---|
| `GET /api/ops/budget-risk` | 200 JSON, ACAO `*` (1 D1 read) | **302** to the Access login, 0 D1 |
| `GET /api/ops/openfigi-status` (do not probe before: up to ≈171k reads before step B) | 200 JSON | **302**, 0 D1 |
| `GET /api/ops/cf/d1-today` | 200 JSON (spends `CF_ANALYTICS_TOKEN` quota) | **302**, 0 subrequests |
| `GET /api/ops/cf/invocations?script=meridian-holdings` | 200 JSON | **302** |
| `POST /api/ops/ingest/sweep` (no key) | 401 JSON from the Worker | **401 JSON from the Worker** (not 302: proves ingest stays outside Access) |
| `POST /api/ops/ingest/run-event` (no key) | 401 | **401** |
| `GET /api/ops/admin/console` | 302 | 302 |

Signed-in console after the change: Drift & Budget loads all four panels (same-origin, the `CF_Authorization` cookie is sent). If the Access session has expired, the metric reads follow the login redirect cross-origin and show "network error"; reload the console to sign in (the admin views already say "signed out"). The Worker does not re-verify the JWT on these four GETs (edge-only protection, as option A was approved).

Rollback: remove the four paths from the application (instant).

## 5. Rollback

| What | Command / action | Effect | Leaves behind |
|---|---|---|---|
| meridian-ops | `npx wrangler rollback <version recorded in §1.4> -c App/Ops/wrangler-ops.toml` | old routes; Health tab of the new `ma-ops.js` shows "health source not deployed yet" — also roll back C (proxy) **and** Pages, or accept no Health tab | `openfigi-status` snapshot rows (≤ 2/day, append-only, harmless); any `sweep_stale` case (resolve in the console) |
| meridian-proxy | `npx wrangler rollback <recorded version> -c "App/ETF Refresh/wrangler.toml"` | anonymous `/api/ops-health` back (only the old `ma-ops.js` uses it) | — |
| entities-enrich | `npx wrangler rollback <recorded version> -c "App/Corporate Atlas/wrangler-entities-enrich.toml"` (outside 05:50–07:10Z) | no dead-man call; nothing raised or cleared any more | an open `sweep_stale` case stays open |
| Access paths | remove the 4 paths | anonymous metric GETs back | — |
| Pages | the release runbook's rollback source | old `ma-ops.js` (proxy Health) | — |

**Kill switches without a code rollback** (fastest first):
1. Planned Mac downtime / holiday absence: insert an `ops_job_pause` row for `local.health-check` covering the away window (the dead-man answers `202 sweep_paused`; the sweep's own lateness honours the same row). This is a D1 write: do it in its own approved step, not in a freeze window.
2. `OPS_DEADMAN_ENABLED = "false"` in `[vars]` of `App/Ops/wrangler-ops.toml` + deploy → `202 deadman_disabled`, 0 D1 reads (not set today; default on).
3. Registry: `local.health-check` `status = 'held'` or `ingest_enabled = 0` → `202 sweep_not_expected`.
4. `OPS_HEARTBEATS_ENABLED = "false"` on entities-enrich also stops the ping — but stops its heartbeats too; last resort.

## 6. Budget and failure modes (for the release packet)

| Item | Reads / day | Writes / day |
|---|---|---|
| Health tab | ≈ 491 per load (unchanged; was on the proxy) | 0 |
| `openfigi-status` | hit ≈ 1–2; ≤ 2 recounts × ≈ 171k = **≤ ≈342k worst**, typically ≤ 171k | ≤ 2 snapshot inserts × ≈ 4 = ≤ 8 |
| Dead-man (1 call at 06:00Z) | ≈ 10–30 | 0 normally; ≈ 11 on a raise or a clear |
| entities-enrich | +1 subrequest on the 06:00 firing (6 of 50) | 0 |

- **meridian-ops down at 06:00Z:** the call fails after ≤ 2 s, enrich logs it and carries on; no case can be raised that day (the console is down too). The next day's call checks again.
- **Key missing:** enrich's heartbeats and the ping are inert together (0 subrequests); meridian-ops secret missing → 401 (fails closed). Either shows as missed `cf.meridian-entities-enrich.phase1` slots in the sweep, which is the cross-check while the sweep runs.
- **Detection latency:** checked once a day at 06:00Z; a sweep that stops at time T is reported at the first 06:00Z after T + 12 h (≤ 36 h).
- **Cannot false-alarm in the freeze (from Fri 18 Dec):** the sweep runs 08/12/18/22 Europe/London; the longest planned gap is 22:00 → 08:00 = 10 h (8 h at the 06:00Z check) < 12 h; its checkpoint is 2027-06-30, so it keeps running through the freeze; `hold_all_jobs` stops neither the sweep nor the check; staleness is measured on meridian-ops' own `received_at` clock, so a Mac clock drift cannot trip it. A real stop (Mac off, LaunchAgent unloaded, key broken) is the alarm it exists for — declare planned absences with §5 kill switch 1.
- **Domain boundary:** entities-enrich sends one HTTP call and reads/writes no `ops_*` table; only meridian-ops writes `ops_*`. meridian-ops now also **reads** `etf_master` and `edgar_bootstrap_state` (Health; ETF domain, read-only, as it already read `holdings_pipeline_state`).
