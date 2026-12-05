# MA-DEC-OPS.SECURE.REVIEW — independent review of Ops security + dead-man watcher — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Architect (REVIEW-A) with an Entities PL section (the entities-enrich call) — fresh interactive Claude Code session via LANE_OPENER_v4.md; not session a90e5738… (the build)
REVIEWED BY:  — (this is the review); Main Lane copies the verdict into OPS.SECURE
APPROVED BY:  Founder — Start Approval in MA-DEC-OPS.SECURE.REVIEW_Status.json. A PASS is not deploy, Access or secret permission
PACKET:       MA-DEC-OPS.SECURE.REVIEW · Control v1 · usage class medium · write owner Architect (report only)
```

## Scope
`git diff 9281c50 f9cb3dd` against `MA-DEC-OPS.SECURE_Control_v1.md` items 1–6, its report (`5f80c582…`) and `claude/packets/MA-DEC-OPS.SECURE_Runbook.md`.

## Questions
1. **ops-health:** the new `GET /api/ops/admin/jobs?view=health` is behind Access + JWT like other admin routes; same shape; the old proxy route removed or 410 with no D1; route ceiling kept; the console Health tab uses the new source; no other proxy change.
2. **openfigi-status snapshot:** storing a cache snapshot as a row in `ops_case_event` (an audit/event table) — acceptable or a misuse (retention, case queries, exports, integrity of the case history)? Staleness bound, reads per load, write rate, concurrency; recommend keep or change.
3. **Stamp:** one constant, set by the release with `App/index.html`'s stamps; console loads the stamped files; no other change.
4. **Dead-man:** fire-and-forget POST from entities-enrich's 06:00Z run (never awaited, never throws, 2 s timeout) cannot delay or fail enrich (Entities PL); meridian-ops checks the newest health-check end event and raises/clears `sweep_stale` (only meridian-ops writes `ops_*`); key/auth reuse is correct; false alarm during the freeze or Mac sleep — expected behaviour, and how the Founder silences it if the Mac is off on purpose; reads/writes per day; subrequest impact on enrich.
5. **Tests:** mutation check (new tests fail on `9281c50`); changes to existing tests (`ops-a`, `ops-console`, `console-shell`, `exp-backfill-wiring`, preview fixtures) — legitimate or weakened?
6. **Runbook:** go-live order and checks consistent with the COST/UIT/JOBS runbooks; rollback targets (meridian-ops, meridian-proxy, entities-enrich).

## Allowed / prohibited
Read-only git and file reads; suites and experiments in temp copies; write `claude/packets/MA-DEC-OPS.SECURE.REVIEW_Report.md`; `dispatch.mjs end`. No D1, wrangler, live HTTP, deploys, commits, secrets, `.env*`, installs, subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings; Entities PL view on the enrich call; go-live conditions. Then `end`.
