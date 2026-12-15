# MA-DEC-WATCH.MON14 — Monday checks: S-2 six seed shells, Sunday's runs, weekend route hits — read-only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-14
EXECUTED BY:  Ops/Tech-Ops analyst — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  Main Lane verification
APPROVED BY:  Founder — Start Approval in MA-DEC-WATCH.MON14_Status.json
PACKET:       MA-DEC-WATCH.MON14 · Control v1 · usage class light · write owner analyst (report only)
```

## Main Lane pre-issue check (DML-1212-6)
- **C-1:** S-2 statement = `claude/packets/MA-DEC-EXP.DUP.APPLY_Report_v1.md` §S-2 (lines ≈ 117–135), referenced unchanged by `MA-DEC-EXP.DUP.APPLY_Report.md` §S-2: expect **exactly 6 rows, every `ok` = 1**; any `ok` = 0 or more than 6 rows → stop and raise. Sunday holdings: `ops_job_run` end event for `cf.meridian-holdings` started ≥ 2026-12-13T03:55Z (old code, 80k guard; expect `partial` at the guard, rows_written ≈ 80k; REHEARSAL.ONLINE §4 is the Sun 6 baseline). FIRDS Sun 13 11:00 London: the local LaunchAgent (old path, unreported to Ops) — check with `App/Corporate Atlas/scripts/firds-seed-status.sh` (local, no D1) and its log tail (no secrets). Monday seed: `cf.meridian-entities-seed` end event ≥ 2026-12-14T03:55Z.
- **C-2:** none (report only).
- **C-3:** S-2's expectation comes from the replica test (0 before the seed, 6 after) — this is its first real occurrence; any difference is a finding, not a failure of this packet.
- **C-4 — live reads** (estimate first; `d1-today` before and after; stop on first error or > 2× estimate; never retry): S-2 one `--command` (≈ 6 PK rows + child counts, estimate ≤ 200); `ops_job_run` end events since 2026-12-12T00:00Z via `idx_ops_job_run_received` (≤ 40 rows); `holdings_pipeline_state` key reads (≤ 30 rows); **D1 insights** `wrangler d1 insights meridian-etf --sort-by reads --timePeriod 3d --limit 15` (analytics, not D1 rows) to list any `/api/etf-changes|overlap|compare|exposure` query since Sat 12 00:00Z. **No HTTP call to any proxy route. Total ≤ 2,000 rows.**
- **C-5:** a failed Sunday holdings or FIRDS run, or S-2 `ok` = 0, goes to the Main Lane before the review packets run.

## Window
Mon 14 Dec after 07:10Z; not 11:40–12:10 or 17:40–18:10Z.

## What — report `claude/packets/MA-DEC-WATCH.MON14_Report.md`
1. S-2 rows (6? ok = 1?). 2. Sun 13 holdings end event (outcome, rows_written, cursor/offset keys vs Sat 12 S0 readings if available). 3. Sun 13 FIRDS (status script result, last log lines). 4. Mon 14 seed end event. 5. Weekend insights: any heavy-route query since Sat 00:00Z (count, rows). 6. `d1-today` now. One-line verdict per item.

## Rules
Report only; no D1 writes, deploys, code edits, commits, secrets, `.env*`; no subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
