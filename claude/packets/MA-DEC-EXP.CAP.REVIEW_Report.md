# MA-DEC-EXP.CAP.REVIEW — independent light review of 35bd82d (plain reason for over-cap funds) — Report

```text
PACKET:   MA-DEC-EXP.CAP.REVIEW · Control v1 58cec26b…25de ✓ · Task v1 8af539a1…89df ✓ · LANE_OPENER_v4 fc17f98b…b707 ✓
RUN:      r-20261210T064112Z-f4d4 · interactive · Thu 2026-12-10 06:41Z · branch December-2026 · no .git lock
          HEAD 35bd82d = origin/December-2026 · MA-DEC-EXP.CAP_Report.md sha 91ae439d2140720d… ✓ (matches Control)
ROLE:     Independent reviewer, ETF PL + Entities PL view (did not build EXP.CAP)
VERDICT:  PASS_WITH_NOTES
D1: 0 · Cloudflare: 0 · deploys: 0 · subagents: 0 · edits: this report only
```

## Q1 — every too_large reason uses the helper; wording; no date; _esc — PASS

- `grep "too large|too_large"` over `App/*.js` and `App/index.html`: only `ma-entities.js` matches. Inside it, the only remaining old-style text is `_expOutcome`'s data-layer `message` ("not supported: too large for live look-through", `:2929`). It is never shown for a too_large outcome, because `_expMsgUI` (`:3243`) returns the helper first. That matches the Control, which says to keep the data-layer value.
- **Callers (all 5):**
  - Row badge: `exp_rowStatus` `:3266` → `_expMsgUI(oc, _expSymbol(inp))`. The old " (N holdings)" suffix in `_expRenderRows` is gone.
  - Header chip: `:3737`.
  - Portfolio line: `exp_unsupportedSentence` `:3780` → `sentence` `:3795` → rendered at `:3819`.
  - "What we couldn't analyse": `:3921`. The `why()` regex is gone.
  - Compare line: `:3941`, with `_expDelta` `:3148` copying `limit`, `holdings_count` and `max_holdings`.
- **Wording** (`exp_tooLargeSentence` `:3250`) follows the Control word for word. The row-cap sentence names both numbers only when `limit === 'rows'` and both numbers are finite and > 0. Every other case gets the sentence without numbers. Neither sentence names a date.
- **`_esc`:** every render point wraps the helper's text in `_esc`: `:3519` badge, `:3737`, `:3819`, `:3921`, `:3941`. The exp-cap test checks a `<B>&X` ticker at all 5.

## Q2 — _expOutcome, unsupported state, fields, Worker, route, requests unchanged — PASS

- The diff `db868c7..35bd82d` in `ma-entities.js` does not touch `_expOutcome` (`:2914–2935`, unchanged) or exp_compute's row copy (`:3014`).
- `_expDelta` only adds three fields to a too_large entry; it removes none.
- `git diff --stat` over `App/Corporate Atlas/src`, `wrangler*` and `docs/` is empty.
- No new fetch appears. The exp-cap "no new request" check passes.

## Q3 — exp-ui.test.mjs edits only replace old wording — PASS

- The diff is 6 lines removed and 8 added (2 of the added lines are comments). Each removed line pinned old wording, and each one is replaced by a check on the new sentence at the same site: row 422, UI label list, W3R3 422 rows, W3R3 422 size, POLISH gaps panel, and POLISH header chip. All other assertions on those lines are kept unchanged, for example `.reason === 'too_large'` and the month-not-stored/invalid sentences.
- In the label list, one old string is replaced by two new ones.
- One behaviour moves with the wording. The POLISH gaps check used to require "(8,512 holdings)". The new code shows no count when `max_holdings` is missing, which is what the Control asks for. This is not a weakening outside the Control (see Q5).

## Q4 — tests real; suites green — PASS

| Check | Result |
|---|---|
| exp-cap | 37/37 |
| exp-ui | 272/272 |
| exp-compute | 160/160 |
| exp-route | 36/36 |
| exp-backfill | 21/21 |
| exp-backfill-wiring | 9/9 |
| All other `App/Corporate Atlas/tests/*` and `App/Ops/tests/*` | pass, except `ops-a` |
| bonds | 149/149 |
| `ops-a` | 40/41. The only failure is `[REL.GO M-2] docs/ mirror → ["ma-entities.js"]`, the known item that the release's `generate-docs.mjs` clears |

**Mutation:** `EXP_SRC=<db868c7 ma-entities.js> node exp-cap.test.mjs` → 4 passed, 33 failed, exit 1. This reproduces the build report. The 4 checks that still pass are the negative checks and the checks that nothing else changed.

## Q5 — VXUS: should the size-cap body carry numbers? — NOTE

- The route's size-cap body (`entities-api.js:1175`) carries `holdings_count`, `body_bytes` and `max_body_bytes`, but no `max_holdings`. The size cap is measured in bytes, so a "covers funds of up to N holdings" sentence would be wrong for VXUS (8,878 holdings, under the 10,000 row cap).
- A Worker change is not needed to show a number. The front end already has `holdings_count` for VXUS. A later front-end tweak could say "VXUS holds 8,878 securities; its holdings list is too large to look through live…". Before this packet, the gaps panel did show the count ("(8,512 holdings)" in the fixture), so the count is a small loss of detail compared with what was shown before.
- Recommendation: January backlog, front end only, optional. It is not a December blocker, and bytes should not be shown to users.

## Notes (non-blocking)

- **N1:** The header chip and gaps line now repeat the ticker, for example "VXUS · VXUS's holdings list is too large…". The sentences are still plain and correct, so this is cosmetic. One option is to drop the leading ticker in the chip, but that is out of scope here.
- **N2:** The Q5 note: show `holdings_count` in the size-cap sentence (January, front end only).

## Verdict

**PASS_WITH_NOTES.** 35bd82d does what the Control asks, is front end only, has real tests, and keeps every suite green apart from the expected docs-mirror item. It is ready for the release packet: `?v=` bump → `generate-docs.mjs` → commit `docs/` → push.
