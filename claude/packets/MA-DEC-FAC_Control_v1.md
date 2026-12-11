# MA-DEC-FAC — delivery factory friction: measurement and one proposal (FAC-01–03) — read-only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-10
EXECUTED BY:  Analyst with Tech-Ops view — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  Main Lane verification; the proposal (FAC-03) goes to the Founder as a decision for January
APPROVED BY:  Founder — Start Approval in MA-DEC-FAC_Status.json
PACKET:       MA-DEC-FAC · Control v1 · usage class light · write owner analyst (one document + report)
```

## Sources
Run spec §5 H (FAC-01–03); `claude/factory/transitions.jsonl`; `claude/factory/runs/*`; every `claude/packets/MA-NOV-*_Status.json` and `MA-DEC-*_Status.json` (`start_approval`, `run`, `main_lane_correction`, `blocked_reason`); `claude/November_Decisions_Log.md`, `claude/December_Decisions_Log.md`; `claude/packets/LANE_OPENER_v4.md`; `tools/factory/` (dispatch, state); `claude/factory/config.json`. HEAD `b92fdce` = origin.

## What — write `claude/MA-DEC-Factory_Friction_Report.md`
1. **FAC-01 measurement.** Per packet, for November (baseline, as the spec asks) and December (comparison): Founder touches by kind — approve, paste of the fixed line, "done", manual runs the Founder did for a lane (e.g. EXPLAINs pasted, credential steps), and Main Lane corrections (state moved by hand). Totals, per-packet median and distribution; time from approval to run start and from run end to "done". Say how each number was derived (which field or log line); mark estimates.
2. **FAC-02 cost of the two manual touches** (the paste of the fixed line and the "done" relay): minutes per packet and per day from the timestamps; failure modes seen (wrong session titles, lease expiry during usage pauses, classifier blocks on EXPLAINs, credential expiry). **Headless sign-in:** can a lane start and report back without the Founder relaying, **safely** — what would it need (scheduled task or trigger, credentials on the Mac, approvals), what risks it adds (unattended D1 writes, auth scope), what the Free plan and current tools allow. Evidence only; no setup or trial.
3. **FAC-03:** propose **at most one** friction reduction for the Founder's decision, with its expected saving, its risk, what it does not change (autonomy, concurrency, scope stay as they are unless decided), and how to undo it. No build.

## Rules
Records only: no D1, no Cloudflare calls, no code or config edits, no scheduled tasks or triggers created. Writes only the report document and `claude/packets/MA-DEC-FAC_Report.md`; no commit (the Main Lane commits them with the release records). **Prohibited:** Status/board/Tower/LANE_OPENER/config/Main Lane record edits, secrets, `.env*`, subagents. **Stop gates:** lock; HEAD ≠ `b92fdce`. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
