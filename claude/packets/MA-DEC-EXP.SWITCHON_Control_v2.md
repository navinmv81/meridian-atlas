# MA-DEC-EXP.SWITCHON — Exposure stock search on (reserve 780,000), country search on its own switch (off), DIFF_MAX_PAIRS 2,000 — build only, no D1, no deploy — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19 10:00Z (supersedes v1, withdrawn before any run — DML-1219-6/-7)
EXECUTED BY:  Engineering Lead under ETF PL domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-EXP.SWITCHON.REVIEW (independent, desk)
APPROVED BY:  Founder — Start Approval in MA-DEC-EXP.SWITCHON_Status.json (v2; the v1 approval does not carry)
PACKET:       MA-DEC-EXP.SWITCHON · Control v2 · usage class heavy · write owner Engineering Lead
```

## Goal
In the release code:
- the **measured** Exposure stock search is on, with a reserve that covers its computed worst case;
- the **unmeasured** country search stays off **on its own switch**, refusing before any D1 call, so it can be turned on later by changing one constant;
- the Changes/Overlap/Compare match guard leaves IVV room to grow.

Nothing else changes.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1 (source at `2776da8`, `App/ETF Refresh/src/index.js`):**
  - `:29` `EXPOSURE_ENABLED = false`. It gates the whole route at `:1410`, before `handleEtfExposure`.
  - The request kind is parsed as `stock` (`:570`) or `country` (`:575`), and `:610` branches on `q.kind`.
  - `:85` `DIFF_MAX_PAIRS = 1400`.
  - `:451` `EXPOSURE_CLAIM_RESERVE = 750000`.
  - `:449–450` budgets 2,500,000 (Mon–Sat) and 1,000,000 (Sun).
  - The diff cache key already carries the caps (`:288`, `r${DIFF_MAX_ROWS}p${DIFF_MAX_PAIRS}`), so **no cache-generation bump is needed for the pairs change.**
- **Evidence:**
  - `MA-DEC-DIFF.MEASURE.E1D_Report.md` (`69ede8a4d87e90e8`) §4: a full stock search read 248,515 rows; the computed bound is 771,186.
  - `MA-DEC-DIFF.MEASURE.EXPO_Report.md` (`a387755221209033`) §3: IVV pairs 1,260 against the 1,400 cap.
  - `MA-DEC-DIFF.SWITCHON.REVIEW_Report.md` (`f827028596dabd7b`) F-1: a cap of 2,800 costs about 41k per call.
  - `MA-DEC-D1TOOL.CTRY_Report.md` (`6de62b498bad5e79`) §2 and §4: the full country search **was not measurable today** under the day cap. Its plan is moved to Mon 21.
- **Founder decisions:** DML-1219-5 (stock search on, reserve 780,000, pairs 2,000). DML-1219-7: the country search stays off until it is measured.
- **C-2:** the suites that pin these constants or the switch are updated **only to the new values and the new switch**, with the reason given in each test.
- **C-4 / C-17:** no D1, no wrangler, no HTTP, no deploy. Admission arithmetic, computed: 780,000 ≤ 1,000,000 on Sun and ≤ 2,500,000 on Mon–Sat. At the measured 248,515 per search, that is 7 uncached searches Mon–Sat and 1 on Sun. **Do not** add a "reserve ≤ budget ÷ 2" rule to Exposure. State how the exposure admission rule handles this.
- **C-5:** this is release code. SWITCHON.REVIEW R-5 applies (switch on at a day boundary, or clear that day's `exposure_meter_` key); runbook v5 carries it. The country switch is flipped only by a later reviewed build, after measurement.

## What (one commit on `2776da8`)
1. **Switches:**
   - `EXPOSURE_ENABLED = true`;
   - a **new** constant `EXPOSURE_COUNTRY_ENABLED = false`. When it is false, a `?country=` request returns the same 503 "temporarily unavailable" JSON as the other switches, **before any D1 call, cache read or meter touch**. A `?stock=` request is unaffected.

   The front end already shows the "unavailable" sentence for Exposure. **State whether `ma-etf.js` needs any change.** If it does, stop.
2. **Constants:**
   - `EXPOSURE_CLAIM_RESERVE = 780000`, with a comment citing the measured 248,515 and the 771,186 bound;
   - `DIFF_MAX_PAIRS = 2000`.

   No cache-generation change.
3. **Tests:**
   - full suites;
   - the stock golden set (`daae367`) is byte-identical;
   - country with its switch off returns 503 with **zero** touches of `env.DB`, cache and meter;
   - stock with the switch on answers;
   - reserve admit/refuse at the Sunday and Mon–Sat boundaries;
   - pairs 2,000 vs 2,001 for Changes, Overlap and Compare-pair;
   - the D1-limits harness;
   - a mutation check against `2776da8`.

## Rules
- One commit on `2776da8`, then push.
- **Allowed paths:** `App/ETF Refresh/src/index.js`, `App/ETF Refresh/tests/`, this Control/Task/report, the pinned records.
- **No deploy, no `docs/`, no stamps, no D1, no wrangler.**
- **Do not change:** `App/ma-etf.js`, `tools/`, other Workers, `holdings-pipeline.js`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force, delete or subagents.
- **No in-session deviations.**
- **Report:** `claude/packets/MA-DEC-EXP.SWITCHON_Report.md`, with the commit sha, each constant and switch, the test counts and the admission arithmetic.
- **Stop reports:** first line exactly `STOPPED AT GATE: <reason>`.
