# MA-DEC-SEC.FIX0.GO — deploy SEC.FIX0 (meridian-control, then meridian-holdings) — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-29 (for Mon 30 Nov)
EXECUTED BY:  Operations Lead — interactive Claude Code via LANE_OPENER_v3.md (fixed line), **Founder present**
REVIEWED BY:  MA-DEC-SEC.FIX0.REVIEW (PASS_WITH_NOTES; ETF PL SIGNED WITH CONDITIONS) + Main Lane verification of the live checks
APPROVED BY:  Founder — this packet's Start Approval is the release approval for the two Worker deploys (DML-1128-9 item 1)
PACKET:       MA-DEC-SEC.FIX0.GO · Control v1 · usage class light · write owner Operations Lead
```

## Session facts
Folder `/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)`; branch `December-2026`; the deploy source must contain `b3a9be8` and `git diff b3a9be8 HEAD -- "App/Ops/src/control-api.js" App/Ops/wrangler-control.toml "App/ETF Refresh/src/holdings-pipeline.js" "App/ETF Refresh/wrangler-holdings.toml"` must be empty. Checklist source: `MA-DEC-SEC.FIX0.REVIEW_Report.md` §4 (conditions) and §6. **Mon 30 Nov only**, outside 04:00–05:00Z (entities-seed) and the freeze windows 05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z.

## Part 1 — meridian-control (Ops only; first)
1. `npx wrangler deployments list -c App/Ops/wrangler-control.toml` → latest must be `c442209c-ccaa-41a1-bfc8-9a31223d1d3d` with no secret change since. Otherwise stop.
2. `npx wrangler deploy -c App/Ops/wrangler-control.toml` → record the new version id and UTC time.
3. Live checks (anonymous, `redirect: manual`), per REVIEW §6: the 4 GETs → 410, gone body, no ACAO; `OPTIONS /api/ops/events` → 204 no ACAO; `POST /api/ops/sprint-board` → 401; `GET /api/ops/admin/sprint-board` → 302 to Access; meridian-ops `GET /api/ops/sprint-board` → 302 and following it → 410. Ask the Founder to confirm the Ops console tabs still load.
4. Any check failing → `npx wrangler rollback c442209c-ccaa-41a1-bfc8-9a31223d1d3d -c App/Ops/wrangler-control.toml`, re-check, stop.

## Part 2 — meridian-holdings (ETF domain; only after Part 1 passes)
5. **ETF PL condition 1 — Sunday 29 Nov cycle healthy.** One read-only query each (EXPLAIN first; equality/indexed only; record `rows_read`):
   - `ops_job_run` rows for `job_id = 'cf.meridian-holdings'` received since `2026-11-29T00:00Z` (outcome, detail summary — no values beyond counts and status);
   - `ops_job_pause` / hold flag: `hold_all_jobs` not set;
   - `holdings_pipeline_state` (small table): no run marked in progress.
   And ask the Founder to confirm the console Heartbeats/Health view agrees. If the run is missing, failed, or held without a documented reason → **do not deploy holdings**; write the report with `STOPPED AT GATE: holdings Sunday cycle not healthy` and stop.
6. `npx wrangler deployments list -c "App/ETF Refresh/wrangler-holdings.toml"` → latest must be `888af088-5b5b-4923-b666-7f1cb0812126`, no secret change since. Otherwise stop.
7. `npx wrangler deploy -c "App/ETF Refresh/wrangler-holdings.toml"` → record new version id, UTC time, and that the output lists the schedule `0 4 * * sun` and bindings `DB`, `OPS_INGEST_URL`, `OPS_EMITTER`.
8. Live checks: `GET /` → 200 `Holdings Pipeline Worker`; `GET /status` → 200 same text (not JSON); `GET /run` → 401.
9. Any check failing → `npx wrangler rollback 888af088-5b5b-4923-b666-7f1cb0812126 -c "App/ETF Refresh/wrangler-holdings.toml"`, re-check, stop.

## Release note (in the report)
Both previous → new version ids with UTC times; REVIEW N3 (first deploy of the inert MA-NOV-UIT `export` on `storeHoldings`); D1 reads spent on step 5; rollback commands.

## Allowed
`wrangler deployments list`, the two `deploy`s, the two `rollback`s (only on a failed check), `wrangler d1 execute meridian-etf --remote` for the step-5 SELECTs only; anonymous HTTP GET/OPTIONS/POST-for-401 to the two Workers and meridian-ops as listed; write `claude/packets/MA-DEC-SEC.FIX0.GO_Report.md`; `dispatch.mjs end`.

## Prohibited
Any other Worker, toml, cron, secret, Access or dashboard change; any D1 write or query beyond step 5; front end, `docs/`, Pages; git writes; `.env*`; printing secrets; subagents.

## Stop gates
Founder not present; outside the allowed time; source diff not empty; a `deployments list` mismatch; condition 1 not met (holdings only — Part 1 may still complete); a live check failing (after rollback).

## Success
Both Workers deployed and checked (or holdings held at the gate with Part 1 done); report with the release note; `end`.
