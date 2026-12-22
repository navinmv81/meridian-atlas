# MA-DEC-GOLIVE.PREP4 — fix the C-11 findings in runbook v5.3 → v5.4, the change request and CLAUDE.md — desk only, no D1, no code — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22 11:10Z
EXECUTED BY:  Builder lane — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-GOLIVE.PREP4_Status.json
PACKET:       MA-DEC-GOLIVE.PREP4 · Control v1 · usage class medium · write owner builder
```

## Goal
Clear every text fault the C-11 review found, so that its re-review (diff only) can pass. **No code changes:** `c99256d` and `91a36af` stay final.

## Source
- **The review:** `claude/packets/MA-DEC-GOLIVE.C11_Report.md` (sha256 `443f827b8015a6b13d39fb4a28bbafb9c7d1bc8a56bb259b881a2e160dc59ae4`), verdict NOT READY: B-1…B-4, E-5…E-10, §5, §8.
- **What it rests on:** its findings quote the code lines they rest on. Re-read each one before editing.
- **Runbook v5.3:** `a2acba67cd3e3d96` at `ec7996a`.

## Main Lane decisions for the edits (DML-1222-4)
- **B-1:** S10 checks the schedule from the `wrangler deploy` output and the Cloudflare dashboard (Workers → meridian-holdings → Triggers). The same dashboard is the source for "4 of 5". **No Ops console on S10.**
- **B-2:** every R-P (§6.2, §5.1, the change request's rollback plan) starts with
  `git restore --source c99256d -- "App/ETF Refresh/src/index.js" "App/ETF Refresh/tests/kill-switch.test.mjs"`,
  then applies **one** MANIFEST patch. **If any switch is already off, the next patch is all-off.** §5.1 step 1's "HEAD's App/ = release commit" becomes this restore.
- **B-4:**
  - S8 and §5 list the two expected sev2 cases (`cf.meridian-holdings` missed `2026-12-18T04:00Z` and `2026-12-23T04:00Z`) as expected after S8. They are **not a stop and not an S8 rollback**.
  - The Founder closes them as false positives (reason: "schedule change S8, DML-1222-4") in the Ops console Cases tab on **Sat 26** or later, the same sitting as RC-3.
  - v4 §5.2's "not expected" line is superseded for these two only.
- **E-5:** the Fri 25 patch runs under a separate **standby packet, MA-DEC-GOLIVE.RP25**, which the Main Lane issues after this packet. The Founder approves it at release approval, and a lane runs it only on a trigger. §5.1 names that packet and the B-2 procedure. The Founder does not type the deploy commands.
- **E-6:**
  - add to §4.1 the console's opening Cases read at S2 (basis "≤ ≈ 1.2k, admin-route inventory, *est.*") and count it in the totals;
  - add the S3 `ingest-contract` probes (0 D1, rejected before any read; quote the lines);
  - S2 tells the Founder to **close the console after check 2** (Health re-reads every 10 min).
  - Re-derive every total and gate that moves. **The R0 gate stays 120,000 and the worst day stays ≤ 4,850,000, or stop.**
- **E-7 (RC-2):** a refused Changes, Overlap or Compare request reads ≈ 7 rows (fund and served-month look-ups before the meter, `index.js:1136`, `:1143`).
  - The 100,000-request flood case is ≈ 0.7M, **excluded from the worst day as an accepted risk**: it needs an attack or a runaway script; all-off answers before any D1 call; and **the Founder accepts it by name at release approval**.
  - Remove the "Workers cap" argument.
  - Fix §4.2 and the change request's risk row.
- **E-8:** fix CLAUDE.md
  - line 7: date, with this packet;
  - line 29: branch `December-2026`;
  - lines 30 and 36: rollback source is `November-2026` `/docs` `7cdb345` until Thu 24; October is history;
  - line 81: `LANE_OPENER_v4.md`.
  - Only these lines.
- **E-10:** on Thu 24 after S5, Cloudflare's 80 % notice means the **all-off** patch, by the B-2 procedure.
- **§8 notes, also fixed:**
  - **(a)** every command that exists only in runbook v4 (E1–E3, the 3b render, the S6b precondition, G3, the COST data step) is **written out in v5.4** in its D1R/D1Q form, copied exactly from `git show 1d58e8f:…`, with D1F replaced. v5.4 must be runnable without v4. List each.
  - **(b)** C5-2: run it **immediately** after the proxy deploy, and say why.
  - **(c)** rename the MANIFEST shell variable in the runbook's R-P text if it clashes with `P`, or tell the lane to open a new shell for patches. **MANIFEST itself is not edited.**
  - **(d)** the 2-h lease: the dispatcher will report "lease expired"; the Main Lane records acceptance. Add one line to S18.
- **E-9 and the Control parts of B-3, E-5 and E-7** (the go-live Status title, allowed paths, the Fri 25 exception, the RC-2 line): **Main Lane edits, not this packet.** The Main Lane re-issues the go-live Control v3 / Task v4 after this packet, pinned to v5.4.

## What
1. Make the edits above in the runbook (→ **v5.4**; header VERSION and change list), the change request and CLAUDE.md.
2. **Compute every changed number with a command** and show it.
3. **Self-check:**
   - grep for "Schedules view", "HEAD's `App/`", "Workers cap", `November-2026` as the branch, `LANE_OPENER_v2`, and any "as v4" command reference left without the command;
   - give a table: finding → line.
4. Commit and push `December-2026`.

## Rules
- **Allowed paths:** `claude/packets/MA-DEC-GOLIVE_Runbook.md`, `claude/packets/MA-DEC-GOLIVE_Change_Request.md`, `CLAUDE.md`, plus this Control, Task and report, and the pinned records.
- No code, `tools/`, `docs/`, MANIFEST or patch files, Status, board, Tower, LANE_OPENER, Decisions Log, or the go-live Control/Task.
- No D1, no deploy, no route call. No HTTP except git.
- No secrets or `.env*`. Never `git add` `13F Seed/gleif-seed.js`. Use `git add` with the named paths only.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
