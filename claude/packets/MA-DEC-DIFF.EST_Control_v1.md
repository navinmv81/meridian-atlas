# MA-DEC-DIFF.EST — effort estimate: redesign Changes / Overlap / Compare for D1 — desk only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-15
EXECUTED BY:  Independent Engineering/Tech-Ops estimator (did not build a4a9087) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — request 15 Dec 11:38 ("effort estimation … happy for you to release a packet"); Start Approval in MA-DEC-DIFF.EST_Status.json
PACKET:       MA-DEC-DIFF.EST · Control v1 · usage class light · write owner estimator (one report)
```

## Main Lane pre-issue check (DML-1212-6)
- **C-1 artefacts (read them, quote them):**
  - `claude/packets/MA-DEC-ROUTE.COST_Report.md` (sha prefix `3c763804be065e2e`) §0, §3: release `CHANGES_SQL` read **5,946,020 rows** on D1 for EEM 1,231 × 1,244 (≈ 97% of 4ab, quadratic); D1 bills temp B-tree rows; BND largest month 17,489; 740,009 served holdings rows, 744 headers, 245 series.
  - `claude/packets/MA-DEC-ETF.CHANGES.REVIEW_Report.md` (sha prefix `2275fd2a01cfa20e`): `compareSql` refused on D1, error 7500 (compound SELECT > 5 terms).
  - `App/ETF Refresh/src/index.js` at `a4a9087`: `CHANGES_SQL` `:71`, `OVERLAP_SQL` `:109`, `compareSql` `:131`, route handler `:840–842`; exposure meter/cache `:218–237`. Old (live) routes in `claude/packets/fixtures` copy `index-1d58e8f.js` / git `1d58e8f`.
  - Front end `App/ma-etf.js`: Changes `:1749`, Overlap `:2104`, Compare `:2319`.
  - Holdings pipeline (the only writer of holdings tables): `App/ETF Refresh/` `holdings-pipeline.js`; Sunday run ≈ 80,560 writes (`partial`) — `MA-DEC-WATCH.MON14_Report.md`.
  - Limits: D1 free 5M reads / 100k writes per day (hard), 30 s per statement, compound SELECT ≤ 5; Workers Free 10 ms CPU per request, 50 subrequests; Cron Triggers 4 of 5 used (CLAUDE.md).
- **C-2:** none (no commit).
- **C-3:** none carried.
- **C-4 / proposed C-17:** **no D1 call of any kind** (today D1 is locked until 00:00Z Wed 16; DML-1215-1). No HTTP call to any D1-backed route. No `wrangler`. Local SQLite on the repo fixtures is allowed for shape checks only, and **no figure from it may be presented as a D1 cost** — every cost in the report is labelled *unmeasured on D1* and comes with the C-17 measurement plan that would confirm it.
- **C-5:** the result feeds the Founder's decision for 26 Dec (DML-1215-1): ship the three routes off vs. redesign by Tue 22.

## What — write `claude/packets/MA-DEC-DIFF.EST_Report.md`
1. **Why the current designs fail on D1**, in plain words, per route (from the artefacts above; hypothesis marked as such).
2. **2–3 candidate designs**, at minimum:
   - **(a) bounded reads + diff in the Worker**: read each fund-month once by index (≈ a + b rows), compare in JS. Assess the 10 ms CPU limit for BND-size months (17.5k × 2 rows) and Compare with 5 funds; response size.
   - **(b) precomputed diffs at ingest**: the holdings pipeline writes per-fund change / overlap results (ETF-domain table(s)); routes read only the stored result. Assess extra writes per Sunday run against the 100k/day limit given ≈ 80.5k already used, a backfill plan within limits, schema change (needs `/change-request`), and pair explosion for Overlap/Compare (precompute only Changes?).
   - **(c) any other design you judge better** (e.g. hybrid: (b) for Changes, (a) for Overlap/Compare with caps).
3. **Per design:** worst-case D1 rows read per uncached call (BND) and writes per week, *unmeasured* with method; Workers CPU risk; files touched; tests needed (incl. a D1-limits harness); the **C-17 measurement plan** (smallest fund first, ≤ 10× steps, stop rules, reads budgeted per step).
4. **Effort**, in the project's own units: number of lane sessions (build, independent review, live measurement, runbook update, release review), Founder checkpoints, and calendar evenings — given the Founder's availability (weekdays after ≈ 20:00, mornings for unattended runs, Saturday daytime, no Sunday, no 25 Dec) and the 26 Dec go-live. Give a best case and a likely case, and **what has to be true for each**.
5. **Feasibility verdict for 26 Dec** per design: *fits*, *fits only if nothing fails*, or *does not fit*; and the January alternative. Recommendation in ≤ 5 lines.
6. **Exposure (x3) note**: one paragraph — is a C-17 measurement plan enough, or does it share the failure pattern (state evidence)?

## Rules
Writes only the report; **no commit**; no code edits, D1, wrangler, HTTP to D1-backed routes, deploys, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records; no subagents. Read anything else in the repo. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
