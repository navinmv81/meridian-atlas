# MA-DEC-GOLIVE.C11 — Release-readiness review

```text
PACKET:   MA-DEC-GOLIVE.C11 · Control v1 c75896c6…8525 · Task v1 747a1da1…36ec (both match _Status.json)
RUN:      r-20261222T103227Z-8053 · LANE_OPENER_v4 fc17f98b…b707 (verified) · Tue 22 Dec 2026
BASE:     ec7996a = HEAD = origin/December-2026 · no locks · every sha in the Control matches
ACTIONS:  desk only. No D1, wrangler, deploy, commit or edit. HTTP: git ls-remote only. Tests ran on scratch copies outside the repo.
```

## 1. Verdict: NOT READY

**Thu 24 cannot be run from these files as they stand.** The release code, the arithmetic and the six patches are sound. The faults are in the runbook, Control, change request, CLAUDE.md and Status text. No code change is needed, so `c99256d` and `91a36af` can stay as they are.

Four faults block the release. Each would make the lane stop, roll back a correct deploy, or be unable to roll back:

| # | Fault | Effect on the day |
|---|---|---|
| **B-1** | S10 checks an "Ops Schedules view" that does not exist | A correct holdings deploy fails its own check, and the stop rule then calls for the §6.2 rollback |
| **B-2** | The switch-off patches cannot be applied one after another | The second proxy rollback fails, including all-off after any single switch-off |
| **B-3** | The proxy rollback edits two files that the Control does not allow | The lane must break its Control to roll back or to commit the rollback |
| **B-4** | S8's holdings-days change creates two false "missed run" cases | Two false sev2 cases at the 12:00 sweep; the runbook says none is expected |

Six smaller faults (E-5 to E-10) should be fixed in the same edit. After the edits, a short review of the diff is enough: everything in §4 was checked here and need not be repeated.

## 2. Blocking faults

### B-1 — S10's schedule check cannot be made
- Runbook S10, Checks: "the deploy output **and the Ops Schedules view** show `0 4 * * sun,wed,fri`", labelled 0 D1.
- The console has exactly four tabs: System Health, Cases, DQ Tickets, Drift & Budget (`App/ma-ops.js:502`). Its Health tab says "Job schedules and missed runs are checked by the Ops sweep; problems appear in Cases" (`:427`).
- S10's stop rule is "Any check fails → §6.2 holdings rollback". Opening the console would also load Cases, which is a D1 read (see E-6).
- **Edit:** check the schedule from the `wrangler deploy` output and from the Cloudflare dashboard (Workers → meridian-holdings → Triggers). Name the dashboard as the source for "4 of 5" as well.

### B-2 — The patches do not stack
- Each patch applies cleanly to `c99256d` (6 of 6). I then tried all 25 cases of a second patch on top of a single-route one. **All 25 fail**, because every patch edits the same lines and the same `SHIPPED_ON` line.
- Where this matters:
  - **§6.2 step 6:** all-off, after any one-route R-P at S5.
  - **§5.1:** all-off at the 80 % notice, after Exposure-off at 08:00.
  - **§5.1 step 1:** requires HEAD's `App/` to equal the release commit. That is false if any R-P was committed on Thu 24, so the Fri 25 rule could not be carried out at all.
- **Edit** (R-P in §6.2, §5.1 and the change request's rollback plan):
  - Before any patch, run `git restore --source c99256d -- "App/ETF Refresh/src/index.js" "App/ETF Refresh/tests/kill-switch.test.mjs"`.
  - **If any switch is already off, use all-off.** No two-route combination has been built or tested, and restoring first would otherwise turn the first route back on.
  - Replace §5.1 step 1's "HEAD's `App/` = the release commit" with this restore.
- I tested the restore: all-off then passes `git apply --check` after both Exposure-off and Changes-off.
- `MANIFEST.md` needs no edit if the runbook carries the rule.

### B-3 — The rollback writes outside the allowed paths
- R-P edits `App/ETF Refresh/src/index.js` and `App/ETF Refresh/tests/kill-switch.test.mjs`, and §6.2 says "commit both files in S18".
- The Control's "Allowed paths" and `run_profile.allowed_write_paths` list neither. They agree with each other, but both are short.
- The dispatcher would end such a run as BLOCKED with a scope violation. The lane would also be breaking "No in-session deviations".
- **Edit:** add both paths to the Control ("only by `git restore` or a MANIFEST patch, under R-P") and to `run_profile`. This needs a new Control version, Task pin and Status.

### B-4 — Two false sev2 cases at 12:00 on Thu 24
- S8 step 4 changes the holdings schedule to Sun/Wed/Fri at about 10:05Z. The sweep looks back 7 days with the **new** schedule, so it expects runs on Fri 18 and Wed 23 that were never scheduled.
- I ran the shipped `computeLateness()` (`App/Ops/src/lateness.js:235`) for Thu 24 12:00Z:

| Schedule | Result |
|---|---|
| Now (Sunday) | Sun 20 on time |
| After S8 | **Fri 18 missed** · Sun 20 on time · **Wed 23 missed** |

- `cf.meridian-holdings` is a weekly job, so each miss is a sev2 case (`ops-api.js:886`), and the Mac shows a banner.
- The runbook says the opposite: §5 row 1 expects "no new false case", and v4 §5.2 (kept in force) says Wed/Fri misses are "Not expected; if seen, check S8".
- S12's clean-up tool covers only boost, bootstrap and expbf cases, so it will not close these two.
- **Basis:** the live row's emitter (`holdings-cf`) and `observed_since` 2026-11-05 come from the MA-OCT-002b.DEPLOY read-back. I did not read D1.
- **Edit (text only):** in S8 and §5, list the two cases (`2026-12-18T04:00Z`, `2026-12-23T04:00Z`) as expected. Say they are not a stop and do not call for an S8 rollback, and name who closes them as false positives, and when.
- Setting `observed_since` in the SQL would also fix it. That changes a file in `App/`, breaks D-3 and would need a new release commit, so I do not recommend it for Thu 24.

## 3. Other faults to fix in the same edit

**E-5 — The Control forbids its own Fri 25 rule.**
- Hard limits say no D1 call or deploy "on any day but Thu 24 Dec 2026". The same Control tells the Founder to deploy a patch on Fri 25.
- The go-live packet will have ended by then, so no packet covers the "local lane" in §5.1.
- **Edit:** add the exception "the Founder's §5.1 patch deploy on Fri 25", and say whether the Founder types the commands or a lane runs them, and under which packet.

**E-6 — Live calls missing from the §4.1 table.** M4 says a call that is not in the table is not made.
- **S2:** the console always opens on **Cases** (`ma-ops.js:579`), which reads D1 before the Founder can reach Health. The inventory gives "≤ ≈ 1.2k rows" for admin routes, not measured for this call. Add a row with that basis and count it.
- **S2:** Health re-reads every 10 minutes while it is open (491 rows each). Tell the Founder to close the console after check 2.
- **S3:** the `ingest-contract` auth and validation probes are not listed. The code rejects them before any D1 read (0 rows), so they only need a row.

**E-7 — The reason given for leaving out the refused-search flood (RC-2) is wrong.** See §5. Edit runbook §4.2, the change request's risk row and the Control's RC-2 line.

**E-8 — CLAUDE.md (C-15).** These lines are false now, and S18.2 does not list them:
- Line 29 tells every local session to confirm that `git branch` shows `November-2026`. It is `December-2026`.
- Line 81 says packets run via `LANE_OPENER_v2.md`. It is v4.
- Lines 30 and 36 call `October-2026` `/docs` the rollback source. Line 36's own note says the primary rollback is `November-2026` `/docs`.
- Line 7 still says "Last updated: 2026-12-03".

**E-9 — Go-live Status title** still reads "Saturday 12 Dec (runbook v4 @ 1d58e8f)". The Founder approves from this record. Set it to Thu 24 and runbook v5.x.

**E-10 — No Thursday rule for the 80 % notice.** Thursday's worst day (4,846,224) also passes 4,000,000, but only Fri 25 has an action for the notice. Add one line: on Thu 24 after S5, the notice means all-off, using the B-2 procedure.

## 4. Control items 1–11

| # | Item | Result |
|---|---|---|
| 1 | Figures (C-1) | **Pass.** See §6 |
| 2 | Live calls (C-4, C-17) | **Fail:** B-1, E-6. No `--file` transport, no old-proxy `/api/etf-*` call, and no Drift & Budget load after S2 or on Fri 25 |
| 3 | Control, Task, Status (C-6, C-7) | **Fail:** B-3, E-5, E-9. The shas agree, and the S18 record paths are allowed |
| 4 | CLAUDE.md (C-15) | **Fail:** E-8. The runbook does export the account id |
| 5 | Stops (C-A) | **Fail:** B-1, B-4. The §4.1a stops are at least twice their expected rows. Statement counts match my own splitter: 10 / 26 / 2 / 36 / 2, and 5 / 5 for the bond files |
| 6 | Rollback | **Fail:** B-2, B-3. Every production step has a rollback, holdings is trigger-first, `9253b611` is excluded, and Pages returns to `7cdb345` |
| 7 | Release code | **Pass.** See §7 |
| 8 | DML-1222-3 decisions | RC-2: reason not sound. All-off at 80 %: right choice, blocked by B-2. L = 531,000: sound. See §5 |
| 9 | Change request | 13 changes match the runbook steps; cron count 4 of 5; three-point check reference present (`DAYS_Report` §10). Needs the B-2 and E-7 edits |
| 10 | Calendar | **Pass.** 24 Dec is a Thursday, 25 a Friday, 27 a Sunday. FIRDS `observed_since` = 2026-12-27T10:30Z for every apply time tested. Windows are respected in the block plan |
| 11 | Verdict | **NOT READY** |

## 5. The Main Lane decisions in DML-1222-3

**RC-2: leaving out the flood is acceptable as a risk, but not for the reason given.**
- **The cap is not a second limit.** The 0.2M figure already *is* 2 rows × the 100,000 requests/day cap. Citing the cap again adds no protection.
- **0.2M is too low.** A refused Changes, Overlap or Compare request first looks up the fund and its served months (`index.js:1136`, `:1143`), and only then reaches the meter. By the runbook's own figures that is about 5 + 2 = **7 rows, not 2**.

| 100,000 refused requests | At R0 = 46,382 | At the R0 gate |
|---|---:|---:|
| 2 rows each (runbook) | 4,972,606 | 5,046,224 |
| 7 rows each (diff routes) | **5,472,606** | **5,546,224** |

- So "even the flood case stays under 5M" does not hold for the diff routes, at any R0.
- It would take about 100,000 requests in one day, which is an attack or a runaway script rather than normal use. All-off answers before any D1 call, so it stops this kind of flood.
- **Recommendation:** keep the exclusion, state the 7-row figure, and have the Founder accept the risk by name at approval.

**All-off at the 80 % notice: correct.** Exposure-off alone leaves 5,039,000; all-off leaves 4,374,000. It needs B-2 fixed to work after an earlier patch.

**L = 531,000 at 08:00 UK: sound.** It recomputes. It counts the whole metered ceiling as still to come, so usage hidden by the dashboard lag is covered. Without searches, the estimated worst by 08:00 is about 414,667, so it should not trip by itself. That figure rests on the 260,000 holdings estimate, which has never been measured.

## 6. Figures recomputed (item 1)
More than 30 figures recomputed with a script; **no difference beyond rounding**.
- **Gates:** R0 margin 123,776 (gate 120,000) · W0 margin 92,869 (gate 90,000) · Block 4 310,518 (gate 310,000) · S14 −136,224 · L 531,000.
- **Totals:** unmetered 236,224 · diff 105,248 · exposure 787,909 · go-live 1,129,381 (equals the block sum) · expected day 1,201,399 · worst day 4,846,224 · Fri 25 worst 4,609,000.
- **Traced to their reports:** 248,515 (E1D) · 539,394 (CTRY) · 22,287, 16,547, 21,060, 6,622, 6,736 and 7,554 (MEASURE v8) · 1,002 (v4stop) · 786, 742 and 6,503 (W1R5) · 1,528 (BND.CHECK) · 791 (stop2) · the rehearsal sets 6, 73, 1, 25,484 and 1,012 (REH).

## 7. Release code (item 7)
- `git diff 02ab548 c99256d --stat -- App/ docs/` lists exactly D-3's seven files. `c99256d` → HEAD changes nothing in `App/` or `docs/`.
- All 11 `docs/` files equal their `App/` files. 9 × `rel-20261224` in both copies of `index.html`.
- `holdings-pipeline.js` is unchanged since `9006cbe`. The three bond file shas match S6b.

| Suite on `c99256d` | Result |
|---|---|
| ETF line | 274 / 274 |
| Ops | 0 failures |
| Corporate Atlas | 142 pass, 26 skipped, 0 fail |
| Bonds · factory | 149 / 149 · 63 / 63 |
| d1-measure | 95 / 95 |
| Boost heartbeat | 207 / 0 |
| Kill-switch on each of the six patches | 8 / 8 each, with the intended switches off |

Two tests failed in my first plain copy and passed in a proper clone: `fi-009-worker` needs git history, and d1-measure D-2 needs an upper-case letter in the path. Neither is a code fault. I did not rerun the full ETF line on each patch or rebuild the bundles; those results are RELEASE.BUILD's.

## 8. Notes (no edit required)
- **The run will end BLOCKED even if it goes well.** The dispatcher lease lasts 2 hours and the day takes about 9, so `end` will report "lease expired before end". The Main Lane should expect this and record an acceptance note.
- **C5-2 can trip on someone else's search.** Its stop is 4 rows above the expected 2,000. The meter is shared, so one visitor's search in between would cause a needless Changes-off. Running C5-2 straight after the deploy keeps the chance small.
- **`P` is used twice:** the runbook sets it to the proxy URL and MANIFEST sets it to the patch path. Do not reuse that shell for route checks after a patch.
- **Several commands exist only in runbook v4** (E1–E3, the 3b render, the S6b precondition, G3, the COST data step). Print them from `git show 1d58e8f:claude/packets/MA-DEC-GOLIVE_Runbook.md` before S0, and use D1R or D1Q wherever v4 shows D1F.

## 9. Conditions for the Founder, once the edits pass
1. Accept the refused-search flood risk by name (§5).
2. Accept that the old proxy stays open to the public from S1 to S5 (DML-1212-3/-7).
3. Confirm the Fri 25 08:00 UK check, and who runs the patch if it trips.
4. Do D-7, D-8, D-9 and D-11 on Wed 23.

## 10. Not verified
- Nothing live was read: registry rows, Worker versions, N, today's D1 usage and Access state are taken from earlier reports.
- How D1 splits the registry files remotely is still unproven; the S8 count check covers it.
- B-4 depends on the live registry row still matching the November read-back.
