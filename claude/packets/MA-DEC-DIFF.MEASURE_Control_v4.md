# MA-DEC-DIFF.MEASURE — day 1 through tools/d1-measure (plans/day1.json), read-only D1 — Thu 17 Dec — Control v4

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-17 06:55Z (supersedes v3, DML-1217-2)
EXECUTED BY:  Independent Ops/Tech-Ops measurer (did not build the tool or the shipped SQL) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.MEASURE_Status.json
PACKET:       MA-DEC-DIFF.MEASURE · Control v4 · usage class heavy · write owner measurer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **Tool and plan:** HEAD = origin = **`1f5e518`**. Plan: `tools/d1-measure/plans/day1.json`, sha256 **`e210d82f5c16974bf23f7dbc68ae655bdb1efcceddf8784d868eff2811037c56`**.
  - **Review:** `claude/packets/MA-DEC-D1TOOL.FIX.REVIEW_Report.md` (sha prefix `b418e97845b52078`) §5, PASS WITH CONDITIONS. Its conditions C-1…C-3 are carried below as MV-1…MV-3.
  - **Procedure:** the plan encodes HARDEN.REVIEW §6 + MEASURE v3 amendments 1–4, which the review confirmed in §4. **The tool enforces every gate and stop. This Control adds none in prose.**
- **C-2:** none (no commit).
- **C-4 / C-17:** read-only D1 **only through the tool.** The tool enforces:
  - day cap 1,000,000;
  - `d1-today` threshold 2.5M;
  - a projection before each step;
  - smallest first, steps ≤ 10×;
  - a stop on the first surprise.

  Planned maximum 739,750; expected ≈ 10k (local, unmeasured). No C4, C5 or Exposure step today.
- **C-5:** the results set the day-2 inputs (Mon 21), the Exposure-day inputs and the placeholder proposals. Live crons today are only entities-enrich at 06:00 and 06:50 (`wrangler-entities-enrich.toml:36` at `7cdb345`: `crons = ["0 6 * * *", "50 6 * * *"]`). The holdings cron is `0 4 * * sun` (`wrangler-holdings.toml:49` at `7cdb345`).

## Run facts (MV-1…MV-3, from the review; none needs code)
- **MV-1:** in the session, `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b` (the account ID, not a secret). **Do not set `NODE_ENV` or any `D1M_TEST_*`.** The run line must not print `TEST HOOKS`, and the summary must show `"test_hooks": []` and `"node_env": null`. If not, every reading from the run is void: stop and report.
- **MV-2:** the ledger's `wrangler_version` field shows npm's version. Record wrangler's version in the report from `npm_config_offline=true npx --no -- wrangler --version`, run in `App/ETF Refresh`. Do not cite the ledger field as wrangler's version.
- **MV-3:** `--ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`, exactly the plan's string: no alias, no `/System/Volumes/Data` form, no symlink. Do not pre-create it inside the repo.

## What
1. Preconditions: no lock; branch `December-2026`; HEAD = origin = `1f5e518`; plan sha256 as above; `npx wrangler whoami` (no D1). If wrangler is logged out, stop and report; the Founder runs `npx wrangler login`.
2. Run `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/day1.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger` from the repo root, **once**. Whatever the exit code, do not re-run.
3. Write `claude/packets/MA-DEC-DIFF.MEASURE_Report.md`, starting with `STOPPED AT GATE: <tool's stop reason>` if the tool stopped. It holds:
   - the tool's summary JSON and the ledger lines (copied);
   - the R0 pick;
   - the ratio per statement per rung;
   - a verdict per statement: linear / super-linear / stopped;
   - the day-2 and Exposure inputs, plus **proposed** placeholder values (MC-4), labelled *proposal*;
   - the MV-1 and MV-2 facts.

## Rules
- Writes only the report in the repo. **No commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes.** No HTTP to D1-backed routes; the tool's `d1-today` read is allowed.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **No in-session deviations:** anything undecided → stop at once. Never wait on a question while holding the lease.
- Window: Thu 17 Dec, 07:10–11:30Z, 12:10–17:30Z or 18:10–23:30Z. The tool also enforces its own window check.
