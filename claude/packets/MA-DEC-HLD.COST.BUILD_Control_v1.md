# MA-DEC-HLD.COST.BUILD — header-gated completion (cost-cut option 2): writer, readers, migration files, tests — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-03
EXECUTED BY:  Engineering Lead under ETF PL (writer, proxy readers) and Entities PL (R-EXP1) domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-HLD.COST.REVIEW — independent Architect review with ETF PL and Entities PL sign-offs (fresh session)
APPROVED BY:  Founder — option 2 (DML-1203-8); CR review PASS_WITH_NOTES with both PL sign-offs (DML-1203-9); Start Approval in MA-DEC-HLD.COST.BUILD_Status.json. No migration run, deploy or D1 write is authorised here; those are the holdings release packet
PACKET:       MA-DEC-HLD.COST.BUILD · Control v1 · usage class heavy · write owner Engineering Lead
```

## Specification (pinned)
| File | sha256 | Use |
|---|---|---|
| `claude/packets/MA-DEC-HLD.COST.CR.REVIEW_Report.md` | `f0bcecd5132e56a386325b3608597759fa40b1e9903f098d30ca1e499872efd1` | **§8 items 1–16 and 18–19 are the build specification; item 17 lists what is removed.** §9 M1–M6 and N1–N9 are the acceptance conditions. |
| `claude/packets/MA-DEC-HLD.COST_Change_Request.md` | `9989dbab197b378298bc43ac90021aad071f0b3c0fbe78e6ac4395553bad85d8` | §6–§8, §10 for context; where it conflicts with the review, the review wins. **Option 2 only: no `DROP INDEX`, no index change.** |

Branch `December-2026`, HEAD `f099080` = origin.

## Scope (files)
- Writer: `App/ETF Refresh/src/holdings-pipeline.js` (review §8 items 1–4).
- Proxy readers: `App/ETF Refresh/src/index.js` (items 5, 7, 8).
- Entities reader: `App/Corporate Atlas/src/entities-api.js` R-EXP1 only (items 5, 6: dual-condition probes, bounded `ns`, `EXP_CACHE_GEN` → `g4`). No other entities-api route changes.
- Migration and rollback files (items 9–11) under `App/ETF Refresh/migrations/` (new files): pre-check SQL (X3), expected-set rule, delete SQL, post-check SQL, rollback SQL, a live-schema record file (no DDL that drops anything), and a short `MA-DEC-HLD.COST_Runbook.md` in `claude/packets/` stating the deploy order (migration with holdings paused → writer → readers — or the order the review fixes), the M4 rollback rule, and the release checks (item 18).
- Tests (items 12–16): `App/ETF Refresh/tests/holdings-cursor.test.mjs`, proxy tests (new file under `App/ETF Refresh/tests/` if none exists), `App/Corporate Atlas/tests/exp-route.test.mjs`, `App/Corporate Atlas/tests/exp-backfill*.test.mjs` (read-only assertion that candidates are unchanged), `App/ETF Refresh/uit/tests/uit-build.test.mjs` re-pins (add the new pipeline sha to the accepted set; keep the provenance check; any other edit must still fail — negative experiment).
- No change to: expbf source, entities-seed, entities-enrich, the cron, tomls, budget constants other than the guard accounting in item 3, front end, `docs/`, `uit/apply|cache|seed`, `uit-nport-load.mjs` (mark as bound to the old writer in its header comment only if the review requires — otherwise leave untouched).

## Checks
- Every suite green: `App/ETF Refresh/tests/*`, `uit/tests/*`, `App/Corporate Atlas/tests/*` that exist today, `App/Ops/tests/*` (skip `ingest-contract.mjs`), `node --test tools/factory/test`. Counts before/after; mutation check: the new tests fail against the `f099080` sources.
- Every changed reader SQL: `EXPLAIN QUERY PLAN` against the live schema (D1, **0 rows**, ≤ 30 statements) — SEARCH on the big tables, no SCAN of `fund_holdings_monthly`; quote each plan.
- Writes per holding measured in the fake-D1 harness: ≈ 9 (review §8 item 17: `w / rows ≈ 9.0`).
- Dry runs (outside the repo) for meridian-holdings, meridian-proxy (`App/ETF Refresh/wrangler.toml`) and meridian-entities-api: bindings, vars, crons unchanged; record bundle sizes and each Worker's live version (`deployments list`) as rollback targets.

## Commit
One commit: the files above, this packet's Control and Task, and the Main Lane records pinned in the Task (unedited). Message `MA-DEC-HLD.COST.BUILD: header-gated completion (option 2) — writer, readers, migration files, tests — not deployed`. Push `December-2026`.

## Prohibited
Running the migration or any D1 write/DDL; D1 reads other than the EXPLAINs above; deploys, rollbacks; dropping or creating indexes; other files; secrets, `.env*`; Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned); `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete; subagents.

## Stop gates
Lock; HEAD ≠ `f099080` or ≠ origin; a pinned file differs; a must-fix item (M1–M6) cannot be met as specified; any suite failing that cannot be fixed within scope; a changed reader plans a SCAN on `fund_holdings_monthly`; a dry run shows a binding/var/cron change. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Report
For each review §8 item 1–16, 18–19: done / where (file:line) / test name; M1–M6 and N1–N9 traceability table; EXPLAIN ledger; writes-per-holding measurement; tests before/after and mutation check; guard negative experiment; dry runs and rollback targets; non-actions. Then `end`.
