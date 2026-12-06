# MA-DEC-HLD.DAYS.REVIEW — independent review of `a3473f1` — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Independent Architect reviewer with ETF PL and Ops/Tech-Ops view (did not build the packet) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-HLD.DAYS.REVIEW_Status.json
PACKET:       MA-DEC-HLD.DAYS.REVIEW · Control v1 · usage class medium · write owner reviewer (report only)
```

## Inputs
`claude/packets/MA-DEC-HLD.DAYS_Report.md` (sha `ebb37c8476260dec3d20a1fcd346515cf6ebf7be25274d07a8f5eff8920d46d5`); the diff `f9cb3dd..a3473f1`; Control/Task of HLD.DAYS; DATA2, COST.REVIEW, CURSOR.REVIEW, OPS.SECURE.REVIEW reports.

## Questions (answer each: PASS / NOTE / FAIL, with file:line evidence)
1. **Budget proof.** Re-add §3.1/§3.2 from the cited sources. Is every writer on every weekday present (incl. Ops ingest/sweep, exposure meter, FIRDS, site writes, the go-live day)? Is the Sunday ≈ 10.2k margin truly unchanged from production? Does the 55k limit on non-run days matter (manual `/run`)?
2. **Guard.** Does the `writes_today_*` counter plus fixed limits stop new funds at the limit on each weekday, including the tier phase? Is the overshoot allowance (2,000) correct at the new batch cap?
3. **Batch cap 35 → 88.** Check the D1-call bound (< 1,000 internal) and the Free-plan 50-subrequest limit for outbound fetches per invocation (discovery + filings per fund × ≤ 20 funds + tier). Check CPU/wall time per invocation at 88 batches. FAIL if any bound is not shown from code.
4. **Tiering.** Cursor contiguity, hold-on-partial, stall breaker, latest-only, header-last invariant, and full-pass coverage. Look for a fund that could be visited by both tier and cursor in one run, or starve the cursor. Is `TIER_HEADERS_SQL` indexed (from the live-schema EXPLAIN in the report, not re-run — no D1 on Sunday)?
5. **`etf_tier_state` row.** Where does it live; is it ETF-domain; any new table (must be none)?
6. **expbf skip days.** Entities PL: accept `[0,1,3,5]`? Effect on expbf's finish date and Ops lateness.
7. **Tests.** Real (mutation against `f9cb3dd`)? UIT re-pin correct?
8. **Findings F1–F8.** Agree or change severity; say which must be fixed before go-live (code) vs. runbook-only. In particular, F3: give a fix for expbf reading `d1-today` once Access is on.
9. **Cron/rollback.** Agree a go-live sequence for the cron change and a rollback that restores the trigger.

## Rules
Read only. No D1 (it is Sunday-adjacent; none needed), no deploys, no Cloudflare calls, no edits except the report. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
