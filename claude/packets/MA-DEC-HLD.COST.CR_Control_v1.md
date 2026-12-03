# MA-DEC-HLD.COST.CR — change request: cut writes per holding (index audit + status-UPDATE removal) — analysis only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-03
EXECUTED BY:  ETF Product Lead (holdings tables, pipeline) with an Entities Product Lead section (R-EXP1 / entities-api readers) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  Independent Architect review of the CR (MA-DEC-HLD.COST.CR.REVIEW), then Founder decision before any build
APPROVED BY:  Founder — C1b D1 "cost cut" (DML-1202-1); Start Approval in MA-DEC-HLD.COST.CR_Status.json. No schema change, index change, code change or deploy is authorised by this packet
PACKET:       MA-DEC-HLD.COST.CR · Control v1 · usage class medium · write owner ETF Product Lead (CR + report only)
```

## Why
DATA2 §10/§11: each stored holding costs ≈ 11 D1 row-writes (9 on insert — the table row plus its index entries — and 2 from the later `snapshot_status` UPDATE). The estimate for c ≈ 6–7 assumed dropping the UPDATE and 2–3 unused indexes. CLAUDE.md requires a change request (impact + rollback) before any schema change. D1 daily limits are **hard** since 1 Sep 2026 (DML-1203-1).

## Work (read-only)
1. **Index inventory.** Read the live definitions: `SELECT name, sql FROM sqlite_master WHERE type='index' AND tbl_name='fund_holdings_monthly'` (small system table). Compare with the repo's migration/fixture copies; flag drift.
2. **Reader inventory.** Every code path that reads `fund_holdings_monthly` — Workers (`App/ETF Refresh/src/index.js` (meridian-proxy), `holdings-pipeline.js`, `App/Corporate Atlas/src/entities-api.js`, `exp-backfill.js`, `entities-enrich.js`, `entities-seed.js`, `entities-delta.js`), the front end's routes, local scripts still in use (registry/LaunchAgents per ASSESS.OPS), one-off scripts (mark retired ones as such). For each live query: the SQL, the caller, the route/job, and its `EXPLAIN QUERY PLAN` (EXPLAIN reads 0 rows) → which index it uses.
3. **Index verdicts.** For each index: used by which live queries; what happens to each such query if the index is dropped (plan + estimated rows read, so the read budget and the 5M/day hard limit are respected); write saving per holding. Verdict: keep / drop / replace.
4. **Rollback cost — decisive.** Re-creating a dropped index writes roughly one row per table row (≈ the table's row count — get it cheaply from `sqlite_stat1` or a known figure; do not `COUNT(*)` the table). Compare with the **100k/day hard limit**. Any drop whose rollback cannot fit inside one day's headroom is **effectively irreversible** on Free and must be labelled so, with the multi-day rebuild plan if it were ever needed.
5. **Status-UPDATE removal design.** Today rows are inserted with `snapshot_status` NULL and updated to `'complete'` when the month finishes; every reader filters `snapshot_status = 'complete'`. Design the alternative (e.g. insert final rows directly and gate visibility on the `fund_snapshot_monthly` header row / a completed-months marker): every reader that must change (incl. R-EXP1 month probe in entities-api — Entities domain), how partial months stay invisible, interaction with the cursor fix (`4ef2203`), the stranded/orphaned NULL rows (CURSOR.REVIEW C3), and the UIT path (`uit-nport-load.mjs` writes `'complete'` directly?). State the per-holding write saving.
6. **Budget plan.** For the recommended set: writes and reads for the migration itself (DROP INDEX / any back-fill of a marker), per day, under the 58k rule and the 100k/5M hard limits; resulting c (writes per holding) and the effect on DATA2's lever table.
7. **CR document** `claude/packets/MA-DEC-HLD.COST_Change_Request.md` using the project's change-request form (the enabled `/change-request` skill: impact analysis, options, recommended option, rollback plan, risks, three-point check, read/write budget, domain ownership — ETF tables vs entities-api readers), ending with the build packet outline (files, tests, deploy order) and **one Founder decision** with ≤ 3 options, including "defer the cost cut to January" (C1b fallback if not green by Wed 9 Dec).

## Read rule
Only: the `sqlite_master` query in step 1, `sqlite_stat1` lookups for the table and its indexes, and `EXPLAIN QUERY PLAN` statements (0 rows). **No query that reads table rows.** Budget 2,000 rows. Not in the freeze windows (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z); not Sunday; not 04:00–05:00Z. No writes.

## Allowed / prohibited
Allowed: the read rule via `npx wrangler d1 execute meridian-etf --remote --json --command`; read any repo file; the `operations:change-request` skill; write the CR document and `claude/packets/MA-DEC-HLD.COST.CR_Report.md`; `dispatch.mjs end`. Prohibited: any D1 write or DDL, any code/schema/index/toml change, deploys, git writes, secrets, `.env*`, subagents.

## Stop gates
Lock; HEAD ≠ origin; a query would read table rows; 1,600 rows read; time window. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
The CR document; the report (query ledger; index table; reader table; rollback-cost table; UPDATE-removal design; budget; the decision request). Then `end`.
