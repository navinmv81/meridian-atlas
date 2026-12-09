# MA-DEC-EXP.CAP — one plain reason for funds over the look-through caps (EXP-D2) — front end only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-09
EXECUTED BY:  Engineering Lead under Entities PL domain rules (ETF PL view on wording) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-EXP.CAP.REVIEW (light)
APPROVED BY:  Founder — Start Approval in MA-DEC-EXP.CAP_Status.json
PACKET:       MA-DEC-EXP.CAP · Control v1 · usage class light · write owner Engineering Lead
```

## Sources
Run spec §5 C EXP-D2; `MA-DEC-ASSESS.DATA_Report.md` "EXP-D2 input"; DML-1209-4; `App/Corporate Atlas/src/entities-api.js` header (A1 row cap 10,000; W1R3 size cap 128 KiB; 422 `too_large` body fields); `App/ma-entities.js` (`:2928–2929`, `:3014`, `:3238`, `:3496`, `:3764`, `:3905`). HEAD `db868c7` = origin.

## What
1. **One helper** in `ma-entities.js` that turns a `too_large` outcome into one plain sentence with the fund's own numbers, used at every place that shows the reason today. Wording (adjust only for grammar): row cap — "{TICKER} holds {N} securities. Live look-through covers funds of up to {LIMIT} holdings, so this fund is not included here yet." Size cap — "{TICKER}'s holdings list is too large to look through live, so this fund is not included here yet." Unknown or missing numbers → the size-cap sentence without numbers. No promise of a date.
2. Keep the existing `unsupported` state and every existing field; no Worker change, no route change, no new request.
3. **Tests:** each call site shows the helper's sentence for a row-cap body (BND-like), a size-cap body (VXUS-like) and a body without numbers; `_esc` on the ticker; a mutation run on the current file fails.

## Rules
One commit on `db868c7`: `App/ma-entities.js`, the test file, this Control and Task, pinned Main Lane records; push; no deploy; do not regenerate `docs/` or change stamps. **Prohibited:** Workers, D1, deploys, secrets, `.env*`, other front-end files, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `db868c7` or ≠ origin; pins differ; the change needs a Worker or route change; any unexpected suite failure (the known `ops-a` docs-mirror item on `ma-entities.js` is expected). Report `claude/packets/MA-DEC-EXP.CAP_Report.md`. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
