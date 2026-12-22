# MA-DEC-GOLIVE.PREP3 — the release packet: runbook v5.3 (rehearsal figures, stop rules, Fri 25 rule, open conditions), the /change-request and CLAUDE.md — desk only, no D1, no deploy — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22 09:20Z
EXECUTED BY:  Builder lane — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-GOLIVE.PREP3_Status.json
PACKET:       MA-DEC-GOLIVE.PREP3 · Control v1 · usage class heavy · write owner builder
```

## Goal
Make runbook v5.2 into **v5.3, the final go-live runbook for Thu 24**, with every open condition closed and every figure measured or stated with its source. Also write the `/change-request` and update CLAUDE.md. After this packet comes the C-11 readiness review. The go-live Control (MA-DEC-GOLIVE) is then pinned to these files.

## Main Lane pre-issue check (C-17)
- **C-1 sources:**
  - **Runbook v5.2:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` (`c07327b22a9773ca`).
  - **Rehearsal:** `MA-DEC-DIFF.MEASURE.REH_Report.md` (`1a452b0c0e0c7a37`). 127 steps, 26,576 rows, 0 writes. M-4 = 171 / 0 / 0. M-6 pass. §6 C-A table; §7 items 1–4.
  - **Reviews and build:**
    - `MA-DEC-D1TOOL.REH.REVIEW_Report.md` (`9654b0b7543e3935`): C-A.
    - `MA-DEC-RUNBOOK5.FIX.REVIEW_Report.md` (`d8ddae6fb570b4c0`): RC-1…RC-4.
    - `MA-DEC-RELEASE.BUILD_Report.md` (`380697786b07f68e`): D-3 list, MANIFEST, release-build findings (b) and (c).
  - **Decisions:** DML-1221-7 (RC-1(a): Cloudflare's automatic notice at 80 % and block at 100 %, covers reads) · DML-1221-9 · DML-1221-11 · DML-1222-1 (this packet).
  - **Commits:** HEAD = origin = `f6b4ff7`; release commit `c99256d`; patches `91a36af`.
- **C-4 / C-17:**
  - **no D1, no deploy, no route call, no HTTP** except `git` to GitHub;
  - no code change: the release commit is final;
  - every number is computed with a command, and the report shows it.

## What — goal and limits (you choose the wording; quote sources)
1. **Rehearsal figures (D-6, R15):**
   - Put every M-1…M-5 measured figure into §4.1, replacing each **B** with **M · REH** plus the figure.
   - Each read-only statement's day stop becomes > 2 × its measured figure, **except** checks that read more after the apply. For those (rehearsal §7 item 3: Q4, the registry post-check, the DAYS post-check), set a post-apply expected figure with its derivation. The stop is > 2 × max(measured, expected), **floor 50 rows**.
   - Registry pre-check statement 2 (0 rows, no table): stop on any row read.
2. **C-A (per-apply stops):** replace "2 × the EXPLAIN-proven seek count" everywhere with:
   - **> 2 × expected rows read**, where expected = Σ seeks × rows per seek + any scan, taken from rehearsal §6;
   - **floor 50 rows**, plus the step total.

   Give a table, one row per apply and rollback the day runs. **No correct statement may be able to trip its own stop. Show that for each** (rehearsal §7 item 2: the UIT apply, the five ptotal rollbacks).
3. **Step totals:** recompute C7-1 (S7) from the measured M-5 1,012 + the apply's expected reads + the post-apply Q growth, with margin (rehearsal §7 item 1). Check C8-1 and C6b-1 the same way; C6b-1's post-check reads ≈ 11,747 after the apply (§7 item 4).
   - Then recompute §4.2 and §4.3 (worst day, margins, S0.6 GO line, Block gates, S14, S17).
   - **Keep the R0 gate at 120,000 and the worst day ≤ 4,850,000. If that cannot hold, stop and report.**
4. **S8 statement count** (release-build finding (c)): after each registry D1Q apply, the result array length must equal its statement count (10 and 26; the rollback 36), or STOP.
5. **Fri 25 (RC-1 b–d, §5.1):**
   - **Notice:** Cloudflare's automatic 80 % notice (4.0M) is a signal to look.
   - **Check:** the Founder checks the Cloudflare D1 usage page at **08:00 UK on Fri 25** (Founder may change the time at release approval; then recompute) and whenever the 80 % notice arrives.
   - **Act-line:** compute L, the reads figure at 08:00 above which Exposure-off is applied, from §5.1's worst-day parts and what is still to come after 08:00. Show the formula and sources.
   - **Patch:** the Founder applies the D-12 Exposure-off patch from a local lane, with the MANIFEST command. Name the steps.
6. **RC-2:**
   - from the proxy code, show what a meter refusal (`busy`/`exhausted`) reads; quote the lines;
   - if it reads only meter-row PK probes, say so and drop the [DAYS] "≤ 0.2M";
   - otherwise add it to the Thu 24 and Fri 25 worst days.
7. **RC-3, RC-4:**
   - **RC-3:** the first signed-in Drift & Budget load is on Sat 26 or later, recorded, with its ≈ 171k. Name the source of "account reads" in the Fri–Sun watch rows: the Cloudflare dashboard.
   - **RC-4:** state the Block 4 background allowance.
8. **D-3 and housekeeping:**
   - **D-3:** list the release commit's `App/` changes, from the release build report: the fourth test edit, the retitle, the `:35` comment left as is.
   - **Dates:** every rehearsal date → "Tue 22 (done, DML-1222-1)".
   - **Header:** VERSION v5.3 and a change list.
9. **`/change-request`:** use the `/change-request` skill (CLAUDE.md requires it). Write `claude/packets/MA-DEC-GOLIVE_Change_Request.md` covering every change on Thu 24:
   - Pages source, Workers, D1 migrations, crons, LaunchAgents, Access;
   - impact, risk, verification and rollback for each;
   - the proxy rollback = the switch-off patches (never `rollback 9253b611`);
   - the cron count: 4 of 5, with the three-point check reference.
10. **CLAUDE.md (C-15):**
    - update only the lines that will be true **before** go-live: the go-live plan, Thu 24, the release commit `c99256d`, patches `91a36af`, runbook v5.3, R0 gate.
    - Keep the Main Lane's uncommitted edit to the go-live date line.
    - Lines that change **on** Thu 24 (DEPLOY_BRANCH, cron schedules, deployed versions) are **not** edited now. List them in the runbook's S18 as the go-live lane's record edits.
11. **Self-check:**
    - grep for any remaining "B" row, "seek count" stop, "Wed 23" rehearsal, or stale gate figure;
    - re-read against every source item above;
    - give a table: item → runbook line.
12. **Commit and push** `December-2026`.

## Rules
- **Allowed paths:** `claude/packets/MA-DEC-GOLIVE_Runbook.md`, `claude/packets/MA-DEC-GOLIVE_Change_Request.md`, `CLAUDE.md`, plus this Control, Task and report, and the pinned records.
- No code, `tools/`, `docs/`, Status, board, Tower, LANE_OPENER or Decisions Log.
- No D1, no deploy, no route call. No HTTP except git.
- No secrets or `.env*`. Never `git add` `13F Seed/gleif-seed.js`. Use `git add` with the named paths only.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
