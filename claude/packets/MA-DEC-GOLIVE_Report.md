# MA-DEC-GOLIVE — Report: the December release, Thu 24 Dec 2026

- **Outcome:** released. Founder decision at S17: **keep**. No rollback was made.
- **Run:** `r-20261224T084422Z-f90a`, Control v4 (`d1406ed3…2369`), Task v5 (`a33dc4a9…09ad`), runbook v5.5 (`bb85fb58…cc93`), release commit `c99256d`, HEAD `b3c8921`.
- **Time:** S0 from 08:44Z; production steps 09:04Z–10:15Z. The runbook's order was kept; its clock times are indicative and the day ran earlier than planned.
- **Not run, by plan:** S14 (manual holdings run), S12 (cases, ≥ Mon 28), S16 (manual FIRDS run).

## 1. Live versions

| Worker | Now | Rollback |
|---|---|---|
| meridian-ops (code, S2) | `617826b5-fe0e-42ed-ab56-3ff8aa92d44b` | `d9c3c386-e6e1-45bd-afd9-26cc3a06d409` |
| meridian-ops (secret, S3; live) | `b29df933-8eec-4f2d-9c9a-2aefe2028e4a` | `617826b5-fe0e-42ed-ab56-3ff8aa92d44b` |
| meridian-entities-enrich (S9) | `210665dc-5fd7-4b0b-8ccb-3008a8205e13` | `aa39edf6-6509-4931-9aef-b306c694fbec` |
| meridian-proxy (S5) | `926b0d97-2228-48b8-964f-b907fe386c76` | switch-off patches `91a36af` only, never `9253b611` |
| meridian-entities-api (S6) | `bec7acab-0b2f-4f07-aefd-21bc906d0258` | `e35d7c55-013f-4bf5-8bb2-a7d75fe60eca` (not alone after S10) |
| meridian-holdings (S10) | `7cd39a36-863c-4ee9-b750-a207966593ab` | `b12dc029-1da4-44be-925d-e459b8fc049b`, trigger first (§6.2) |

All S0.4 targets were as the runbook expected. Pages: `December-2026` `/docs`.

## 2. Stops, deviations and Founder decisions

Each was put to the Founder, who answered as the decision with the Main Lane.

1. **S0.3, one red test accepted (09:00).** `tools/d1-measure/test/reh.test.mjs`, "kit: the G2 line…", fails only on its `VERSION: v5.2` assertion; the runbook is v5.5 and the test's G2 check passes. 106 of 107 d1-measure tests pass. No other suite had a failure (26 corporate tests are skipped by their own condition). No test file was changed.
2. **S8, read stop tripped and raised.** After both jobs applies the step had read 378 rows (stop 250): each audit INSERT read 17 rows, not 1. The cause is not known. The Founder raised the step cap to 600; the final total was 453. Every statement had `changes` 1 and none passed 50 rows.
3. **S5, runbook wording error accepted (09:41).** The limits grep returns 5 lines, not 3, because it also matches the comments at `:24` and `:272`. The constants at `:82`, `:94` and `:464` are correct, all five switches are `true`, and the file is identical to `c99256d`.
4. **S6b, per-statement read stop raised to 3,000 before the apply**, as a precaution after item 2. It was not needed: 120 / 120 / 120 / 120 / 33 rows, inside the original stops.
5. **S6c, wrong bond address in the runbook.** `#/bond/0000092122-24-000083/0` can never open: the router needs a tranche number ≥ 1 (since 30 Oct). It fell back to the home page. The Founder approved a load at `/1`.
6. **S6c, one extra `#/fi` reload approved.** The first load lacked the document line because S0.11 had filled the one-hour cache at 09:01:24Z, before the deploy. After it expired, the line appeared. Total page loads: 4, not 2.

**Checks with less evidence than the rest:**
- S2 console checks 1, 2 and 5 and the S3 check of 8 emitters are the Founder's reports. The S2 `rows_read` figures were not given; the account figure rose by about 164,000 around S2, in line with one openfigi recount.
- S0.5: the D1 row `ops_job_pause` pause_id 4 was not re-read (no §4.1 budget line). The local pause flag was checked before and after S11.
- S10: the schedule was confirmed by the deploy output and by the Founder in the Cloudflare dashboard (one cron, exact schedule).

## 3. Results by step

- **S1:** 11 of 11 files identical, `.nojekyll` 200, 9 stamps, 09:04:55Z.
- **S2 / S13 probes:** 302 and 401 as expected. S13: 4 new paths plus the console answer 302; both ingest routes answer 401 JSON.
- **S8:** statement counts 10 / 26 / 2; 18 of 18 rows `done` 1, `events` 1; holdings `exprs` `["0 4 * * sun,wed,fri"]`, `rollback_events` 0; FIRDS `observed_since` 2026-12-27T10:30:00Z.
- **S11:** both agents run from `scripts/`; `OPS_TRIGGER` launchd; schedules unchanged; boost paused; test prints `(new path)`, 9/9.
- **S4:** N = 9, one to one with the keys: AVEM 2026-05, BND 2026-06, BNDX 2026-07, IGLB 2026-08, MBB 2026-08, ONEQ 2026-08, SPAB 2026-09, SPIB 2026-09, SPSB 2026-09. `changes` 9. Hard gate: 3a 0, 3b 0, 3c = 1c. Header backup sha256 `e8c7bc72eab530db878e95b88bd5009dc2569340e51bedc69777693c3a5917ca`; rendered delete `60a7cf2f344f4128fbc79ef1499d27b02733274dd48a6a96a90c59e851d7976f`. Hold: 09:31Z to 10:03Z.
- **S6:** IYLD 200, MBB 422, EEM 200, all `newest_stored_month` 2026-09 before and after. Coverage: 632 filings, 638 shown, 146 drafts replaced, 159 not covered; issuers 34, linked 27, finals 638 unchanged.
- **S6b:** preconditions 171 / 0; vector `[40,40,40,40,11]`; post-check 171, 89 "before expenses"; step total 26,168 (stop 35,000).
- **S6c:** bond page shows "Proceeds, whole deal — $744m (before expenses)" with its source; "What the money is for" is "Not read yet". Founder: keep.
- **S7:** P1–P5 and G3 as expected; `changes` 4; Q2 = P2 except `series_id`; step total 1,318 (stop 1,800).
- **S10:** G2 as expected; pipeline sha equals its pin `a66883a4…ca24`; `/` and `/status` 200 banner, `/run` 401.
- **S15-lite:** `hold_all_jobs` false, `etf_offset` 173, 9 `offset_*` keys as at S4, no cursor or tier key yet.

## 4. S5 route checks

| Call | Status | Δ rows | Runbook figure | Stop |
|---|---|---|---|---|
| C5-1 `/api/ops-health` | 410, no CORS | 0 | 0 | ≠ 410 |
| C5-2 Changes XLE | 200 miss | 2,000 | 2,000 (min charge) | 2,004 |
| C5-3 Changes VOO | 200 miss | 16,547 | 16,547 | 33,094 |
| C5-4 Changes IVV | 200 miss | 22,287 | 22,287 | 44,574 |
| C5-5 Overlap XLE–IVV | 200 miss | 7,128 | 12,173 | 24,346 |
| C5-6 Overlap IVV–VOO | 200 miss | 21,060 | 21,060 | 42,120 |
| C5-7 Compare XLE, IVV | 200 miss | 8,731 | 11,267 | 29,637 |
| C5-8 Compare IVV, VOO | 200 miss | 21,604 | 20,912 | 36,038 |
| C5-9 repeat C5-8 | 200 hit, same bytes | 0 | 0 | — |
| C5-10 Exposure APPLE INC | 200 miss | 248,565 | 248,515 | 497,030 |
| C5-11 repeat | 200 hit, same bytes | 0 | 0 | — |
| C5-12 Exposure US | 200 miss | 539,385 | 539,394 | 780,000 |
| C5-13 repeat | 200 hit, same bytes | 0 | 0 | — |
| C5-14 meter rows | diff `c` 99,357, exposure `c` 787,950, no open claims | 4 | ≤ 4 | 50 |

COST reader check: none of the months served for XLE, VOO or IVV is a stranded month.

## 5. Account figures (`d1-today`, lagging)

R0 = 46,679 read, W0 = 70 written (gates 120,000 / 90,000: GO).

| UTC | Rows read | Rows written |
|---|---|---|
| 09:00 (S0.6) | 46,679 | 70 |
| 09:05 | 57,548 | 70 |
| 09:22 (after S2, S3) | 221,613 | 74 |
| 09:31 (after S8, S9) | 222,090 | 170 |
| 09:52 (after S5, S6, S6b) | 1,148,931 | 370 |
| 10:03 (last anonymous read) | 1,148,987 | 370 |

The lane's own D1 statements read 33,468 rows and wrote 280.

## 6. D1 statements against their stops

```text
[09:01:00] s07-E1 rows_read=0 written=0 stop>0
[09:01:01] s07-E2 rows_read=0 written=0 stop>0
[09:01:01] s07-E3 rows_read=0 written=0 stop>0
[09:01:13] s08-state rows_read=9 written=0 stop>50
[09:01:14] s08-1c rows_read=10 written=0 stop>50
[09:01:15] s08-1d rows_read=802 written=0 stop>1582
[09:01:16] s08-1a rows_read=756 written=0 stop>1500
[09:01:17] s08a-E4 rows_read=0 written=0 stop>0
[09:01:17] s08a-E5 rows_read=0 written=0 stop>0
[09:01:18] s09-meter rows_read=2 written=0 stop>50
[09:22:19] s8-pre n=2 rows_read=[36,0] written=[0,0] stop each>72 total>72
[09:26:13] s8-apply n=10 rows_read=[17,2,17,2,17,2,17,2,17,2] written=[4,1,4,1,4,1,4,1,4,2] changes=[1,1,1,1,1,1,1,1,1,1] stop each>50 total>200
[09:26:14] s8-apply-manual n=26 rows_read=[17,2,17,2,17,2,17,2,17,2,17,2,17,2,17,2,17,2,17,2,17,2,17,2,17,2] written=[4,1,4,1,4,1,4,1,4,1,4,1,4,1,4,1,4,1,4,1,4,1,4,1,4,1] changes=[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1] stop each>50 total>200
[09:27:44] s8-days-apply n=2 rows_read=[17,2] written=[4,1] changes=[1,1] stop each>50 total>100
[09:27:45] s8-post n=1 rows_read=[54] written=[0] stop each>144 total>144
[09:27:46] s8-days-post n=1 rows_read=[2] written=[0] stop each>50 total>50
[09:31:54] s4-1a rows_read=756 written=0 stop>1500
[09:31:55] s4-1b rows_read=756 written=0 stop>1500
[09:31:56] s4-1c rows_read=10 written=0 stop>50
[09:31:57] s4-1d rows_read=802 written=0 stop>1582
[09:32:09] s4-delete n=1 rows_read=[839] written=[9] changes=[9] stop each>1600 total>1600
[09:32:10] s4-3a rows_read=738 written=0 stop>1500
[09:32:11] s4-3b rows_read=9 written=0 stop>54
[09:32:11] s4-3c rows_read=10 written=0 stop>50
[09:42:14] s5-14 rows_read=4 written=0 stop>50
[09:42:44] s6b-pre1 rows_read=2332 written=0 stop>4664
[09:42:45] s6b-pre2 rows_read=11576 written=0 stop>23152
[09:43:37] s6b-apply n=5 rows_read=[120,120,120,120,33] written=[40,40,40,40,11] changes=[40,40,40,40,11] stop each>3000 total>15000
[09:43:38] s6b-post rows_read=11747 written=0 stop>23494
[10:02:41] s7-pre n=5 rows_read=[8,8,4,264,167] written=[0,0,0,0,0] stop each>528 total>1000
[10:02:42] s7-g3 rows_read=276 written=0 stop>552
[10:02:43] s7-apply n=1 rows_read=[292] written=[4] changes=[4] stop each>568 total>568
[10:02:43] s7-post n=4 rows_read=[4,8,268,19] written=[0,0,0,0] stop each>538 total>1000
[10:02:52] s10-g2 rows_read=6 written=0 stop>50
[10:03:16] s15-state rows_read=10 written=0 stop>50
[10:03:17] s15-1c rows_read=10 written=0 stop>50
```

`s8-apply-manual` shows the lane script's own total of 200; the runbook's stop is 250 for the whole step (§2 item 2).

## 7. Watch list (runbook §5)

| When | What | Owner |
|---|---|---|
| Thu 24, noon and 22:00 London sweeps | Two sev2 `job_missed` cases for `cf.meridian-holdings` (18 and 23 Dec 04:00Z) are expected; leave them open | Founder |
| Thu 24, rest of the day | Cloudflare's 80 % notice means all-off (R-P). Drift & Budget stays closed | Founder |
| Fri 25 04:00Z | First run of the new holdings code, 55k limit, unattended; its reads have never been measured | Founder (alert), Main Lane |
| Fri 25 08:00 UK | Cloudflare D1 rows read ≤ 531,000, else Exposure off under RP25 | Founder |
| Sat 26 or later | First Drift & Budget load; dismiss the two cases; country bound re-check (O-4) | Founder, Main Lane |
| Sun 27 04:00Z, 11:00Z | Holdings at 80k; first new-code FIRDS run | Founder, Main Lane |
| Mon 28 | S12 case clean-up | Founder and lane |

## 8. For the Main Lane

- Fix the `VERSION: v5.2` pin in `reh.test.mjs`, or the d1-measure suite stays red.
- Correct the runbook's bond address (`/1`) and S5 grep before either is reused.
- Re-estimate INSERT read costs: 17 rows per `ops_case_event` INSERT on D1. The S8 rollback and the S12 case files use the same table and may trip their stops.
- CLAUDE.md still says the script tags carry no version stamp (old line, outside the S18.2 list, left unchanged).
- Evidence folder: `~/MeridianAtlas-work/ma-dec-golive-24` (outside the repo; holds the COST header backup).
