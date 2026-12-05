# MA-DEC-OPS.SECURE — Ops security and the alarm's watcher: ops-health behind Access, openfigi-status cache, ma-ops.js stamp, dead-man check — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Operations Lead — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-OPS.SECURE.REVIEW — independent Architect review
APPROVED BY:  Founder — C1b D2 (watcher) and D4 (security) (DML-1202-1); Start Approval in MA-DEC-OPS.SECURE_Status.json. Deploys, Access dashboard changes and any secret change happen only in the go-live
PACKET:       MA-DEC-OPS.SECURE · Control v1 · usage class heavy · write owner Operations Lead
```

## Sources
`claude/packets/MA-DEC-ASSESS.SEC_Report.md` §1, §3 (option A/B/C), §6 F4, F5, F9; `MA-DEC-ASSESS.OPS_Report.md` §8 (F8 openfigi-status ≈171k reads per load), §11 F1–F2; run spec SEC-04 (KI 22.53). Branch `December-2026`, HEAD `9281c50` = origin.

## What
1. **ops-health (ASSESS.SEC F5):** move the console Health tab's data source off the anonymous `meridian-proxy` `GET /api/ops-health` into meridian-ops behind Access (same-origin for the console; fold into an existing admin route if the 15-route ceiling requires — state the route count before/after). Remove the anonymous proxy route (or make it 410 like FIX0's control routes) and update the console to the new source. No other proxy route changes.
2. **openfigi-status (ASSESS.OPS F8, SEC F4):** stop the ≈171k-reads-per-load cost: cache its result (Cache API or a small D1 snapshot row refreshed at most once per N minutes, N stated) so a Drift-tab load costs ≤ a few hundred reads; keep the shape.
3. **Access paths (SEC-02 option A) — documentation only:** the exact paths for the Founder to add to the existing meridian-ops Access app in the dashboard at go-live (the 4 metric GETs: `budget-risk`, `openfigi-status`, `cf/d1-today`, `cf/invocations`), with the check that `/api/ops/ingest/*` stays outside Access, and the before/after anonymous expectations. Write them into `claude/packets/MA-DEC-OPS.SECURE_Runbook.md`.
4. **SEC-04 `ma-ops.js` stamp (KI 22.53):** the console shell (`App/Ops/src/console-page.js`) loads `ma-ops.js` with the release `?v=` stamp, taken from one constant that the go-live release bumps together with `App/index.html`'s stamps (state where the release sets it).
5. **Dead-man watcher (C1b D2):** if the health-check sweep (the only alarm, a local LaunchAgent) stops reporting for > 12 h, a case must be raised **from Cloudflare**, with **no new cron** (cron slots 4/5). Design: an existing daily cron Worker (e.g. entities-enrich at 06:00/06:50, already an ingest emitter) calls a new key-authenticated meridian-ops ingest path (or reuses `ingest/sweep` semantics) that checks the newest health-check end event and raises/clears a `sweep_stale` case; only meridian-ops writes `ops_*`. State the domain boundary (entities-enrich only sends one HTTP call; no Ops table access), the per-day reads/writes, failure modes (meridian-ops down, key missing), and why it cannot itself false-alarm during the planned freeze. If the cleanest design needs a change in entities-enrich, keep it to that one call and get it reviewed with Entities PL eyes in the review.
6. **Runbook:** go-live steps for items 1–5, rollback targets (meridian-ops, meridian-proxy, entities-enrich if touched), checks.

## Tests
Ops suites extended for the moved Health source, the openfigi cache (hit/miss, staleness bound, read cost), the stamp, the dead-man (stale → case, fresh → clear, meridian-ops error paths, key checks); proxy tests for the removed route; entities-enrich test for the one call if added. Mutation check against `9281c50`. All suites green except the known `ops-a` docs-mirror item.

## Commit / prohibited / stop gates
One commit on `9281c50`: changed sources/tests, the runbook, this Control and Task, pinned Main Lane records; push; no deploy. **Prohibited:** deploys, Access/dashboard changes, secrets/`.env*`, D1 queries or writes (EXPLAIN only if needed, ≤ 100 rows, not Sunday, not freeze windows), new crons, changes to holdings, the exposure route, R-EXP1, the front end beyond what item 1/4 strictly need (`App/ma-ops.js` only), Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `9281c50` or ≠ origin; pins differ; the watcher needs a new cron or another Worker writing `ops_*`; the route ceiling cannot be met; any unexpected suite failure. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
