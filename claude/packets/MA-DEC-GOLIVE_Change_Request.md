# Change Request: MA-DEC-GOLIVE, the December go-live
**Requester:** Program Orchestrator (December Main Lane) | **Date:** Tue 22 Dec 2026 | **Priority:** High
**Status:** Pending Approval. Nothing here has been run.

Written by MA-DEC-GOLIVE.PREP3 (DML-1222-1/-2) with the `/change-request` skill, as CLAUDE.md requires; corrected by MA-DEC-GOLIVE.PREP4 after the C-11 review (DML-1222-4). The steps, stop rules and figures are in `claude/packets/MA-DEC-GOLIVE_Runbook.md` v5.4 (S-numbers and § below refer to it). Approving this request does not start any step: each runs only under the Founder-approved MA-DEC-GOLIVE Control.

## Description
One release on **Thu 24 Dec 2026**, about 07:20–16:15Z (fallback Thu 31). It moves the public site to the December build, deploys five Workers, applies four D1 data changes, changes one cron, reinstalls two local jobs and puts four Ops endpoints behind sign-in.

- **Release commit:** `c99256d` on `December-2026` (7 files, runbook D-3). Later commits must not touch `App/` or `docs/`.
- **Switch-off patches:** `91a36af`, `claude/packets/golive-patches/`.

## Business justification
- **Protects the site from its read limit.** The live proxy (`9253b611`) answers comparison routes with no read limit; on 12 Dec those routes read about 861M rows and D1 refused every query for the rest of the day. The new proxy caps and meters them.
- **Fresher data within the write limit.** Holdings load three times a week instead of once.
- **Adds features:** Changes, Overlap, Compare and Exposure (stock and country) on the ETF tab; bond document counts and "Proceeds, whole deal".
- **Closes public access** to four Ops metric endpoints and to `/api/ops-health`.

## Impact analysis
| Area | Impact | Details |
|---|---|---|
| Users | Medium | Public site visitors get the new front end. For about 10 minutes a browser may mix old and new files. From S1 to S5 (about 08:45–12:10Z) the new site still talks to the old proxy |
| Systems | High | GitHub Pages, 5 Workers, D1 `meridian-etf`, 1 cron expression, 2 LaunchAgents, Cloudflare Access |
| Processes | Medium | Account read figures come from the Cloudflare dashboard after S13. Drift & Budget stays closed on Thu 24 (after S2) and Fri 25 |
| Cost | None | Stays on Workers Free. Planned: 1,130,599 rows read, 325 written. Worst day at the start gate (R0 = 120,000): 4,847,442 of 5,000,000 reads, not counting a flood of refused searches (risk table) |

## The changes, one by one
| # | Change (step) | Impact | Risk | Verification | Rollback |
|---|---|---|---|---|---|
| 1 | **Pages source** `November-2026` → `December-2026` `/docs` (S1, Founder) | Public site | Low | 11 files match `docs/` by sha256; `.nojekyll` 200; 9 × `rel-20261224` | Pages → `November-2026` `/docs` (`7cdb345`) |
| 2 | **meridian-ops** deploy (S2) | Console, heartbeats | Medium | Health 200; anonymous admin 302; ingest without key 401 | `wrangler rollback d9c3c386-e6e1-45bd-afd9-26cc3a06d409` |
| 3 | **Secret** `OPS_INGEST_KEYS`: 7 → 8 entries, adds `firds-local` (S3, Founder only) | Job heartbeats | Medium: a bad map locks out emitters | Key names and counts; each old emitter still authenticates | `wrangler rollback <ops-v1>` |
| 4 | **D1 registry**: job records (10 + 26 statements) and holdings days (2) (S8) | Ops lateness checks. **Two false "missed run" cases are expected** at 12:00 on Thu 24 (holdings, Fri 18 and Wed 23); the Founder closes them on Sat 26 or later | Low | Statement count 10 / 26 / 2; `done` = 1, `events` = 1 | Registry rollback (36) and holdings-days rollback (2) |
| 5 | **meridian-entities-enrich** deploy (S9) | 06:00 / 06:50Z jobs | Low | `env.OPS` bound; Fri 25 06:00Z run | `wrangler rollback <version recorded at S9>`; only after holdings is back on Sundays |
| 6 | **LaunchAgents**: FIRDS seed and boost runner reinstalled from `scripts/`; boost stays paused (S11, Founder) | Local weekly job | Low | `plutil` shows the new path; status scripts | Reinstall with `SEED_SCRIPT_REL` / `RUN_SCRIPT_REL` set to the old path |
| 7 | **D1 COST migration**: delete N stranded month headers, N read on the day (S4) | Holdings held until S10 | Medium: the only delete of existing rows | `changes` = N; hard gate 3a = 0, 3b = 0, 3c = 1c | R3 restore from the backup taken in step 1b |
| 8 | **meridian-proxy** deploy: Changes, Overlap, Compare, Exposure stock and country **on** (S5) | ETF tab; the largest reader | High | 14 checks, smallest first, each with a read stop; meter rows | **Restore the two files to `c99256d`, then one switch-off patch** (below). **Never `rollback 9253b611`** |
| 9 | **meridian-entities-api** deploy (S6) | Look-through, bonds | Medium | 3 look-through calls as before; `totals.documents` present | `wrangler rollback e35d7c55-013f-4bf5-8bb2-a7d75fe60eca`, only before S10 |
| 10 | **D1 bond rows**: insert 171 `proceeds_total` rows (S6b) | Bond pages | Low | `[40,40,40,40,11]`; post-check 171 / 89 | `ptotal-rollback.sql`, same vector |
| 11 | **D1 UIT links**: `series_id` on 4 rows (SPY, QQQ, DIA, MDY) (S7) | Exposure back-fill from Sat 26 | Low | `changes` = 4; Q1–Q4 | `ma-dec-hld-uit-link-rollback.sql`, `changes` = 4 |
| 12 | **meridian-holdings** deploy **and cron** `0 4 * * sun` → `0 4 * * sun,wed,fri` (S10) | Holdings data; first run unattended, Fri 25 04:00Z | High | Deploy output and Cloudflare dashboard (meridian-holdings → Triggers) show the new expression; 4 of 5 triggers, same dashboard; `/run` 401 | Runbook §6.2: old trigger first, then `rollback b12dc029-1da4-44be-925d-e459b8fc049b`, then the COST data step |
| 13 | **Access**: 4 Ops GET paths behind sign-in (S13, Founder) | Anonymous readers get 302 | Low | 4 × 302; ingest still 401 | Remove the 4 paths |

**Cron count:** stays **4 of 5** (holdings 1, entities-seed 1, entities-enrich 2). Change 12 edits an expression and adds no trigger. Three-point check: `MA-DEC-HLD.DAYS_Report.md` §10, reviewed in `MA-DEC-HLD.DAYS.REVIEW_Report.md`.

**Not in this change:** the manual holdings run (S14), the case clean-up (S12, from Mon 28), a manual FIRDS run (S16), `meridian-control`.

## Risk assessment
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Account passes 5M reads; D1 fails for everyone until 00:00Z | L | H | Start gate R0 ≤ 120,000; Block 4 gate 310,000; a stop on every call; meters in the proxy |
| Someone uses the old comparison routes between S1 and S5 | L | H | Accepted (DML-1212-3/-7); nobody on the team opens the ETF tab before S5 |
| A flood of refused searches is outside the worst-day figure. A refused Changes request reads about 7 rows (fund and month look-ups come before the meter); Overlap about 12, a three-fund Compare about 17 | L | H | Runbook §4.2 RC-2. 100,000 refused requests read about 0.7M rows (up to 1.7M on Compare): the worst day would be 5,547,442 at the R0 gate. It needs an attack or a runaway script; all-off answers before any D1 call. **The Founder accepts this risk by name at release approval** |
| First new-code holdings run (Fri 25) reads more than the 260,000 estimate | M | M | Founder checks at 08:00 UK; act-line 531,000; above it, a lane applies the patch under the standby packet MA-DEC-GOLIVE.RP25 (runbook §5.1) |
| Cloudflare's 80 % notice arrives on Thu 24 after S5 | L | H | All-off patch (runbook S5); the day then stays at or below 4,594,482 |
| A correct statement trips its own stop and causes a needless rollback | L | M | Stops are 2 × expected rows, floor 50 (runbook §4.1a) |
| D1 splits a multi-statement file wrongly | L | M | Statement count checked after each registry file |
| Session stops between S4 and S10 | L | H | Hold switch and same-day holdings-days rollback (runbook §6.3) |
| Country search bound is no longer proven after Fri 25 04:00Z | M | M | New served-set check before relying on it; country-off patch ready |

## Implementation plan
| Step | Owner | Time (Thu 24, UTC) | Depends on |
|---|---|---|---|
| Readiness review (C-11), then release approval | Reviewer; Founder | before Thu 24 | this request, runbook v5.4 |
| S0 checks and go / no-go | Lane, Founder present | 07:20–08:40 | R0 ≤ 120,000, W0 ≤ 90,000 |
| S1 → S2 → S3 | Founder, lane, Founder | 08:45–10:00 | S0 |
| S8 → S9 → S11 | Lane; Founder for S11 | 10:05–10:55 | S3 |
| S4 (holdings held) | Lane | 11:00–11:30 | S0.8 `ok` = 1 |
| Freeze: nothing runs | all | 11:40–12:10 | |
| S5 | Lane | 12:10–13:15 | S2, S4; account ≤ 310,000 for the Exposure checks |
| S6 → S6b → S6c → S7 | Lane; Founder decides at S6c | 13:15–14:10 | S4 |
| S10 (hold ends) → S15-lite → S13 | Lane; Founder for S13 | 14:10–15:00 | S5, S6, S8, S9 |
| S17 keep or roll back; S18 records | Founder and lane | 15:00–16:15 | all |

## Communication plan
| Audience | Message | Channel | Timing |
|---|---|---|---|
| Founder | Go / no-go figures; each Founder step; the S6c and S17 decisions | Go-live session | During the day |
| Founder | Check D1 reads against 531,000 at 08:00 UK; above it, start the standby packet MA-DEC-GOLIVE.RP25 | Runbook §5.1 | Fri 25 Dec |
| Founder | Close the two expected holdings cases as false positives ("schedule change S8, DML-1222-4") | Ops console, Cases tab | Sat 26 Dec or later |
| Main Lane | Release report, versions, rollback ids | Release Ledger, Decisions Log | S18 |
| Site visitors | None: no planned downtime | n/a | n/a |

No training is needed. The Founder's own steps are written out in the runbook.

## Rollback plan
- **Trigger:** any stop rule in the runbook; a failed check at S17; on Fri 25, reads above the act-line.
- **One change:** use its row in the table above.
- **Proxy** (runbook §6.2 R-P). The patches do not stack, so every rollback starts with
  `git restore --source c99256d -- "App/ETF Refresh/src/index.js" "App/ETF Refresh/tests/kill-switch.test.mjs"`,
  then applies **one** pre-tested patch: check its sha256 against `MANIFEST.md`, apply, run the kill-switch test, deploy.
  **If any switch is already off, the patch is `all-off`**; otherwise it is the failing route's.
  Patches: `changes-off`, `overlap-off`, `compare-off`, `exposure-off`, `country-off`, `all-off`. Version `9253b611` is **not** a rollback target: it brings back the unlimited routes and the open `/api/ops-health`.
- **Everything:** runbook §6.2, in order. Holdings trigger, holdings code, COST data step, holdings-days registry, proxy all-off, entities-api, bond rows, then the rest; Pages last among the public parts.
- **Point of no return:** none that is hard. After S10, never roll back the readers alone.
- **Reads:** the planned rollbacks of S4, S6b, S7 and S8 together read about 19,600 rows, inside the 150,000 kept free.
- **Verification:** the post-check of each rolled-back step, the deployments list of each Worker, and runbook §6.2.

## After the change
- Watch list: runbook §5 (Thu 24 12:00 two expected holdings cases, Fri 25 first holdings run, Sat 26 first back-fill, Sun 27 first FIRDS run).
- First signed-in Drift & Budget load: Sat 26 or later, about 171,000 reads, recorded.

## Approvals required
| Approver | Role | Status |
|---|---|---|
| C-11 readiness reviewer | Independent review | Pending |
| Founder | Release approval, naming the refused-search flood risk. Separately, **on Thu 24 after the go-live lane has ended**: start approval of MA-DEC-GOLIVE.RP25 (standby, covers Thu 24 evening and Fri 25). For a second trigger: start approval of MA-DEC-GOLIVE.RP25B (standby, all-off only), only after RP25 has ended | Pending |
