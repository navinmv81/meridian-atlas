# MA-DEC-DIFF.MEASURE — day 1: C-17 ladder C1→C3 for Changes / Overlap / Compare on D1 (read-only), Wed 16 or Thu 17 Dec — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-16 (v2: window Wed 16 or Thu 17 from 07:10Z; v1 superseded, DML-1216-1)
EXECUTED BY:  Independent Ops/Tech-Ops measurer (did not build d7cf151/126d9e6/b89317a) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.MEASURE_Status.json
PACKET:       MA-DEC-DIFF.MEASURE · Control v1 · usage class heavy · write owner measurer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - **The procedure is `claude/packets/MA-DEC-DIFF.HARDEN.REVIEW_Report.md` (sha prefix `594b4eeb9f4ed6ff`) §6, step for step (T0, M0 with the refined M-S1 exemption list, R0, R, R′, H, C1, C2, C3, End), and §8 conditions MC-1…MC-5.** The Control adds nothing to that procedure and removes nothing.
  - The kit is `App/ETF Refresh/tests/fixtures/measure-d1/` at `d7cf151`.
  - Measured facts so far: `MA-DEC-ROUTE.COST_Report.md` (`3c763804be065e2e`) §0, a4a9087 Changes 5,946,020 rows on EEM, and the temp B-tree billing L1/L3.
- **C-2:** none (no commit).
- **C-3:** carried from the review:
  - day cap **1,000,000** measured rows;
  - a step runs only if `spent + budget ≤ 1.0M` and `d1-today` < 2.5M;
  - never re-run a step;
  - stop on the first error.
- **C-4 / C-17:**
  - every live call is read-only `wrangler d1 execute meridian-etf --remote --json --file <rendered>`, one statement per call;
  - an estimate is written before each call (the projection from the previous rung's measured ratio), and `meta.rows_read` is recorded after it;
  - the smallest input runs first, steps are ≤ 10×, and the largest funds (C4/C5) and Exposure are **not** run today;
  - planned maximum 739,750; expected ≈ 10k (local, unmeasured).
  - **No HTTP to any D1-backed route.** `d1-today` is read via the anonymous Ops GET, which costs 0 D1.
- **C-5:**
  - today's results set the C2/C3 ratios for Mon 21 (C4/C5), the Exposure day and the placeholder values (MC-4, set in a later build);
  - **live** crons (deployed, Nov config `7cdb345`): holdings `0 4 * * sun` (Sunday only), entities-seed `0 4 * * mon`, entities-enrich `0 6 * * *` + `50 6 * * *`. The Sun/Wed/Fri holdings schedule is release code (not live until 31 Dec). So Wed 16 and Thu 17 both have only the enrich runs before 07:10Z (v1 wrongly called Wed a holdings day — DML-1216-1);
  - enrich runs at 06:00 and 06:50, so start after 07:10Z and stay outside 11:40–12:10 and 17:40–18:10;
  - the session needs `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b` (the account id, not a secret) and a logged-in wrangler (`npx wrangler whoami`; if logged out, the Founder runs `npx wrangler login`).

## What
Run HARDEN.REVIEW §6 exactly. Then write `claude/packets/MA-DEC-DIFF.MEASURE_Report.md`, which must contain:
- a ledger of every call: time, file, sha256, projection, `rows_read`, `rows_written`, `duration` and running total;
- the M0 plans, compared with the local plans;
- the R0 pick;
- the M-2 EXISTS-probe rows;
- the H1/H2 result;
- the M-3 ratio per statement per rung, with temp vs persistent at C1;
- a verdict per statement: **linear / super-linear / stopped**;
- the projection for C4 (≈ 5k pick) and C5 (BND, BND/AGG) for Mon 21;
- **proposed** values for `DIFF_MAX_ROWS`, `DIFF_MAX_PAIRS`, `DIFF_CLAIM_RESERVE`, `DIFF_MIN_CHARGE` and the call cap under MC-4, labelled *proposal, set by a later build*.

## Rules
- Writes only the report in the repo. Re-rendered rungs and the ledger go in a scratch folder **outside** the repo, recorded by sha256.
- **No commit, no code edit, no switch flip, no deploy, no `docs/`, no D1 writes.** No secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents.
- **Stop gates:**
  - lock present;
  - HEAD ≠ origin ≠ `d7cf151`;
  - kit test red;
  - any M-S1 hit;
  - any D1 error;
  - any ratio rise > 1.5×;
  - any step > 2 × budget;
  - a projection above budget;
  - the day cap would be exceeded;
  - `d1-today` ≥ 2.5M;
  - an unexpected `rows_written` > 0.
- Stop reports: the first line is exactly `STOPPED AT GATE: <reason>`, followed by the full ledger to that point.
