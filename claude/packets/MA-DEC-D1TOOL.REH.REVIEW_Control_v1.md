# MA-DEC-D1TOOL.REH.REVIEW — independent review of the rehearsal plan reh.json, the EXPLAIN-of-writes tool feature and runbook v5.2 (f6b4ff7) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21 16:05Z (for Wed 23, from 08:15Z)
EXECUTED BY:  Independent reviewer (did not build the tool, the plan or the runbook) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.REH.REVIEW_Status.json
PACKET:       MA-DEC-D1TOOL.REH.REVIEW · Control v1 · usage class medium · write owner reviewer (one report)
```

## Goal
Decide whether `reh.json` can run on **Wed 23 Dec, 08:15–11:37Z**, read-only, with no risk of a write or of an unbounded read. Also confirm the runbook v5.2 changes are right.

## Main Lane pre-issue check
- **C-1:**
  - **Commit:** HEAD = origin = `f6b4ff7`.
  - **Plan:** `tools/d1-measure/plans/reh.json` sha256 `8171706556ff57995ee6737152dcbbe54d3b0189289d8b1ecd2997319f25b252`. Worst case 70,760.
  - **Runbook v5.2:** sha256 `c07327b22a9773cad6b7d134cb83cee5f13c41aaeeb8614d82487d6c5e399ec9`.
  - **Build reports:**
    - `MA-DEC-D1TOOL.REH_Report.md` (v2, `33369d60e000ea42`): tests 107/0; dry-run 127 statements.
    - `MA-DEC-D1TOOL.REH_Report_v1stop.md` (v1).
  - **Decisions:** DML-1221-9 (M-4 budgets 4,000 / 15,000 / 15,000; C6b-1 ≤ 35,000; R0 gate 120,000; 88 M-6 explains).
- **C-4 / C-17:** **no D1, no wrangler, no deploy, no HTTP** except `git ls-remote` to GitHub. Local tests and dry-runs only.

## What — verify; try to break it
1. **The tool feature (highest risk):**
   - Read the diff from `4926acb` to `f6b4ff7` in `tools/d1-measure/` (code, not tests first).
   - Prove that **no path sends a bare write**:
     - comments, case, whitespace;
     - a second statement after `;`;
     - `EXPLAIN` without `QUERY PLAN`;
     - CTE-wrapped writes;
     - `REPLACE`, `ATTACH`, `PRAGMA` and `VACUUM`.
   - Add your own attempts in scratch, outside the repo. Report each result.
   - Confirm the stops still fire: rows_read > 0 on an explain; rows_written > 0.
2. **Plan vs runbook §7.1:**
   - order M-1 → M-5, then M-6;
   - each statement byte-identical to its source; spot-check at least 10, including the string-literal-`;` files;
   - budgets ≤ limits, set sums;
   - the M-S1 forbid list: is the plan-wide `bond_offering_fact` allowance safe?
   - the d1-today gate;
   - the worst case, recomputed.
3. **Runbook v5.2 diff** (`git diff 79bf174 f6b4ff7 -- claude/packets/MA-DEC-GOLIVE_Runbook.md`):
   - recompute every changed number with a command (base 4,554,524; R0 gate 120,000; worst 4,845,524; Block 4 gate; S14; expected ≈ 1,200,699);
   - no other change.
4. **Run facts for the measurer:** list what the run Control must say. That covers the window, the ledger checks, `whoami`, the env, no re-run, and what to record for C-3 (trees and seek counts).
5. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL. Any condition that needs code, plan or runbook edited means FAIL. Name the edits.

## Rules
- Writes only `claude/packets/MA-DEC-D1TOOL.REH.REVIEW_Report.md`.
- **No commit**, no edits to code, plan or runbook.
- No D1, no HTTP except `git ls-remote`, no deploy.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER or Main Lane records. No subagents.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
