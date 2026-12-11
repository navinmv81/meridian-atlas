# MA-DEC-EXP.CAP — one plain reason for funds over the look-through caps (EXP-D2) — front end only — Report

```text
PACKET:   MA-DEC-EXP.CAP · Control v1 bdafc2fa…dff6 ✓ · Task v1 b1465d1b…df23 ✓ · LANE_OPENER_v4 fc17f98b…b707 ✓
RUN:      r-20261209T201239Z-aaac · interactive · Wed 2026-12-09 20:12Z · branch December-2026 · no .git lock
          start HEAD db868c786969… = origin · all 3 pins matched (re-checked before commit)
ROLE:     Engineering Lead, Entities PL domain rules
OUTCOME:  DONE — front end only. Commit 35bd82d pushed (origin/December-2026 = 35bd82d32e94…).
D1:       0 calls. Cloudflare: 0 calls. Workers/routes: unchanged. Deploys: 0. Subagents: 0. docs/ and ?v= stamps unchanged.
```

## 1 What was built

1. **One helper, `exp_tooLargeSentence(o, ticker)`**, in `App/ma-entities.js` (EXP UI block, next to `_expMsgUI`). It returns plain text, and every caller passes it through `_esc`.
   - **Row cap** (`limit: 'rows'`, with `holdings_count` and `max_holdings` both finite and > 0): "BND holds 17,368 securities. Live look-through covers funds of up to 10,000 holdings, so this fund is not included here yet."
   - **Size cap, or any number missing:** "VXUS's holdings list is too large to look through live, so this fund is not included here yet."
   - **No ticker:** "This fund …" / "This fund's …". The sentence names no date.
2. **Every place that showed the reason now uses the helper:**
   - **Row badge:** `exp_rowStatus` → `_expMsgUI(oc, ticker)`. The separate " (N holdings)" suffix in `_expRenderRows` is removed, because the number is now inside the sentence.
   - **Header chip:** `_expHeaderHtml` → `_expMsgUI(r, r.symbol)`.
   - **"What your portfolio is made of":** `exp_unsupportedSentence` (too-large branch).
   - **"What we couldn't analyse":** `_expGapsHtml`. The `why()` regex suffix is removed; the panel calls `exp_unsupportedSentence` directly.
   - **Compare line:** `_expCompareHtml` → `_expMsgUI(e, e.symbol)`. `_expDelta` now copies `limit`, `holdings_count` and `max_holdings` onto a too-large previous-month entry. This is additive; no field is removed.
3. **Unchanged:** `_expOutcome` (the `unsupported` state, every field, and the data-layer `message`), the Worker, the route, and the requests.

**Note on today's data:** the route's size-cap body (VXUS) carries `holdings_count` but no `max_holdings`, so it gets the sentence without numbers, as the Control requires. Only row-cap bodies (BND, AGG, MBB) carry both numbers.

## 2 Tests

- **New: `App/Corporate Atlas/tests/exp-cap.test.mjs`, 37/37 pass.** It loads the real `ma-entities.js` in a vm.
  - The helper on its own: row cap, size cap, no numbers, rows with one number missing, non-numeric or zero numbers, no ticker, no date, no banned words.
  - Each of the 5 call sites × 3 bodies: BND-like row cap (17,368 / 10,000), VXUS-like size cap (369,480 B / 131,072 B) and a bare `{error:'too_large'}`. The row badge is checked through `_expRenderRows`, and the check also confirms the old count suffix is gone.
  - `_esc` on a `<B>&X` ticker at all 5 call sites.
  - Outcome fields unchanged, no new request, old wording gone from the source.
- **`exp-ui.test.mjs`: 6 checks updated.** Each one pinned the old wording ("not supported: too large to look through here" / "This fund is too large to look through here."). They now pin the new sentences. Those fixtures send no `max_holdings`, so they expect the no-numbers sentence. Result: 272/272.

## 3 Suites

| Check | Result |
|---|---|
| exp-cap · exp-ui · exp-compute · exp-route · exp-backfill · exp-backfill-wiring | 37/37 · 272/272 · 160/160 · 36/36 · 21/21 · 9/9 |
| Every other `App/Corporate Atlas/tests/*.test.mjs` and `App/Ops/tests/*.test.mjs` | pass |
| bonds `node --test tests/*.test.mjs` | 149/149 |
| `ops-a` | 40/41: only `[REL.GO M-2] docs/ mirror … → ["ma-entities.js"]` (expected; the release's `generate-docs.mjs` clears it) |

## 4 Mutation check

I ran `exp-cap.test.mjs` with `EXP_SRC` set to `git show db868c7:App/ma-entities.js`. Result: **4 passed, 33 failed, exit 1**. The 4 checks that still pass do not depend on the change:
- the data-layer outcome is unchanged;
- no new request is made;
- "no date promised" and "no banned words" are negative checks, so they hold on any text.

All 5 call sites × 3 bodies, every `_esc` check and every helper-value check fail on the old file.

## 5 Release steps (for the release packet)

1. **Front end only:** bump `?v=` → `node generate-docs.mjs` → commit `docs/` → push. No Worker deploy, no SQL.
2. **Rollback:** revert 35bd82d's `App/ma-entities.js` change, or roll Pages back as usual.
