# Release Ledger — December 2026

Opened 2026-11-30 by the December Main Lane. Branch `December-2026`; live GitHub Pages source stays `November-2026` `/docs` until the December go-live (DML-1128-2). Evidence for each row is the packet's Report and its Status file (`main_lane_verification`) in `claude/packets/`.

## Production changes

| # | Packet | What changed in production | Live version / commit | When (UTC) | Rollback |
|---|---|---|---|---|---|
| 1 | MA-DEC-SEC.FIX0.GO (Part 1) | `meridian-control`: the 4 anonymous GETs (`/api/ops/sprint-board`, `/release-ledger`, `/events`, `/drift`) return 410 with no CORS and no D1 read; public OPTIONS without ACAO; public 500s no longer echo errors (ASSESS.SEC F3, F9 partial). Admin routes unchanged. | `c442209c` → **`0b832475-0141-4471-a9ab-85f81980f193`** (source `b3a9be8`) | 30 Nov 19:44Z | `npx wrangler rollback c442209c-ccaa-41a1-bfc8-9a31223d1d3d -c App/Ops/wrangler-control.toml` |
| 2 | MA-DEC-SEC.FIX0.GO2 | `meridian-holdings`: anonymous `GET /status` removed (whole-table aggregates, est. 2–4M reads per call; ASSESS.SEC F2). Cron, `/run`, pipeline and write paths unchanged; first deploy of the inert MA-NOV-UIT `export` on `storeHoldings` (REVIEW N3). Held once at ETF PL condition 1 (DML-1130-2), deployed under the amended condition (DML-1130-3). | `888af088` → **`b12dc029-1da4-44be-925d-e459b8fc049b`** (source `b3a9be8`) | 30 Nov 20:19Z | `npx wrangler rollback 888af088-5b5b-4923-b666-7f1cb0812126 -c "App/ETF Refresh/wrangler-holdings.toml"` |
| 3 | MA-DEC-OPS.ALARM | D1 `ops_job_pause` +1 row (pause_id 4): `local.entities-enrich-boost` paused 2026-12-02T19:36:55Z → 2027-01-15 (C1b D3), plus the local boost pause flag. Health-check checkpoint 2026-12-31 → 2027-06-30 (local script, runs in place; C1b D2). | commit `b3fb4ad` | 2 Dec 19:36Z | `DELETE FROM ops_job_pause WHERE job_id = 'local.entities-enrich-boost' AND starts_at = '2026-12-02T19:36:55Z'`; `App/Corporate Atlas/scripts/entities-enrich-boost-resume.sh`; `git revert` the checkpoint commit |
