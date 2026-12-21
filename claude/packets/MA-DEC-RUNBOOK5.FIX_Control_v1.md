# MA-DEC-RUNBOOK5.FIX — apply the review's four runbook edits (E-1…E-4) and the nits to runbook v5 → v5.1 — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21 08:45Z
EXECUTED BY:  Builder lane — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-RUNBOOK5.FIX_Status.json
PACKET:       MA-DEC-RUNBOOK5.FIX · Control v1 · usage class medium · write owner builder
```

## Goal
Runbook v5 becomes **v5.1**, and the RUNBOOK5.REVIEW's FAIL is cleared. Nothing else changes:
- the go-live stays **Thu 24**;
- the step order stays;
- no live call is added.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Runbook:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` v5 (sha prefix `c2f48d8bc2faa84d`, commit `74b64eb`).
  - **Review:** `claude/packets/MA-DEC-RUNBOOK5.REVIEW_Report.md` (`e26c482f1fdb975e`): FAIL, §7 E-1…E-4, §8 C-1…C-5.
  - **Code lines verified by the Main Lane today** (re-read them yourself; quote what you rely on):
    - `App/Ops/src/ops-api.js:125–134`: the snapshot is reused < 720 min; at most 2 recounts a day, about 171k each.
    - `App/ETF Refresh/tests/kill-switch.test.mjs:46–50, 84–96, 127–141, 143–147`.
    - `App/ma-entities.js:2411, 2609, 2748`.
    - Runbook `:169` (S0.6), `:454–457` (worst day, margins), `:516` (the end-of-day check).
- **C-4 / C-17:** **no D1, no wrangler, no deploy, no route call, no HTTP** except `git` to GitHub. No code edits.

## What
1. **E-1 (country flip test scope).**
   - Runbook §1.3 / D-3 must state that the release commit rewrites the three country-off tests in `kill-switch.test.mjs` (`:84–96`, `:127–141`, `:143–147`).
   - The rewrite derives every expectation from `SHIPPED_ON` and `REQUIRES`, so a later switch-off changes only the constant(s) and `SHIPPED_ON`.
   - The runbook states the requirement. **The code change itself belongs to the release packet, not this packet.**
2. **E-2 (switch-off variants).**
   - "Exposure off" means `:34` and `:35` both false, and both removed from `SHIPPED_ON`.
   - The release packet **must** prepare and test five single-route-off variants plus an all-off variant, each green on the full proxy suite.
   - Add this as a D-row and to rehearsal R2 (each variant's dry-run bundle).
   - An R-P on the day applies a pre-tested patch.
3. **E-3 (bond check).**
   - C6c-2 loads `#/bond/0000092122-24-000083/<seq>` directly. `<seq>` comes from the tranche-0 row of `ptotal-rows.tsv`; give its source and the command that reads it.
   - Name the route as F2 (`/api/fi/bonds/{acc}/{seq}`).
   - Check that §4.1 already lists F2 with its measured cost, and quote the line. If it is not listed, **stop**: that would add a live call.
4. **E-4 (second openfigi recount): apply both guards.**
   - (a) After S2's recount, **nobody opens Drift & Budget on Thu 24**. The end-of-day check (`:516`) and any other mid-day check use the Cloudflare dashboard D1 metrics only. Say why, citing `ops-api.js:125–134`.
   - (b) The worst day counts one more recount anyway: +171,000.
   - **Set the R0 gate to ≤ 150,000.** Check: 150,000 + 4,520,516 + 171,000 = 4,841,516, which keeps the runbook's 150k margin under 5M.
   - Update §4.2, §4.3 and §5, and every place the old R0 figure (329,484 / 320,000) or a derived gate appears. That includes the S17 gates at `:332`: recompute them with the same +171,000.
   - Measured Thursday R0 analogue ≈ 46k (`:457`); keep that line.
   - **Compute every changed number with a command and show the commands in the report.**
5. **Nits N-1…N-6 and C-3 (review §8):**
   - fix them in the runbook now;
   - N-6 is stated beside the worst-day line;
   - C-3: the stop rule for applies is "> 2 × the EXPLAIN-proven seek count" plus the step total.
6. **Rehearsal list (review §4, M-1…M-6, and C-1):**
   - copy it into the runbook as the rehearsal's measurement table, with its limits and order;
   - S14 stays off on Thu 24;
   - the S12 pre-check is measured on its own day.
7. **C-4 (Fri 25 cron):** add a Fri 25 section with:
   - the worst day (background + 3,945,000 metered + holdings est., with the source of each);
   - who is alerted and how (the Cloudflare usage alert, to the Founder);
   - the action (R-P Exposure off with the E-2 patch);
   - the note that this cron ends the country-bound proof (O-4).
8. **Header:**
   - VERSION becomes v5.1, naming this packet;
   - add a short change list (E-1…E-4, N-1…N-6, C-3, C-4, rehearsal table).
9. **Self-check:**
   - grep that no `--file` remains except in the explanation that it is removed;
   - grep that no stale R0 figure remains;
   - read again, against review §7–§8, line by line, and list each item → the runbook line that fixes it.

## Rules
- **Allowed paths:** `claude/packets/MA-DEC-GOLIVE_Runbook.md`, plus this Control, Task and report, and the pinned records.
- Commit those, then push `December-2026`. Push only that branch.
- No code, `docs/`, CLAUDE.md, Status, board, Tower, LANE_OPENER or Decisions Log.
- No secrets or `.env*`. Never `git add` `13F Seed/gleif-seed.js`. Use `git add` with the named paths only.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
