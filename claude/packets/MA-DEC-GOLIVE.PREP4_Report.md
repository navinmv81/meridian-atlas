# MA-DEC-GOLIVE.PREP4 — Report: C-11 fixes, runbook v5.3 → v5.4

```text
PACKET:   MA-DEC-GOLIVE.PREP4 · Control v1 dc28ec77…8e3f · Task v1 06cd587c…9028 (both match _Status.json)
RUN:      r-20261222T110857Z-4833 · LANE_OPENER_v4 fc17f98b…b707 (verified) · Tue 22 Dec 2026
BASE:     ec7996a = HEAD = origin/December-2026 at the start · no locks · the five pinned shas match
ACTIONS:  desk only. No D1, wrangler, deploy, route call or code edit. HTTP: git only.
```

## 1. Result
Every finding assigned to this packet is fixed in the text. The R0 gate stays **120,000**; the worst day at that gate is **4,847,442** (limit 4,850,000, 2,558 to spare). `App/`, `docs/`, `tools/`, MANIFEST and the patches are untouched.

**Two source figures in the Control did not hold when I re-read the code.** I wrote what the code shows; please confirm both in the re-review:
1. **S3 probes are not all 0 D1.** The 3 `auth` probes and 14 invalid bodies are (rejected at `App/Ops/src/ops-api.js:704`, `:708–716`). The last `validation` probe is a valid event for an unregistered job: it reaches the registry read at `:721` and gets 422 at `:728`. That is ≤ 2 rows each, ≤ 16 for 8 emitters. Counted.
2. **"≈ 7 rows" per refused request is right for Changes only.** The look-ups are ≈ 5 rows **per symbol**, up to 3 symbols (HARDEN.REVIEW §4, `:99–100`). By that figure Overlap is ≈ 12 and a three-fund Compare ≈ 17, so 100,000 refused requests could read up to **1.7M**, not only 0.7M. The runbook and the change request state both. **The Founder's risk acceptance should name the higher figure too.**

| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-GOLIVE_Runbook.md` (v5.4) | `fd13658fb914b0939fee35043d102dbb0ceeaab3e827adbaa8db34fbd51fb14d` |
| `claude/packets/MA-DEC-GOLIVE_Change_Request.md` | `8f59dc5cf9f871d3b076ef6a375ac5317b647f5d305fb6f7177e67f747e37d27` |
| `CLAUDE.md` | `447cd9fd11dd1f6a64c596ea6c55fcb91f897c890bc4ef9909b1fad5cecd6d22` |

## 2. Finding → line
Runbook lines unless marked CR (change request) or CLAUDE.md.

| Finding | Lines |
|---|---|
| **B-1** schedule check from the deploy output and dashboard; no Ops console | 437, 569 · CR 41 |
| **B-2** restore, then one patch; any switch off → all-off | 879–895 (rule and block), 856, 368, 382, 771, 784–785 · CR 37, 89–93 |
| **B-4** two expected sev2 cases, who closes them and when | 308, 726, 733, 799 · CR 33, 80 |
| **E-5** standby packet MA-DEC-GOLIVE.RP25; Founder types no deploy command | 781–787 · CR 54, 79, 107 |
| **E-6** Cases read, S3 probes, console closed after check 2, totals | 280, 282, 296, 538–541, 620, 662, 680 onwards · CR 25 |
| **E-7** refused request, accepted risk, old cap argument removed | 639 onwards (RC-2) · CR 53 |
| **E-8** | CLAUDE.md 7, 29, 30, 36, 81 only |
| **E-10** 80 % notice on Thu 24 → all-off | 381, 792 · CR 55 |
| **§8 (b)** C5-2 straight after the deploy, and why | 367 |
| **§8 (c)** `PATCH` instead of `P`; use the runbook's block | 894 |
| **§8 (d)** 2-hour lease | 482 |
| E-9, Control parts of B-3, E-5, E-7 | Main Lane; not edited here |

## 3. §8 (a): commands that were only in v4, now written out
Source: `git show 1d58e8f:claude/packets/MA-DEC-GOLIVE_Runbook.md` (39daa64c…b864).

| Command | v5.4 line |
|---|---|
| Expected suites list | 201 |
| E1, E2, E3 (E3 = R0b of the rollback file) | 225 |
| 1c read | 239 |
| E4, E5 with their renders | 241 |
| S1 11-file loop | 264 |
| 3a, 3b render, 3c | 353 |
| S6b precondition ×2 and post-check | 398, 404 |
| S6c bond decision and row-absent check | 417 |
| G3 | 426 |
| S11 FIRDS and boost commands | 321 |
| S12 pre-check, apply, post-check, rollback (D1F → D1Q) | 459 |
| Ops cases table and `sweep_stale` switches | §5.2, from 799 |
| First-run read (v4 S15 table, dates moved to Fri 25) | 814 |
| Holdings trigger rollback (`git archive … tar`) | 852 |
| COST data step R0, R0b, R1, R2 | 868 |
| Checks after a full rollback; data left behind | 897 |
| Hold off (clear the switch); §6.4 triggers and options | 909, 913 |

- **Not exact copies:** E4, E5, R1 and R2 had no typed command in v4 (it described them or pointed to the SQL file). They are the file's statements wrapped in D1R.
- **v4's proxy month check** in the first-run table is left out: `/api/etf-holdings-stored` has no D1 figure (C-17). Its account-writes check now uses the dashboard.
- **v4 is still named** for history, commit provenance and the January follow-up list. No command depends on it.

## 4. Changed numbers
Command: `node calc.mjs` (scratch). Its inputs and results:

```text
S2          = 491 + 171,000 + 2 + 1,200 (Cases, est.) + 2 (budget-risk)                      = 172,695   (was 171,493)
S3          = 8 emitters × 2                                                                = 16        (was 0)
unmetered   = 11,133+172,695+16+250+3,866+37+9,559+35,000+3,056+1,800+10+20                 = 237,442   (was 236,224)
go-live     = 237,442 + 105,248 + 787,909                                                   = 1,130,599 (was 1,129,381)
expected day= 72,018 + 1,130,599                                                            = 1,202,617 (was 1,201,399)
base        = 237,442 + 3,945,000 + 374,000                                                 = 4,556,442 (was 4,555,224)
worst day   = R0 + 4,556,442 + 171,000; at R0 = 120,000                                     = 4,847,442 (was 4,846,224)
R0 margin   = 4,850,000 − 4,556,442 − 171,000                                               = 122,558   (was 123,776; gate 120,000 kept)
Block 1     = 172,695 + 16                                                                  = 172,711   (was 171,493)
Blocks 0–3  = 11,133 + 172,711 + 250 + 3,866                                                = 187,960   (was 186,742)
Block 4 gate= 4,850,000 − 3,945,000 − 49,482 − 374,000 − 171,000                            = 310,518   (unchanged; use 310,000)
at R0 gate  = 120,000 + 187,960                                                             = 307,960   (was 306,742; ≤ 310,000)
background  = 310,000 − 187,960 − R0                                                        = 122,040 − R0 (75,658 at R0 46,382; 2,040 at the gate)
S14 gate    = 122,558 − 260,000                                                             = −137,442  (was −136,224; stays off)
flood 0.7M  : 4,847,442 + 700,000 = 5,547,442 · 46,382 + 4,727,442 + 700,000 = 5,473,824 · Fri 25: 4,609,000 + 700,000 = 5,309,000
Thu notice  : all-off 4,000,000 + 374,000 + 171,000 + 49,482 = 4,594,482 · Exposure off only: + 665,000 = 5,259,482
```
Fri 25 worst day (4,609,000), L (531,000), the write figures and W0 gate do not move.

**Beyond the Control's list:** each Drift & Budget load also calls `budget-risk` (1 row, `ops-api.js:112–117`), which the table did not show. I listed it with its 2 rows, because M4 says an unlisted call is not made.

## 5. Self-check
| Check | Result |
|---|---|
| "Schedules view", "HEAD's `App/`", "Workers cap", `LANE_OPENER_v2` | 0 hits in the three files |
| `November-2026` as the current branch in CLAUDE.md | 0 on line 29; line 35 still says it (§6) |
| Old figures | only in the runbook header's v5.3 history |
| v5.4 commands against the SQL files (stubbed, no D1) | E3, 1c, 3a, 3c, E4, R1, R2 equal the file text; 3b and E5 render; accession list has 171 |
| SQL syntax on a local empty schema | 26 of 27 parsed; the 27th (G2, unchanged text) failed only because my stub table lacks `cik` |
| All shell blocks, `zsh -n` | pass |
| B-2 in a scratch clone: each of the 6 patches first, committed and uncommitted, then all-off | 12 of 12: without the restore all-off is refused; with it, five switches off and kill-switch 8/8 |
| B-4 with the shipped `computeLateness()` | Fri 18 and Wed 23 `missed` after S8; Sun 20 on time |
| B-4 after closing | not raised again: the sweep's `dedupe_key` pre-check matches cases of any status |

## 6. For the Main Lane
1. **CLAUDE.md line 87** still says "runbook v5.3", and **line 35** still says push `November-2026`. The Control allowed only lines 7, 29, 30, 36 and 81. S18 already lists both for the go-live record.
2. **Thu 24 evening has no packet.** E-10 calls for all-off if the notice arrives after S5, but the go-live lane ends about 16:15Z and RP25 is for Fri 25. Consider letting RP25 cover Thu 24 evening too.
3. **C5-u** (35 rows of look-ups in S5) uses 5 per call; per symbol it would be about 55. The 20-row difference fits in the 2,558 spare, so I left it.
4. **Block 4 is tight at the gate.** With R0 near 120,000 only 2,040 rows of background fit before S5, so expect to skip the Exposure checks above R0 ≈ 103,000. That is the planned fallback, not a failure.
5. **Founder-typed blocks:** the setup block at the top has `# comments` on its lines. In an interactive zsh these fail unless `setopt interactivecomments` is set. It is unchanged from v5.3; I kept comments out of the new S11 blocks.

## 7. Not verified
- Nothing live was read: the registry row, dashboard layout and today's usage come from earlier reports. B-4 depends on the registry row still matching the November read-back.
- The Cases read (≤ 1,200) is an inventory estimate, not a measurement.
- The new commands ran against stubs and local files only, never against D1.
