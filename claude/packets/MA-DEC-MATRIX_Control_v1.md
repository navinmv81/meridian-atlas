# MA-DEC-MATRIX — data coverage and freshness matrix (run spec §8, AUD-04) — read-only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-10
EXECUTED BY:  Analyst with ETF PL, Entities PL and Ops view — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  Main Lane verification; goes into Current State v16 (DML-1201-5)
APPROVED BY:  Founder — Start Approval in MA-DEC-MATRIX_Status.json
PACKET:       MA-DEC-MATRIX · Control v1 · usage class medium · write owner analyst (one document)
```

## Sources
Run spec §8 and AUD-04; `MA-DEC-ASSESS.DATA_Report.md` §5 (Part C freshness input), `MA-DEC-ASSESS.DATA2_Report.md` (backlog, levers, newest-date probe plan §Part C), `MA-DEC-ASSESS.OPS_Report.md` (jobs per dataset), `MA-DEC-HLD.DAYS_Report.md` §8 (projection), `MA-DEC-REHEARSAL.ONLINE_Report.md` §4 (Sun 6 baseline), `MA-DEC-BND.CHECK_Report.md` and `MA-DEC-BND.BUILD.REVIEW_Report.md` (bonds), `MA-DEC-EXP.DUP.APPLY_Report.md` (identity), `claude/MA-OCT-000_Job_Manifest.md`, `Meridian_Atlas_Current_State_v15` (as reconciled by REC.DOC). HEAD `35bd82d` = origin.

## Window
Mon–Thu or Sat; after 07:10Z; not freeze windows (11:40–12:10, 17:40–18:10, 23:50–00:10Z); not 04:00–05:00Z. Not Sunday.

## What — write `claude/MA-DEC-Coverage_Freshness_Matrix.md`
1. **One row per dataset:** ETF holdings (N-PORT), entities and LEI (GLEIF/FIRDS/OpenFIGI), instruments and exposure, bonds (offerings), 13F, Filings (financial facts / issuer events), news, market prices (if any stored), and the Ops ledger itself.
2. **Columns:** what is covered (counts: funds, entities, filings, managers…); **how fresh** (newest stored date and lag, measured now); refresh mechanism and schedule (from the job manifest, after the 17 Dec release: holdings Sun/Wed/Fri); known gaps (e.g. over-cap funds, stranded months, UIT, unmatched munis, withheld bond fields, the 6 seed shells, unindexed entity search ≈ 43k rows/call); **cost to extend** (D1 reads/writes per day or per run, Worker/cron slots — Free plan, 4/5 crons — and Founder effort); **which user questions it limits** (plain words).
3. **Freshness probes (measure, do not assume):** the indexed newest-date probes from DATA2 Part C (13F `idx_filing13f_report_period`, `idx_holding13f_normalized_report_period`; Filings by `rowid DESC LIMIT 1`; bonds; holdings via `fund_snapshot_monthly`; exposure months; news if stored). EXPLAIN before each; estimate first.
4. **Distribution for holdings** (HLD-01 style): stored-month age buckets across `etf_master`, from `fund_snapshot_monthly` (indexed), and the post-release projection (top 50 ≈ 3 Jan → now ≈ 10 Jan with the 17 Dec date; all ≈ 17 Feb → re-state).
5. **No recommendation on direction** (run spec §8). A short "what each extension would cost" section is allowed; no ranking.

## Budget / rules
D1 reads only: estimate before each; ≤ 20,000 rows total; stop at > 2× estimate **and** > 1,000 rows. No D1 writes. Writes only `claude/MA-DEC-Coverage_Freshness_Matrix.md` and the report `claude/packets/MA-DEC-MATRIX_Report.md`; no commit (the Main Lane commits it with the release records). **Prohibited:** D1 writes, deploys, code edits, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/Main Lane records, subagents. **Stop gates:** lock; HEAD ≠ `35bd82d`; outside the window; a read over the stop rule. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
