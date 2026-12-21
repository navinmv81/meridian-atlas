# MA-DEC-DIFF.MEASURE.CTRY — Exposure country search (US) through tools/d1-measure (plans/ctry2.json), read-only D1 — Mon 21 Dec — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19 14:15Z (for Mon 21)
EXECUTED BY:  Independent Ops/Tech-Ops measurer (did not build the tool or the shipped SQL) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.MEASURE.CTRY_Status.json
PACKET:       MA-DEC-DIFF.MEASURE.CTRY · Control v1 · usage class heavy · write owner measurer (one report)
```

## Goal
Run the reviewed plan **once, unchanged**. Report whether the full country search for `US` fits its 780,000 bound. That result decides whether the country switch (`App/ETF Refresh/src/index.js:35`) is turned on before release.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **HEAD and plan:** HEAD = origin = **`02ab548`**. Plan `tools/d1-measure/plans/ctry2.json`, sha256 **`94c36c8718c0b37cd027b765ade054f3e43ce51acaba6bcaa609d41ad181edaa`**: 6 steps, budgets 787,000 (computed).
  - **Review:** `claude/packets/MA-DEC-D1TOOL.CTRY2.REVIEW_Report.md` (sha prefix `47fcd3aff689c898`), PASS WITH CONDITIONS. Its run facts R-1…R-5 are carried below.
  - **This Control adds no gate in prose.**
- **C-2:** none (no commit).
- **C-4 / C-17:**
  - read-only D1, only through the tool;
  - Mon 21 is a fresh UTC day;
  - the full step has its `d1-today` gate below 2,000,000;
  - the worst read before the after-call stop is 1,560,000, so the account stays below 3,560,000, under the 5M limit (computed).
- **C-5:** live cron Mon 04:00Z is entities-seed (`wrangler-entities-seed.toml` `0 4 * * mon` at `7cdb345`), plus enrich at 06:00 and 06:50.

## Run facts (from the review; none needs code)
- **R-1:**
  - Run `ctry2.json` on its own, **Mon 21, starting after 07:10Z**. Its last call must be before ≈ 11:37Z, because the tool blocks 11:40Z and checks 180 s ahead.
  - Do **not** run `ctry.json`.
- **R-2:**
  - After `CT2-p-US-IVV`, record M_IVV (its `r` row's `c7`) and k = (rows_read − 517 − 3) ÷ c7.
  - The full step's 780,000 is proven if rows_read ≤ 1,541 or M_IVV ≥ 502.
  - If `CT2-full-US` reads more than 780,000, report a **budget overrun inside the day cap**.
- **R-3:** no manual holdings or ETF-refresh `/run`, and no write to `fund_snapshot_monthly`, `fund_holdings_monthly` or `etf_master`, from Sunday's cron until the run ends.
- **R-4:** if `CT2-served` stops, report the `z` row (S, headers, delta). The country switch stays off.
- **R-5:** record `CT2-served`'s `c1` (served series, ≈ 245 expected) as the |g| proxy.
- **Session:**
  - `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`; set no `NODE_ENV` and no `D1M_TEST_*`.
  - The summary must show `"test_hooks": []` and `"node_env": null`, or the run is void.
  - Before the run, record `ledger.jsonl`'s line count and sha256. **No `d1m run` may have happened since MEASURE.E1D (19 Dec).** If the ledger shows a later run, stop and report.

## What
1. **Preconditions:**
   - no lock;
   - branch `December-2026`;
   - HEAD = `git ls-remote origin refs/heads/December-2026` = `02ab548`;
   - plan sha256 matches;
   - ledger check;
   - `npx wrangler whoami` (no D1). If logged out, stop and report.
2. **Run once, from the repo root:** `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/ctry2.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`. Whatever the exit code, **do not re-run.**
3. **Write `claude/packets/MA-DEC-DIFF.MEASURE.CTRY_Report.md`.** If the tool stopped, the first line is `STOPPED AT GATE: <reason>`. Include:
   - the summary JSON and ledger lines;
   - the served-set result;
   - R-2 (M_IVV, k);
   - the full search's rows_read against the bound, and its hits;
   - **a recommendation, labelled *proposal*:** turn the country switch on, or keep it off, with the reason.

## Rules
- Writes only the report.
- **No commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes.**
- No HTTP to D1-backed routes. The tool's `d1-today` read and `git ls-remote` to GitHub are allowed.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations.**
- Window: Mon 21 Dec, 07:10Z – about 11:37Z.
