# MA-DEC-GOLIVE.PREP — release preparation and runbook v2 for Thu 10 Dec — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Engineering Lead (ETF, Entities and Ops domain rules each for its own files) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-GOLIVE.PREP.REVIEW — independent reviewer, then the rehearsal
APPROVED BY:  Founder — DML-1204-5 (single release), DML-1206-6 (target Thu 10 Dec, fallback Thu 17); Start Approval in MA-DEC-GOLIVE.PREP_Status.json
PACKET:       MA-DEC-GOLIVE.PREP · Control v1 · usage class medium · write owner Engineering Lead
```

## Sources
`claude/packets/MA-DEC-GOLIVE.PLAN.REVIEW_Report.md` (sha prefix `eaefa8385137bc9f`): **§6 is the scope (P1–P8), verbatim**, including the two P7c defect fixes and the suites list; §0 M1–M3; §3 N1–N6; §5.1 (31 date lines); §5.3 (Thu 10 order); §7 R13. `claude/packets/MA-DEC-GOLIVE_Runbook.md` (v1 at `bc4ab7b`). DML-1206-6, DML-1206-8. Branch `December-2026`, HEAD `bc4ab7b` = origin. **Today is Sunday: no D1, no Cloudflare calls.**

## What
Implement review §6 items **P1–P8** exactly as specified there (stamp `rel-20261210`; `CONSOLE_RELEASE_STAMP`; `patch-rel` pin; `node generate-docs.mjs` with `docs/.nojekyll` kept; holdings `[observability]`; the `firds-ops-seed` installer-path test; the DAYS F2 registry apply/post-check/rollback SQL files with the two P7c fixes and the `registry-days-f2` node:sqlite test; **runbook v2** with M1, M2, M3, N1–N6, the §5.1 date lines, the §5.3 order, D-10 and R13). In runbook v2's header, record that a fallback to Thu 17 changes only the stamp (P1–P4) and the date lines, and list them.

## Tests / checks
Review §6 suites in full, plus P7d. Expected: all green, `ops-a` 41/41 (the docs-mirror item clears with P4), `uit-build` 13/13 (pipeline sha unchanged). `git diff` of `wrangler-holdings.toml` shows only the `[observability]` block. `wrangler deploy --dry-run --outdir <scratch>` for meridian-holdings with `WRANGLER_SEND_METRICS=false` (no Cloudflare call).

## Commit / prohibited / stop gates
One commit on `bc4ab7b`: the P1–P8 files, `docs/`, this Control and Task, pinned Main Lane records; push; no deploy. **Prohibited:** any D1 (local node:sqlite only), deploys, Cloudflare API calls, secrets, `.env*`, source code other than the P-items, the Pages setting, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>` (stage `docs/` files by name), amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `bc4ab7b` or ≠ origin; pins differ; a P-item needs a code change beyond §6; the pipeline sha changes; any unexpected suite failure. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
