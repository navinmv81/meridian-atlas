# MA-DEC-D1TOOL.EXPO — plans/expo.json: S&P 500 pairs counts (IVV/VOO/SPY) + Exposure first rungs — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18 12:10Z
EXECUTED BY:  Engineering Lead (tooling) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-D1TOOL.EXPO.REVIEW (independent, desk) — then MEASURE v9 runs plans/expo.json
APPROVED BY:  Founder — Start Approval in MA-DEC-D1TOOL.EXPO_Status.json
PACKET:       MA-DEC-D1TOOL.EXPO · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Switch-on review:** `claude/packets/MA-DEC-DIFF.SWITCHON.REVIEW_Report.md` (sha prefix `f827028596dabd7b`) §8 F-1. IVV Changes may sit near the 1,400-pairs cap. This is a local-calibration estimate and would be refused safely, but it would block **IVV Changes**, which the 700 limit was chosen to include (DML-1218-3/-7). The review's local slope suggests a cap of 2,800 costs ≈ 41k per call. That is unmeasured.
  - **Exposure ladder rules:** `MA-DEC-DIFF.BUILD.REVIEW_Report.md` (sha prefix `0e5764ee8144238b`) §6. Start with E0 (index-seek sizing), then E1′ (one series). E1 (full) only if E1′'s projection fits; stop if rows_read ÷ |tc| grows.
  - **Exposure aliases:** FIX.REVIEW D-7 (aliased holdings scans, done).
  - **Draft plan:** `tools/d1-measure/plans/exposure.json` at `f8471a7`. It is not runnable; its inputs are unset, and E1's budget is 750,000.
  - **Base:** `f8471a7` (HEAD = origin).
- **C-2:** `App/ETF Refresh/src/` and `App/ma-etf.js` stay **byte-identical to `f8471a7`**. `exposure.json` stays as the draft record.
- **C-4 / C-17:** no D1, no wrangler (except a local `--version`), no HTTP.
- **C-5:**
  - **Day cap:** today's tool total is **206,333** (MEASURE v8 report §2). Every step in `expo.json` must fit `spent + budget ≤ 1,000,000` if it runs today.
  - **If E1 does not fit today,** it is **left out of this plan** (Mon 21 gets its own plan). Say which choice was made.
  - **Outcomes:** the pairs counts decide whether `DIFF_MAX_PAIRS` stays at 1,400. Exposure decides on/off for 31 Dec (cut-off Mon 28).

## What (one commit on `f8471a7`)
1. **`plans/expo.json`,** runnable, using the shared ledger and new ids `E-`.
   - **a. Pairs counts:** one new read-only statement that counts the **exact `pairs` set the shipped Changes statement builds**, using the same join semantics, including `''` CUSIP and zero-weight rows. Return the count, not the rows, for these fund-month pairs:
     - **IVV** `S000004310` 2026-03/2025-12;
     - **VOO** `S000002839` 2026-03/2025-12;
     - **SPY** `C0000884394` (resolve its two newest served months with an R step).

     Do the same for the shipped Overlap and Compare-pair `pairs` on **IVV vs VOO** (2026-03). Use a cheap `max_ratio_rise` where needed. Budgets with margin come from the measured cost per row (≈ 2 reads per row plus pairs).
   - **b. Exposure, smallest first, using the shipped `EXPOSURE_STOCK_SQL` as committed:**
     - M0 `EXPLAIN` of E1′ and E1, with the alias-aware M-S1 check;
     - E0 index-seek sizing for ticker `NVDA` and name `APPLE INC`;
     - E1′ the full exposure statement limited to **one** series (IVV), term `NVDA`;
     - E1 the full exposure call for `NVDA`, **only** if it fits the day cap (see C-5) and its projection from E1′ ≤ its budget.

     Set every budget from evidence, with margin. **No E2/E3.**
2. **No code change** unless a statement cannot be expressed without one. In that case, **stop**.
3. **Tests:**
   - full suites;
   - a `dry-run` of `expo.json` against a fixture copy of the real ledger, as of `f94a21fb…` (39 lines). It must show no id collision, every projection ≤ budget, and today's worst case ≤ 1,000,000 computed with 206,333 already spent.

## Rules
- One commit on `f8471a7`, then push.
- Allowed paths: `tools/d1-measure/`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, this Control, Task and report, the pinned records.
- **No D1, wrangler (except `--version`), HTTP or deploy.** No `src/` or `ma-etf.js` change: `git diff f8471a7 -- "App/ETF Refresh/src" App/ma-etf.js` must be empty.
- No `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log. Stage files by name. No amend, reset, rebase, pull, force, delete or subagents.
- **No in-session deviations.**
- Report: `claude/packets/MA-DEC-D1TOOL.EXPO_Report.md`, with the commit sha, the new statements' text, `expo.json` sha256, the dry-run and the projection table, and whether E1 is in or out.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
