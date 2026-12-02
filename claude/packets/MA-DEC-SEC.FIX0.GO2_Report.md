# MA-DEC-SEC.FIX0.GO2 — Report (deploy SEC.FIX0 to meridian-holdings)

```text
PACKET:       MA-DEC-SEC.FIX0.GO2 · Control v1 (sha256 03d07782…1f366) · Task v1 (sha256 1abf4231…86af) — both verified
EXECUTED BY:  Operations Lead — interactive Claude Code via LANE_OPENER_v4.md (sha256 fc17f98b…b707 verified), Founder present (confirmed in-session)
RUN:          r-20261130T201840Z-1b47 (BEGIN 2026-11-30T20:18:40Z)
OUTCOME:      DEPLOYED — all checks passed; no rollback
```

## 1. Preconditions (Task step 1)
| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| HEAD = origin | `0681d2f` = `origin/December-2026` (after fetch) |
| HEAD contains `b3a9be8` | yes (`merge-base --is-ancestor`) |
| `git diff b3a9be8 HEAD -- holdings-pipeline.js wrangler-holdings.toml` | empty (0 bytes); no working-tree changes under `App/ETF Refresh/` |
| UTC time | Mon 2026-11-30 20:18:45Z — inside the allowed window (before 23:50Z) |
| Founder present | yes (answered in-session before Control step 1) |

## 2. Control step 1 — amended condition 1 (read-only D1, `meridian-etf --remote`)
Each query EXPLAINed first (rows_read 0 each).

| Query | Plan | rows_read | Result |
|---|---|---|---|
| `SELECT * FROM ops_job_run WHERE job_id='cf.meridian-holdings' AND started_at >= '2026-11-29T00:00Z'` | SEARCH idx_ops_job_run_job_at | 2 | 1 row: event_id 961, run `034b7137…`, phase `end`, event_type `partial`, trigger `cron:0 4 * * sun`, 04:00:05Z → 04:00:47Z, rows_written 81,149, 14/20 ETFs, cursor 149→163, error_class null, received 04:00:47.782Z |
| `SELECT * FROM ops_job_pause WHERE job_id='cf.meridian-holdings' AND ends_at >= '2026-11-30T20:00Z'` | SEARCH idx_ops_job_pause_job_end | 1 | none |
| `SELECT * FROM holdings_pipeline_state WHERE key IN ('hold_all_jobs','last_run_status','etf_offset','writes_today_2026-11-29')` | SEARCH PK autoindex | 8 | `hold_all_jobs=false`; `last_run_status=running:163/241:partial:6`; `etf_offset=163`; `writes_today_2026-11-29=81149` (all unchanged since FIX0.GO) |

Assessment:
- (a) 29 Nov end event exists, error_class null, event_type `partial` — **met**
- (b) no active `ops_job_pause` — **met**
- (c) `hold_all_jobs = false` — **met**
- (d) no `cf.meridian-holdings` run started after the 29 Nov end event — **met** (only row is the 29 Nov one)
- (e) no new `cf.meridian-holdings` event since FIX0.GO's read — **met** (same single event 961; state rows' `updated_at` unchanged)

**D1 reads: 11 rows (+0 for EXPLAINs). D1 writes: 0.**

## 3. Control step 2 — `wrangler deployments list`
Latest deployment: 2026-11-06T04:07:16Z, version **`888af088-5b5b-4923-b666-7f1cb0812126`** (100%). The only Secret Change entry is 2026-11-05T20:21:11Z (`790a5482…`), before it. No secret change since. **Match.**

## 4. Control step 3 — deploy
`npx wrangler deploy -c "App/ETF Refresh/wrangler-holdings.toml"` (wrangler 4.96.0), started 20:19:20Z, finished 20:19:32Z.
- **New version: `b12dc029-1da4-44be-925d-e459b8fc049b`**
- Bindings: `env.DB (meridian-etf)`, `env.OPS_INGEST_URL`, `env.OPS_EMITTER ("holdings-cf")` — as required
- Schedule: `0 4 * * sun` — as required
- Upload 20.09 KiB / gzip 6.25 KiB

## 5. Control step 4 — live checks (anonymous, `https://meridian-holdings.navinmv1981.workers.dev`)
Run three times, 30 s apart, all identical:

| Time (UTC) | `GET /` | `GET /status` | `GET /run` |
|---|---|---|---|
| 20:19:37Z | 200 text/plain `Holdings Pipeline Worker` | 200 text/plain `Holdings Pipeline Worker` (not JSON) | 401 `{"ok":false,"message":"Unauthorized"}` |
| 20:20:07Z | 200 same | 200 same | 401 same |
| 20:20:37Z | 200 same | 200 same | 401 same |

All pass. **Step 5 (rollback) not needed and not run.**

## 6. Release note
| Worker | Previous | New | UTC |
|---|---|---|---|
| meridian-holdings | `888af088-5b5b-4923-b666-7f1cb0812126` | **`b12dc029-1da4-44be-925d-e459b8fc049b`** | deployed 2026-11-30T20:19:32Z; verified 20:20:37Z |

- Effect: anonymous `GET /status` no longer returns pipeline state JSON; it falls through to the plain-text root response (SEC.FIX0 zero-caller route closure).
- **REVIEW N3:** this is the first deploy of the inert MA-NOV-UIT `export` on `storeHoldings`. It shipped with this version; it has no caller and changes no runtime behaviour.
- **D1:** 11 rows read, 0 written.
- **Cron:** unchanged (`0 4 * * sun`; account count still 4 of 5). **First cron run on the new version: Sun 6 Dec 2026 04:00Z.**
- **Rollback:** `npx wrangler rollback 888af088-5b5b-4923-b666-7f1cb0812126 -c "App/ETF Refresh/wrangler-holdings.toml"`
- **Records for the Main Lane** (not written by this session, per LANE_OPENER step 6): CLAUDE.md Environment Truth and the December release ledger need meridian-holdings `b12dc029…` with rollback id `888af088…`. Together with FIX0.GO Part 1 (meridian-control `0b832475…`), SEC.FIX0 is now fully deployed.

## 7. Scope
Only meridian-holdings touched. No toml/cron/secret/Access/dashboard change; no other Worker; no `/run` with a secret; no front end, `docs/` or Pages; no git writes; no `.env*` read; no subagents. Files written: this report only.
