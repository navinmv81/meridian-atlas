# MA-DEC-RUNBOOK5 — runbook v5 for go-live Thu 24 Dec — desk only, no D1 — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21 08:10Z (v1 was withdrawn unapproved on 15 Dec, DML-1215-12; v2 supersedes it)
EXECUTED BY:  Engineering/Ops lead (drafting) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-RUNBOOK5.REVIEW — independent live-cost review
APPROVED BY:  Founder — Start Approval in MA-DEC-RUNBOOK5_Status.json
PACKET:       MA-DEC-RUNBOOK5 · Control v2 · usage class heavy · write owner drafter
```

## Goal
Write `claude/packets/MA-DEC-GOLIVE_Runbook.md` **v5**: the complete, executable go-live runbook for **Thu 24 Dec 2026**, one daytime sitting with the Founder present. **Every live call it prescribes must carry a measured cost (with its source) and a stop rule.** The day's planned reads and writes must stay inside the account limits, with margin. It replaces v4 in place; git keeps v4.

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1, the sources the runbook must reflect.** Quote them as needed. Sha prefixes are of the current files.
  - **Base runbook:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` v4 (sha `39daa64c580d7279`, `1d58e8f`). Keep its structure and every step that still holds.
  - **Why v4 failed:** `MA-DEC-GOLIVE_Report_stop2.md` (`8c953cc2232e61d7`; the S0.10 `/api/etf-changes` call on the old proxy) and `MA-DEC-ROUTE.COST_Report.md` (`3c763804be065e2e`).
  - **Release code:** HEAD = `02ab548`. Proxy code is `b6bec0a` + earlier, with Changes/Overlap/Compare on at 700 / 2,000 and Exposure stock on with reserve 780,000. The country switch is **turned on in the release packet** (Founder, DML-1221-2), not in this runbook's commits.
  - **Release facts:**
    - `MA-DEC-DIFF.SWITCHON.REVIEW_Report.md` (`f827028596dabd7b`) R-1…R-5;
    - `MA-DEC-EXP.SWITCHON.REVIEW_Report.md` (`cc1ff38e038cc83e`) RF-1…RF-4;
    - `MA-DEC-DIFF.MEASURE.CTRY_Report.md` (`2183b488cbdb5652`) §8 conditions.
  - **Measured costs per call (use these; no local figures):**
    - `MA-DEC-DIFF.MEASURE_Report_v8.md` (`f5f824378ccc4e04`): IVV/VOO Changes 22,287/16,547; Overlap 21,060; Compare 6,622/6,736/7,554;
    - `MA-DEC-DIFF.MEASURE.EXPO_Report.md` (`a387755221209033`): pairs counts;
    - `MA-DEC-DIFF.MEASURE.E1D_Report.md` (`69ede8a4d87e90e8`): Exposure stock full search 248,515;
    - `MA-DEC-DIFF.MEASURE.CTRY_Report.md`: country US 539,394;
    - the day-1/day-2 reports (`…_Report_v4stop.md`, `…_Report_v7stop.md`): XLE-size calls.
  - **Controls:** `MA-DEC-AUDIT.ML_Report.md` (`2f2965cf58afbe83`) C-1…C-16, plus C-17 (DML-1215-7).
- **C-2:** none (docs only).
- **C-4 / C-17:**
  - **No D1, no wrangler, no HTTP** except `git ls-remote` to GitHub.
  - **In the runbook:** no call to any route on the **old** proxy that is not measured.
  - **On the new proxy:** every Changes/Overlap/Compare/Exposure check **starts at the smallest fund** (XLE), then IVV/VOO (DIFF.SWITCHON.REVIEW R-1), with a stop rule taken from its measured cost.
  - **Uncached Exposure checks cost ≈ 0.25M (stock) and ≈ 0.54M (country) each.** Keep them to the minimum needed, and state the total.
  - Every D1 command uses `--command`, **never `--file` with `--remote`**.
  - Prefer `tools/d1-measure` for any read-only D1 check it can express.
- **C-5, what is no longer true since v4. Fix each one.**
  - **Date and timing:** Thu 24 Dec. Live holdings cron is `0 4 * * sun` until the holdings deploy. After it, Sun/Wed/Fri, so the first new-code cron is **Fri 25 Dec 04:00Z** (55k writes). Freeze windows: 05:50–07:10, 11:40–12:10, 17:40–18:10 and 23:50–00:10Z.
  - **Exposure switch-on:** at a day boundary, or the same day's `exposure_meter_<day>` key from the old build must be handled (R-5).
  - **Site files and stamp:** `docs/` regeneration and the stamp (`rel-20261224`) belong to the release packet. The runbook verifies them.
  - **Environment and secrets:**
    - `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`;
    - the FIRDS `OPS_INGEST_KEYS` comes from the `.map` wrapper plus `firds-local`, and only the Founder runs it;
    - S14 uses `cat` for the run secret, then `unset`;
    - the COST N is read on the day by pre-check 1d.
  - **Already live:** the 106 merges.
  - **Rollback:**
    - proxy rollback targets: the old `9253b611` is the unsafe routes, so rollback means flipping switches off, not reverting to it;
    - Pages rollback is `November-2026` `/docs` (`7cdb345`).

## What
1. **Write runbook v5 at the path above**, with a header line giving the version, date and the release HEAD it assumes (`02ab548` + the release-packet commit). It must contain:
   - every step;
   - **a route-call table:** each live call, with its route or command, worker, measured cost and source, and stop rule;
   - **day totals:** planned reads and writes, computed, against 5,000,000 / 100,000, with `d1-today` read before and after each block;
   - per-step rollback;
   - the Exposure meter handling;
   - who does what (Founder or lane).
2. **Write `claude/packets/MA-DEC-RUNBOOK5_Report.md`:**
   - what changed from v4, by step;
   - the C-5 list, checked off;
   - the day totals, with their arithmetic.

## Rules
- One commit, then push.
- **Allowed paths:** `claude/packets/MA-DEC-GOLIVE_Runbook.md`, plus this Control, Task and report, and the pinned records.
- **No D1, no wrangler, no deploy, no HTTP** except `git ls-remote` to GitHub.
- No code, `docs/`, secrets, `.env*` or key values in the runbook. No Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log.
- Stage files by name. No amend, reset, rebase, pull, force, delete or subagents.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
