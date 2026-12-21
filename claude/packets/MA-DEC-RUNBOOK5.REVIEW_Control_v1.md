# MA-DEC-RUNBOOK5.REVIEW — independent live-cost review of runbook v5 (74b64eb) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21 08:25Z
EXECUTED BY:  Independent reviewer (did not write runbook v4 or v5) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-RUNBOOK5.REVIEW_Status.json
PACKET:       MA-DEC-RUNBOOK5.REVIEW · Control v1 · usage class heavy · write owner reviewer (one report)
```

## Goal
Decide whether runbook v5 can be followed safely on **Thu 24 Dec** without a repeat of 12 Dec. Specifically:
- every live call is measured, bounded and stopped;
- the day totals hold against the 5,000,000 read and 100,000 write limits;
- every step can be rolled back;
- nothing the rehearsal (Tue 22) must prove is missing.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Runbook:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` v5 (sha prefix `c2f48d8bc2faa84d`, commit `74b64eb`).
  - **Drafter's report:** `claude/packets/MA-DEC-RUNBOOK5_Report.md` (`de73e53848fa6915`).
    - §3 gives day totals: go-live reads 1,094,673, writes 325; expected day ≈ 1,166,691 reads.
    - §4 lists findings 1–7. Finding 1 is fixed by the Main Lane: CLAUDE.md now says Thu 24.
  - **Sources to check its figures against:** the reports named in `MA-DEC-RUNBOOK5_Control_v2.md` C-1.
  - HEAD = origin = `74b64eb`.
- **C-4 / C-17:** **no D1, no wrangler, no deploy, no HTTP** except `git ls-remote` to GitHub.

## What — verify; try to break it
1. **Route-call table:** every live call (HTTP and D1).
   - Its cost must trace to a **measured** source. A call with no D1 figure must be marked as such and **scheduled for the rehearsal**.
   - It must have a stop rule and a named actor.
   - No call to an unmeasured route on the old proxy.
   - New-proxy checks go smallest first.
   - There is no `--file` with `--remote` anywhere.
   - **Recompute every total with a command.**
2. **Ordering and windows:**
   - the step order, the freeze windows and the cron times are respected (Thu 24; the first new-code holdings run is Fri 25 at 04:00Z);
   - the Exposure meter is handled at switch-on (SWITCHON.REVIEW R-5);
   - the Pages, Worker and docs steps are tracked separately (EXP.SWITCHON.REVIEW RF-4).
3. **Rollback:**
   - each step has a rollback;
   - the proxy rollback is a switch-off source edit plus a deploy, not `9253b611`;
   - the drafter's finding 2 (the `SHIPPED_ON` test pin, `kill-switch.test.mjs:48–50`) is handled.
4. **Unmeasured statements (finding 3) and S14 (finding 5):** state exactly what the rehearsal must measure, and with what limits.
5. **Secrets:** no key or secret values in the runbook, and every secret step is assigned to the Founder.
6. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL.
   - A condition that needs the **runbook** edited means FAIL. Name the edits.
   - Other conditions go to the rehearsal or release packet.

## Rules
- Writes only `claude/packets/MA-DEC-RUNBOOK5.REVIEW_Report.md`.
- **No commit**, no edit to the runbook or code.
- No D1, no HTTP except `git ls-remote` to GitHub, no deploy.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER or Main Lane records. No subagents.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
