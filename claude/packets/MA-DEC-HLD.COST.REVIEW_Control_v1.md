# MA-DEC-HLD.COST.REVIEW — independent review of the header-gated completion build, with ETF PL and Entities PL sign-offs — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Architect (REVIEW-A) with ETF PL and Entities PL sign-off sections — fresh interactive Claude Code session via LANE_OPENER_v4.md; not session 0ef47daf… (the build) nor 5ad7f4c8… (the CR review)
REVIEWED BY:  — (this is the review); Main Lane copies the verdict into HLD.COST.BUILD
APPROVED BY:  Founder — Start Approval in MA-DEC-HLD.COST.REVIEW_Status.json. A PASS is not deploy or migration permission (holdings release packet)
PACKET:       MA-DEC-HLD.COST.REVIEW · Control v1 · usage class medium · write owner Architect (report only)
```

## Scope
`git diff f099080 daae367` against `MA-DEC-HLD.COST.BUILD_Control_v1.md`, its specification `MA-DEC-HLD.COST.CR.REVIEW_Report.md` (§8 items 1–16, 18–19; §9 M1–M6, N1–N9) and the build report (`98008d51…`).

## Questions
1. **Traceability:** is every §8 item and every M1–M6 met where the build report says (file:line, test name)? Re-derive, do not trust the table.
2. **Invariant under failure:** experiments in a temp copy with the fake D1 — crash between last row and sweep, between sweep and header, between header and key delete; write-guard stop mid-fund; held fund; legacy NULL-prefix month; old-writer + new-readers window; new-writer + old-readers window. Any partial month visible, complete month hidden, or duplicate rows?
3. **Readers:** every changed SQL's plan (EXPLAIN on the live schema, 0 rows, ≤ 30 statements). The build's F1 — R-EXP1 `previous_month` EXISTS plans non-covering on D1 — what does it cost in rows per call, and is a fix required before release?
4. **Migration files:** pre-check / delete / post-check / rollback correct and data-driven (M6)? Expected set exactly the 6 months; stop rule; rollback restores what it deletes. Runbook order and the M4 rule correct?
5. **Writes per holding 9.003:** measured how; consistent with the guard accounting (N4)?
6. **Tests and pins:** new tests fail on `f099080` (mutation check); `uit-build` guard strict (negative experiment); the new fixture copy of the `f099080` writer (`tests/fixtures/uit-writer-f099080/`) — appropriate, and does it widen any guard?
7. **Sign-offs:** ETF PL (writer, proxy, migration) and Entities PL (R-EXP1, `EXP_CACHE_GEN` g4) — SIGNED / SIGNED WITH CONDITIONS / NOT SIGNED. Release conditions for the holdings release packet.

## Allowed / prohibited
Read-only git and file reads; suites and experiments in temp copies only; `EXPLAIN QUERY PLAN` and `sqlite_master`/`sqlite_stat1` via `npx wrangler d1 execute meridian-etf --remote` (≤ 1,000 rows, no table rows); write `claude/packets/MA-DEC-HLD.COST.REVIEW_Report.md`; `dispatch.mjs end`. No D1 writes, migrations, deploys, commits, secrets, `.env*`, installs, subagents. Not in freeze windows (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z). Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings (must-fix / note, blocks the release?); traceability table; both sign-offs; release conditions. Then `end`.
