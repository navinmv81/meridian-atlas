# MA-DEC-D1TOOL.REH — the rehearsal measurement plan (runbook v5.1 §7.1, M-1…M-6) for tools/d1-measure — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21 13:20Z
EXECUTED BY:  Builder lane — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.REH_Status.json
PACKET:       MA-DEC-D1TOOL.REH · Control v1 · usage class medium · write owner builder
```

## Goal
Write `tools/d1-measure/plans/reh.json`, a **runnable, dry-run-tested plan** that measures the runbook's unmeasured **B** statements exactly as runbook v5.1 §7.1 (M-1…M-6) lists them. It runs once, **read-only**, on **Wed 23 Dec after 08:15Z**, against the release commit. This packet builds and dry-runs it only. A separate review and an independent measurer follow.

## Main Lane pre-issue check (C-17)
- **C-1:**
  - **Runbook v5.1:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` (sha prefix `6dacb30986d11e3c`): §7.1 table and notes; the **B** rows C8-1, C4-4 (3b), C6b-1, C7-1, C10-1 in §4.1 (`:422–448`); step text S4, S6b, S7, S8, S10.
  - **Release commit:** `c99256d`; HEAD = origin = `91a36af`.
  - **Release build report:** `MA-DEC-RELEASE.BUILD_Report.md` (`380697786b07f68e`). §8 has the local render/split results: 15 files OK; registry apply has `;` inside string literals; the remote split is server-side.
  - **Tool:** `tools/d1-measure/` (README "Plans"; `explain` and `query` steps; M-S1 forbid / inner_scan_allow; d1-today gate; day cap; 2× stop). Earlier plans are the pattern, e.g. `ctry2.json` (explain first, then query).
- **C-4 / C-17:**
  - this packet makes **no D1 call**, dry-run only;
  - smallest first;
  - every statement is explained (0 rows) before it is run;
  - no statement that writes is ever run, only explained.

## What — goal and limits (you choose the mechanism after reading the tool)
1. **Statement text:**
   - Every measured statement is **byte-identical** to what the day sends: the D1Q rendering (comment lines dropped), or the D1R text in the runbook step. Quote the source of each.
   - Multi-statement files become one step per statement, split as wrangler/D1 would split them. That includes `;` inside string literals; reuse the release build's splitter check.
   - Name any statement you cannot reproduce exactly. It stays unmeasured, and you list it.
2. **Scope:** M-1…M-5 as `explain` then `query` (read-only `SELECT`/`WITH` only). M-6 as `explain` only, for every apply and rollback statement the day runs.
   - **Never** a `query` step on an `INSERT`, `UPDATE`, `DELETE`, `CREATE` or `DROP`.
   - If the tool refuses `EXPLAIN QUERY PLAN` of a write statement, say so and list it.
3. **Order and limits:** the §7.1 order and limits.
   - Set each budget so the tool's stop equals or is tighter than the §7.1 limit. Show the arithmetic.
   - M-6's SCAN rule goes through M-S1 (forbid any table over 1,000 rows), and only the documented E4 `SCAN s` is allowed. Quote where it is documented.
   - A set limit (for example "> 250 for the set") must be enforced as a set. If the tool cannot do that, use per-statement budgets whose sum is ≤ the set limit.
4. **M-3 (COST 3b):** 3b is a template rendered from the day's 1a result. Choose one, and state which:
   - (a) the plan runs 1a (measured 750, C0-5) and renders 3b from its output, **only if the tool already supports that**;
   - (b) 3b is explain-only, on a rendering with one real pair taken from a **read in this plan**, proving a PK seek. On Thu 24 its stop is then 2 × N + 10 seeks.

   **No new tool feature just for this.**
5. **Totals and gates:**
   - compute the plan's worst case (sum of 2 × budgets) with a command; it must be ≤ 10,000;
   - set `d1-today` < 2,000,000 on the first query step;
   - the plan must refuse to run on any day but **Wed 23 Dec**, if the tool supports that. If it doesn't, write it in the plan note and README.
6. **Dry-run** against a fixture made from the real ledger:
   - copy the ledger byte-for-byte; record its line count and sha256;
   - the dry run must print every rendered statement;
   - add the plan to the README "Plans" list;
   - the full `tools/d1-measure` test suite stays green.
7. **Tool code changes** are allowed only if a limit above cannot be met otherwise. Each one needs a test, and the report names it.
8. **Commit and push** `December-2026`. Report the plan sha256 and the worst case.

## Rules
- **Allowed paths:** `tools/d1-measure/`, plus this Control, Task and report.
- No D1, no deploy, no route call. No HTTP except `git` to GitHub.
- No code outside `tools/d1-measure/`, no runbook, `docs/`, CLAUDE.md, Status, board, Tower, LANE_OPENER or Decisions Log.
- No secrets or `.env*`. Never `git add` `13F Seed/gleif-seed.js`. Use `git add` with the named paths only.
- **No in-session deviations.** If the runbook is wrong, stop and report it.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
