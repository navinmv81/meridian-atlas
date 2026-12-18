STOPPED AT GATE: code change needed (Control "What" 2) — d1m cannot project E1-full-APPLE from the one-fund steps × Σ holdings, and has no stop for "no hit rows"; e1.json not built, nothing committed

# MA-DEC-D1TOOL.E1 — Report (Control v1, Task v1)

```text
RUN:         dispatcher run r-20261218T130701Z-2edd (interactive, LANE_OPENER_v4 sha256 fc17f98b…b707 verified)
EXECUTED BY: Engineering Lead (tooling)
BASE:        December-2026 HEAD = origin = 7f649e78867dc99b1e3260084c744bea2daaee26
WRITES:      this report only. No plans/e1.json, no code or test change, no commit, no push.
             No D1, no wrangler, no HTTP. git diff 7f649e7 -- "App/ETF Refresh/src" App/ma-etf.js is empty.
```

## 1. Preconditions — all held
| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| HEAD = origin | `7f649e7…` (`git rev-parse HEAD` = `git ls-remote origin refs/heads/December-2026`) |
| Control / Task sha256 | `64184e8f…4694` / `ee0925f7…5439`: both match the Status file |
| 8 pinned records | all 8 sha256 match the Task table |
| `MA-DEC-DIFF.MEASURE_Report.md` | removed in the working tree, as the Task says |
| Real ledger | sha256 `e1fcf14c2ab171e960f687dd93e07cfeee24a85a826d301c9dae1647536f97a8`, 54 lines, as Control C-1 says |

## 2. Why this stops
The Control requires three things that `tools/d1-measure/d1m.mjs` at `7f649e7` cannot do. Control item 2 says: "No code change. If one is needed, **stop**."

**G-1: projecting E1-full-APPLE from the one-fund steps × Σ holdings (Control 1c).**
- `d1m` projects a step only from the previous rung of the *same statement*: `rows_inHistory` → `rungs(ledger, step.statement)` (`d1m.mjs:476`, `:603`).
- The one-fund steps use `exposure-one-series`. The full call uses `exposure-stock`, the shipped `EXPOSURE_STOCK_SQL`, and the Control requires that statement. So `E1-full-APPLE` has no previous rung. Its projection is its own budget, and the basis is "budget (no previous rung)", not cost per holding row × Σ holdings. No ratio check is made on it either.
- There is no field that links one statement's projection to another's. The plan schema is strict (`STEP` set, `d1m.mjs:97`), so an unknown field is refused.
- Making both rungs the same statement would not work either:
  - the Control forbids it, because the full call must be `EXPOSURE_STOCK_SQL` as committed;
  - the `rows_in ≤ 10 × previous rung` gate (`d1m.mjs:489`) stops any jump from about 519 to 362,593 (about 700×).
  - A ladder of intermediate rungs would need extra steps, and the Control says "No other step".

**G-2: "If it returns no hit rows, stop" (Control 1a).**
- `d1m` has no stop that reads result content for exposure rows. Its stops are errors, writes, over 2 × budget, ratio, `stop_at_rows_read` (a maximum, not a minimum), M-S1, baselines, picks and months (`d1m.mjs:517–565`).
- A zero-hit `E1-p-APPLE-IVV` returns one `a` row with `fund_count` 0 and about 533 reads, like the NVDA E1′ on 18 Dec. That trips nothing.
- The run would then go on to the 780,000 full call with tcn/cand/tr still unmeasured. That is the exact case Control C-4/C-17 forbids: "the full E1 call only after the one-fund step with real hits has run".

**Evidence (scratch only, outside the repo; not committed):**
- I wrote a probe plan with the three Control steps. Its ids and params match Control 1a–1c, with `rows_in` 507 / 519 / 362,593.
- I dry-ran it with `d1m.mjs dry-run --ledger <scratch copy of the real ledger, sha256 e1fcf14c…, 54 lines>`:

```text
E1-p-APPLE-IVV  [query] exposure-one-series.sql (sha256 ce99a91a03a71624…)
    projection: budget 20,000 (no previous rung in the ledger)
E1-p-APPLE-VOO  [query] exposure-one-series.sql (sha256 ce99a91a03a71624…)
    projection: ratio of E1-p-APPLE-IVV (measured earlier in this run) × rows_in — known at run time; budget 20,000
E1-full-APPLE  [query] exposure-stock.sql (sha256 2ff39c2e404ea7cf…)
    projection: budget 780,000 (no previous rung in the ledger)
planned maximum (every step at budget): 820,000 rows ≤ day cap 1,000,000
```

What can be built today without a code change:
- the day-cap fit: 820,000 ≤ 1,000,000 on a fresh day;
- the per-step gate `d1_today_max_rows_read` 2,000,000;
- the VOO ratio check against IVV.

G-1 and G-2 cannot be built.

## 3. What a follow-up packet would need (for the Main Lane; not done here)
1. **A cross-statement projection field on a step.** For example, `"project_from": { "steps": ["E1-p-APPLE-IVV", "E1-p-APPLE-VOO"], "per_row": "max", "rows_in": 362593, "plus": 46000 }`. It would:
   - compute max(rows_read ÷ rows_in) over the named steps × `rows_in` + `plus`, and refuse if that is over the budget;
   - be exempt from the 10× rows_in gate for that step only;
   - record its basis in the ledger.
2. **A result assertion.** For example, `"require_rows": { "k": "r", "min": 1 }`, to stop when the step returns no `r` (hit) rows. Optionally also require at least one `t` row, so tcn/cand/tr are known to have read something.
3. Tests for both. Then `plans/e1.json` as Control 1a–1c, with the dry-run against the 54-line ledger fixture.

Optional alternative for G-1: a fresh Σ-holdings sizing step, which Control 1c allows. It would give a better `rows_in` for item 1, but it does not remove the need for item 1.

## 4. Not done (because of the stop)
- No `tools/d1-measure/plans/e1.json`.
- No test or fixture change.
- Suites not run, because nothing changed.
- No commit and no push. The 8 pinned records and the removed `MA-DEC-DIFF.MEASURE_Report.md` stay uncommitted, as found.
