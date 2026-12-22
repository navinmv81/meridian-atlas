# MA-DEC-GOLIVE.PREP3 — Report

```text
PACKET:   MA-DEC-GOLIVE.PREP3 · Control v1 c251dbb6…69d2 · Task v1 dd34d6b7…8d3e (both match _Status.json)
RUN:      r-20261222T091520Z-7dc2 · LANE_OPENER_v4 fc17f98b…b707 (verified) · Tue 22 Dec 2026 · Builder lane
BASE:     f6b4ff7 = HEAD = origin at the start; no locks; six pinned records match
ACTIONS:  desk only. No D1, wrangler, deploy or route call. HTTP: git to GitHub only. No code, tools/ or docs/ change.
```

## 1. Result
All 12 Control items are done. **R0 gate stays 120,000; worst day 4,846,224 (≤ 4,850,000).**

**One point for the readiness review: refusal reads (RC-2, item 6).**
- The proxy's meter refusal reads only meter-row key probes, about 2 rows. By the Control's rule I dropped the [DAYS] "≤ 0.2M".
- But that 0.2M *was* those probes: 2 rows × 100,000 requests a day (`MA-DEC-ETF.EXPOSURE3_Report.md` D6). Dropping it means the worst day does not cover a flood of refused requests.
- With the full 0.2M, the worst day is **5,046,224** at the R0 gate, over 5M. It is 4,972,606 at R0 = 46,382, and stays under 5M only while R0 ≤ 73,776.
- The other branch of the rule (add 0.2M) would have failed the 4,850,000 limit and stopped this packet. The Main Lane or the C-11 reviewer should confirm the choice. Runbook §4.2 states it in full.

| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-GOLIVE_Runbook.md` (v5.3) | `a2acba67cd3e3d96523e12e64353fb22e7433d73b5e641191408e9e942736d61` |
| `claude/packets/MA-DEC-GOLIVE_Change_Request.md` | `31d399a0e664bbf5a3766180bd43cbd52473ed9d6a4e8df7349ab362caef2258` |
| `CLAUDE.md` | `c1a0c2cdfb7a155fd1f2f603289119f5c57c4a9b4dc765bb6726f37a606e291e` |

## 2. Control item → place
| Item | Runbook line(s) |
|---|---|
| 1 rehearsal figures, stops, floor 50 | §4.1 from :424 (C8-1 :452, C4-4 :456, C6b-1 :474, C7-1 :477, C10-1 :478); §7.1 :774 |
| 2 C-A stops, one row per apply and rollback | §4.1a :482; rollback totals :514 |
| 3 step and day totals | C7-1 :477; §4.2 :524; margins :565; §4.3 :583; S14 :371 and :597; S17 |
| 4 S8 statement count | :257 and the S8 stop rule |
| 5 Fri 25 rule | :668 (act-line :673, patch :683); watch row :633 |
| 6 RC-2 | :546 |
| 7 RC-3; RC-4 | :635 and the Fri–Sun rows; :591 |
| 8 D-3; dates; header | :150; :153, :612, :754, :774; :4 |
| 9 change request | separate file; written with the `/change-request` skill |
| 10 CLAUDE.md | one line changed (Current Sprint Packet); the Main Lane's date edit is kept; day-of edits listed at :384 |
| 11 self-check | §6 below |
| 12 commit and push | §7 below |

## 3. Changed numbers
Computed with `node nums.mjs 2503 7766` and `node bond.mjs` (session scratch; the arithmetic is written out here).

| Figure | v5.2 | v5.3 | Arithmetic |
|---|---:|---:|---|
| S7 expected | — | 1,408 | M-5 1,012 + apply 284 + Q3 growth 4 + Q4 growth 108 |
| S7 step total | 1,100 | 1,800 | 1,408 + margin; 1,692 with the apply at its own stop |
| S8 expected / total | — / 250 | 167 / 250 | 36 + 0 + 15 + 39 + 3 + 72 + 2; total kept |
| S6b expected / total | — / 35,000 | 28,158 / 35,000 | 2,332 + 11,576 + 2,503 + 11,747; total kept (30,661 with all applies at their stops) |
| Unmetered go-live | 235,524 | 236,224 | + 700 (S7) |
| Go-live reads | 1,128,681 | 1,129,381 | 236,224 + 105,248 + 787,909; equals the block sum |
| Expected day | 1,200,699 | 1,201,399 | 72,018 + 1,129,381 |
| Worst-day base | 4,554,524 | 4,555,224 | 236,224 + 3,945,000 + 374,000 |
| Worst day at the gate | 4,845,524 | 4,846,224 | 120,000 + 4,555,224 + 171,000 |
| R0 margin / gate | 124,476 / 120,000 | 123,776 / 120,000 | 4,850,000 − 4,726,224 |
| Block 5 / still to come | 48,715 / 48,782 | 49,415 / 49,482 | 9,559 + 35,000 + 3,056 + 1,800; + 37 + 30 |
| Block 4 gate | 311,218 (311,000) | 310,518 (310,000) | 4,850,000 − 3,945,000 − 49,482 − 374,000 − 171,000; account at the R0 gate 306,742 |
| Block 4 background allowance | — | 123,258 − R0 | 310,000 − 186,742 − R0; expected 18,816 measured rate, 75,319 *est.* |
| S14 read gate | −135,524 | −136,224 | 4,850,000 − 4,555,224 − 171,000 − 260,000 |

**Post-apply expected figures.** Jobs post-check ≤ 72 (18 × 2 + 18 events × ≤ 2) · DAYS post-check 2 (3 after a rollback) · bond post-check 11,747 (11,576 + 171) · Q3 269 · Q4 ≤ 116 (8 + 36 header months × 3; 36 = 4 funds × 9 months from 2026-04 to 2026-12).

## 4. C-A table
| Statement | Expected rows | Stop | 2 × seeks (old rule) |
|---|---:|---:|---:|
| Registry and DAYS applies (38 statements) | ≤ 2 | 50 | 2–4 |
| Registry and DAYS rollbacks (38) | ≤ 6 | 50 | 6–12 |
| COST delete, N = 8 | 799 | 1,598 | — |
| COST R3, N = 8 | 16 | 50 | — |
| ptotal apply 1 / 2 / 3 / 4 / 5 | 577 / 573 / 586 / 600 / 167 | 1,154 / 1,146 / 1,172 / 1,200 / 334 | 80 ×4 / 22 |
| ptotal rollback 1 / 2 / 3 / 4 / 5 | 1,437 / 1,700 / 2,078 / 2,001 / 550 | 2,874 / 3,400 / 4,156 / 4,002 / 1,100 | 80 ×4 / 22 |
| UIT apply | 284 | 568 | 24 |
| UIT rollback | 4 | 50 | 8 |

- Every expected figure is an upper bound at or below half its stop, so a correct statement does not trip it. The runbook table also covers the meter reset, the hold switch and COST R1.
- **Bond counts** come from a local load of `offer-apply-run1/2.sql` with the `bond_issuance` guards removed: 11,576 facts, 1,990 in tranche 0, 7,253 for the 171 filings. 11,576 and 1,990 + 2 × 171 = 2,332 both equal D1's measured reads. The rollback figures equal rehearsal §6.

## 5. Fri 25 act-line
```text
L = 4,850,000 − (metered ceiling 3,945,000 + Ops 74,000 + site 300,000) = 531,000
```
- **Sources:** runbook §5.1 table. Holdings (04:00Z) and enrich (06:00, 06:50Z) are over by 08:00. Ops and site are counted for a full day, which covers the dashboard's lag.
- **False trips:** without metered use, worst reads by 08:00 are 414,667. The rule is deliberately strict because the page does not show how much was Exposure.
- **Other times:** L is unchanged for any check from 07:30Z on.
- **Found while computing:** at the 80 % notice (4,000,000), Exposure off alone still leaves a worst case of 5,039,000. The runbook names the tested **all-off** patch for that case (4,374,000). This goes slightly beyond the Control's wording, so please confirm it.

## 6. Self-check
- `grep` for "seek count", **B** rows, "Wed 23" rehearsal, 311,000, 124,476, 135,524, 4,554,524, 4,845,524, 235,524, 1,128,681, 1,200,699, 48,715, 48,782: found only in the v5.2/v5.1 history lines of the header.
- Two "1,100" remain and are right: the stop of ptotal rollback 5, and the old M-5 limit in the results table.
- Also corrected: S8 said 14 and 39 statements (now 10 and 26); the §5 end-of-day row said ≈ 1.17M (now ≈ 1.20M).
- `git diff 02ab548 c99256d --stat -- App/ docs/` = the seven D-3 files. `git diff c99256d HEAD --stat -- App/ docs/` is empty.
- O-2 is closed as "keep D1R/D1Q", because this packet may not touch `tools/`.

## 7. Not verified, and commit
- **No D1 figure exists yet** for any apply or rollback, 3b, E4 or R3. The expected rows are bounds from plans and keys; reads D1 may add for a write are not in a plan.
- **A refusal's rows_read** comes from the code, not from a D1 measurement.
- **The dashboard's 25–30 min lag** is assumed equal to `d1-today`'s.
- **Commit:** the runbook, change request, CLAUDE.md, this packet's Control, Task and report, and the six pinned records, by name. Main Lane records and `13F Seed/gleif-seed.js` are not staged.
