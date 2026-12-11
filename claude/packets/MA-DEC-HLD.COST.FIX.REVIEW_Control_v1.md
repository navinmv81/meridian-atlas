# MA-DEC-HLD.COST.FIX.REVIEW — independent review of `af9b951` with one live read-only check — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-11
EXECUTED BY:  Independent reviewer, ETF PL + Ops view (did not build COST.FIX) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-HLD.COST.FIX.REVIEW_Status.json
PACKET:       MA-DEC-HLD.COST.FIX.REVIEW · Control v1 · usage class medium · write owner reviewer (report only)
```

## Inputs
`claude/packets/MA-DEC-HLD.COST.FIX_Report.md` (sha prefix `8f96a27e7bbeac4b`); diff `b92fdce..af9b951`; `MA-DEC-HLD.COST.CR.REVIEW_Report.md` (M6, strand analysis); `MA-DEC-GOLIVE.PREP2_Report.md` §2; DML-1211-1, DML-1211-2.

## Window
Mon–Thu or Sat (today Fri is allowed); after 07:10Z; not 11:40–12:10, 17:40–18:10, 23:50–00:10Z; not 04:00–05:00Z.

## Questions (PASS / NOTE / FAIL with evidence)
1. **Fail-closed in every case:** a header without a key, a key without a header, `{N}` ≠ the live count, a new strand between steps 1 and 2, N = 0 — each deletes nothing (or is skipped). Can any path delete a complete month's header? Header-last and dual-condition reader invariants unchanged.
2. **Rollback** exact for the day's set; post-check 3b correct; all single statements for `--command`.
3. **Tests real** (reproduce the mutation); suites green (the PREP2 working-tree files are uncommitted and expected).
4. **Live, read-only (the only D1 in this packet):** `EXPLAIN QUERY PLAN` of the rendered delete at N = 8 (0 rows) — confirm D1 accepts `WITH … AS MATERIALIZED … DELETE` and the row-value `IN`, and the plan uses the CR's indexes; then run **pre-check 1a, 1c and 1d once** (estimate first; ≈ 1.6k rows) and record today's set and N. Expect 8 (AVEM, BND, BNDX, IGLB, MBB, ONEQ, SPAB, SPDW). Anything else → NOTE with the list. **No other D1 call; no writes.**
5. **CR addendum** sound; runbook edits limited to the places that stated 6; the N = 0 rule recorded for runbook v3.

## Rules
Read only except item 4's D1 reads (estimate first; ≤ 3,000 rows; stop at > 2× estimate and > 1,000). No writes, deploys, code edits, commits. Writes only `claude/packets/MA-DEC-HLD.COST.FIX.REVIEW_Report.md`. No subagents. If the auto-mode classifier blocks item 4, the Founder may run the read-only statements in his own Terminal and paste the output. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
