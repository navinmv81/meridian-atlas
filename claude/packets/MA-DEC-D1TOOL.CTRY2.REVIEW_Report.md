# MA-DEC-D1TOOL.CTRY2.REVIEW — Report (Control v1)

```text
PACKET:     MA-DEC-D1TOOL.CTRY2.REVIEW · Control v1 (sha256 1cfd647b…6d54) · Task v1 (sha256 6978d614…50c2) — both verified
RUN:        dispatcher r-20261219T135653Z-5521 (interactive)
ROLE:       Independent reviewer (did not build 02ab548 or any earlier tool commit) — LANE_OPENER_v4.md (sha256 fc17f98b…b707, verified)
BASE:       02ab5488400a09262023aa69a96957682726e68c = ls-remote origin refs/heads/December-2026
VERDICT:    PASS WITH CONDITIONS — every condition is a run fact (§6); none needs a code or plan edit
```

## 1. Preconditions (Task step 1): all passed

| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| HEAD = origin | both `02ab5488400a09262023aa69a96957682726e68c` |
| Build report `MA-DEC-D1TOOL.CTRY2_Report.md` | sha256 `65cd233ac2561c1d…` = Control |
| `tools/d1-measure/plans/ctry2.json` | sha256 `94c36c8718c0b37cd027b765ade054f3e43ce51acaba6bcaa609d41ad181edaa` = Control |
| `MA-DEC-D1TOOL.CTRY_Report.md` | sha256 `6de62b498bad5e79…` = Control |
| `dispatch.mjs check` | eligible = `[MA-DEC-D1TOOL.CTRY2.REVIEW]`, running = `[]` |

**Main Lane spot checks, re-done:**
- `02ab548` sits on `b6bec0a`. Its 15 files are all inside CTRY2 Control's allowed paths. The six pinned EXP.SWITCHON(.REVIEW) records in it match the CTRY2 Task's pin table (all six sha256 re-computed from the commit).
- `git diff b6bec0a 02ab548 -- "App/ETF Refresh/src" App/ma-etf.js` is empty.
- **Note on the pathspec.** As written, `tools/d1-measure/*.mjs` is **not** empty. Git's `*` matches across `/`, so it also matches `test/d1m.test.mjs`, which changed (+152 lines, an allowed path). The intended check is `':(glob)tools/d1-measure/*.mjs'`: `d1m.mjs`, `render.mjs` and `tree.mjs`. That check **is empty**. The C-2 condition holds; only the command's wording is loose.
- `docs/` and `App/ma-etf.js` are unchanged by `02ab548`. The working tree has no changes under `tools/`, `App/ETF Refresh/`, `App/ma-etf.js` or `docs/`.

## 2. Item 1 — the served-set threshold

**Headers only, read-only: yes.**
- **My own local EXPLAIN** (node:sqlite, `migrations/ma-dec-hld-cost-0-live-schema.sql`) of the rendered statement shows:
  - `SCAN s USING INDEX idx_snapshot_series`;
  - `SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month (snapshot_status=? AND series_id=? AND report_month=?)`;
  - `MATERIALIZE nh`, `SCAN nh`, `SCAN fund_snapshot_monthly`, `MATERIALIZE u`, `SCAN u`, `MATERIALIZE z`, `SCAN z` ×2.
- No holdings row is read (covering index only) and no etf_master row is read. M-S1 passes: no `SCAN fund_holdings_monthly`, and no CORRELATED subquery outside the allowed index.
- The dry-run marks it "read-only, one statement".
- **`nh` matches the shipped `lm`.** The kit's `nh` is byte-identical to size-distribution's `nh`, apart from `MATERIALIZED`. Its `FROM`, `EXISTS` and `GROUP BY` equal the shipped `EXPOSURE_LM_CTE` (`src/index.js:494–500`), so it serves the same set. The header PK is `(series_id, report_month)`, so there are no duplicate headers.
- **Rendering.** The rendered SQL inlines `231771`, `744`, `1.0513` and `8968` as literals, with no placeholder left.

**Fail-closed probes (local, live schema):**

| State | Result |
|---|---|
| empty tables | `z` only (delta NULL) → no `ok` → stop |
| a served header with NULL `holdings_count` | `z` only → stop |
| S = 231,771 + 8,530 | delta 8,967.589 → `ok` |
| S = 231,771 + 8,531 | delta 8,968.640 → no `ok` → stop |

**The arithmetic (computed):**

| Quantity | Value |
|---|---|
| X allowed by 3.0099·X + 5·1,000 ≤ 780,000 | 257,483.6 → slack over 248,515 = **8,968.6** (8,968 used, rounds down) |
| Bound at delta = 8,968 | **779,998.08 ≤ 780,000** |
| Grid over every passing (S growth 0…9,000 step 1, header growth 0…4,500 step 50) | worst bound **779,998.06 ≤ 780,000** |
| Unchanged set, worst S_19 | delta ≤ 1.0513 × (239,541 − 231,771) = **8,168.6 ≤ 8,968** → always passes |
| Room for real change if S_19 = 239,541 | 799.4 (≈ 760 holdings rows) |
| Most S growth / header growth alone | 8,530 rows / 4,484 headers |

**Why a passing value carries the bound.** delta ≥ X_now − X_19 needs two things:
- **S_19 ≥ 231,771 and H_19 ≥ 744.** Both hold if the 19 Dec header table is R0's (17 Dec 07:17Z).
- **Nothing wrote headers between 17 and 19 Dec.** I checked the one scheduled writer, because the working-tree `wrangler-holdings.toml` reads `0 4 * * sun,wed,fri`:
  - That schedule is **release code, not deployed**. The live config at `7cdb345` reads `crons = ["0 4 * * sun"]` (DML-1216-1).
  - So Wed 16 and Fri 18 Dec had no holdings run, and the plan's statement holds.
  - The writer contract (`holdings-pipeline.js` ~906–916) writes the header **last**, with `holdings_count = holdings.length`, so a month is served only when its rows are in.

**Attack: a served-set change that passes the check but breaks the bound.** Within the plan's model, **none**: the bound is linear in delta, and the grid confirms it. Outside the model, only these can break it:
1. **`holdings_count` below the month's real rows** (assumption ii). The writer's own resume check is `storedCount >= expectedCount` (`holdings-pipeline.js:527`), so a legacy month can hold more rows than its count. A series whose newest header is deleted for a re-fetch and falls back to such a legacy month would be under-counted. This is small, and a header-only check cannot see it (Control 1a asks for headers only).
2. **|g| > 1,000** (assumption i). |g| ≤ min(etf_master rows, distinct fund tickers in the served months). The check's `c1` (served series) is a proxy: about 245 on 19 Dec. Breaking the bound needs ≈ 4 tickers per served series.
3. **A write between `CT2-served` and `CT2-full-US`.** They are minutes apart. No cron runs then (see §4), so only a manual `/run` could do it (run fact R-3).

## 3. Item 2 — the one-series and full steps

| Check | Result |
|---|---|
| `exposure-country.sql` = shipped `EXPOSURE_COUNTRY_SQL` | **byte-identical** (rebuilt from `src/index.js:550` + `EXPOSURE_LM_CTE`; 1,237 = 1,237 bytes) |
| `exposure-country-one-series.sql` | the same text plus exactly one line, `      AND s.series_id = ?3`, inside `lm` |
| Route default `topN` | 50 (`src/index.js:577`) = plan param |
| Projection basis stated | yes: `CT2-served` budget 5,000 (estimate ≈ 3,500); `CT2-p-US-IVV` budget 2,000 ≥ 1,541; `CT2-full-US` budget 780,000 ≥ ≤ 779,998 |
| Full step `d1_today_max_rows_read` | 2,000,000 ✓ (≤ the plan's 2,500,000) |
| Full step `require_rows` | r ≥ 1 ✓ |
| A failed check stops the run before (b) and (c) | yes: `stop()` throws out of the step loop (`d1m.mjs` ~664, 685); canned test passes |

**F-1 — the 1,600 stop is looser than the per-matched-row cost the bound assumes (non-blocking).**
- **The gap.**
  - The plan's bound X·(1 + k) + 5·|g|, at X = 257,483, holds only for **k ≤ 2.0099**: one etf_master seek plus 1.0099 group-by per matched row.
  - On IVV that means rows_read ≤ 517 + 2.0099 × 507 + 5 = **1,541**.
  - `stop_at_rows_read` is **1,600**, and the tool runs (b) → (c) with no pause. So a reading of 1,542–1,599 lets (c) run although k > 2.0099 was not ruled out.
- **Tighter, equally valid bound.** M (US-matched rows) ≤ S (served rows), not just ≤ X. With S ≤ 231,771 + 8,530, the bound holds for **k ≤ 2.1536**. The 1,600 stop guarantees that whenever IVV's `r`-row `c7` (M_IVV) is **≥ 502**:

| M_IVV (c7) | k max that passes the 1,600 stop | full-step bound |
|---|---|---|
| 507 | 2.128 | 773,894 |
| 502 | 2.149 | 778,987 |
| 490 | 2.202 | 791,636 |
| 480 | 2.248 | 802,661 |

- **When it could matter.** An over-budget full read needs all three at once: M_IVV < 502, real k > 2.15, and nearly every served row matching `US` at the threshold edge. The last of these is far from the live data, because international and other funds are in the served set.
- **Limits that still hold:**
  - **Tool day cap.** It is breached only if k ≥ 3.0, which the 1,600 stop catches unless M_IVV < 360.
  - **Account limit.** d1-today < 2,000,000 plus the 2 × budget backstop (1,560,000) = 3,560,000 < 5,000,000.
- **So it does not need a plan edit for safety; it is a run fact (R-2).** If the Main Lane wants the 780,000 figure strictly guaranteed, it would need `stop_at_rows_read` 1,542, which is a plan edit and so FAIL-for-Monday by the Control's rule. I don't recommend that: the residual case is not plausible, and the caps hold either way.

## 4. Item 3 — the whole plan

- **Id collisions.** `dry-run --ledger` against the **real** ledger (`…/d1-measure/ledger`, 60 + 60 lines, sha256 `020bf443…` / `5e0d17e7…`, identical to the fixture) → exit 0: "step-id collisions: none; after_stop: ok". No `CT…` id is in the ledger or the attempts file, so ctry.json has not run either.
- **Worst case on a fresh day (computed).** 0 + 5,000 + 2,000 + 780,000 = **787,000 ≤ 1,000,000**. If ctry.json's `CT-p-US-IVV` runs first the same day, it is 789,000.
  - Sunday 20 Dec is blocked by the tool (`blockedWindow`), so Mon 21 starts at 0.
  - The day-cap gate (spent + budget ≤ cap) runs before every call.
- **Monday's 04:00Z entities-seed is accounted for.** The live config at `7cdb345` is `0 4 * * mon`, with `main = src/entities-seed.js`.
  - It **only reads** `etf_master` and `fund_holdings_monthly`.
  - It writes `entity_*`, `fund_entity_link` and `holdings_pipeline_state`, never `fund_snapshot_monthly` or holdings rows. So it cannot change the served set.
  - Its reads count in d1-today, which is gated at < 2,000,000 for the full step.
- **Enrich (06:00, 06:50).** It falls inside the tool's 05:50–07:10Z block.
- **Run timing.** Each call is checked 180 s ahead. The whole plan must start after 07:10Z and its last call before ~11:37Z (11:40Z block).

## 5. Item 4 — full suites (run in this session)

| Suite | Result |
|---|---|
| `node --test tools/d1-measure/test/*.test.mjs` | **95/95 pass** |
| `App/ETF Refresh/tests` + `uit/tests` | **274/274 pass** |
| Corporate Atlas (+ bonds) + Ops + factory | **440 tests: 413 pass, 26 skipped, 1 fail** — the known `ops-a.test.mjs` "[REL.GO M-2] docs/ mirror → ["ma-etf.js"]", not caused by `02ab548` (`docs/` and `App/ma-etf.js` unchanged by it) |

All counts equal the build report.

## 6. Item 5 — verdict: **PASS WITH CONDITIONS** (run facts, no edit)

`plans/ctry2.json` at `02ab548` is safe to run on **Mon 21 Dec from 07:10Z**:
- it confirms the served set first, from headers only, and stops before any holdings read if the change could break the bound;
- then one series;
- then the full `US` search;
- the fresh-day worst case is 787,000 ≤ 1,000,000.

**Run facts:**
- **R-1.** Run ctry2.json on its own, on Mon 21, starting after 07:10Z and well before 11:37Z. Do not run ctry.json first. If `CT-p-US-IVV` stops, the tool refuses ctry2.json (tested).
- **R-2 (F-1).** After `CT2-p-US-IVV`, record M_IVV = its `r` row's `c7` and k = (rows_read − 517 − 3) ÷ c7.
  - The full step's 780,000 figure is proven when rows_read ≤ 1,541, or when M_IVV ≥ 502.
  - Otherwise, if `CT2-full-US` reads more than 780,000, report it as a **budget overrun inside the day cap**, not a cap breach.
- **R-3.** No manual holdings or ETF-refresh `/run` (or any write to `fund_snapshot_monthly`, `fund_holdings_monthly` or `etf_master`) from Sunday's cron until the run ends.
- **R-4.** If `CT2-served` stops (no `ok`), the `z` row in `out/CT2-served.json` gives S, headers and delta for re-deriving the bound. The country switch (`src/index.js:35`) stays off.
- **R-5.** Assumption (i) |g| ≤ 1,000 and assumption (ii) `holdings_count` = rows are not measured by the plan. Read `CT2-served`'s `c1` (served series, ≈ 245 expected) as the |g| proxy.

## 7. Scope statement
- **Wrote only** `claude/packets/MA-DEC-D1TOOL.CTRY2.REVIEW_Report.md`. Scratch scripts were kept in the session scratchpad, outside the repo.
- **Not done:**
  - no commit and no code or plan edit;
  - no D1 and no wrangler call;
  - no HTTP except `git ls-remote` to GitHub;
  - no deploy, and no secrets or `.env*` read;
  - no Status, board, Tower, LANE_OPENER or Main Lane record edit;
  - no subagents, and no in-session deviations.
- Local reads of the real ledger directory (read-only) and local node:sqlite EXPLAINs on the committed schema file only.
