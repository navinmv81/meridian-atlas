# MA-DEC-GOLIVE — the single December release, Thursday 24 Dec 2026 — Control v4

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22 12:50Z
EXECUTED BY:  Go-live lane (Engineering Lead with Ops/Tech-Ops, ETF PL and Entities PL authority for their steps) — interactive Claude Code on the Founder's Mac via LANE_OPENER_v4.md; the Founder present for every [F] and [F+L] step
APPROVED BY:  Founder — this packet's Start Approval is the release approval (DML-1204-5), given only after the re-review MA-DEC-GOLIVE.C11C passes
PACKET:       MA-DEC-GOLIVE · Control v4 (supersedes v3, NOT READY at C11B; v2 NOT READY at C-11; v1 Sat 12, stop1/stop2) · usage class heavy · production deploys and D1 writes
```

## The runbook is the procedure
- **Runbook:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` **v5.5** at `b3c8921`, sha256 `bb85fb58217c654841df14117077b0a2dbc30402d95b9c897458813ba49dcc93`.
  - Every step, command, check, stop rule, rollback and record comes from it. Follow it **in order**.
  - It is self-contained: no command is taken from v4.
  - **Nothing in this Control relaxes it.**
- **Change request:** `claude/packets/MA-DEC-GOLIVE_Change_Request.md`, sha256 `bff409e0f16024b8c6c36352e4d1a37dc69555e272d1e8f6986e171d195bc549`.
- **Release code:**
  - release commit `c99256d` (Changes, Overlap, Compare and Exposure stock + country on; stamp `rel-20261224`);
  - switch-off patches and MANIFEST at `91a36af` (`claude/packets/golive-patches/MANIFEST.md`, sha256 `2c3d83f9dee1ab8f8a2a43256f035c903ad4a39968572a4f139c852a9c7b48cd`).
- **Release HEAD:** `b3c8921` or a later commit that changes only Main Lane records. On the day, S0.1/D-2/D-3 decide.

## Decisions that bind the day (Decisions Log)
- **DML-1221-2:**
  - go-live Thu 24, fallback Thu 31;
  - first new-code holdings run = the Fri 25 04:00Z cron;
  - FIRDS Sun 27 11:00Z.
- **DML-1222-1/-3/-4/-6:**
  - R0 gate **120,000**; worst day at the gate **4,847,442**;
  - S14 **off**;
  - B-1 the schedule is checked in the Cloudflare dashboard;
  - B-2 R-P restores first, then applies one patch; any switch already off means all-off;
  - B-4 two expected sev2 holdings cases (Fri 18, Wed 23), not a stop; the Founder closes them on Sat 26;
  - E-10 on Thu 24 after S5, Cloudflare's 80 % notice means all-off.
- **RC-2, a risk the Founder accepts by name at release approval:** a refused request reads ≈ 5 rows per fund symbol before the meter (Changes ≈ 7, Overlap ≈ 12, a three-fund Compare ≈ 17). A flood of 100,000 refused requests could read **up to ≈ 1.7M**. That is excluded from the worst day: it needs an attack or a runaway script, and all-off answers before any D1 call. Runbook §4.2.
- **After the go-live lane ends** (Thu 24 evening and Fri 25), any patch runs under the standby packet **MA-DEC-GOLIVE.RP25** (a second one under **MA-DEC-GOLIVE.RP25B**, all-off only), not this one. **The Founder approves RP25 only after this packet's session has ended**, never at release approval (runbook §5.1).

## Hard limits (stop, do not improvise)
- **Timing:**
  - no D1 call or deploy during 11:40–12:10, 17:40–18:10, or after 23:50 UTC;
  - this packet runs only on **Thu 24 Dec 2026**.
- **Stops:**
  - on any STOP in the runbook, stop and tell the Founder;
  - roll back only as runbook §6 says;
  - no retry of a refused or failed live call.
- **Prohibited:**
  - no `--remote --file`;
  - no `/api/etf-*` call on the old proxy;
  - no Drift & Budget load after S2;
  - close the Ops console after S2 check 2;
  - no `rollback 9253b611`.
- **Founder only:** every key, secret, Pages, Access, LaunchAgent and signed-in-console step. The lane never reads `.env*` or prints a secret.
- **Never** `git add` `13F Seed/gleif-seed.js`. Use `git add` with named paths only.
- **The dispatcher lease (2 h) will expire during the ≈ 9 h sitting.** `end` may report it. That is expected; the Main Lane records acceptance.

## Records (runbook S18)
The lane writes:
- the Release Ledger December rows;
- the CLAUDE.md day-of edits listed in S18.2;
- `claude/packets/MA-DEC-GOLIVE_Report.md` (S18.5).

Then it commits and pushes `December-2026`. The Main Lane writes the Decisions Log and Status.

## Rules
- **Allowed paths:**
  - **records:** `claude/Release_Ledger_December_2026.md`, `CLAUDE.md`, `claude/packets/MA-DEC-GOLIVE_Report.md`;
  - **R-P only** (runbook §6.2, by `git restore --source c99256d` or one MANIFEST patch): `App/ETF Refresh/src/index.js`, `App/ETF Refresh/tests/kill-switch.test.mjs`;
  - plus this Control and Task.
- **Production actions:** only those the runbook names.
- **No in-session deviations.** If the runbook is wrong or a check cannot be made, stop and ask the Founder. The Founder decides with the Main Lane.
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
