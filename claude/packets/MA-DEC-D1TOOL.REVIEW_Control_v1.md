# MA-DEC-D1TOOL.REVIEW — independent review of 69014a0 (tools/d1-measure + kit fix) — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-16
EXECUTED BY:  Independent reviewer (did not build 69014a0) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.REVIEW_Status.json
PACKET:       MA-DEC-D1TOOL.REVIEW · Control v1 · usage class heavy · write owner reviewer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - the build report is `claude/packets/MA-DEC-D1TOOL_Report.md` (sha prefix `c801f626a3afe1d4`), §6 notes 1–9;
  - the commit is `69014a0` on `d7cf151`, with HEAD = origin;
  - the Control is `MA-DEC-D1TOOL_Control_v1.md` (sha prefix `1da8dc31c327`);
  - the rules the tool must enforce are in `MA-DEC-DIFF.HARDEN.REVIEW_Report.md` §6/§8 and `MA-DEC-DIFF.MEASURE_Control_v3.md` amendments 1–4;
  - the defect is in `MA-DEC-DIFF.MEASURE_Report.md` (v3 stop) §1.
- **Main Lane spot checks already done:**
  - `git diff d7cf151 69014a0 -- "App/ETF Refresh/src" App/ma-etf.js` is empty;
  - no `--file` in `tools/d1-measure/*.mjs`;
  - no `?` left in `rendered/R-*.sql`;
  - committed files are only under `tools/d1-measure/`, `measure-d1/`, `measure-kit.test.mjs` and `claude/packets/`.

  **Do not rely on these: re-check them.**
- **C-4 / C-17:** **no D1, no wrangler, no HTTP** (including `d1-today`). You may run the tool's tests and its `dry-run`, with fakes only.
- **C-5:** a PASS lets MEASURE v4 run day 1 **through the tool** on Thu 17 from 07:10Z. Day 2, Exposure and the runbook's live checks will use it too, so the review's scope is the whole tool, not only day 1.

## What — verify with quoted lines; try to break it
1. **Every enforcement in the Control** (transport, read-only, one statement, rendering, gates, stops, ledger, never re-run, refuses a ledger in the repo, no question or wait), each with its code line and test. **Try to defeat each one** with a crafted plan or canned answer (e.g. `--file` via parameters, a `;` inside a string literal, a statement starting with whitespace or a comment then `DELETE`, a step-id collision, a clock at the window edges, NaN/missing `meta`, a missing projection, rows-in jumps > 10×, a "largest" rung too early, an unknown plan field).
2. **Test-only injection:**
   - the fake wrangler path and any hooks cannot be used outside `NODE_ENV=test`;
   - setting `NODE_ENV=test` in a live run must not silently switch to fakes without it being obvious in the ledger, or say how to make it refuse.
3. **Renderer and kit:**
   - every rendered file equals its statement with only literals substituted;
   - the no-leftover-placeholder test covers every file;
   - the kit and the tool use one renderer;
   - literals cannot break out of quotes.
4. **`day1.json` matches HARDEN.REVIEW §6 + v3 amendments 1–4:**
   - steps, order, budgets and stop rules;
   - day cap 1.0M;
   - threshold 2.5M;
   - no H step;
   - the sum of budgets ≤ the cap.

   **Note 4 risk:** M0 compares exact tree sha256s with the MEASURE v2 run's trees, which were built by that lane's scratch `plan.mjs`. Is the tool's tree format byte-compatible with those hashes? If it isn't, the M0 steps would always stop (or a mismatch would be unclear). Recommend the form to use (exact-sha vs the text-baseline the build also has).
5. **Notes 1–3 and 5–9:** judge each one, especially:
   - the C2 pick window;
   - the stop when the XLE/EEM served months moved;
   - M-2 not being a separate gate;
   - R0's `LIMIT 40` effect on day 2;
   - explain budget 0.
6. **Full suites:** run them. Confirm `src/` and `ma-etf.js` are unchanged against `d7cf151`.
7. **Verdict: PASS / PASS WITH CONDITIONS / FAIL,** with the exact conditions MEASURE v4 must carry, written so that they live in the plan file or the tool, not in prose.

## Rules
Writes only `claude/packets/MA-DEC-D1TOOL.REVIEW_Report.md`. **No commit**; no code edit in the repo (temporary copies outside the repo folder only). No D1, wrangler, HTTP, deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents. **No in-session deviations:** anything undecided → stop at once. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
