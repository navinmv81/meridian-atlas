# MA-DEC-D1TOOL.REH — rehearsal plan v2: M-4 limits from the table's real shape, M-6 explains of write statements, and the matching runbook lines — desk only, no D1 — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21 13:45Z
EXECUTED BY:  Builder lane — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.REH_Status.json
PACKET:       MA-DEC-D1TOOL.REH · Control v2 (supersedes v1, stopped at gate) · usage class medium · write owner builder
```

## Why v2
v1 stopped correctly. Report: `MA-DEC-D1TOOL.REH_Report_v1stop.md`, sha256 `dec0537182a5d9c0de44806ad91b4c30abfa45febe15277bde61af3404ad8288`. Its plan `reh.json` (`ea17c3fd…`) is committed at `4926acb`. There were two findings.
- **G-1:**
  - `bond_offering_fact` (PK `accession_number, tranche_seq, field`, no other index) holds 11,576 rows. That count comes from `Release_Ledger_November_2026.md`, an independent record, not a local estimate.
  - S6b's 1.2.1 and post-check are full scans of it.
  - 1.2.0 seeks the 171 accessions (≈ 1,990 rows, a **local estimate only**).
  - The runbook's "≤ 1,000" for M-4 and C6b-1 rested on the apply guard's estimate, not on these statements. Runbook error carried by the Main Lane: **error 44**.
- **G-2:** the tool refuses `EXPLAIN QUERY PLAN` of a write statement, so M-6 (90 statements) cannot run through it.

## Main Lane decisions (DML-1221-9; computed with python, 21 Dec)
1. **Keep the S6b statements as written. Raise the limits to fit them.** Rewriting them to use the PK would change what they check. Their cost is small against the day.
   - **M-4 budgets:**
     - pre-120: **4,000** (≈ 2 × the local 1,990; the rehearsal measures it);
     - pre-121: **15,000**;
     - post: **15,000** (each ≥ 11,576 with room for growth).
   - **Set: 34,000.**
   - In the plan, `SCAN bond_offering_fact` is allowed **only** for those two statements, if the tool can scope it. If not, allow it plan-wide: only M-4 touches that table. Say which.
2. **Thu 24:**
   - **C6b-1 step total: ≤ 35,000** (the M-4 set + the apply guard ≤ 1,000); before, it was 1,000. **+34,000** on the worst day.
   - **New base:** 4,520,524 + 34,000 = **4,554,524**.
   - **Margin rule unchanged** (worst ≤ 4,850,000): R0 ≤ 4,850,000 − 4,554,524 − 171,000 = **124,476**, so the **R0 gate is 120,000** (worst 4,845,524). The measured Thursday R0 analogue is ≈ 46k.
   - Re-derive **every** number that depends on these (§4.1 C6b-1, §4.2, §4.3 incl. S17, §5 margins, S0.6 GO line, RC-4/Block gates) with a command, and show it.
   - The per-statement rule "2 × its rehearsal figure" stands.
3. **M-6:** add a narrow tool feature.
   - An `explain` step may carry a write statement **only** as `EXPLAIN QUERY PLAN <statement>`.
   - The tool still refuses any non-EXPLAIN write.
   - The existing stops (rows_read > 0 for an explain, rows_written > 0) stay.
   - Tests:
     - an EXPLAIN of INSERT/UPDATE/DELETE is accepted;
     - a bare write is refused;
     - a write hidden after a comment or a second statement is refused.
   - Then add all **88 reproducible** M-6 statements to the plan, explain-only, budget 0, with M-S1 as before.
   - **The day-rendered two (COST E4, R3) stay as runbook S0.8a/S4 on the day.**
   - Record each statement's plan. Their seek counts become C-3's per-apply stop on Thu 24.
4. **Run day:** **Wed 23 Dec, after 08:15Z, before 11:37Z.** Change the runbook's "Tue 22" rehearsal mentions (`:16`, `:127`, `:135`, `:530`, `:652`, `:687`) to Wed 23. Wed is not a live holdings day: the live cron is Sunday-only until S10.
5. **Plan worst case:** ≤ **100,000** (2 × budgets; the v1 logic gives 2 × (20 + 250 + 10 + 34,000 + 1,100) = 70,760). The day cap is 100,000.

## Main Lane pre-issue check
- **C-1:**
  - **Runbook v5.1:** sha prefix `6dacb30986d11e3c` (`79bf174`).
  - **Base:** HEAD = origin = `4926acb`. Release commit `c99256d`.
  - **v1 plan and kit:** in `tools/d1-measure/`, kept and amended.
- **C-4 / C-17:**
  - no D1 call; dry-run only;
  - no statement that writes is ever run, only explained;
  - the local 1,990 is a budget input, never reported as a D1 figure.

## What
1. Amend `reh.json` and the kit per decisions 1, 3 and 5. Keep the order M-1 → M-5, then M-6 last (0 rows).
2. Tool feature (decision 3), with tests. The full `tools/d1-measure` suite stays green.
3. Runbook v5.1 → **v5.2**, these edits only:
   - decisions 1, 2 and 4;
   - §7.1 M-4 limit 34,000 (pre-120 4,000 / pre-121 15,000 / post 15,000);
   - M-6 note: 88 explained at the rehearsal, 2 on the day;
   - header VERSION and change list.
   - No other runbook change. Grep that no stale "1,000" (C6b-1), "150,000" gate or derived figure remains.
4. Dry-run against the same fixture; print every statement.
5. Commit and push `December-2026`.
6. **Report:**
   - plan sha256 and worst case (command);
   - runbook sha256;
   - every changed number with its command;
   - the list of anything still unmeasured.

## Rules
- **Allowed paths:** `tools/d1-measure/`, `claude/packets/MA-DEC-GOLIVE_Runbook.md`, plus this Control, Task and report, and the pinned records.
- No D1, no deploy, no route call. No HTTP except `git` to GitHub.
- No code outside `tools/d1-measure/`, no `docs/`, CLAUDE.md, Status, board, Tower, LANE_OPENER or Decisions Log.
- No secrets or `.env*`. Never `git add` `13F Seed/gleif-seed.js`. Use `git add` with the named paths only.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
