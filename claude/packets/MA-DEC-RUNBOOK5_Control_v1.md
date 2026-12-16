# MA-DEC-RUNBOOK5 — draft runbook v5 for the Thu 31 Dec go-live — desk only, no D1, no commit — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-15
EXECUTED BY:  Engineering/Ops lead (drafting) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  a later independent live-cost review of the final v5 (after MEASURE sets figures)
APPROVED BY:  Founder — Start Approval in MA-DEC-RUNBOOK5_Status.json
PACKET:       MA-DEC-RUNBOOK5 · Control v1 · usage class heavy · write owner drafter (one draft + report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:** the base is `claude/packets/MA-DEC-GOLIVE_Runbook.md` v4 (sha prefix `39daa64c580d7279`, commit `1d58e8f`). Its §0 "What ships" table is at lines 75–92. The D1-route calls are at:
  - S0.10 (`:206`, `/api/etf-changes` "proxy months before"), the call that caused the 12 Dec overrun (DML-1212-2);
  - S5 checks (`:293–299`, `/api/etf-exposure` cold miss, `country=`, `L’OREAL`);
  - S0.9 and S0.12 (entities-api reads);
  - S15.

  Today's sources are DML-1212-2 … DML-1215-10 in `claude/December_Decisions_Log.md`, and the reports `MA-DEC-GOLIVE_Report_stop2.md`, `MA-DEC-ROUTE.COST_Report.md`, `MA-DEC-DIFF.BUILD_Report.md`, `MA-DEC-DIFF.HARDEN_Report.md` and `MA-DEC-DIFF.HARDEN.REVIEW_Report.md`. HEAD is `d7cf151`.
- **C-2:** none (no commit).
- **C-4 / C-17:** **no D1, no wrangler, no HTTP of any kind** (not even `d1-today`). Every live call that v5 prescribes carries **either** a measured worst-case `rows_read` with its source, **or** the marker `COST: TBD-MEASURE (<which MEASURE step sets it>)`. **No figure from local runs may appear as a cost.** Calls to `/api/etf-changes`, `/api/etf-overlap`, `/api/etf-compare` or `/api/etf-exposure` on the **old** proxy are **removed outright**. On the new proxy they may appear only behind their switch, after that switch's switch-on packet.
- **C-5 — no longer true since v4 (each must be fixed in v5):**
  - the date is now **Thu 31 Dec** (DML-1215-6), which is not Sun/Wed/Fri;
  - the first new-code cron is **Fri 1 Jan 04:00Z** (Wed/Fri 55k);
  - S14 manual `/run` on a Thursday falls under the "other days 15k" write limit: state its effect;
  - the first FIRDS run is Sun 3 Jan 11:00Z;
  - the release HEAD now includes `b89317a`, `126d9e6`, `d7cf151` plus the switch-on build;
  - meridian-proxy rollback targets and their meaning: the old `9253b611` is the unsafe routes;
  - the exposure cache gen is now `x4` and the diff cache gen `d2`; there is a diff meter key `diff_meter_YYYY-MM-DD`;
  - the four kill switches (default off; a flip is a constant change + proxy deploy, recorded per tab);
  - the stamp is `rel-20261231`, with `docs/` regenerated in the release packet;
  - the session needs `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`;
  - FIRDS `OPS_INGEST_KEYS` is built from the `.map` wrapper plus `firds-local`, and its put file is the Founder's (no values in the runbook);
  - S14 reads the run secret by `cat` into a variable, then `unset`s it;
  - the COST count **N is read on the day** by pre-check 1d (N = 8 on 14 Dec, not fixed);
  - the 106 merges are already live.

## What — write `claude/packets/MA-DEC-GOLIVE_Runbook_v5_DRAFT.md`
1. Carry v4's structure and every step that still holds, updated for the C-5 list.
2. **A route-call table:** every live call in the runbook with its route, worker, auth, measured or `TBD-MEASURE` cost, and the stop rule (stop on the first non-200, no retry). Include the day's total read and write budget, with `d1-today` read before and after each block (C-10).
3. **Switch handling:** one step per tab (Changes, Overlap, Compare, Exposure). It covers the condition to turn on (passed MEASURE + switch-on build + review) and the first production check at the smallest input (XLE / a 1-CUSIP term), with the `x-diff-budget` header delta. Rollback is to flip off and redeploy. If a tab is not approved by Mon 28, it ships off and the step is "verify 503 unavailable, 0 D1".
4. **The day plan for Thu 31:** one sitting from about 08:45Z with breaks at the freeze windows. Order and pairwise dependencies as in v4 §0, with conflicts re-checked.
5. **A list of open items** that the final v5 needs from MEASURE, the switch-on build and the release packet.

Also write `claude/packets/MA-DEC-RUNBOOK5_Report.md`: what changed from v4 (by step), the C-5 list checked off, and the TBD list.

## Rules
- Writes only the draft and the report.
- **No commit, no code edit, no D1, no wrangler, no HTTP, no deploy.** No secrets or `.env*`; no key or secret values in the draft. No Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
