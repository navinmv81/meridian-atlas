# MA-DEC-ETF.EXPOSURE3 — reserve-before-compute exposure budget with user-facing handling (EXPOSURE2.REVIEW R1) — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Engineering Lead under ETF Product Lead domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-ETF.EXPOSURE3.REVIEW — independent Architect review with ETF PL sign-off (also closes EXPOSURE2 R1)
APPROVED BY:  Founder — DML-1204-8 (option 1 refined; 2.5M weekdays / 1.0M Sundays); Start Approval in MA-DEC-ETF.EXPOSURE3_Status.json. Deploys in the go-live
PACKET:       MA-DEC-ETF.EXPOSURE3 · Control v1 · usage class medium · write owner Engineering Lead
```

## Source
`claude/packets/MA-DEC-ETF.EXPOSURE2.REVIEW_Report.md` §1 item 3, §3 (R1, the reserve prototype `exp/reserve.mjs` description), §8 N1–N11. Branch `December-2026`, HEAD `1e966fe` = origin.

## What
1. **Server (`App/ETF Refresh/src/index.js`, exposure route only):**
   - **Reserve before compute.** Replace the read-then-check with an atomic conditional claim (one statement, single row, PK conflict) that admits the miss only if the day's committed + in-flight total stays under the day's budget; then compute; then reconcile the claim to the statement's actual `meta.rows_read` (fallback: keep the reserve). Reserve ≈ 750,000 (≥ the broad-term worst case).
   - **Budget by UTC weekday:** `EXPOSURE_DAILY_ROWS_BUDGET` = **2,500,000** Mon–Sat, **1,000,000** Sunday (named constants, comment citing DML-1204-8 and ASSESS.OPS F6).
   - **Two refusal kinds**, distinguishable by the client: `busy` (the claim failed only because of in-flight claims; committed usage is under budget) → 503 `{ok:false,error:"busy",retryAfterSec:≤10}` + `Retry-After` ≤ 10; `exhausted` (committed usage ≥ budget) → 503 `{ok:false,error:"exhausted",resumesAt:"<next 00:00 UTC ISO>"}` + `Retry-After` to 00:00 UTC. Never cached.
   - **Stale claims expire**: a claim not reconciled within a bounded time (e.g. 120 s — longer than any compute) stops counting, so a crashed isolate cannot block searches for the day. Design the state (one or a few rows in `holdings_pipeline_state`, keys sorting outside `offset_`/`writes_today_`), state its writes per admitted miss and per refusal, and prove atomicity under concurrency.
   - Fail closed on any meter error (as `1e966fe`); cache hits untouched; `x-exposure-budget` header kept; cache gen → `x3`.
2. **Front end (`App/ma-etf.js`, exposure search only):**
   - On `busy`: keep the normal "searching…" state and retry automatically up to 2 times, waiting `retryAfterSec` (≤ 10 s); then show a short "busy, try again" note.
   - On `exhausted`: show a friendly message — limit reached for today; searches already made today still return instantly; new searches resume at 00:00 UTC with a live countdown — and list **the terms this browser searched today** (kept in `sessionStorage`/`localStorage` with try/catch, cleared at the UTC day change; no server list).
   - No other UI change; vanilla JS; no new module imports; `App/index.html` stamp **not** bumped here (the go-live release does it).
3. Runbook note for the release packet (in the report only): manual reset = delete the day's meter key(s) (N1); go-live checks for this packet.

## Tests
Server: sequential misses never refused under budget; N concurrent misses admitted ≤ ⌈(budget − committed)/reserve⌉ and total ≤ budget + one reserve (reproduce the review's 10-parallel case); `busy` vs `exhausted` classification; stale claim expiry; Sunday budget; fail-closed on meter errors; hits served when over budget; reconcile negative/positive; day rollover. Front end: a Node test with a fake DOM/fetch (as the existing ETF tests do) for auto-retry and the exhausted message/countdown/list. Golden 22/22 byte-equal for 200 responses. Mutation check against `1e966fe`. All suites green.

## Checks / commit / prohibited / stop gates
As `MA-DEC-ETF.EXPOSURE2_Control_v1.md`: EXPLAIN only (≤ 500 rows, not Sunday, not freeze windows); dry run of meridian-proxy; one commit on `1e966fe` with the changed files, this Control and Task, the pinned Main Lane records; push; no deploy; `docs/` not regenerated. Prohibited and stop gates as there, plus: the claim is not atomic under the concurrency test, or a stale claim can block beyond its expiry. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
