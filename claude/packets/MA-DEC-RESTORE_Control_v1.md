# MA-DEC-RESTORE — D1 restore drill on a throwaway database (AUD-05) — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-10
EXECUTED BY:  Ops / Tech-Ops lead — interactive Claude Code via LANE_OPENER_v4.md; Founder reachable
REVIEWED BY:  Main Lane verification; result goes into v16 (AUD-05)
APPROVED BY:  Founder — Start Approval in MA-DEC-RESTORE_Status.json is also approval to **create and then delete one throwaway D1 database** (`meridian-restore-drill-20261211`)
PACKET:       MA-DEC-RESTORE · Control v1 · usage class medium · write owner Ops lead (throwaway database only)
```

## Sources
Run spec F AUD-05; `MA-DEC-ASSESS.OPS_Report.md` §10 and F7 (no tested restore; Time Travel retention on Free unverified; drill on a throwaway database; needs its own CR); `claude/MA-DEC-Coverage_Freshness_Matrix.md`; CLAUDE.md Environment Truth (Free plan, `meridian-etf`, hard D1 limits since 1 Sep). HEAD `35bd82d` = origin.

## Window
Mon–Thu or Sat; after 07:10Z; not 04:00–05:00Z; not freeze windows. Not Sunday. Account writes so far today read first (`d1-today`): GO only if today + this drill (≤ 5,000 writes) ≤ 58,000.

## What
1. **Change Request** (short, in the report, `/change-request` style): impact, budget, rollback = delete the throwaway database; production untouched.
2. **Production, read-only:** `wrangler d1 time-travel info meridian-etf` — record the current bookmark and what the CLI says about retention on this plan. **Never run `time-travel restore` against `meridian-etf`.**
3. **Throwaway database:** `wrangler d1 create meridian-restore-drill-20261211` (no Worker binding; no toml change committed). Create a small table, insert ≈ 1,000 rows, record a Time Travel bookmark, change/delete rows, **restore the throwaway database to the bookmark**, verify byte-identical content (dump hash), and time it.
4. **Export/import path:** `wrangler d1 export meridian-etf --table <t>` for the small high-value tables only (`ops_job_registry`, `ops_job_pause`, `entity_merge_redirect`, and one ≤ 5,000-row table of your choice; estimate rows first — total ≤ 10,000 rows read), into a local folder **outside iCloud** (`~/MeridianAtlas-work/restore-drill/`); import one of them into the throwaway database and verify row counts and a hash.
5. **Clean up:** `wrangler d1 delete meridian-restore-drill-20261211` and confirm it is gone. The exported files stay local (not committed; no secrets in them — check).
6. **Write a runbook** `claude/MA-DEC-D1_Restore_Runbook.md`: Time Travel restore steps for `meridian-etf` in an emergency (who approves, what to check first, what breaks while it runs, Worker interaction), the measured timings, retention as observed, and the export path. Recommend (no build) a scheduled export for January.

## Budget / rules
Production D1: reads only (Time Travel info + the table exports, ≤ 10,000 rows). Throwaway database: ≤ 5,000 writes (they count toward the account's daily 100k). **Prohibited:** any write or restore on `meridian-etf`; binding the throwaway database to any Worker; deploys; crons; secrets; `.env*`; committing exports; Status/board/Tower/LANE_OPENER/config/Main Lane records; subagents. One commit: the runbook, the report, this Control and Task; push. **Stop gates:** lock; HEAD ≠ `35bd82d` or ≠ origin; outside the window; the budget gate fails; any command would target `meridian-etf` with a write or restore; the throwaway database cannot be deleted (stop and report — the Founder deletes it in the dashboard). Report `claude/packets/MA-DEC-RESTORE_Report.md`. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
