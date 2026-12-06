# MA-DEC-PREFLIGHT.REVIEW — independent review of `ce2a544` — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Independent Architect reviewer with ETF PL, Entities PL and Ops view (did not build the packet) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-PREFLIGHT.REVIEW_Status.json
PACKET:       MA-DEC-PREFLIGHT.REVIEW · Control v1 · usage class medium · write owner reviewer (report only)
```

## Inputs
`claude/packets/MA-DEC-PREFLIGHT_Report.md` (sha prefix `ee175c87cab581e4`); diff `a3473f1..ce2a544`; PREFLIGHT Control/Task; DAYS.REVIEW §3–§4; OPS.SECURE.REVIEW N1.

## Questions (PASS / NOTE / FAIL with file:line evidence)
1. **R1.** Does any path still delete un-budgeted rows? Accept deviation D1 (per-chunk pre-check)? Is header-last kept, and can a month be left half-deleted with a stale header that readers would treat as complete (dual-condition resolution)? Chunk subquery bounded and on the series/month index (from prior EXPLAIN evidence)? D1-call bound still < 1,000 at 9 chunks × 3.
2. **R2.** Limits Sun 80k / Wed,Fri 55k / others 15k; the go-live `/run` budget line (15k + 75k + 6.3k + 2.5k).
3. **F1.** Exemption only for tier runs with progress; a genuinely stuck run still raises frozen in all three sites; no cross-domain import.
4. **F3.** Binding call, `redirect: "manual"`, fail-closed on every non-2xx/bad body/throw; no URL retry after a binding answer; d1-today has no in-Worker auth a binding would fail; Free-plan service bindings; rollback compatibility.
5. **N1.** `deadmanPing` cannot throw synchronously or reject.
6. **Tests.** Real (mutation)? The `heartbeats-contract` regex change does not weaken the property. UIT seventh state correct.
7. **Go-live inputs.** Confirm the combined go-live order from DAYS.REVIEW §4 plus COST/UIT/SECURE runbooks still holds with these changes (Ops before holdings; enrich binding needs meridian-ops deployed first).

## Rules
Read only. No D1 (Sunday), no deploys, no Cloudflare calls, no edits except the report. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
