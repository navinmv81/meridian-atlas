# MA-DEC-OPS.JOBS.REVIEW — independent review of the job-health build — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Architect (REVIEW-A) — fresh interactive Claude Code session via LANE_OPENER_v4.md; not session 03652485… (the build)
REVIEWED BY:  — (this is the review); Main Lane copies the verdict into OPS.JOBS
APPROVED BY:  Founder — Start Approval in MA-DEC-OPS.JOBS.REVIEW_Status.json. A PASS is not permission to run any SQL, install script or secret change
PACKET:       MA-DEC-OPS.JOBS.REVIEW · Control v1 · usage class medium · write owner Architect (report only)
```

## Scope
`git diff e719501 9281c50` against `MA-DEC-OPS.JOBS_Control_v1.md` items 1–6 and constraints, its report (`0c3f0091…`), `claude/packets/MA-DEC-OPS.JOBS_Runbook.md`, and `MA-DEC-ASSESS.OPS_Report.md` §3, §5, §6.

## Questions
1. **Sunday safety (decisive):** confirm the installed plists run the unchanged live files (read-only `plutil -p`), that nothing in the commit changes what runs on Sun 6 Dec 11:00 London, and how the go-live switch (install script re-run) swaps to the new code — reversible? Note the single go-live on 17 Dec means the new FIRDS code first runs **Sun 20 Dec**; is the runbook consistent with that?
2. **FIRDS ledger:** event shape vs the ingest contract; emitter `firds-local`; key file git-ignored and never printed; key absent → seed continues; pause path; slot claiming (manual runs claim no slot); no change to any FIRDS write (diff the write statements).
3. **Counting:** `MAX(rowid)` + delta method exact with AUTOINCREMENT gaps / deletes? The ≈401k → ≈212 measurement method; meaning of the reported numbers unchanged.
4. **Registry and case SQL:** guarded, data-driven, count-checked, audit rows per the registry-sync convention; rollback restores exactly; the case selection cannot touch real cases (the 3 October boost misses, the reviewed individual cases).
5. **Boost labels:** London-slot labelling correct across DST in both directions; resume after 15 Jan clean.
6. **Tests:** mutation check (new tests fail on `e719501`); nothing weakened; the `[safe for Sun 6 Dec]` test is environment-specific — acceptable?
7. Go-live conditions for this packet (key generation by the Founder, `OPS_INGEST_KEYS` update with meridian-ops rollback target, order relative to the other releases, first-run checks).

## Allowed / prohibited
Read-only git and file reads; read-only `plutil -p` of the two plists and `launchctl print` (no changes); suites and experiments in temp copies; write `claude/packets/MA-DEC-OPS.JOBS.REVIEW_Report.md`; `dispatch.mjs end`. No D1, wrangler, live HTTP, running scripts against production, `.env*` reads, secrets, deploys, commits, installs, subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings (must-fix / note, blocks go-live?); go-live conditions. Then `end`.
