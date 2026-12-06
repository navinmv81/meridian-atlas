# MA-DEC-GOLIVE.PLAN — one go-live runbook for Thu 17 Dec — documents only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Engineering Lead with Ops/Tech-Ops view — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-GOLIVE.PLAN.REVIEW — independent Architect + Ops review, then used by the rehearsal
APPROVED BY:  Founder — DML-1204-5 (one final release, Thu 17 Dec); Start Approval in MA-DEC-GOLIVE.PLAN_Status.json
PACKET:       MA-DEC-GOLIVE.PLAN · Control v1 · usage class medium · write owner Engineering Lead (documents only)
```

## Sources (read all; cite each step's source)
Runbooks: `claude/packets/MA-DEC-HLD.COST_Runbook.md`, `MA-DEC-OPS.JOBS_Runbook.md`, `MA-DEC-OPS.SECURE_Runbook.md`. Review reports and their conditions: SEC.FIX0(.GO/.GO2), HLD.CURSOR.REVIEW, OPS.FROZEN.REVIEW, HLD.COST.CR.REVIEW, HLD.COST.REVIEW, ETF.EXPOSURE(.2/.3).REVIEW, HLD.UIT.REVIEW, OPS.JOBS.REVIEW, OPS.SECURE.REVIEW (C1–C5), HLD.DAYS.REVIEW (§4 sequence and trigger-first rollback), PREFLIGHT.REVIEW (C1, C2), PREFLIGHT2.REVIEW. `claude/December_Decisions_Log.md` (all DML rows), `claude/Release_Ledger_December_2026.md`, CLAUDE.md Environment Truth (release path, Pages, rollback source). Branch `December-2026`, HEAD `9006cbe` = origin.

## What — write `claude/packets/MA-DEC-GOLIVE_Runbook.md`
1. **Preconditions (day before and step 0):** HEAD/origin; suites; no locks; Founder present; usage headroom; not Sun/Wed/Fri; outside freeze windows (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z) and 04:00–05:00Z; account writes/reads so far today (Drift & Budget) with a go/no-go threshold; EXPLAINs required by any review (PREFLIGHT C1 etc.) with expected plans and stop rule.
2. **One ordered step list** merging every runbook and condition: migrations (holdings paused) → readers (proxy, entities-api) → UIT link migration → Ops (F1/N4 code; JOBS registry/cases migrations; SECURE secrets incl. `OPS_INGEST_KEYS`, `CONSOLE_RELEASE_STAMP`) → registry `intended_schedule` (DAYS F2) → entities-enrich (binding `env.OPS`, outside 05:50–07:10) → holdings (code + cron `sun,wed,fri`; F5 schedule check) → FIRDS key + LaunchAgent install/switch (JOBS F2 test flip) → front end (`?v=` stamp, `generate-docs`, commit, push, Pages switch to `December-2026` /docs) → meridian-ops after Pages (SECURE C2) → Access paths after step B (SECURE C5) → manual holdings `/run` and manual FIRDS run as observation → UIT G2/G3/G7, COST checks, exposure step-4a checks, G-CPU → Ledger rows, CLAUDE.md. Resolve any ordering conflict between sources explicitly and say which source wins and why.
3. **For each step:** exact command (no secrets; placeholders for values the Founder enters), who does it (Founder in dashboard vs. lane), expected output, version id / pause id to record, the check, stop rule, and **its rollback** (re-read rollback targets immediately before each deploy — SECURE C4; trigger-first holdings rollback — DAYS §4; never roll back readers alone while the new writer is live — COST M4; COST proxy rollback reopens `/api/ops-health`).
4. **Budget sheet for go-live day:** writes and reads per step and cumulative, against 100k / 5M, including the manual `/run` (15k on Thu), FIRDS run, migrations, exposure warm-up.
5. **Watch list after go-live:** Fri 18 04:00 (first Wed/Fri cron, 55k), Sun 20 04:00 (80k; the expected Cloudflare 80% write alert), first FIRDS Sun run, Ops cases expected vs. not (false frozen, `sweep_stale` silencing — SECURE C3), expbf skip days, exposure budget answers.
6. **Abort and full rollback:** the point of no return (if any), and a full rollback order to `November-2026` /docs + previous Worker versions + cron, with data notes (migrations that are not reversed and why it is safe).
7. **Rehearsal checklist:** what the rehearsal must exercise without production writes (dry runs, `wrangler deploy --dry-run` for every Worker, migration SQL on a throwaway D1 only if the Founder approves, generate-docs into a scratch folder).

## Rules
Documents only: no D1, no deploys, no Cloudflare calls, no secrets, no `.env*`, no code changes. One commit with the runbook, the report, this Control and Task, and the pinned Main Lane records; push. **Prohibited:** Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `9006cbe` or ≠ origin; pins differ; two sources conflict in a way that needs a Founder decision (stop and list it). Report `claude/packets/MA-DEC-GOLIVE.PLAN_Report.md` lists every condition ID from the sources and the runbook step that covers it (none left uncovered). Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
