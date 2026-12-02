# MA-DEC-SEC.FIX0.GO2 — deploy SEC.FIX0 to meridian-holdings (holdings only) — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-30
EXECUTED BY:  Operations Lead — interactive Claude Code via LANE_OPENER_v4.md (fixed line), **Founder present**
REVIEWED BY:  MA-DEC-SEC.FIX0.REVIEW (PASS_WITH_NOTES; ETF PL SIGNED WITH CONDITIONS) + Main Lane verification
APPROVED BY:  Founder — DML-1130-3 ("a tonight": the known Sunday guard-stop pattern counts as healthy for this deploy); this packet's Start Approval is the release approval
PACKET:       MA-DEC-SEC.FIX0.GO2 · Control v1 · usage class light · write owner Operations Lead
```

## Why
MA-DEC-SEC.FIX0.GO Part 1 (meridian-control) is live (`0b832475…`). Part 2 stopped at ETF PL condition 1 because the 29 Nov cycle ended `partial` at the 80k write guard — the pattern every Sunday since 8 Nov (`MA-DEC-SEC.FIX0.GO_Report.md` step 5). The Founder decided (DML-1130-3) that this pattern is healthy for the purpose of this deploy. This packet runs only Part 2 under the amended condition.

## Session facts
Folder `/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)`; branch `December-2026`; HEAD contains `b3a9be8`; `git diff b3a9be8 HEAD -- "App/ETF Refresh/src/holdings-pipeline.js" "App/ETF Refresh/wrangler-holdings.toml"` empty. **Mon 30 Nov, before 23:50Z** (or Tue 1 Dec outside 04:00–05:00Z and the freeze windows 05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z).

## Steps
1. **Amended condition 1** — re-run the three read-only queries from FIX0.GO step 5 (same SQL, EXPLAIN first, record `rows_read`). Proceed only if **all** hold: (a) the 29 Nov `cf.meridian-holdings` end event exists with `error_class` null and event_type `success` **or** `partial`; (b) no `ops_job_pause` active for `cf.meridian-holdings`; (c) `hold_all_jobs = false`; (d) no `cf.meridian-holdings` run started after the 29 Nov end event (nothing executing); (e) no new `cf.meridian-holdings` event since FIX0.GO's read. Otherwise write the report with `STOPPED AT GATE: <which part failed>` and stop.
2. `npx wrangler deployments list -c "App/ETF Refresh/wrangler-holdings.toml"` → latest must be `888af088-5b5b-4923-b666-7f1cb0812126`, no secret change since. Otherwise stop.
3. `npx wrangler deploy -c "App/ETF Refresh/wrangler-holdings.toml"` → record new version id, UTC time; output must list the schedule `0 4 * * sun` and bindings `DB`, `OPS_INGEST_URL`, `OPS_EMITTER`.
4. Live checks (anonymous; allow ~1–2 min edge propagation, as seen for control): `GET /` → 200 `Holdings Pipeline Worker`; `GET /status` → 200 same text, not JSON; `GET /run` → 401.
5. Any check failing after propagation → `npx wrangler rollback 888af088-5b5b-4923-b666-7f1cb0812126 -c "App/ETF Refresh/wrangler-holdings.toml"`, re-check, stop.

## Release note (in the report)
Previous → new version id and UTC time; REVIEW N3 (first deploy of the inert MA-NOV-UIT `export` on `storeHoldings`); D1 reads; rollback command; note that the first cron run on the new version is Sun 6 Dec 04:00Z.

## Allowed
The step-1 SELECTs via `wrangler d1 execute meridian-etf --remote`; `wrangler deployments list`, one `deploy`, one `rollback` only on a failed check — all for meridian-holdings only; anonymous GETs to meridian-holdings; write `claude/packets/MA-DEC-SEC.FIX0.GO2_Report.md`; `dispatch.mjs end`.

## Prohibited
Any other Worker; toml, cron, secret, Access or dashboard change; D1 writes or other queries; `/run` with any secret; front end, `docs/`, Pages; git writes; `.env*`; printing secrets; subagents.

## Stop gates
Founder not present; outside the allowed time; source diff not empty; amended condition not met; `deployments list` mismatch; a live check failing (after rollback). Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
