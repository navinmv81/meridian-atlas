# MA-DEC-GOLIVE.PLAN — Report (single go-live runbook for Thu 17 Dec; documents only)

```text
PACKET:     MA-DEC-GOLIVE.PLAN · Control v1 7b96fdb0…0737 · Task v1 65923e15…88b5 (both verified against _Status.json)
RUN:        r-20261206T124501Z-1aac · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified) · Sun 6 Dec 2026
EXECUTED:   Engineering Lead with Ops/Tech-Ops view
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD 9006cbe88857d6d2eabc48a0d9ac494525aa9497 = ls-remote origin ·
            all 7 Task pins match (Decisions Log 9dbd1a6e…, PREFLIGHT2.REVIEW Control a353fa6d…, Report 9e342983…,
            Status 9469af17…, Task f481272d…, PREFLIGHT2 Report b1c44ddd…, Status 910d9027…)
OUTPUT:     claude/packets/MA-DEC-GOLIVE_Runbook.md (items 1–7 of the Control)
ACTIONS:    read + write documents only. No D1, no deploy, no Cloudflare call, no secret, no .env*, no code change, no subagent.
VERDICT:    Runbook written; every condition from the sources is mapped to a step (table below). No stop gate hit.
```

## 1. Result

- **One ordered step list S0–S18** for Thu 17 Dec, merging the COST, JOBS and SECURE runbooks and every review condition, with command, owner, expected output, ids to record, check, stop rule and rollback per step.
- **Seven ordering conflicts resolved in the runbook (§0, O1–O7)**, none needing a Founder decision. The main one (O1): the Control lists the front end after holdings, but the reviews require meridian-ops before holdings ([FROZEN.R] Q5, [DAYS.R] §4, [PF.R] Q7) **and** Pages before meridian-ops ([SECURE §2], [SECURE.R] C2), with one meridian-ops deploy. Pages therefore goes first (S1), then meridian-ops (S2), then the COST chain. No December front-end file depends on the holdings writer, so the safety constraints win over the listing position.
- **Budget sheet** per step and cumulative, with measured go/no-go gates at S0 and before each manual run: **GO if `W0` ≤ 72,000 writes** and **non-exposure reads so far ≤ 0.54M** (formulas in runbook §4.2).
- **Full rollback order** (trigger first, writer before readers, Access before an old enrich, FIRDS switch with registry #5, Pages last), with the data left behind and why it is safe. No hard point of no return; two soft ones (S10 writer live; Sat 19 back-fill with UIT links).

## 2. Items for MA-DEC-GOLIVE.PLAN.REVIEW and the Founder (not stop gates)

1. **Manual FIRDS run on go-live day (S16) does not fit the worst-case read model.** With the exposure meter at its full Thursday ceiling (3.45M incl. refusals), DAYS's other readers (0.374M) and the go-live's non-exposure reads, adding FIRDS's planning figure (0.40M, ingest unmeasured) gives ≈ 5.04M > 5M. The runbook's default is **skip**, with Sun 20 11:00Z as the first observation and a named owner (Founder at ≈ 11:30Z). The alternative — a gate on observed exposure use at S16 — needs a recorded decision (runbook §4.4).
2. **Thursday worst-case writes** are ≈ 100.4k only if expbf wrote at its 75k bound that morning; the S0 W-gate measures the real figure first (expected `W0` ≈ 20–30k after the back-fill ended).
3. **Release-prep commit (runbook §1.3, P1–P7)** is code/test/config work for the release packet, not this one: stamps, `CONSOLE_RELEASE_STAMP`, `patch-rel` pin, `generate-docs`, holdings `[observability]` (DML-1203-3), the `[safe for Sun 6 Dec]` test (JOBS.REVIEW F2), and the **DAYS F2 registry SQL as a file with a test** — no such file exists in 9006cbe; its text is in runbook Appendix A and has not been reviewed as SQL.
4. **Branch §6.4** (holdings chain blocked on the day): the runbook recommends shipping the readers without the writer (correct by [CR.R] M2, removes the live exposure read risk); this is a Founder call on the day.

## 3. Condition coverage — every condition ID in the sources → runbook step

Abbreviations as in the runbook header. "Closed" = satisfied in production or in code before this packet; listed for completeness.

### SEC.FIX0 (REVIEW, GO, GO2)
| ID | Covered by |
|---|---|
| FIX0.R Q4 ETF PL cond. 1 (Sunday cycle healthy), 2 (deployments list = target), 3 (N3 release note) | Closed: GO2 30 Nov under DML-1130-3 (Ledger row 2). S0.4 re-reads control/holdings versions |
| FIX0.R §6 checklist; GO Part 1 / GO2 rollback ids | Closed (Ledger rows 1–2); S0.4 records `0b832475…` and `b12dc029…` as current |
| FIX0.R N1, N2, N4, N6, N7 | Notes, closed/no action |
| FIX0.R N3 | Closed (shipped in GO2) |
| FIX0.R N5 dead hops | §5.3 follow-ups |
| FIX0.GO STOPPED (condition 1) | Resolved DML-1130-3; no go-live step |

### HLD.CURSOR.REVIEW
| ID | Covered by |
|---|---|
| F1 / C1 (Ops false `job_frozen`) | Built in OPS.FROZEN; deployed S2 before S10; checked S15, §5.2 |
| F2, F3, F4, F6, F7 | Notes; F3 visible as `job_failed`/`job_lost` (§5.2) |
| F5 (`MAX_BATCHES_PER_RUN`, header comment) | Cap raised by DAYS (S10); comment → §5.3 |
| C2 (first-run checks §7) | S15 (first new run), §5.1 Fri 18 / Sun 20 (O5) |
| C3 (repeatable D1a orphan check) | Six stranded months: S4; repeatable check → §5.3 |
| Q2 residual (D1 50 enforced) | S15 / §5.1 "end event exists, offset moved" |
| Q5 (days packet budget rule) | Built in DAYS/PREFLIGHT (R2 15k); §4 budget sheet |
| Q7(d) observability on holdings | §1.3 P5; S10 expected output |
| §7.1 order (Ops before holdings) | O1; S2 → S10 |
| §7.2 read state before deploy | S0.8 |
| §7.3 sha / dry run / no guard change in same release | S10 before 3; §7 R2 (cron now changes by DAYS decision) |
| §7.4 rollback | S10, §6.2 |
| §7.5 first-run checks | S15 |
| §7.6 second run | §5.1 Fri 18 |
| §7.7 follow-ups | §5.3 |

### OPS.FROZEN.REVIEW
| ID | Covered by |
|---|---|
| N1 (no streak cap), N2, N3, N4, N5, N6 | Notes; N1 → §5.3 |
| N7 (re-record target after a secret change) | O4; S2/S3 targets |
| Release notes 1 (deployments status/versions list), 2 (dry run), 3 (deploy), 4 (rollback `d9c3c386…`), 5 (live check after first held run) | S2 before; §7 R2; S2; S2 rollback, §6.2 #12; S15, §5.2 |

### HLD.COST.CR.REVIEW
| ID | Covered by |
|---|---|
| M1, M2, M3, M5 (code) | Closed in daae367 (COST.REVIEW verified); shipped S5/S6/S10 |
| M4 (rollback order; readers-only forbidden) | S5/S6 rollback notes, S10, §6.2 #3 → #6/#7 |
| M6 (data-driven migration, stop if set differs) | S4 step 1 |
| N1 (P2 `?month=` 404) | S5 check 1 (MBB 2026-08 → 404) |
| N2, N3, N5, N7, N9 | Notes |
| N4 (sweep pre-check, first-chunk DELETE counted) | Closed in daae367; budget §4 |
| N6 (expbf Friday) | Built in DAYS (`SKIP_UTC_DAYS [0,1,3,5]`), S9; §5.1 Fri 18 |
| N8 (strip drop items) | Closed in build; drops deferred to January (§5.3) |
| §8 items 1–17 (build) | Closed in daae367 |
| §8 item 18 (13 Dec checks) | S15, §5.1 (O5 dates) |
| §8 item 19 (calendar) | S9, §5.1 |
| ETF PL / Entities PL sign-off conditions | Same as M/N rows above; holdings held S4–S10 (S0.5) |

### HLD.COST.REVIEW and COST runbook §3a
| ID | Covered by |
|---|---|
| R1 (R0b in rollback) | Closed in 0d0ff32; S0.7 E3 EXPLAIN; §6.2 #4 |
| R2 (stale-key duplicates) | §5.3 follow-up |
| R3 (hard gate before writer) | S4 step 3 HARD GATE; S10 gates |
| R4 (F1 accepted) | Note |
| N1 (`previous_month` bound via `m.rm`) | Closed in code; Entities PL cond. 1 — no change at go-live |
| N2, N3, N4, N6, N7 | Notes |
| N5 (hold from step 1 to 5) | S0.5, §6.3 |
| §10 / §3a cond. 1 (R1 closed; EXPLAIN R0b) | S0.7 E3 |
| §10 / §3a cond. 2 (re-read targets; holdings = `b12dc029…`) | S0.4 |
| §10 / §3a cond. 3 (hold; non-Sunday; windows) | S0.2, S0.5 |
| §10 / §3a cond. 4 (migration + hard gate) | S4 |
| §10 / §3a cond. 5 (order; M4) | S4 → S5 → S6 → S10; §6.2 |
| §10 / §3a cond. 6 (13/14 Dec checks, c ≈ 9.0, R-EXP1 before/after) | S0.9/S0.10, S15, §5.1 Mon 21 |
| §10 / §3a cond. 7 (R2 follow-up) | §5.3 |
| Entities PL cond. 2 (newest_stored_month before/after) | S0.9, S6, S15, §5.1 |
| Entities PL cond. 3 (expbf Friday) | S9, §5.1 |
| COST runbook §2 targets, §4 rollback table, §5 checks, §6 calendar, §7 notes | S0.4; S5/S6/S10, §6.2; S15, §5.1; S9; notes |

### ETF.EXPOSURE.REVIEW, EXPOSURE2.REVIEW, EXPOSURE3.REVIEW
| ID | Covered by |
|---|---|
| EXP.R F1, F2, F3 | Closed in 1e966fe / e7a120e; S5 check 7 (F2) |
| EXP.R N1 (temp-table billing) | S5 check 3 |
| EXP.R N2, N3, N5, N8, N9 | Notes |
| EXP.R N4 (totals), January serving | §5.3 |
| EXP.R N6 (no X1-only rollback after the writer) | S5 "all before S10"; S5/§6.2 |
| EXP.R N7 (9253b611 is pre-daae367) | S5 rollback, §6.2 #6 (wording corrected here; COST runbook §4 superseded on that point) |
| EXP.R ETF PL cond. 1 (X1 in step 4a), 2 (step-4a checks incl. country=US), 3 ((b′) before go-live), 4 (N7 wording) | S5; S5 checks 2–5; closed (e7a120e); S5 rollback |
| EXP.R §10 release cond. 1–4 | S4–S6/S10; S5; closed; §5.3 |
| EXP2.R R1 (concurrent misses) | Closed by EXPOSURE3 (DML-1204-8, DML-1205-2) |
| EXP2.R N1 (manual reset = DELETE key), N10 (stale keys) | §6.2 data table / §5.3; not run at go-live |
| EXP2.R N2–N9, N11 | Notes; N6 → §5.3; N11 → §5.1 day-after |
| EXP2.R ETF PL cond. 1, 2; go-live checks 1–8 | Closed; superseded by EXP3.R §10 → S5 |
| EXP3.R N1 (ceiling budget + reserve; Sunday 1.75M) | §4.2, §4.5, §5.1 Sun 20 |
| EXP3.R N2 (reserve vs `stock=A`) | S5 check 3 |
| EXP3.R N3 (errors keep reserve) | §5.1 Fri 18 day-after |
| EXP3.R N4, N5, N6, N7 | Notes |
| EXP3.R N8 (claims reconcile, `f = {}`) | S5 check 6 |
| EXP3.R N9 (`ops-a` docs mirror) | §1.3 P4, §1.4 |
| EXP3.R §10 checks 1–6 | S5 checks 2, 3, 5, 6, 7, 9 |
| EXP3.R §10 check 7 (ETF tab, localStorage) | §5.1 Fri 18 (after Pages; S1 cache) |
| EXP3.R §10 check 8 (day after; Sunday) | §5.1 Fri 18, Sun 20 |

### HLD.UIT.REVIEW
| ID | Covered by |
|---|---|
| G1 (placement) | S4 → S5/S6 → S7 → S10 → S14 |
| G2 (etf_master cik before writer) | S10 before 2 |
| G3 (no shared entity_id) | S7 step 2 |
| G4 (pre/apply/post) | S7 |
| G5 (first back-fill day) | §5.1 Sat 19 (Fri 18 is now an expbf skip day) |
| G6 (first runs reaching surrogates) | S15, §5.1 |
| G7 (egress/CPU) | S14 tail, S15 |
| G8 (rollback) | S7 rollback, S10, §6.2 #14 |
| N1, N2, N3 | §5.3 |
| N4 | G7 above |
| N5 (link rollback leaves exposure rows) | S7 rollback, §6.1, §6.2 data table |
| N6 / N7 | = G2 / G3 |
| N8 | §1.4 (full-tree suites) |
| ETF PL / Entities PL sign-off conditions (outside 06:00–07:10Z, freeze) | S7 timing |

### OPS.JOBS.REVIEW and JOBS runbook
| ID | Covered by |
|---|---|
| F1 (dates; first new FIRDS run Sun 20; owner; #5 and switch same session) | O5; S8 + S11 same session; §5.1 Sun 20 owner; S16 (gated) |
| F2 (`[safe for Sun 6 Dec]` test) | §1.3 P6; S11 check |
| N1 (counting edge cases) | Note |
| N2 (do not edit root copies) | §1.2 D-3 (diff limited to §1.3 files) |
| N3, N5, N6 | Notes |
| N4 (test gaps) | Note (optional hardening) |
| N7 (#5 GMT arithmetic) | S8 step 1 (`observed_since` 2026-12-20T10:30Z) |
| G1 (order 1–7) | S3 (key/put/probes), S8 (registry, #7 confirmation), S11 (switches), S12 (cases) |
| G2 (#5 + switch same session, before Sun 20 10:30Z) | S8, S11 |
| G3 (same-day case counts) | S12 |
| G4 (suite gate after F2 fix) | §1.3 P6, §1.4, S11 check |
| G5 (first new-code Sunday) | §5.1 Sun 20 |
| G6 (boost resume after #4 and step 6) | S8, S11, §5.2, §5.3 |
| G7 (rollbacks ready) | S3, S8, S11, S12 rollbacks; §6.2 #11–#12 |
| G8 (follow-ups) | §5.3 |
| JOBS runbook §1 preconditions, §2–§9 | S0.3/§1.4, S3, S8, S8 sweep check, S11, S12, §4.1, §5.1 |

### OPS.SECURE.REVIEW and SECURE runbook
| ID | Covered by |
|---|---|
| C1 (`deadmanPing` try/catch) | Closed in ce2a544 (PREFLIGHT N1; PF.R Q5) |
| C2 (stamp + meridian-ops after Pages in release path) | §1.3 P1–P2, O1 (S1 → S2), S18 CLAUDE.md |
| C3 (document `sweep_stale` silencing) | §5.2 |
| C4 (re-read targets after the JOBS put; proxy rollback reopens `/api/ops-health`) | O4, S2/S3/S9 "before", S5 rollback, §6.2 #6 |
| C5 (`generate-docs`; Access after B; no openfigi probe before B) | §1.3 P4; S13 after S2; S0.6 warning |
| Findings 5, 7, 9, 10, 19 / R1–R3 | §5.3 |
| Finding 12 (deploy meridian-ops each stamp release) | S18 CLAUDE.md release path |
| Findings 15, 17, 18 | Closed (N1); §5.2 |
| Finding 24 | = C4 |
| SECURE runbook §1.1–§1.5, §2 A–E, §3 B/C/D, §4, §5, §6 | §1.3, §1.4, S0.4, S0.2; S1, S2, S5, S9, S13; S2/S5/S9 checks, §5.1 Fri 18; S13; S2/S5/S9 rollbacks, §5.2 kill switches; §4.1 |

### HLD.DAYS.REVIEW
| ID | Covered by |
|---|---|
| F1 (tier frozen exemption) | Closed in ce2a544; S2 before S10; §5.2 |
| F2 (registry schedule) | S8 step 4, Appendix A, §1.3 P7; rollback S8 / §6.2 #5 |
| F3 (Access breaks expbf `U`) | Closed in ce2a544 (`OPS` binding); S9 before S13; S9 expected output |
| F4 (go-live `/run` on an expbf day) | Closed by R2 (15k, DML-1206-1); O6; §4.2 |
| F5 (cron syntax at deploy) | S10 check 1 |
| F6 (rollback does not restore cron) | §6.2 #2 |
| F7 (Monday seed reads) | §5.3 |
| F8 (CLAUDE.md cron line) | S18 |
| R1, R2 | Closed in ce2a544 / 9006cbe |
| R3 / G-CPU | S14 tail, §5.1 Fri 18 |
| R4 | Note |
| Q6 rollback coupling (never roll enrich back while holdings is Wed/Fri) | S9 rollback, §6.2 #10 |
| §4 go-live steps 0–8 | S0, S2, S8, S9, S10, S10 check 1, S14–S15, §5.1, S18 |
| §4 rollback 1–6 | §6.2 #1, #2, #3, #5, data table, #10 |

### PREFLIGHT.REVIEW and PREFLIGHT2.REVIEW
| ID | Covered by |
|---|---|
| PF.R C1 (EXPLAIN COUNT and chunk DELETE at step 0) | S0.7 E1/E2; branch §6.4 |
| PF.R C2 (enrich outside 05:50–07:10; `env.OPS` in output) | S9 |
| PF.R C3 (`meta.changes`) | Closed in 9006cbe (PF2.R Q1) |
| PF.R N1, N2, N3 | Closed (PF2 tests) |
| PF.R N4 (false `job_frozen` after budget-stop) | Closed by PF2 N4 once both deployed (S2, S10); expected case listed S15, §5.2 |
| PF.R N5, N7 | Notes |
| PF.R N6 (15k margin rests on expbf ≈ 75k) | §4.3, §5.1 |
| PF.R Q7 (one meridian-ops deploy; rollback id read immediately before) | O1, O4, S2 |
| PF2.R C1/C2 carry, N4 timing | S0.7, S9; S2 → S10 |
| PF2.R N-a, N-b, N-d | Notes |
| PF2.R N-c (FIRDS test flake) | §1.4 (re-run once, keep TAP) |

### Decisions Log (rows that bind the go-live)
| Ref | Covered by |
|---|---|
| DML-1128-2 (go-live Thu 17; freeze from Fri 18) | Header, S0.2, §5 |
| DML-1128-9 / ASSESS.SEC F1 (token evidence) | Not a go-live step (Founder dashboard item, open) |
| DML-1130-5 (read rule: estimate, ≤ 50k per query, stop at 80 %) | Runbook header; per-step estimates §4.1 |
| DML-1201-3 (no holdings cap) | No cap anywhere in the plan |
| DML-1201-5 (v16 includes everything) | S18 Ledger rows for every change |
| DML-1202-1 D1–D7 (C1b) | D1 holdings S4–S10; D2 alarm S2/S9, §5.2; D3 S3/S8/S11/S12; D4 S2/S13; D5 S7, S10; D6 §7 R5; D7 — |
| DML-1203-1 (D1 hard limits) | §4 throughout |
| DML-1203-3 (observability on holdings) | §1.3 P5 |
| DML-1203-8 (option 2; drops deferred) | S4–S10; §5.3 |
| DML-1204-2 (no repo writes while a run holds a lease) | Operational (Main Lane) |
| DML-1204-4 (avoid exposure searches until release) | §1.2 D-9 |
| DML-1204-5 (one go-live; manual `/run` observation; rehearsal; calendar) | Whole runbook; S14; §7 |
| DML-1204-8 / DML-1205-2 (exposure budgets 2.5M/1.0M; ceiling + reserve) | §4.2, §4.5, S5 |
| DML-1205-5 / -6 (FIRDS first new run Sun 20; manual FIRDS run proposal) | O5, S16 (gated), §4.4, §5.1 |
| DML-1205-8 / DML-1206-1/-3/-5 | As SECURE.R / DAYS.R / PF.R / PF2.R rows above |
| DML-1206-4 (Cloudflare 80 % writes alert on Sundays is expected) | §4.5, §5.1 Sun 20 |
| DML-1206-5 (no Sunday D1) | This packet ran no D1; §7 R5/R6 not on Sunday |

### Release Ledger December and CLAUDE.md
| Item | Covered by |
|---|---|
| Ledger rows 1–3 (control, holdings, boost pause) | S0.4 targets; S0.5 boost pause check; rollback ids reused |
| CLAUDE.md release path (stamp → generate-docs → commit → push → Pages), Pages host, `max-age=600`, `.nojekyll`, rollback source | §1.3, S1, S18 |
| CLAUDE.md three-point check for cron changes; `/change-request` for environment changes | §1.2 D-1, D-5 |
| CLAUDE.md LaunchAgent TCC/PATH notes | Unchanged plists' env carried by the installers (S11) |

**Uncovered conditions: none.** Items that need a decision are listed in §2.

## 4. Non-actions

- No D1 (it is Sunday, DML-1206-5), no wrangler, no Cloudflare or GitHub API call, no live HTTP, no deploy.
- No secret or `.env*` read; `13F Seed/gleif-seed.js` and `_to_delete/` not opened.
- No code, test, toml or migration change. No subagents.
- Files written: `claude/packets/MA-DEC-GOLIVE_Runbook.md` and this report. Committed with this packet's Control and Task and the seven pinned Main Lane records, unedited.
