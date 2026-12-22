# MA-DEC-GOLIVE.C11 — independent release-readiness review (C-11) of the go-live Control v2, Task v3, runbook v5.3, change request and release code — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22 10:50Z
EXECUTED BY:  Independent reviewer (no part in drafting any December Control, runbook or code) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-GOLIVE.C11_Status.json
PACKET:       MA-DEC-GOLIVE.C11 · Control v1 · usage class heavy · write owner reviewer (one report)
```

## Goal
Answer one question for the Founder's release approval: **can Thu 24 be run from these files with no Main Lane error left in them?** Look for **Main Lane errors**, not lane errors (DML-1212-6 C-11). This month the Main Lane made 45. Assume there are more.

## What is under review (verify every sha first)
- **Go-live packet:**
  - `claude/packets/MA-DEC-GOLIVE_Control_v2.md` sha256 `53ebbf5cb75fe8699b9e7bdde4dc89d3012fd2f3256a224fe6b96b4836a8a0b3`;
  - `claude/packets/MA-DEC-GOLIVE_Task_v3.md` `9d10efb1b5a70b5e8919dccb3e55f448a8e9ea6c2eadbac337ebc1cf9b46f895`;
  - `MA-DEC-GOLIVE_Status.json` (control, task, run_profile).
- **Procedure:**
  - runbook v5.3 `a2acba67cd3e3d96523e12e64353fb22e7433d73b5e641191408e9e942736d61`;
  - change request `31d399a0e664bbf5a3766180bd43cbd52473ed9d6a4e8df7349ab362caef2258`;
  - `golive-patches/MANIFEST.md` `2c3d83f9dee1ab8f8a2a43256f035c903ad4a39968572a4f139c852a9c7b48cd` and the six patches.
- **Release code:**
  - `c99256d` (release commit), `91a36af` (patches);
  - HEAD = origin = `ec7996a` (PREP3).
- **Sources:**
  - December Decisions Log rows DML-1221-2 … DML-1222-3;
  - PREP3 report;
  - rehearsal report (MEASURE.REH);
  - review reports RUNBOOK5.REVIEW, RUNBOOK5.FIX.REVIEW, D1TOOL.REH.REVIEW;
  - RELEASE.BUILD report;
  - AUDIT.ML (C-1…C-16), C-17 (DML-1215-7).

## What — verify; try to break it
1. **C-1:** every figure in the runbook traces to a measured source or is labelled *est.*/bound with its derivation. Spot-check at least 15, including every gate (R0 120,000; W0 90,000; Block 4 310,000; worst 4,846,224; Fri 25 L = 531,000). **Recompute with a command.**
2. **C-4 / C-17:**
   - every live call on the day has a cost, a stop and an actor;
   - no `--remote --file`;
   - no old-proxy `/api/etf-*` call;
   - no Drift & Budget after S2 or on Fri 25.
3. **C-6 / C-7:**
   - the Control/Task/Status agree;
   - `run_profile.allowed_write_paths` equals the Control's "Allowed paths" line plus Control and Task;
   - every path the runbook's S18 writes is allowed;
   - no path outside it is needed.
4. **C-15:** CLAUDE.md lines true now vs the S18 day-of list, with nothing missing. The account id export is present.
5. **Stops:** for every apply, rollback and post-apply check, can a correct statement trip its own stop (C-A)? Can an incorrect one pass? Check S8's statement-count check against the release build's split results.
6. **Rollback:**
   - every step has one;
   - the proxy uses the switch-off patches;
   - Pages goes back to `November-2026` `/docs` `7cdb345`;
   - holdings is trigger-first;
   - the windows are respected.
   - **Check that each patch applies cleanly to `c99256d`** (`git apply --check` on a scratch copy outside the repo).
7. **Release code:**
   - `git diff 02ab548 c99256d --stat -- App/ docs/` = D-3's list;
   - the full suites (runbook §1.3) green on `c99256d`;
   - every `docs/` file equals its `App/` file;
   - 9 × `rel-20261224`.
8. **The Main Lane decisions in DML-1222-3:**
   - RC-2's exclusion of the 0.2M refusal flood: is the reason sound?
   - the all-off patch at the 80 % notice;
   - L = 531,000 at 08:00 UK.
9. **The change request:** complete against the runbook steps; the cron count is 4 of 5; the three-point check reference is present.
10. **Calendar:**
    - Thu 24 windows;
    - the Fri 25 04:00Z cron;
    - the Sun 27 holdings 04:00 and FIRDS 11:00;
    - the Founder actions and their deadlines.
11. **Verdict:** READY / READY WITH CONDITIONS / NOT READY.
    - A condition that needs the runbook, Control, Task, code or change request edited means NOT READY. Name the edits.
    - Conditions the Founder meets at approval or on the day are fine; list them.

## Rules
- Writes only `claude/packets/MA-DEC-GOLIVE.C11_Report.md`.
- **No commit**, no edits.
- No D1, no wrangler, no deploy, no HTTP except `git ls-remote`.
- Local tests and `git apply --check` on scratch copies outside the repo only.
- No secrets, `.env*`, Status/board/Tower/LANE_OPENER or Main Lane records. No subagents.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
