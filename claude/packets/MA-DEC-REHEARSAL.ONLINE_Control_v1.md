# MA-DEC-REHEARSAL.ONLINE — the read-only rehearsal items (R3, R6 + X9, R9, R10) — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06 (for Mon 7 Dec)
EXECUTED BY:  Engineering Lead with Ops/Tech-Ops view — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  Main Lane verification; results feed the release packet (Wed 9)
APPROVED BY:  Founder — Start Approval in MA-DEC-REHEARSAL.ONLINE_Status.json
PACKET:       MA-DEC-REHEARSAL.ONLINE · Control v1 · usage class light · write owner Engineering Lead (report only)
```

## Sources
Runbook v2 at `39b2c73` §7 R3, R6, R9, R10 and S0.4, S0.7, S7.1 P5; `MA-DEC-REHEARSAL_Report.md` (sha prefix `de36b34459502ff5`) §3 X9, §4; DML-1206-11. HEAD `39b2c73` = origin.

## Window
**Monday 7 Dec only**, between 07:10Z and 11:40Z or 12:10Z and 17:40Z (not 04:00–05:00Z, not freeze windows, not Sunday). If run on Tue 8 instead, same windows.

## What (read-only; each with command, output summary, pass/drift)
1. **R3:** `wrangler deployments list` for the six Workers (proxy, entities-api, ops, entities-enrich, holdings, control) vs runbook S0.4 expected current versions. Record drift.
2. **R6 + X9:** EXPLAIN E1–E3 exactly as S0.7, and S7.1 P5 once — `EXPLAIN QUERY PLAN` and the `sqlite_master` read only; **0 table rows** read beyond the P5 catalogue read. Stop at the first SCAN on `fund_holdings_monthly` and report.
3. **R9:** today's `d1-today` writes/reads (one GET), plus the last expbf and holdings heartbeats from `ops_job_run` (≤ 20 rows, indexed by job and time; estimate first). The 7-day D1 metrics by weekday is a Founder dashboard read — list exactly what the Founder should note.
4. **R10:** the Sun 6 holdings run as baseline: its `ops_job_run` end event and `holdings_pipeline_state` keys (≤ 30 rows; estimate first); compute c (writes per stored row) and outcome.
5. **Budget for this packet:** state the estimate before each read; total ≤ 5,000 rows read; stop at > 2× estimate **and** > 1,000 rows.

## Rules
Report `claude/packets/MA-DEC-REHEARSAL.ONLINE_Report.md` only; no commit. **Prohibited:** any write to D1 or Cloudflare, deploys, secrets, `.env*`, edits other than the report, Status/board/Tower/LANE_OPENER/config/Main Lane records, subagents. **Stop gates:** lock; HEAD ≠ `39b2c73`; outside the window; a SCAN at item 2; a read over the stop rule; deployments drift that changes a rollback target (stop and report — the release packet must re-read). Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
