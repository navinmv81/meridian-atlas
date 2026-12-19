# MA-DEC-D1TOOL.E1C.REVIEW — independent review of ff3c3dd (project_from, require_rows, e1.json) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 15:00Z
EXECUTED BY:  Independent reviewer (did not build ff3c3dd or earlier tool commits) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.E1C.REVIEW_Status.json
PACKET:       MA-DEC-D1TOOL.E1C.REVIEW · Control v1 · usage class light · write owner reviewer (one report)
```

## Goal
Decide whether `plans/e1.json` at `ff3c3dd` is safe to run on Sat 19 from 07:10Z. It may run only if:
- it measures the full Exposure search for `APPLE INC`;
- it **never risks more than its stated budgets** or the 1,000,000 day cap;
- it **stops before the full search** if the one-fund steps find no hits.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1 — sources.**
  - Build report: `claude/packets/MA-DEC-D1TOOL.E1C_Report.md` (sha prefix `08129ec386509bfc`).
  - The commit: `ff3c3dd` on `7f649e7`; HEAD = origin.
  - The request: `MA-DEC-D1TOOL.E1C_Control_v1.md` items 1–4.
  - Why the formula has two parts: `MA-DEC-D1TOOL.E1B_Report.md` (`41394a62e989420e`) §2–§3.
  - Plan: `tools/d1-measure/plans/e1.json`, sha256 `26461e3c62a089e2a4cf82f2e1d55ef6ae894c3e4f1459662ae561b20a0d6b7a`.
    - 3 steps: `E1-p-APPLE-IVV` and `E1-p-APPLE-VOO` (each budget 20,000, `require_rows` r ≥ 1 and t ≥ 1);
    - `E1-full-APPLE` (budget 780,000, `project_from` {both, `per_row` 2.0, `plus` 5,000}, `require_rows` r ≥ 1).
- **Main Lane spot checks done:**
  - `git diff 7f649e7 ff3c3dd -- "App/ETF Refresh/src" App/ma-etf.js` is empty;
  - the commit's files are only tool/kit/kit-test/packet records;
  - there is no `--file`.

  **Re-check them; don't rely on these.**
- **C-4 / C-17:** **no D1, no wrangler** (except a local `--version`), **no HTTP.** Tests, canned runs and `dry-run` only, with fakes.

## What
1. **Try to break `project_from` and `require_rows`.** You choose the attacks. At least these:
   - a named step that is missing, unrun, or from another run;
   - `per_row` below the measured 1.0513;
   - a projection over budget;
   - the 10× exemption leaking to other steps;
   - a malformed `require_rows`;
   - a zero-hit result.

   **Every other gate and stop must be unchanged.**
2. **The plan meets the Goal:**
   - the one-fund steps use the shipped `EXPOSURE_STOCK_SQL` limited to one series, with nothing else changed;
   - the full step is the shipped statement;
   - the projection uses the two-part formula;
   - the worst case on a fresh day is ≤ 1,000,000 (compute it);
   - the ids don't collide with the real ledger (`e1fcf14c…`, 54 lines).
3. Full suites. Confirm `src/` and `ma-etf.js` are unchanged.
4. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL. **A condition that needs code or a plan edit means FAIL for Sat 19.** Other conditions become run facts for the measurement.

## Rules
- Writes only `claude/packets/MA-DEC-D1TOOL.E1C.REVIEW_Report.md`. **No commit**, no code or plan edit.
- No D1, HTTP, deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
