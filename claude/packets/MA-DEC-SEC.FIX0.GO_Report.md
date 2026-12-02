STOPPED AT GATE: holdings Sunday cycle not healthy (29 Nov end event partial, not success; writes 81,149 over 80,000 limit) — Part 1 meridian-control deployed and verified; meridian-holdings NOT deployed

# MA-DEC-SEC.FIX0.GO — Report

```text
PACKET:      MA-DEC-SEC.FIX0.GO · Control v1 (sha256 8898fb54…6e77, verified) · Task v1 (sha256 94fa3654…4bd1, verified)
EXECUTED BY: Operations Lead — interactive Claude Code, LANE_OPENER_v4 (sha256 fc17f98b…b707, verified), Founder present (confirmed in session)
RUN:         r-20261130T194356Z-3f72 · Mon 2026-11-30, 19:43–19:48Z (outside 04:00–05:00Z and all freeze windows)
OUTCOME:     Part 1 DONE (meridian-control deployed + all live checks pass). Part 2 HELD at condition 1 — meridian-holdings not deployed.
```

## 1. Preconditions
| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch / HEAD | `December-2026` @ `0681d2f`, equal to `origin/December-2026` (fetched 19:44:02Z) |
| HEAD contains `b3a9be8` | yes (`merge-base --is-ancestor`) |
| `git diff b3a9be8 HEAD -- control-api.js, wrangler-control.toml, holdings-pipeline.js, wrangler-holdings.toml` | empty; working tree clean for `App/Ops`, `App/ETF Refresh` |
| Time window | 19:44Z Mon 30 Nov — allowed |
| Founder present | yes (asked and confirmed before Part 1) |

## 2. Part 1 — meridian-control

**Step 1 — `wrangler deployments list -c App/Ops/wrangler-control.toml`:** latest = `c442209c-ccaa-41a1-bfc8-9a31223d1d3d` (Created 2026-10-24T08:21:05Z, Source: Upload). No secret change since. PASS.

**Step 2 — deploy:** `npx wrangler deploy -c App/Ops/wrangler-control.toml` (wrangler 4.96.0), started 19:44:28Z, finished 19:44:39Z.
- New version: **`0b832475-0141-4471-a9ab-85f81980f193`**
- Bindings in output: `DB` (meridian-etf), `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD` — unchanged set. Upload 15.20 KiB.

**Step 3 — live checks (anonymous, `redirect: manual`).**
A first pass at 19:44:48Z, 9 s after deploy, gave mixed results: `/events` returned the new 410, but `/sprint-board`, `/release-ledger` and `/drift` still returned the old 200 (ACAO `*`), and OPTIONS still carried ACAO `*`. That pattern is edge rollout lag: one path already served by the new version, the others not yet. The source confirms all 4 paths are in `RETIRED_GET_PATHS` (`control-api.js:413`). I re-ran the full set once at **19:45:40Z** (61 s after deploy) rather than rolling back. All checks passed:

| Request | Expected | Got |
|---|---|---|
| GET `/api/ops/sprint-board` | 410, gone body, no ACAO | 410 `{"ok":false,"error":"gone: retired (MA-DEC-SEC.FIX0)"}`, ACAO none — PASS |
| GET `/api/ops/release-ledger` | same | 410, same body, ACAO none — PASS |
| GET `/api/ops/events` | same | 410, same body, ACAO none — PASS |
| GET `/api/ops/drift` | same | 410, same body, ACAO none — PASS |
| OPTIONS `/api/ops/events` | 204, no ACAO | 204, ACAO none — PASS |
| POST `/api/ops/sprint-board` | 401 | 401 `moved to /api/ops/admin/…; authentication required` (ACAO `*`, expected per REVIEW N1) — PASS |
| GET `/api/ops/admin/sprint-board` | 302 to Access | 302 → `https://meridian-atlas-except.cloudflareaccess.com/cdn-cgi/access/login/…` — PASS |
| GET `/api/ops/budget-risk` (REVIEW §6) | 404 | 404 `not found` (ACAO `*`, REVIEW N1) — PASS |
| meridian-ops GET `/api/ops/sprint-board` | 302, then 410 | 302 → `https://meridian-control…/api/ops/sprint-board`, followed: 410 gone body, no ACAO — PASS |
| Ops console tabs load | Founder confirms | **Founder confirmed "Yes, tabs load"** — PASS |

**Step 4 — rollback:** not needed (no check failing on the settled deployment).

## 3. Part 2 — meridian-holdings (HELD at step 5)

**Step 5 — ETF PL condition 1 (Sunday 29 Nov cycle healthy).** Three read-only queries via `wrangler d1 execute meridian-etf --remote`, each EXPLAINed first:

| Query | Plan | rows_read | Result |
|---|---|---|---|
| `ops_job_run` WHERE `job_id='cf.meridian-holdings' AND started_at >= '2026-11-29T00:00Z'` | SEARCH idx_ops_job_run_job_at | 2 | 1 row: phase `end`, **event_type `partial`**, trigger `cron:0 4 * * sun`, started 04:00:05Z, ended 04:00:47Z, rows_written 81,149, items_attempted 20, items_progressed 14, error_class null |
| `ops_job_pause` WHERE `job_id='cf.meridian-holdings' AND ends_at >= '2026-11-30T19:00Z'` | SEARCH idx_ops_job_pause_job_end | 1 | none (no active pause) |
| `holdings_pipeline_state` WHERE `key IN ('hold_all_jobs','last_run_status','etf_offset','writes_today_2026-11-29')` | SEARCH PK autoindex | 8 | `hold_all_jobs=false`; `last_run_status=running:163/241:partial:6`; `etf_offset=163`; `writes_today_2026-11-29=81149` |

EXPLAIN calls: rows_read 0 each. **Total D1 reads on step 5: 11 rows.** No writes.

**Assessment against REVIEW §4 condition 1:**
- End event present and `success`, or documented `skipped: hold` — **NOT MET** (`partial`, 14/20 ETFs).
- `hold_all_jobs` not set — met (`false`).
- No run stuck mid-cycle — the run itself ended at 04:00:47Z. Its multi-week cycle sits at offset 163/241 (`running:…:partial:6`), but nothing is executing.
- Writes within `DAILY_WRITE_LIMIT` (80,000) — **NOT MET** (81,149; the guard stopped the batch).

**Context (from repo records; not a new finding):** this is the known pre-existing pattern from MA-NOV-DIAG.HEALTH (26 Nov). Every Sunday since 8 Nov has ended `partial` at about 80–82k writes against the 80k guard (11-08 13/20, 11-15 4/20, 11-22 12/20), and the cycle has never completed. 29 Nov continues it. It is not a FIX0 fault. REVIEW condition 1 requires `success`, and says "If the run failed or is missing, do not deploy holdings. Raise it with the Main Lane first." The Control allows no waiver in-run, so holdings is held. The Main Lane and ETF PL must decide one of two things before a re-issue:
- the condition accepts the known `partial`/guard-stop pattern as "healthy" for FIX0 purposes; or
- the holdings sizing fix (MA-NOV-DIAG.HEALTH follow-up) must land first.

The Founder Heartbeats/Health confirmation was not requested, because the D1 rows already fail the condition.

**Steps 6–9 — not run.** No `deployments list`, deploy or live checks on meridian-holdings. Live remains `888af088-5b5b-4923-b666-7f1cb0812126`. `/status` on meridian-holdings therefore still answers anonymously, as before.

## 4. Release note
| Worker | Previous | New | UTC |
|---|---|---|---|
| meridian-control | `c442209c-ccaa-41a1-bfc8-9a31223d1d3d` | **`0b832475-0141-4471-a9ab-85f81980f193`** | deployed 2026-11-30T19:44:39Z; verified 19:45:40Z |
| meridian-holdings | `888af088-5b5b-4923-b666-7f1cb0812126` | — not deployed (held at condition 1) | — |

- **REVIEW N3** (first deploy of the inert MA-NOV-UIT `export` on `storeHoldings`): **not shipped**, because holdings was not deployed. It still applies to the future holdings GO.
- **D1 reads spent on step 5:** 11 rows (plus 0 for the EXPLAINs). D1 writes: 0.
- **Cron count:** unchanged (4 of 5); no trigger changes.
- **Rollback commands:**
  - meridian-control (now live on `0b832475`): `npx wrangler rollback c442209c-ccaa-41a1-bfc8-9a31223d1d3d -c App/Ops/wrangler-control.toml`
  - meridian-holdings (unchanged; for the future GO): `npx wrangler rollback 888af088-5b5b-4923-b666-7f1cb0812126 -c "App/ETF Refresh/wrangler-holdings.toml"`
- **Records for the Main Lane** (not written by this session, per LANE_OPENER step 6): CLAUDE.md Environment Truth and the release ledger need the meridian-control id `0b832475…` and its rollback id `c442209c…`.

## 5. Scope
- Files written: this report only.
- No git writes; no toml, secret, cron, Access, front-end or `docs/` change; no other Worker touched.
- Holdings `/run` was not called. No subagents.
- Temporary check script kept in the session scratchpad (outside the repo).
