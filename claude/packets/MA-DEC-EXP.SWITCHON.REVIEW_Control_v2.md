# MA-DEC-EXP.SWITCHON.REVIEW — independent review of b6bec0a (Exposure stock on, country switch off, pairs 2,000) — desk only, no D1 — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19 10:45Z (v2: only change — network rule made exact, DML-1219-9)
EXECUTED BY:  Independent reviewer (did not build b6bec0a, f8471a7 or earlier proxy commits) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-EXP.SWITCHON.REVIEW_Status.json
PACKET:       MA-DEC-EXP.SWITCHON.REVIEW · Control v2 · usage class heavy · write owner reviewer (one report)
```

## Goal
Decide whether `b6bec0a` is safe as release code. To pass, all of these must hold:
- the measured stock search is on, with reserve 780,000;
- **no request can reach the unmeasured country query** while `EXPOSURE_COUNTRY_ENABLED` is false, by any combination of parameters;
- the pairs guard is 2,000;
- nothing else changed.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Build report:** `claude/packets/MA-DEC-EXP.SWITCHON_Report.md` (sha prefix `2ec77c273e953019`). Commit `b6bec0a` on `2776da8`, with HEAD = origin.
  - **Request:** `MA-DEC-EXP.SWITCHON_Control_v2.md`.
- **Main Lane spot checks** (`App/ETF Refresh/src/index.js` at `b6bec0a`):
  - `:34` `EXPOSURE_ENABLED = true`; `:35` `EXPOSURE_COUNTRY_ENABLED = false`;
  - `:94` `DIFF_MAX_PAIRS = 2000`; `:464` `EXPOSURE_CLAIM_RESERVE = 780000`;
  - cache generations unchanged: `d3` (`:269`), `x4` (`:455`);
  - `:31–33` the three diff switches are still on;
  - the country gate at `:1428` refuses when there is **no** `stock` parameter **and** a `country` parameter;
  - `App/ma-etf.js` and `tools/` are unchanged; files are confined to `src/index.js`, tests and packet records.

  **Re-check these; don't rely on them.**
- **C-4 / C-17:** **no D1, no wrangler, no deploy, and no HTTP to Cloudflare or any D1-backed route.** The only network call allowed is `git ls-remote origin refs/heads/December-2026`, which reads GitHub for the base check.

## What — verify with quoted lines; try to break it
1. **Country gate.** Try every parameter combination:
   - `stock` + `country`;
   - empty or blank `stock` + `country`;
   - repeated parameters;
   - case variants;
   - `meta=fc`;
   - anything the request parser `exposureParams` (`:574` ff.) accepts.

   Show that **no path reaches `EXPOSURE_COUNTRY_SQL`** and that the refusal makes zero DB, cache or meter touches.
2. **Stock path:**
   - the golden set is byte-identical;
   - reserve admission is correct at the Sun / Mon–Sat boundaries, recomputed with a command;
   - the no-meta fallback charges 780,000;
   - the module-load assertions still hold.
3. **Pairs 2,000:**
   - boundaries for Changes, Overlap and Compare-pair;
   - the worst call stays inside the 165,000 diff reserve, from measured figures;
   - the cache key changes with the cap.
4. **Full suites,** the mutation check against `2776da8`, and the D1-limits harness.
5. **Verdict:** PASS / PASS WITH CONDITIONS / FAIL. A condition that needs code means FAIL. Other conditions become release facts for runbook v5.

## Rules
- Writes only `claude/packets/MA-DEC-EXP.SWITCHON.REVIEW_Report.md`. **No commit**; no repo code edit (temporary copies outside the repo only).
- No D1, no HTTP to Cloudflare or D1-backed routes (`git ls-remote` to GitHub is allowed), no deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
