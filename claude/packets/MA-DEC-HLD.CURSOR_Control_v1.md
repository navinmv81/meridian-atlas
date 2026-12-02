# MA-DEC-HLD.CURSOR — holdings cursor fix + latest filing only (build, no deploy) — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-02
EXECUTED BY:  Engineering Lead under the ETF Product Lead's domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-HLD.CURSOR.REVIEW — independent Architect review with ETF PL sign-off (fresh session)
APPROVED BY:  Founder — C1b D1, D1a (DML-1202-1); Start Approval in MA-DEC-HLD.CURSOR_Status.json. Deploy is a later packet (holdings release, Thu 10 – Fri 11 Dec)
PACKET:       MA-DEC-HLD.CURSOR · Control v1 · usage class medium · write owner Engineering Lead
```

## Evidence
`MA-DEC-ASSESS.DATA2_Report.md` §4 (cursor defect CONFIRMED: `holdings-pipeline.js` :161–163, :176, :197, :238–240), §5 (EFTS, quarterly filings, `REPORT_MONTH_LOOKBACK`), §11 items 1 and 9; `MA-DEC-ASSESS.DATA_Report.md` §HLD-02/03 Option 1. Branch `December-2026`, HEAD `b3fb4ad` = origin.

## What (only `App/ETF Refresh/src/holdings-pipeline.js` + tests)
1. **Cursor by series, not position.** Persist the next fund to process as `etf_cursor_series` (its `series_id`) in `holdings_pipeline_state`, in addition to `etf_offset`. At the start of a run, locate that series in the current ordered list (`ORDER BY net_assets DESC NULLS LAST`, :103) and start there; if absent (fund removed) or unset, fall back to `etf_offset` (clamped) and log it. Keep writing `etf_offset` (= the resolved position) so the heartbeat and Ops views keep working. An `etf_master` order change must not skip or re-check funds.
2. **Hold on a partial fund.** When `processEtfHoldings` returns `done === false`, **stop the batch** (no further funds this run) and leave the cursor on that fund, so the next run resumes it first from its saved resume key. Fix the :163 comment to describe the real behaviour.
3. **Stall breaker.** If the same series ends a run partial with **zero** new rows written for it in **3** consecutive runs, mark it errored for this pass (`stall_<series>` state key), advance past it and report it in the run summary/heartbeat detail (≤ 2 KB rule kept). Partial *with* progress is not a stall.
4. **No-filing funds advance.** A fund whose EFTS search returns no NPORT-P hit (e.g. the `C…` pseudo series of SPY, DIA, MDY) counts as done for the pass (logged `no_filings`) instead of stalling the cursor. Do not change how those funds are loaded (HLD-04 is a separate packet).
5. **Latest filing only (D1a).** `REPORT_MONTH_LOOKBACK` 2 → 1. Nothing else about month selection changes.
6. **Unchanged:** write guard and budget constants (`DAILY_WRITE_LIMIT`, `MAX_BATCHES_PER_RUN`, `PIPELINE_BATCH_SIZE`, `D1_BATCH_SIZE`), `storeHoldings` and every SQL write statement, `checkHold`, `/run` auth, `scheduled()`, `holdingsEvent` contract (fields may be added inside the existing detail object only), the cron, the toml, the index set. Stranded NULL-status months are **not** cleaned up here (separate, ETF PL-signed data action).
7. **Subrequest budget:** the new state reads/writes must fit the 50-subrequest Workers limit per invocation; state the before/after count per run in the report (the code header at ~:9–15 documents the model).

## Tests
- New `App/ETF Refresh/tests/holdings-cursor.test.mjs` (Node test runner, fake D1 like `uit/lib/recording-d1.mjs`, stubbed `fetch` for EFTS/XML): (a) partial fund holds the cursor and the next run resumes it first; (b) inserting a fund ahead in the order does not skip or re-check any fund; (c) cursor series removed → falls back to the clamped offset; (d) 3 zero-progress partial runs → stall, advance, reported; partial with progress → no stall; (e) EFTS no-hit → advances; (f) lookback 1 → only the newest filing is considered; (g) a full pass wraps to 0 and records `complete`; (h) write guard still stops new funds at the limit.
- **UIT hash guard** (`App/ETF Refresh/uit/tests/uit-build.test.mjs`): add `CURSOR_PIPELINE_SHA` for the file after this change to the accepted set {UIT, FIX0, CURSOR}, with a comment citing MA-DEC-HLD.CURSOR; keep the summary provenance check pointing at the UIT-applied sha; any other edit must still fail (prove with a negative experiment in a temp copy).
- All suites green: `App/ETF Refresh/tests/*`, `uit/tests/*`, `App/Ops/tests/*` (skip `ingest-contract.mjs`), `node --test tools/factory/test`. Record counts before/after.
- `npx wrangler deploy --dry-run --outdir <tmp outside repo> -c "App/ETF Refresh/wrangler-holdings.toml"`: bindings, vars and cron unchanged; record bundle size.

## Commit
One commit: `holdings-pipeline.js`, the new/changed test files, `claude/packets/MA-DEC-HLD.CURSOR_Control_v1.md`, `_Task_v1.md`, and the Main Lane records pinned in the Task (unedited). Message `MA-DEC-HLD.CURSOR: cursor by series, hold on partial, stall breaker, no-filing advance, latest filing only — not deployed`. Push `December-2026`.

## Prohibited
Deploy (non-dry-run), rollback, any D1 query or write, wrangler other than the dry run; any other source file, toml, cron, secret; `uit/apply`, `uit/cache`, `uit/seed`, `uit-nport-load.mjs`; front end, `docs/`; `.env*`; Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned); `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete; subagents.

## Stop gates
Lock; HEAD ≠ `b3fb4ad` or ≠ origin; a pinned record differs; any suite failing that cannot be fixed within scope; the change needs a new SQL write, index or schema change; subrequest count exceeds 50; dry run shows a changed binding/var/cron. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Report
Diff summary per item 1–7 with line references; subrequest count before/after; tests before/after; negative-experiment result for the guard; dry-run result; what the ETF PL reviewer should look at first; non-actions. Then `end`.
