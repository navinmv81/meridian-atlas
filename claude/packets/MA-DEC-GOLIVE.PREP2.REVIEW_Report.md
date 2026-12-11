# MA-DEC-GOLIVE.PREP2.REVIEW — Report (independent review of runbook v3 and the release prep at 397ff07, re-aimed at Sat 12 Dec)

```text
PACKET:     MA-DEC-GOLIVE.PREP2.REVIEW · Control v2 (4b685123…292af) · Task v2 (b5409f6e…b03e) — both verified against _Status.json
RUN:        r-20261211T112044Z-5823 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
ROLE:       Independent Architect reviewer with Ops/Tech-Ops, ETF PL and Entities PL view (did not write v3)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD 397ff07 = origin/December-2026 (fetched) ·
            runbook sha256 9af32319877e7b35… (match) · PREP2 report sha256 09aed654750c10a2… (match)
ACTIONS:    read only. 0 D1, 0 deploys, 0 Cloudflare calls. Local only: four Ops test files run (no repo writes),
            cmp of App/ vs docs/, one in-memory sqlite date() evaluation. No subagents.
INPUTS:     DML-1211-5 and DML-1211-6 were read from the working tree (uncommitted in December_Decisions_Log.md at review time).
VERDICT:    PASS_WITH_NOTES. Nothing needs code. Three text must-fixes for the release packet (§9).
```

**Nothing in this review needs code.** All must-fixes are runbook text, which the release packet can apply.

## 1. Coverage — PASS (NOTE)

Method: I extracted every `[SOURCE] ID` citation from v1 (`bc4ab7b`), v2 (`39b2c73`) and v3, and diffed them. Then I checked each new item by hand.

- Citations in v1/v2 that are absent from v3: `[COST.R] N7`, `[EXP.R] N1`, `[EXP3.R] N9`, `[JOBS.R] F1`, `[JOBS.R] G1.7/G3`, `[JOBS.R] Q1`, `[PF2.R] N-c`, `[UIT.R] G7`. Each one was checked:
  - `JOBS.R F1`, `G1.7/G3`, `UIT.R G7` and `EXP.R N1` are still in v3 (lines 435, 379, 394/401, 289/585). They were cited in a different form.
  - `COST.R N7` was the v1 S4 cost row. It is superseded by the COSTFIX cost (3 × N), which is correct.
  - `PF2.R N-c` (the firds-ops-seed flake re-run) is moved to the follow-ups (§5.3), per X11 (C1 has been in the tree since `39b2c73`).
  - **Two citations were lost, but their content is kept:** `[EXP3.R] N9, [SECURE.R] C5` on P4 ("clears `ops-a` M-2"), and `[JOBS.R] Q1` on S8.1 (`observed_since`). This is cosmetic. Re-add them if the text is touched.
- New items, each mapped to a step:
  - COST.FIX N1–N4: S0.5, S4 step 3, S0.8a, S4 step 1.
  - Bond S6/S6b/S6c, with the S0.12 before value.
  - CAP: §0 table, S5 check 8, §5.3 N1/N2.
  - DUP S-3: §0, S0.5, §5.1, §5.3.
  - MATRIX F2 (8 stranded months, not 6): S0.8, §0 table.
  - MATRIX F3 (back-fill finished 9 Dec): S0.6, §4.2, O6/O9.
  - REHEARSAL X1–X11, ONLINE F1–F4: §8.1 rows, each found at the cited step.
- Nothing was lost in the rewrite.

## 2. Order and dependencies — PASS, with one must-fix (MF-1)

These all hold as written:

| Rule | Where in v3 |
|---|---|
| Pages → Ops | S1 → S2 (O1) |
| COST chain: migration → proxy → entities-api → link → writer | O3 |
| Hold from COST step 1 to the writer deploy | S0.5, S4 "Who", [COSTFIX.R] N1 |
| Enrich (binding) outside 05:50–07:10, before holdings | S9 window, S10 gate N2 |
| Holdings cron `0 4 * * sun,wed,fri` | toml line 52 verified |
| Trigger-first holdings rollback | §6.2 #2. `git show b3a9be8:…/wrangler-holdings.toml` → `crons = ["0 4 * * sun"]`, as the step claims |
| entities-api with BND-02 + `proceeds_total` → `ptotal-apply.sql` → visual check | O8 |
| Bond rollback order: entities-api (#7) before rows (#7b) | §6.2 |
| Readers never rolled back alone after S10 | S5/S6 rollbacks are marked "only before S10" (§3) |

**MF-1 (must-fix, text): the S6c fail path breaks M4.**
- The S6c stop rule (line 322), the S17 text (line 440) and line 121 put the bond decision **at S17**: "keep the rest and roll back S6 + S6b". S17 comes **after S10**.
- Rolling back S6 means `rollback e35d7c55` of meridian-entities-api. That is a readers-only rollback with the new writer live.
- [CR.R] M4 forbids this: the old R-EXP1 reader "filter[s] only `'complete'`, so [it] serve[s] held partial months". [COST runbook] line 69 says "Never roll back the readers alone while the new writer is live". v3 §3 itself says S6's rollback is "only before S10".
- Fix (text only):
  - Take the bond decision **at S6c**, which in every order (Thu or Sat) runs before S7/S10.
  - Before S10, allow either (i) roll back **S6b only** (`ptotal-rollback.sql`, vector `[40,40,40,40,11]`), or (ii) roll back S6 + S6b.
  - **After S10, allow only (i), or the §6.2 full rollback.** Option (i) is safe: api-v1 serves `proceeds_total` only where a 1.2.1 row exists, the row hides itself when absent, and BND-02's counts are additive.
  - Update the S6c stop rule, S17, the §3 S6c row, and line 121.

## 3. COST steps vs the reworked files (af9b951) — PASS

- `ma-dec-hld-cost-1-precheck.sql` holds 1a, 1b (the header backup for R3), 1c (`'offset_' … 'offset\``) and 1d, with the columns `n_headers`, `n_header_keys`, `n_headers_without_key`, `n_keys`, `ok`. These are exactly what S0.8 and S4.1 name. The jq `N=` line reads `ok`/`n_headers` from `.[0].results[0]`.
- `ma-dec-hld-cost-2-delete.sql` has `{N}` in three places in the statement, and also in the header comments.
  - `sed …/g` plus `grep -c '{N}'` = 0 is right.
  - D1Q strips the comment lines. The backtick in `'offset\``` survives `"$(grep …)"`, because command-substitution output is not re-parsed.
  - The fail-closed guards (i)–(iii) match the S4.2 text. The expected values are `changes` = N and `rows_written` ≈ 3 × N.
- 3a and 3c are verbatim. 3b is a `{PAIRS}` template, and v3 renders it from 1a with jq (series_id, report_month in 1a's order). "Never D1Q this file" is stated. The hard gate is 3a = 0, 3b = 0 and **3c = 1c**.
- N = 0 skips steps 2 and 3b (S0.8, S4.1). The EXPLAINs of the rendered delete (E4) and the rendered 3b (E5) are at S0.8a. R3 uses `{ROWS_FROM_1B}`, matching the rollback file's TEMPLATE note.
- NOTE N-2: S0.8a does not give the literal E4/E5 command. The rendered file keeps its header comments. Suggested command: `D1R "EXPLAIN QUERY PLAN $(grep -v '^[[:space:]]*--' "$GL/cost-2-delete.N$N.sql")"`. For E5, the 3b line from S4.3 with the `EXPLAIN QUERY PLAN` prefix.

## 4. Saturday 12 timeline, Founder load, S14/S12, and the date lines — PASS_WITH_NOTES (MF-2, MF-3)

### 4.1 Re-timed single sitting (Sat 12, from 07:15Z)

The Founder steps come first. Then the lane chain runs, with the COST hold from S4 step 1 to S10 inside the same sitting. v3 §0 already states that S8, S9, S11 and S13 do not depend on the COST chain, so the Founder can do **S11 and S13 in their own Terminal/dashboard while the lane runs S4–S5**. That overlap is what brings the core finish to ≈ 13:40Z.

| UTC | Step | Who |
|---|---|---|
| 07:15–07:50 | S0 (all gates; W0/R0 after the 06:50 enrich) | L, F present |
| 07:50–08:20 | S1 Pages | F, L |
| 08:20–08:45 | S2 meridian-ops | L |
| 08:45–09:15 | S3 `OPS_INGEST_KEYS` | F |
| 09:15–09:45 | S8 registry (JOBS + DAYS F2) | L, F nod |
| 09:45–10:05 | S9 enrich | L |
| 10:05–10:30 | **S4 COST (hold starts)** ‖ F: S11 agents 10:05–10:25, S13 Access 10:25–10:40 | L ‖ F |
| 10:30–11:15 | S5 proxy and checks, then the S13 anonymous curls | L |
| 11:15–11:35 | S6 entities-api | L |
| 11:40–12:10 | **freeze, no action** (break) | — |
| 12:10–12:25 | S6b `ptotal-apply` | L |
| 12:25–12:35 | S6c visual check **+ the bond decision (MF-1)** | L/F |
| 12:35–12:55 | S7 UIT link | L |
| 12:55–13:25 | **S10 holdings (hold ends)** | L |
| 13:25–13:40 | S15-lite | L |
| 13:40–14:10 | **S14 `/run`** (gated) | F + L |
| 14:10–14:30 | S15 tail read, S17 decision | L, F |
| 14:30–15:15 | S18 records (lane; done long before 17:40) | L |

- If the steps run strictly in sequence (no overlap), the core ends ≈ 14:10, S14 ≈ 14:50, and records ≈ 15:45. That is still clear of 17:40–18:10.
- The hold spans ≈ 10:05–13:25, one sitting.
- No step falls in 05:50–07:10, 11:40–12:10 or 17:40–18:10. Saturday allows D1 (DML-1206-5 only bars Sunday).
- MF-3 (text): replace v3's §0 three-block order with this single-sitting order. Drop the "Founder back at the keyboard / cannot come back" branch: on Saturday the Founder is present throughout. Keep S14's gate as written.

### 4.2 S14 — keep on Saturday (recommended)

- **Evidence value: high.**
  - On a Sat 12 release, the first *scheduled* new-code run is **Sun 13 04:00Z at the 80k Sunday limit**. It is not the 55k Friday run of the Thu plan.
  - That run happens on a no-work day with no D1 reads (DML-1206-5), so its evidence arrives only on Mon 14.
  - S14 is the only new-code run the Founder watches live, at the 15k Saturday limit (`DAILY_WRITE_LIMITS[6]` = 15,000, verified). It shows G-CPU, the cursor write and the header-gating before the unattended 80k run.
  - S14 also writes `etf_cursor_series`, so Sun 13 starts without `cursor_fallback`.
  - A failure leaves time on Saturday for S17's §6.2 decision before Sun 13 04:00 (§6.2 #1: set the hold).
- **Cost:** ≈ 30 min of Founder time. ≤ 17.5k writes (the W-gate) and ≤ 0.26M reads (the R-gate).
- If it is gated out, Sun 13 04:00 is the first new-code run (M2), read Mon 14. Record which.

### 4.3 S12 — move off Saturday, to Mon 14 (recommended), or after the freeze

- **Evidence value for the release: none.** S12 is bookkeeping: it dismisses false cases.
- Running it on Mon 14, *after* the Main Lane reads Sun 13's cases, has two benefits. Genuine new cases from the first new-code runs cannot be swept up with the false ones. And the counts are taken with S8 #1 already in force (bootstrap stops adding 6 a day).
- **Saturday cost:** ≈ 30 min of Founder time, ≤ 1.5k writes and ≈ 3k reads, in the heaviest sitting of the month.
- Mon 14 is not Sun/Wed/Fri. Run it after 05:00Z (the entities-seed 04:00 run) and outside 05:50–07:10. If the Main Lane declares the freeze first, run it after the freeze.
- The §4.2 W-gate before S14 then drops the "S12 writes still to come" term.

### 4.4 Saturday vs Thursday — differences (none blocks)

**Unchanged:**
- Saturday is a 15k write day (same as Thursday) and a Tue/Thu/Sat expbf day.
- The old enrich (skip set `[0,1]`) fires at 06:00/06:50 on Sat 12. The back-fill finished 9 Dec, so expect `empty_input` and a small `W0` (S0.6, O6).
- There is no holdings cron on Saturday under either code. The exposure budget is 2.5M (Mon–Sat). The 12:00/18:00 London sweeps are daily, so the freeze windows are the same.
- **COST N is expected to be 8.** No holdings run happens between Sun 6 and Sat 12 (old cron `0 4 * * sun` only), so `etf_offset` should be **169**. S0.8 still reads both, binding.

**New on Saturday:**
- (a) The first scheduled new-code run is Sun 13 at **80k**, unattended (see S14).
- (b) FIRDS `observed_since` for a Sat apply is **`2026-12-13T10:30:00Z`**. I evaluated `date('2026-12-12 HH:MM','-11 hours','+1 day','weekday 0')` at 08:00, 13:00 and 23:59: each gives 2026-12-13. So the **Sun 13 11:00 slot is observed the next morning**. If S11 is rolled back on Saturday, expect a `job_missed` sev2 after Sun 13 23:00Z, unless #5 is rolled back with it ([JOBS §3]: #5 and the switch go together). Record this (NOTE N-6).
- (c) The first expbf after the UIT link is **Tue 15 06:00** (Sun 13 and Mon 14 are skipped by both skip sets), not Sat 19.
- (d) There is no weekly usage reset before Saturday. D-7 becomes DML-1211-6 (c).
- (e) The R8 timed walk-through can no longer precede the go-live. It is replaced by DML-1211-6 (b), the sign-in check, and the 21:00Z go/no-go (NOTE N-7).

### 4.5 Every date-bound line in v3 that changes for Sat 12 (MF-2, apply as text)

| Line / step | v3 says | Sat 12 text |
|---|---|---|
| 1 title | "Thu 17 Dec 2026" | "Sat 12 Dec 2026" |
| 11–12 FOR | release packet "issued Wed 16 Dec"; REHEARSAL2 "Sat 12 Dec" | release packet issued Fri 11 Dec (evening, before the 21:00Z go/no-go); REHEARSAL2 Fri 11 after 12:10Z |
| 18–22 DECISION | DML-1206-12 Thu 17; DML-1210-6 plan; freeze from Fri 18; watch Fri 18 04:00 and Sun 20 | add **DML-1211-5/-6**: go-live Sat 12, single sitting from 07:15Z, go/no-go ≈ 21:00Z Fri 11, NO-GO → Sat 19; **freeze from Mon 14 after the Monday check**; watch Sun 13 04:00 (80k) and 11:00 (FIRDS), Mon 14, Wed 16 04:00 (55k) |
| 85–100 §0 order | Thu 17, three blocks, "Founder back", "If the Founder cannot come back … Fri 18 04:00Z cron" | the §4.1 single sitting; if S14 is gated out, the **Sun 13 04:00Z cron (80k)** is the first new-code run; S12 per §4.3 |
| 115 O5 | Thu 17; Fri 18 04:00Z first scheduled run; then Sun 20 (80k); FIRDS Sun 20 11:00Z inside the freeze; [COST §5] after = S15, Fri 18, Mon 21 | Sat 12; **Sun 13 04:00Z (80k)** first scheduled; then **Wed 16 04:00Z (55k)**; FIRDS **Sun 13 11:00Z, before the freeze**, observed; [COST §5] after = S15, **Mon 14** (reads of Sun 13), Wed 16 |
| 116 O6 | "On Thu 17 the old enrich …"; "R2 caps a Thursday `/run` at 15k"; "(Sun 13's run)" | "On Sat 12 …"; "a Saturday `/run`" (15k); "(since Sun 6's run)" |
| 119 O9 | no pre-freeze weekday after Thu 17; S14/S12 Thu 17 or after the freeze | S14 Sat 12 after S15-lite (gated); S12 Mon 14 or after the freeze (§4.3) |
| 127–130 §1.1 | "Mon 7 – Sat 12"; REHEARSAL2 (Sat 12); R8 walk-through Sat 12 decides 17 Dec | "Mon 7 – Fri 11"; REHEARSAL2 Fri 11; DML-1211-6 go/no-go ≈ 21:00Z Fri 11 (a)–(c) |
| 132 §1.2 heading | "The day before (Wed 16 Dec)" | "The day before (Fri 11 Dec, by the 21:00Z go/no-go)" |
| D-6 | Sun 13 end event (read Mon 14); Tue 15/Wed 16 expbf | Sun 6 end event (old code); Thu 10 / Fri 11 expbf (`empty_input` on 10 Dec) |
| D-7 | usage reset Wed 16 08:00 | no reset before Sat; Founder confirms usage room (DML-1211-6 (c)) |
| D-9 | "until S5 on Thu 17" | "until S5 on Sat 12" |
| D-10 | DML-1210-6 gate, Sat 12 walk-through confirmed Thu 17 | DML-1211-6 gate: PREP2.REVIEW + REHEARSAL2 pass with nothing needing code; sign-in check passes; usage room |
| D-11 | pre-read Mon 14 – Wed 16 | done Fri 11 07:52Z by COST.FIX.REVIEW (N = 8, ok = 1); S0.8 is the binding read |
| S0.2 | "Thu 17 Dec" | "Sat 12 Dec" (still not Sun/Wed/Fri) |
| S0.5, §6.3 | "cannot resume before **Sun 20 04:00Z**" | "**Sun 13 04:00Z**" (this matters: a Saturday stop between S4 and S10 must set the hold the same day) |
| S0.6 | "Expected `W0` on Thu 17 … most of Sun 13's are done by Tue 15" | "on Sat 12 … Sun 6's holder-months were done by Thu 10; 10 Dec `empty_input`" |
| S0.8 | `etf_offset` = "169 + whatever Sun 13 added"; "N may differ after Sun 13" | `etf_offset` = **169** expected; **N = 8** expected (no old-code run since Sun 6); still read on the day |
| S5 check 6 | `exposure_meter_2026-12-17` | `exposure_meter_2026-12-12` |
| S5 cost note | "Thursday's 2.5M" | "Saturday's 2.5M" |
| S8 heading/S8.1 | `observed_since` = **2026-12-20T10:30:00Z**, verified with `2026-12-17` | **2026-12-13T10:30:00Z** (correct for any apply on Sat 12 before Sun 13 10:59Z); re-add [JOBS.R] Q1 |
| S8 rollback note | "else **Fri 18 04:00** is expected and becomes a false `job_missed`" | "else **Wed 16 04:00** …" (Sunday is expected under both values) |
| S9 checks | next 06:00Z **Fri 18**: expbf skips Friday | **Sun 13 06:00Z**: dead-man `HTTP 200`; expbf skipped (`out_of_window`, Sunday in both skip sets); read Mon 14. First expbf on new code **Tue 15 06:00** |
| S9 stop rule | "Fri 18 06:00 would run the old skip set after the 04:00 55k cron" | "**Wed 16 06:00** …" |
| S11 | "before **Sun 20** 10:30Z" | "before **Sun 13** 10:30Z" |
| S12 heading | "Thu 17, after S14, ≈ 14:35Z" | "Mon 14 (after the Monday check's case read), or after the freeze" (§4.3) |
| S14 heading/text | "Thu 17"; "Thursday limit is 15,000"; "Fri 18 04:00Z cron is then the first new-code run" | "Sat 12, ≈ 13:40Z"; "Saturday limit is 15,000"; "**Sun 13 04:00Z cron (80k)** is then the first" |
| S15 heading | "S15-lite on Thu 17 … full table at the first cron, Fri 18 04:00Z" | "S15-lite on Sat 12 … full table for the first cron, **Sun 13 04:00Z, read Mon 14** (no D1 on Sunday)" |
| S15-lite SQL | `writes_today_2026-12-17` | `writes_today_2026-12-12` |
| S15 full-table SQL | `started_at >= '2026-12-18T03:55Z'`; `writes_today_2026-12-18` | `'2026-12-13T03:55Z'`; `writes_today_2026-12-13` |
| S15 table row 1 | `write_limit` = 55000 (Fri); counter ≤ 57,500 | **`write_limit` = 80000 (Sun); counter ≤ 82,500** |
| S15 stop rule | "A full-table fail on **Fri 18** … (inside the freeze …)" | "on the **Mon 14** read … decision the same day (the freeze starts after the Monday check)" |
| S16 | "Thu 17: not run"; first FIRDS **Sun 20 11:00Z, inside the freeze**; decision Mon 21 | "Sat 12: not run"; first FIRDS **Sun 13 11:00Z, before the freeze**; decision **Mon 14** |
| §3 rows S12, S14, S15 | Thu 17 / after the freeze; Fri 18 cron table (Main Lane Fri) | Mon 14 or after the freeze; Sat 12; Sun 13 cron table (Main Lane Mon 14) |
| §4 title, §4.1 total, "Fri 18 cron table" row | Thu 17; "Fri 18 … next day" | Sat 12; "Sun 13 cron table (Main Lane, Mon 14)" |
| §4.2 | "Expected `W0` on Thu 17"; "Sun 13's mostly done Tue 15 / Wed 16"; NO-GO "not Sun/Wed/Fri; the freeze starts Fri 18" | "on Sat 12"; "Sun 6's done by Thu 10"; NO-GO → **Sat 19** (DML-1211-6) |
| §4.3 / §4.4 | "Thursday worst case"; "Thursday's worst-case reads"; FIRDS Sun 20 inside the freeze | "Saturday" (same DAYS Tue/Thu/Sat column, same numbers); FIRDS **Sun 13**, before the freeze |
| §4.5 | "Sunday 20 Dec (first Sunday on new code)"; "and on Sun 13 with the old code" | "**Sunday 13 Dec** (first Sunday on new code)"; drop the old-code clause |
| §5 heading | "freeze from Fri 18, DML-1128-2 / DML-1210-6" | "freeze from **Mon 14 after the Monday check** (DML-1211-6)" |
| §5.1 Thu 17 22:00 | | **Sat 12** 22:00 London sweep |
| §5.1 Fri 18 04:00 | first Wed/Fri cron (55k) — first scheduled new-code run; S15 full table | **Sun 13 04:00**: first scheduled new-code run at **80k**, starts at `etf_cursor_series` if S14 ran (else `cursor_fallback = 'unset'`); **80 % write alert expected**; counter ≤ 82.5k; account < 100k; S15 full table read **Mon 14**. Owner: Founder (alert), Main Lane (Mon 14) |
| §5.1 Fri 18 06:00 | enrich dead-man; expbf skipped Fri | **Sun 13 06:00** dead-man; expbf skipped (Sun) — and **Tue 15 06:00** first expbf on new code |
| §5.1 "Fri 18 (day after)" | meter vs d1-today; ETF search; bond page | **Mon 14**: Sat's `exposure_meter_2026-12-12` vs d1-today (signed-in, Access since S13); one ETF search; one bond page |
| §5.1 Sat 19 06:00 | first back-fill after the link migration | **Tue 15 06:00** |
| §5.1 Sun 20 04:00 | 80k run, alert | merged into Sun 13 04:00 above; add **Wed 16 04:00** first Wed cron at **55k** (`write_limit` 55000, counter ≤ 57.5k) and **Fri 18 04:00** (55k) |
| §5.1 Sun 20 11:00 | first scheduled FIRDS on new code; slot `2026-12-20T11:00Z`; decision Mon 21 | **Sun 13 11:00**; slot **`2026-12-13T11:00Z` on_time**; not run → `job_missed` sev2 after Sun 13 23:00Z; Main Lane **Mon 14** |
| §5.1 Sun 20 meter | Sunday ceiling 1.75M | **Sun 13** |
| §5.1 Mon 21 04:00 / Mon 21 R-EXP1 | | **Mon 14 04:00** entities-seed (65k headroom; S-2 watch after 05:00Z, DML-1211-6); **Mon 14** R-EXP1/P1/P3/P6 |
| §6.1 soft point 2 | "**Sat 19 06:00Z** (first back-fill with UIT links)" | "**Tue 15 06:00Z**" |
| §7 heading/intro, R8, R9, R10, R12 | "Mon 7 – Sat 12"; REHEARSAL2 Sat 12; R8 decides 17 Dec in the Thu 17 order; R9 Tue 15/Wed 16 and Thursday morning; R10 Sun 13 run; R12 "before Sat 12" | "Mon 7 – Fri 11"; REHEARSAL2 Fri 11; R8 → the DML-1211-6 (b) sign-in check (the timed walk-through is folded into the sitting); R9 Thu 10 / Fri 11 expbf and a Saturday morning pattern (Sat 5 Dec); R10 Sun 6 run (old code); R12 "before the 21:00Z go/no-go" |

Unchanged on purpose:
- The stamp `rel-20261217`. It is a cache key, not a date (DML-1211-6), so S1, S2, S18.2 and P1–P4 keep it.
- The S0.4 targets.
- The S17 "before 23:50Z" rule.
- S18's "before 18:00 London".
- Outside the runbook: `claude/MA-DEC-Coverage_Freshness_Matrix.md` says "`proceeds_total` is shown from 17 Dec". That is a records fix for S18, not a runbook line (NOTE N-8).

## 5. Budget sheet — PASS

- §4.1 now includes S6b (171 writes, ≈ 0.7–1k reads) and S6c (≈ 2k reads).
- COST is 3 × N = 24 at N = 8. The back-fill is finished, so `W0` is ≈ 1–20k. S16 is skipped.
- Arithmetic checked:
  - Cumulative writes 17,817 + 1,500 = 19,317 ≈ 19.3k.
  - W-gate: 100k − 19.3k − 3.3k − 5k = 72.4k → "GO if `W0` ≤ 72,000".
  - Without S14: 100k − 1.8k − 3.3k − 5k ≈ 89.9k → the 88k band is conservative.
  - Non-exposure reads: 476k.
  - R-gate: 4.85 − 3.45 − 0.374 = 1.026M. At S0, 1.026 − 0.46 → `N_R` ≤ 0.56M. Before S14: `N_R` + 0.26M.
- Saturday uses the same DAYS Tue/Thu/Sat column and the same 2.5M exposure day as Thursday, so the S0 gates stand unchanged.
- If S12 moves (§4.3), Saturday's total drops by ≈ 1.5k writes and 3k reads, and the S14 W-gate term "S12 writes still to come" becomes 0.

## 6. Commands — PASS (NOTES)

- **No secret is ever printed.** S3: the key is never shown, and the secret holds hashes only. S14: the Founder sources the file in their own Terminal and runs `unset` afterwards.
  - NOTE N-1: S14 still reads `$<RUN_SECRET_VAR>`. The Worker compares `X-Holdings-Run-Secret` (header name matches, `holdings-pipeline.js:104`) with `env.HOLDINGS_RUN_AUTH_SECRET`.
  - The release packet should name the variable the Founder's `.env.holdings-run` defines. The Founder can confirm it at tonight's sign-in check. I did not open the file.
- **Rollback targets are re-read before each deploy:** at S0.4, in the §2 preamble ("latest must equal the target recorded"), at S2, S3, S5, S6, S9 and S10.1, and in §6.2 ("Re-read each Worker's deployments list first").
- **Every gated check uses `--command`.** D1R and D1Q both pass `--command`. D1F is used only for multi-statement applies whose gate is a D1R/D1Q post-check (M1).
- **`?golive=1` cache-busting is sound.**
  - `fiCacheKey()` (`entities-api.js:1680`) keys on the full URL plus `__fi_gate`, so a new query parameter gives a new key and a `miss`.
  - NOTE N-3:
    - (a) Run the S6.2 request once. A second identical request is a `hit`.
    - (b) S6c check 1 loads `#/fi`, which calls a **plain** `/api/fi/coverage`. For ≤ 1 h after the last plain pre-deploy load it can return the pre-BND-02 body (`FI_CACHE_TTL` 3600; the Cache API may be a no-op on workers.dev, M-6). S0.12's plain read at ≈ 07:45 has expired by S6c (≈ 12:25), but any plain `#/fi` load 11:25–12:15 has not.
    - So if the `#/fi` document line is missing, check that response for `x-fi-cache: hit` before treating it as a fail.

## 7. Release prep — PASS

- **Stamps:**
  - `App/index.html`: 9 of 9 local `<script src>` carry `?v=rel-20261217`. `docs/index.html`: 9.
  - `CONSOLE_RELEASE_STAMP = 'rel-20261217'` (`console-page.js:25`).
  - `patch-rel.test.mjs:34` pins `rel-20261217` × 9.
- **Docs mirror:** all 11 `App/` files are byte-identical to `docs/` (cmp). `docs/.nojekyll` is present. `git ls-tree HEAD docs/` has 12 entries.
  - `git diff af9b951 397ff07 --stat -- App/ docs/` touches only `console-page.js`, `ops-secure.test.mjs`, `patch-rel.test.mjs`, `App/index.html`, `docs/index.html` and `docs/ma-entities.js` (the mirror of the EXP.CAP `App/` change). D-3 holds.
- **Suites run locally:** `ops-a` 41/41, `ops-secure` 89/89, `patch-rel` 8/8, `registry-days-f2` 11/11, all green.
  - The §1.4 phrase "patch-rel (9 × `rel-20261217`)" means one check over 9 tags, inside 8 tests. That is correct as written.
- **The probe change keeps the test meaningful.**
  - `ops-secure` now has two separate checks. One ties `CONSOLE_RELEASE_STAMP` to all 9 `index.html` stamps. The other renders the shell with **`rel-20991231`** and requires it in both console tags.
  - Because the probe value now differs from the real stamp, the second check proves the parameter flows through (with `rel-20261217` it could pass on the default). Test-only, no behaviour change.

## 8. Notes (not blocking)

- N-1 Name the run-secret variable in S14 (§6).
- N-2 Give the literal E4/E5 EXPLAIN commands (§3).
- N-3 The F3 cache can make S6c look like a fail (§6).
- N-4 Re-add the lost citations `[EXP3.R] N9, [SECURE.R] C5` (P4) and `[JOBS.R] Q1` (S8.1) (§1).
- N-5 None.
- N-6 A Saturday S11 rollback means the observed Sun 13 FIRDS slot raises `job_missed` unless #5 is rolled back with it (§4.4 b).
- N-7 R8's timed walk-through is folded into the sitting. D-10 now rests on DML-1211-6 (a)–(c) (§4.4 e).
- N-8 The Coverage Matrix "from 17 Dec" wording is an S18 records fix (§4.5).
- N-9 DML-1211-5/-6 were uncommitted in the working tree during this review.

## 9. Verdict and must-fix list for the release packet

**Verdict: PASS_WITH_NOTES. Nothing needs code.**

Must-fix (text only):
1. **MF-1:** take the bond decision at S6c (before S7/S10).
   - Before S10: roll back S6b only, or S6 + S6b.
   - After S10: roll back S6b only (`ptotal-rollback.sql`), or the §6.2 full rollback. Never entities-api alone ([CR.R] M4).
   - Edit the S6c stop rule, S17, the §3 S6c row and line 121.
2. **MF-2:** apply the §4.5 Sat 12 date lines. The substantive ones:
   - The S15 full table is now **Sun 13 04:00 at 80k** (`write_limit` 80000, counter ≤ 82,500), read Mon 14.
   - Hold switch: Sun 13 04:00Z.
   - `observed_since` 2026-12-13T10:30:00Z.
   - S8 rollback: false `job_missed` Wed 16 04:00. S9 stop rule: Wed 16 06:00.
   - Soft point 2: Tue 15 06:00Z.
   - Meter key `2026-12-12`.
   - Freeze from Mon 14 after the Monday check.
   - D-6, D-7, D-10, D-11 re-based on DML-1211-6.
3. **MF-3:** replace the §0 three-block order with the §4.1 single sitting (S11/S13 by the Founder in parallel with S4–S5), with S14 kept on Saturday (gated) and S12 moved to Mon 14 or after the freeze.

**S14 → keep on Sat 12**, after S15-lite with the Founder present (≈ 30 min, ≤ 17.5k writes). It is the only watched new-code run before the unattended 80k Sun 13 run.
**S12 → move to Mon 14**, after the Sun 13 case read (or after the freeze). It has no release evidence value and saves ≈ 30 min plus ≈ 1.5k writes on Saturday.
