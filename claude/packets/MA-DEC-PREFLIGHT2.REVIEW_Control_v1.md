# MA-DEC-PREFLIGHT2.REVIEW — independent light review of `9006cbe` — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Independent reviewer with ETF PL and Ops view (did not build the packet) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-PREFLIGHT2.REVIEW_Status.json
PACKET:       MA-DEC-PREFLIGHT2.REVIEW · Control v1 · usage class light · write owner reviewer (report only)
```

## Inputs
`claude/packets/MA-DEC-PREFLIGHT2_Report.md` (sha prefix `b1c44dddf6decb30`); diff `ce2a544..9006cbe`; PREFLIGHT.REVIEW §3 C3, §4 N1–N4.

## Questions (PASS / NOTE / FAIL with file:line evidence)
1. **C3.** Can any path now insert or write the header while stale rows remain for (series, month)? Is the re-count bounded, indexed (prior EXPLAIN evidence; go-live C1 still covers it) and counted in the read budget? Is the loop guaranteed to end (no infinite loop if the count never reaches 0)?
2. **N4.** `stale_rows_deleted` flows from every return path; Ops treats only `> 0` as progress; a truly stuck run still raises `job_frozen`; heartbeat detail stays ≤ 2 KB; no cross-domain import. Deploy order dependency (holdings + Ops) stated for go-live.
3. **N1–N3.** Each test fails under its mutation.
4. **Intermittent `firds-ops-seed` "[writes unchanged]".** Re-run it several times. Flaky test, or a real timing defect in the FIRDS seed path? Must it be fixed before go-live?
5. Suites green except the known `ops-a` item; UIT re-pin correct.

## Rules
Read only. No D1, no deploys, no Cloudflare calls, no edits except the report. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
