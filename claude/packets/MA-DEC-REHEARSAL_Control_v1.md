# MA-DEC-REHEARSAL — pre-rehearsal fixes and the offline rehearsal — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Engineering Lead with Ops/Tech-Ops view — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  Main Lane verification; findings feed the release packet (Wed 9)
APPROVED BY:  Founder — DML-1206-6; Start Approval in MA-DEC-REHEARSAL_Status.json
PACKET:       MA-DEC-REHEARSAL · Control v1 · usage class heavy · write owner Engineering Lead
```

## Sources
`claude/packets/MA-DEC-GOLIVE.PREP.REVIEW_Report.md` (sha prefix `c81950361fecd836`) §1.4 (C1 exact text), §4.2 (C2 exact text), §4.3 (N-a–N-d), §3 (N-e); runbook v2 §7 (R1–R13) at `8c363cd`; DML-1206-10. Branch `December-2026`, HEAD `8c363cd` = origin. **Sunday: no D1 and no Cloudflare API calls** (R3, R6, R9, R10 wait for Mon–Wed; R8 is the Founder's).

## Step A — fixes (one commit, pushed, before Step B)
1. **C1:** the one-line wait in `App/Corporate Atlas/tests/firds-ops-seed.test.mjs` exactly as review §1.4. Prove: ≥ 12 isolated runs, 0 fail.
2. **C2 + N-a, N-b, N-c, N-d:** runbook v2 text edits exactly as review §4.2/§4.3. N-d: Thu 10 runs on the weekly reset (Wed 08:00); the reset credit was used Sun 6 (DML-1206-9) — remove the 22:00 credit deadline.
3. **N-e:** the two P7 test cases in `App/Ops/tests/registry-days-f2.test.mjs` (non-canonical pre-image; the surviving mutations now caught).

## Step B — the offline rehearsal on the Step A commit
Run runbook v2 §7 items **R1, R2, R4, R5, R7, R11, R12, R13** exactly as written (with `WRANGLER_SEND_METRICS=false`; dry runs with `--outdir` into a scratch folder outside the repo; SQL on node:sqlite / `--local` with `--persist-to` in scratch). For each: command, result, pass/fail, time taken. Record every deviation from the runbook text and propose its correction (do not edit the runbook in Step B; list the corrections for the release packet). List what remains for Mon–Wed: R3, R6, R9, R10 (Main Lane/lane, non-Sunday) and R8 (Founder walk-through, timed).

## Commit / prohibited / stop gates
Step A commit on `8c363cd`: the test files, the runbook, this Control and Task, pinned Main Lane records; push. Step B writes only the report. **Prohibited:** any remote D1, `wrangler` commands that contact Cloudflare (deploy without `--dry-run`, deployments, tail, secret, whoami is allowed only as R11 read), Pages settings, secrets, `.env*` (R7 may check that files exist, not read them), LaunchAgent install/uninstall (R7 is `bash -n`/`plutil -p` only), source code, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `8c363cd` or ≠ origin; pins differ; C1 still flakes after the fix; any rehearsal item fails in a way that needs a code change (stop and report it — that is the go-live date decision). Report `claude/packets/MA-DEC-REHEARSAL_Report.md`. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
