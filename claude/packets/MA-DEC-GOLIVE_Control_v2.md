# MA-DEC-GOLIVE — the single December release, Thursday 24 Dec 2026 — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22 10:45Z
EXECUTED BY:  Go-live lane (Engineering Lead with Ops/Tech-Ops, ETF PL and Entities PL authority for their steps) — interactive Claude Code on the Founder's Mac via LANE_OPENER_v4.md; the Founder present for every [F] and [F+L] step
APPROVED BY:  Founder — this packet's Start Approval is the release approval (DML-1204-5), given only after the C-11 readiness review (MA-DEC-GOLIVE.C11) passes
PACKET:       MA-DEC-GOLIVE · Control v2 (supersedes v1, Sat 12, stopped: stop1/stop2) · usage class heavy · production deploys and D1 writes
```

## The runbook is the procedure
- **Runbook:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` **v5.3** at `ec7996a`, sha256 `a2acba67cd3e3d96523e12e64353fb22e7433d73b5e641191408e9e942736d61`.
  - Every step, command, check, stop rule, rollback and record comes from it. Follow it **in order**.
  - **Nothing in this Control relaxes it.**
- **Change request:** `claude/packets/MA-DEC-GOLIVE_Change_Request.md`, sha256 `31d399a0e664bbf5a3766180bd43cbd52473ed9d6a4e8df7349ab362caef2258`.
- **Release code:**
  - release commit `c99256d` (Changes, Overlap, Compare and Exposure stock + country on; stamp `rel-20261224`);
  - switch-off patches and MANIFEST at `91a36af` (`claude/packets/golive-patches/MANIFEST.md`, sha256 `2c3d83f9dee1ab8f8a2a43256f035c903ad4a39968572a4f139c852a9c7b48cd`).
- **Release HEAD:** `ec7996a` or a later commit that changes only Main Lane records. On the day, S0.1/D-2/D-3 decide.

## Decisions that bind the day (Decisions Log)
- **DML-1221-2:**
  - go-live Thu 24, fallback Thu 31;
  - first new-code holdings run = the Fri 25 04:00Z cron;
  - FIRDS Sun 27 11:00Z.
- **DML-1221-9 / DML-1222-1:**
  - R0 gate **120,000**;
  - worst day **4,846,224**;
  - S14 **off** (its read gate cannot pass).
- **DML-1222-3:**
  - **RC-2:** refusal reads are ≈ 2 meter-row probes. The [DAYS] 0.2M flood allowance is excluded from the worst day. The reason and the bound are stated in runbook §4.2. A refused-request flood would also be bounded by the Workers Free 100,000 requests/day cap.
  - **Fri 25:**
    - the Founder checks the Cloudflare D1 usage page at **08:00 UK**;
    - reads above **L = 531,000** → apply the D-12 **Exposure-off** patch;
    - on Cloudflare's 80 % notice → apply the tested **all-off** patch;
    - the steps are in runbook §5.1.

## Hard limits (stop, do not improvise)
- **Timing:**
  - no D1 call or deploy during 11:40–12:10, 17:40–18:10, or after 23:50 UTC;
  - not on any day but **Thu 24 Dec 2026**.
- **Stops:**
  - on any STOP in the runbook, stop and tell the Founder;
  - roll back only as runbook §6 says;
  - no retry of a refused or failed live call.
- **Prohibited:**
  - no `--remote --file`;
  - no `/api/etf-*` call on the old proxy;
  - no Drift & Budget load after S2 on Thu 24 or on Fri 25;
  - no `rollback 9253b611`.
- **Founder only:** every key, secret, Pages, Access, LaunchAgent and signed-in-console step. The lane never reads `.env*` or prints a secret.
- **Never** `git add` `13F Seed/gleif-seed.js`. Use `git add` with named paths only.

## Records (runbook S18)
The lane writes:
- the Release Ledger December rows;
- the CLAUDE.md day-of edits listed in S18.2;
- `claude/packets/MA-DEC-GOLIVE_Report.md` (S18.4).

Then it commits and pushes `December-2026`. The Main Lane writes the Decisions Log and Status.

## Rules
- **Allowed paths:** `claude/Release_Ledger_December_2026.md`, `CLAUDE.md`, `claude/packets/MA-DEC-GOLIVE_Report.md`, plus this Control and Task.
- **Production actions:** only those the runbook names.
- **No in-session deviations.** If the runbook is wrong or a check cannot be made, stop and ask the Founder. The Founder decides with the Main Lane.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
