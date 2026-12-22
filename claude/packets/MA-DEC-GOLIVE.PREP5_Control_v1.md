# MA-DEC-GOLIVE.PREP5 — C11B runbook/change-request fixes F-1, F-2, F-3: runbook v5.4 → v5.5 — desk only, no D1, no code — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22 12:30Z
EXECUTED BY:  Builder lane — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-GOLIVE.PREP5_Status.json
PACKET:       MA-DEC-GOLIVE.PREP5 · Control v1 · usage class light · write owner builder
```

## Goal
Make the three text edits that the C11B re-review requires in the runbook and the change request, **and nothing else**.
- **Review:** `claude/packets/MA-DEC-GOLIVE.C11B_Report.md`, sha256 `04fc2c5f9f560a5f1b3a5850bf803d9cf6c0803eb705a874647e98afd9490998`, §2.
- **Runbook v5.4:** `fd13658fb914b093` at `9102b70`.

F-4, F-5 and F-6 are Main Lane records; the Main Lane fixes them after this packet.

## What
1. **F-1, the setup block** (`:64–71`):
   - move every `#` comment off the command lines, as plain text above the block, so the block runs as typed in an interactive zsh without `interactivecomments`;
   - do the same in the D1R/D1Q/TODAY block;
   - then show, in a scratch zsh outside the repo, that both blocks as written set `W`, `CLOUDFLARE_ACCOUNT_ID`, `P`, `E`, `O`, `GL` (and D1R/D1Q/TODAY as functions). Print the values of the non-secret ones only.
   - **Scan the whole runbook for any other `[F]` block with a `#` comment on a command line, and fix it the same way.**
2. **F-2, S3's check** (`:295`):
   - add the key-file load before the two `ingest-contract` commands and `unset OPS_INGEST_KEY` after them, copied exactly from `MA-DEC-OPS.JOBS_Runbook.md` §2 step 5 (quote it);
   - state that each old emitter has its own key file and `OPS_JOB_ID`;
   - **do not import JOBS §2's `W` line**;
   - make clear that a failing check is not by itself a reason to roll back the secret put: say what it does mean, from the runbook's own S3 rule.
   - **Never open, print or list a secret file's contents or names.** Use only the path the JOBS runbook already prints.
3. **F-3, RP25 approval timing:** in runbook §5.1 (`:781`) and the change request's approvals row (`:107`), say that RP25 is **approved on Thu 24 after the go-live lane has ended** and covers **Thu 24 evening and Fri 25**. Add that a second trigger uses the second standby packet **MA-DEC-GOLIVE.RP25B (all-off only)**, which is approved only after RP25 has ended.
4. Header VERSION → **v5.5** with a change list. Show the sha256 of both files.
5. Commit and push `December-2026`.

## Rules
- **Allowed paths:** `claude/packets/MA-DEC-GOLIVE_Runbook.md`, `claude/packets/MA-DEC-GOLIVE_Change_Request.md`, plus this Control, Task and report, and the pinned records.
- No other edit. No figure changes. No code, `tools/`, `docs/`, CLAUDE.md, MANIFEST, Status, board, Tower, LANE_OPENER, Decisions Log, or Main Lane Controls.
- No D1, no deploy, no HTTP except git. No secrets or `.env*`: never read a key file.
- Never `git add` `13F Seed/gleif-seed.js`. Use `git add` with the named paths only.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
