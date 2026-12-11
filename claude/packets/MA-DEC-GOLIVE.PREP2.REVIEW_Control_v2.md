# MA-DEC-GOLIVE.PREP2.REVIEW — independent review of runbook v3 and the release prep (`397ff07`) — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-11 (v2: go-live re-aimed at Sat 12 Dec, DML-1211-5/-6; v1 never approved)
EXECUTED BY:  Independent Architect reviewer with Ops/Tech-Ops, ETF PL and Entities PL view (did not write v3) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-GOLIVE.PREP2.REVIEW_Status.json
PACKET:       MA-DEC-GOLIVE.PREP2.REVIEW · Control v2 · usage class medium · write owner reviewer (report only)
```

## Inputs
`claude/packets/MA-DEC-GOLIVE_Runbook.md` v3 (sha prefix `9af32319877e7b35`) and `MA-DEC-GOLIVE.PREP2_Report.md` (sha prefix `09aed654750c10a2`) at `397ff07`; diff `bc4ab7b..397ff07` for the runbook; every source PREP2's Control v2 cites (REHEARSAL X1–X11, ONLINE F1/F4, COST.FIX.REVIEW N1–N4, BND.SHOW/BUILD reviews, PREFLIGHT C1/C2, DAYS §4, SECURE C1–C5, JOBS, UIT, EXPOSURE); DML-1210-7, DML-1211-1 to -6. **Go-live is now Saturday 12 Dec, one sitting from 07:15Z (≈ 14:00 finish), subject to a go/no-go at ≈ 21:00Z tonight (DML-1211-6).**

## Questions (PASS / NOTE / FAIL with evidence)
1. **Coverage.** Every condition ID from the December reviews maps to a v3 step (re-check the v1 coverage table plus the new items: COST.FIX N1–N4, bond S6/S6b/S6c, CAP, DUP S-3, MATRIX F2/F3). None lost in the rewrite.
2. **Order and dependencies:** Pages → Ops → COST chain (readers before writer, hold from COST step 1 to the writer deploy) → enrich (binding, outside 05:50–07:10) → holdings (cron `sun,wed,fri`) → entities-api with BND-02 + `proceeds_total` → `ptotal-apply.sql` → visual check; trigger-first holdings rollback; never readers alone; the bond rollback order.
3. **COST steps** match the reworked files exactly (1a/1c/1d, `{N}`, `3c = 1c` gate, N = 0 skip, EXPLAINs of delete and 3b).
4. **Saturday 12 timeline and Founder load.** Re-time v3 for one sitting from 07:15Z: Founder steps first, then the lane chain (COST hold from step 1 to the writer deploy in the same sitting), ending ≈ 14:00Z; freeze windows 11:40–12:10 and 17:40–18:10 respected; Saturday allows D1. Decide **S14 (manual holdings `/run`)** and **S12 (Ops case clean-up)**: keep on Saturday (with the Founder present, after S15-lite) or move (S14 → Sun 13 04:00 cron is the first observation; S12 → Mon 14 or later) — recommend each with its evidence value and time cost. **List every date-bound line in v3 that changes for Sat 12** (header, S0.2, watch list: Sun 13 04:00 holdings first new-code run at 80k with the expected write alert, Sun 13 11:00Z FIRDS first new-code run, Mon 14 04:00 seed + S-2 watch after 05:00Z, Wed 16 04:00 first Wed cron at 55k, Fri 18 04:00; freeze from Mon 14 after the Monday check), so the release packet can apply them as text. Confirm Sat 12 has no conflict that Thu 17 did not (e.g. the old enrich at 06:00/06:50 Sat: back-fill finished, so `empty_input`; COST N expected 8).
5. **Budget sheet** re-added with the bond steps and today's facts (back-fill finished; N = 8); S0 gates still right.
6. **Commands:** no secret, rollback targets re-read before each deploy, `--command` for every gated check, `?golive=1` cache-busting sound.
7. **Release prep:** stamp consistent across `App/`, `docs/`, `CONSOLE_RELEASE_STAMP` and tests; the `ops-secure` probe change keeps the test meaningful.

## Rules
Read only. No D1, no deploys, no Cloudflare calls, no edits except the report. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
