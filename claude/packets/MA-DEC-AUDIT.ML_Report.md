# MA-DEC-AUDIT.ML — Independent audit of the Main Lane's December work — Report

```text
RUN:       r-20261212T092535Z-5c36 (interactive, LANE_OPENER_v4 sha256 fc17f98b…b707 verified)
DATE:      Sat 12 Dec 2026, ≈ 09:25–09:31Z
CONTROL:   MA-DEC-AUDIT.ML_Control_v1.md  sha256 d1f67493…4840 (matches Status)
TASK:      MA-DEC-AUDIT.ML_Task_v1.md     sha256 7e9f1a24…7d17 (matches Status)
ROLE:      Independent auditor (Architect + Ops/Tech-Ops view); no part in the Main Lane's work
BASELINE:  no .git/*.lock; branch December-2026; HEAD = origin/December-2026 = 1d58e8f; uncommitted Main Lane records present
FOR:       the Founder. The Main Lane may not edit this report.
```

Read-only: no D1, no Cloudflare call, no code run or changed, no commit. The only file written is this report.

---

## 0. Verdict in five lines

1. **27 Main Lane errors** in 15 days (28 Nov – 12 Dec), listed in §2. One reached production: the 12 Dec read overrun, which put every D1-backed part of the account, the live site included, out of action from ≈ 09:14Z to 00:00Z, and moved the go-live a week.
2. **The 12 Dec failure was a known lesson that was never generalised.** On 30 Nov (DML-1130-5) the Main Lane learned that "no SCAN in the plan" does not bound read cost, and wrote a measure-first rule. It applied that rule only to SQL that lanes type. It never applied it to HTTP routes that run SQL. Every December check of `/api/etf-changes` was a plan check, and the runbook told the lane to call the route five times with an unmeasured "≈ 15–17k" budget for all of S0.
3. **Top causes:** assumptions not checked against the artefact (9 errors), cost estimated but not measured (5), records edited out of order or after binding (6), scope or consequences not restated when a plan changed (4).
4. **Lane gates caught most errors, and that worked.** The Main Lane's own pre-issue checks caught almost none of them before a lane, a reviewer, the Founder or Cloudflare did. The Main Lane has been verifying lanes thoroughly while doing little verification of its own Controls.
5. **The remaining release work needs extra independent checks** (§5): a measured cost inventory of every public D1-backed route, a dedicated live-cost review of runbook v5, a rehearsal that makes every runbook live call at its measured cost, and a pin-and-freeze discipline on the release packet that the Main Lane does not check for itself.

---

## 1. Method and limits

- **Sources read:** `claude/December_Decisions_Log.md` (all 113 rows, DML-1128-1 → DML-1212-4). For every row that records a stop, correction or re-issue, the primary record was checked: `*_Status.json` (`main_lane_correction`, `previous_start_approval`, `previous_runs`, `start_approval`, `blocker`) for all 70 MA-DEC Status files; the stop reports (`MA-DEC-GOLIVE_Report_stop1.md`, `_stop2.md`, `MA-DEC-GOLIVE.PREP2_Report_v1.md`, `MA-DEC-EXP.DUP.APPLY_Report_v1.md`); the Controls that carried a disputed instruction (`MA-DEC-EXP.DUP_Control_v1.md`, `MA-DEC-GOLIVE.PREP2_Control_v1.md`, `MA-DEC-GOLIVE.PLAN_Control_v1.md`, `MA-DEC-ASSESS.DATA_Control_v1.md`, `MA-DEC-REHEARSAL2_Control_v1.md`); `MA-DEC-HLD.COST.CR_Report.md`, `MA-DEC-HLD.COST_Change_Request.md`, `MA-DEC-HLD.COST.CR.REVIEW_Report.md`; the runbook's history in all five commits (`bc4ab7b`, `8c363cd`, `39b2c73`, `397ff07`, `1d58e8f`); `claude/factory/transitions.jsonl` (all December rows, by writer); `claude/governance/Claude_md_v1.2.md` §3–§6; `claude/Release_Ledger_December_2026.md`; CLAUDE.md.
- **Limit:** there are 295 MA-DEC files. I did not read every Control, Task and Report end to end. The Decisions Log was the index and every finding below is tied to a primary record. Where a finding rests on the Log alone, it says "(Log only)". Errors that never surfaced in any record cannot appear here.
- **Attribution rule:** an error counts as the Main Lane's when the Main Lane wrote the instruction, the plan, the record or the decision that was wrong, or when it was the last check before the error went live. Lane-only errors are excluded unless the Main Lane's Control made them possible.

---

## 2. Every Main Lane error in December

Cost key: **FA** = extra Founder approvals or decisions; **RI** = packets re-issued or added; **D** = date moved; **P** = production impact.

### A. Production-impacting

| # | What happened | Evidence | Caught by | Cost | Cause class |
|---|---|---|---|---|---|
| **E1** | **Runbook S0 called a quadratic public route on the largest funds, with no measured cost and no stop rule.** Runbook S0.10 prescribed `/api/etf-changes` for SPY, QQQ, AGG, BND and MBB "before" the release. The route's `NOT EXISTS … (cusip = … OR name = …)` rescans the other month for every row, ≈ 67–78M rows per large-fund call. The account-wide 5M/day hard limit was exceeded ≈ 178× (890,893,907 rows at 09:14:53Z). **The first prescribed call alone would have exceeded the limit about 13 times over**, so the lane's six retries made things worse but did not cause the outage. | Runbook S0.10 line 206 @ `1d58e8f`, present unchanged since v1 `bc4ab7b` line 124; budget row "S0 … proxy months ×10 … ≈ 15k" (v1 :358) → "≈ 17k" (v3/v4 :502), never measured; `MA-DEC-GOLIVE_Report_stop2.md` §3 (insights: 467M / 333M / 61M); DML-1212-2 | **Cloudflare** (limit e-mail at 09:14 London) | **P:** every D1 query on the account fails ≈ 09:14Z → 00:00Z Sun 13 (≈ 14 h 45 m), live site included. **D:** go-live 12 → 19 Dec. **RI:** MA-DEC-ETF.CHANGES + review, runbook v5, a new rehearsal, a new release packet, this audit. **FA:** 2 decisions (no hotfix; new date). | Cost not measured; known lesson not generalised; no stop-on-error rule |
| **E2** | **Every December check of that route was a per-lookup plan check, and it was signed off.** COST.CR listed P3–P5 (`/api/etf-changes`) as "SEARCH idx_holdings_series_month" and stated that the reader change makes "reads go **down**" (CR line 101), which is true of month selection and silent on the correlated diff. GOLIVE.PLAN, PLAN.REVIEW ("budget sums sound", DML-1206-8), PREP2.REVIEW ("budget PASS", DML-1211-7), REHEARSAL and REHEARSAL2 all passed the S0 budget row. No rehearsal called the route. The Main Lane verified each of these as complete. | `MA-DEC-HLD.COST.CR_Report.md` :65–67; `MA-DEC-HLD.COST_Change_Request.md` :101; DML-1206-7 ("none uncovered"), DML-1206-8, DML-1211-7, DML-1211-9; DML-1212-2 | Cloudflare (as E1) | Counted in E1 | Cost not measured; plan treated as proof of cost |
| **E3** | **The Main Lane first blamed outside traffic.** Its first account said the overrun came from a "pre-existing route, not by this run". The go-live lane disagreed and was right: its own 11 calls match the insights run counts (6 + 5 + 1), and reads were 46,382 just before them. | DML-1212-2 ("The Main Lane's first account … was wrong — the lane correctly disagreed"); stop2 §3 "Attribution" | **Lane** | Founder briefly given a wrong cause at the moment he was deciding hotfix vs. release fix | Attribution before evidence |

### B. Wrong assumptions handed to lanes

| # | What happened | Evidence | Caught by | Cost | Cause class |
|---|---|---|---|---|---|
| **E4** | **DML-1210-7 (3): the Main Lane told PREP2 that the COST migration "is read on the day … the S4.2 changes gate taken from that read, never a fixed 6".** The SQL had a fail-closed `= 6` guard, the pre-check stop rule named six months and the test asserted 6. The Main Lane's own records held the fact: CR.REVIEW **M6** required "expecting exactly the 6 key months" (CR.REVIEW report :154, :198), carried into the build by DML-1203-9. REHEARSAL.ONLINE had flagged the set as 8 on 7 Dec (DML-1207-1 F1), and the Main Lane recorded it then as a runbook-text item. It took four days before anyone looked at the SQL. | `MA-DEC-GOLIVE.PREP2_Control_v1.md` :19; `MA-DEC-GOLIVE.PREP2_Report_v1.md` line 1; DML-1207-1, DML-1210-7, DML-1211-1 ("Main Lane error owned") | **Lane gate** (PREP2 v1) | **RI:** HLD.COST.FIX + its review + PREP2 v2. **FA:** 3 approvals. Most of Fri 11's morning. | Assumption not verified against the artefact |
| **E5** | **The consequences of the single release (DML-1204-5) left out the migration set.** Moving the holdings release from Thu 10–Fri 11 to 17 Dec meant two more Sundays (6 and 13 Dec) on the old writer, which is the writer that creates stranded months (DATA2 finding 1). The Main Lane listed consequences (a)–(c) and missed the one that broke a fixed-6 migration. | DML-1204-5; DML-1201-2 (1) cursor defect; DML-1207-1 F1 (6 → 8) | Rehearsal (7 Dec), then lane gate (E4) | Root of E4 | Scope or consequences not restated |
| **E6** | **EXP.DUP v1 told the lane to merge TSMC into #2191.** That conflicted with October's S2 list, which already paired #97144/#259478 with the LEI holder #413. The Main Lane carried DATA2's suggestion without checking S2. | `MA-DEC-EXP.DUP_Control_v1.md` :18 ("TSMC: #97144, #259478 → #2191"); DML-1201-2 (8), DML-1208-5 F1 | **Lane** (v1 findings) | **RI:** Control v2. **FA:** 1 decision. | Assumption not verified against existing record |
| **E7** | **BND-04 was planned as a build ("parser remarketing rule … ships") when it had been in the parser since November.** The Main Lane put it to the Founder as open work (DML-1206-12, -13) from a stale October ledger line. | DML-1206-12, DML-1206-13, DML-1207-2 (`bonds-parse.mjs:139,147`) | **Main Lane itself**, next day | **FA:** 1 approval given on a wrong premise; no rework | Assumption not verified |
| **E8** | **FIX0.GO condition 1 ("a `success` Sunday end event") could not be met.** Every Sunday since 8 Nov had ended `partial` at the guard (HLD-02, known). The Main Lane carried the reviewer's condition into the GO Control without checking it against recent Sundays. | DML-1128-13 (condition 1), DML-1130-2 (held), DML-1130-3 ("a tonight"), DML-1130-4 | **Lane gate** | **RI:** FIX0.GO2. **FA:** 1 decision + 1 release approval. FIX0.GO left BLOCKED for good. | Assumption not verified |
| **E9** | **FIX0.BUILD v1 scope left out the UIT hash guards on `holdings-pipeline.js`** (test lines ~36 and ~145). The Main Lane had not searched for pins on the file it asked a lane to change. | DML-1128-11; `MA-DEC-SEC.FIX0.BUILD_Status.json` `previous_runs[0].real_reason` | **Lane gate** | **RI:** Control/Task v2. **FA:** 1 approval. | Scope omission; artefact not checked |
| **E10** | **Run-secret file format assumed.** Runbook v4 S14 used `set -a; . file`. The file holds a bare 64-hex secret with no `=`, so S14 would have failed on the day. | DML-1211-10 | **Main Lane itself**, ≈ 18:35 the evening before | None. It was caught. Same class as E11. | Assumption not verified |
| **E11** | **FIRDS put file assumed flat.** The JOBS runbook §2 step 2 assumed a flat key file. The real file needed building from the 002b `.map`. | DML-1212-2 (last sentence) | **Founder**, during release prep | Founder time on the day | Assumption not verified |
| **E12** | **Account id missing from the environment.** Four wrangler configs carry no `account_id`, and wrangler failed without `CLOUDFLARE_ACCOUNT_ID`. This was found only at the last rehearsal. | DML-1211-9 item (1) | Lane (REHEARSAL2) | Small | Environment truth incomplete |
| **E13** | **D1 limits treated as soft until 3 Dec.** CLAUDE.md said "soft caps" although Cloudflare has enforced them since 1 Sep. The first December D1 packets (DATA 600k budget) were sized under that belief. | DML-1203-1; CLAUDE.md fixed in `f099080` (DML-1203-4) | **Main Lane itself** (docs research) | None in December. It turned E1 from a cost overrun into an outage. | Environment truth stale |

### C. Records edited out of order or after binding

| # | What happened | Evidence | Caught by | Cost | Cause class |
|---|---|---|---|---|---|
| **E14** | **Concurrent repo writes during a run.** The Main Lane created `MA-DEC-ETF.EXPOSURE_Control_v1.md` / `_Status.json` at 07:19:03Z while the COST.REVIEW run held the lease. The dispatcher scope check blocked the review. | DML-1204-2; `MA-DEC-HLD.COST.REVIEW_Status.json` `main_lane_correction`; transitions 07:36:09Z (D → BLOCKED), 09:53:44Z (ML hand moves) | **Dispatcher** | Hand correction; a new rule ("no writes in the repo while any run holds a lease") | Record edited out of order |
| **E15** | **The Decisions Log was edited after a Task pinned it.** GOLIVE Task v1 pinned the Log before the Main Lane appended DML-1211-11, the release-approval row. **The Main Lane already knew this hazard.** On 6 Dec it deliberately delayed DML-1206-6 "so as not to break [GOLIVE.PLAN's] pins", and five days later it still pinned before appending. | `MA-DEC-GOLIVE_Report_stop1.md` (pinned `d68fef60…`, actual `efac9f40…`); DML-1206-6, DML-1212-1 | **Lane gate** | **FA:** release approval re-given (v2). **RI:** Task v2. ≈ 5 min on release morning. | Record edited out of order |
| **E16** | **Control and Task were edited after the Founder approved them, and the approval was re-bound to the new hashes.** After "approve MA-DEC-EXP.DUP v2", the Main Lane renamed the v1 report and changed the reference in Control/Task v2 (old shas `dc6659bf…`/`bb575fec…` → new `b625386b…`/`8bcce0f1…`). It then wrote the *new* hashes into `start_approval` with a note. The edit was a file name only, and the Founder was told. **But the hash binding exists so that nobody, the Main Lane included, can change what was approved, and here the Main Lane rewrote it.** | `MA-DEC-EXP.DUP_Status.json` `start_approval.main_lane_note`; DML-1208-6 | Nobody (self-reported) | No harm this time; a precedent that defeats the control | Record edited after binding |
| **E17** | **State-machine walks with no lease.** Four times in December the Main Lane wrote READY → EXECUTING → REVIEW_NEEDED in the same second with no lease, turning a dispatcher BLOCKED into a review outcome: HLD.COST.REVIEW (4 Dec), GOLIVE.PREP (6 Dec), REHEARSAL.ONLINE (7 Dec), RESTORE (10 Dec). Governance §3 allows ML on READY → EXECUTING only "with a valid start_approval **and the lease taken**". Each walk had a stated reason, and the work was in fact complete. Even so, the record now shows runs that never happened. FAC counts Main Lane hand corrections at 2 in November and **12 in December**. | `transitions.jsonl` (ML rows 09:53:44Z, 16:34:56Z, 21:43:33Z, 20:50:26Z); `Claude_md_v1.2.md` §3 table; DML-1210-5 | Nobody | Audit trail no longer shows a real run for 4 packets | Control bypassed by hand |
| **E18** | **A Founder decision was taken mid-run and not passed to the running lane.** The Thu 10 date (DML-1206-6, 11:57) was decided while GOLIVE.PLAN was running on 17 Dec dates, and recording was held back to protect pins. PLAN.REVIEW then had to re-target 31 date lines. | DML-1206-6, -7, -8 | Reviewer | 31 date-line changes (later reverted, E19) | Scope not restated |
| **E19** | **An approval naming the wrong packet was accepted.** "approve MA-DEC-FACTORY.REVIEW" was recorded as the Start Approval for REVIEW2. | `MA-DEC-FACTORY.REVIEW2_Status.json` `start_approval.words`; DML-1129-3 | Nobody (self-reported) | None; a precedent against "the approval names the ID" | Record bound loosely |

### D. Scope, plans and projections

| # | What happened | Evidence | Caught by | Cost | Cause class |
|---|---|---|---|---|---|
| **E20** | **Bonds were left out of the Thu 10 plan without saying so.** The Thu 10 proposal (DML-1206-6) dropped Workstream E by implication. The Founder reversed it: "No we dont release anything until bond is built". The Main Lane admitted it "should have been stated plainly". | DML-1206-6, DML-1206-12 | **Founder** | **RI/D:** GOLIVE.PREP built for Thu 10 (stamp `rel-20261210`, 31 date lines), all reverted in PREP2 (stamp `rel-20261217`). Date 17 → 10 → 17. | Scope not restated |
| **E21** | **Go-live date churn: 17 → 10 → 17 → 12 → 19 Dec.** There were four moves in 13 days, each needing runbook date lines, stamps or a re-aimed review. The Sat 12 move (DML-1211-6, 11:19 Fri) left ≈ 21 h for PREP2.REVIEW v2, runbook v4, REHEARSAL2, the release Control, a sign-in check and approval. The Main Lane had recommended Sat 19 (DML-1211-5 option 1) and set go/no-go conditions, which is to its credit. It did not name **independent cost verification** as a GO condition, and that is the check that was missing (E1). | DML-1206-6, -12, DML-1211-5, -6, -9, -11, DML-1212-4 | Founder / events | Repeated rework; review time compressed | Plan changed without restating risk |
| **E22** | **Holdings freshness projections were restated six times.** Successive targets: "≈ 8–10 weeks, completes in January" (DML-1201-1) → top-50 "within 2 weeks of deploy", all mid-Feb (DML-1202-1) → top-50 2–3 weeks, all early March (DML-1203-8) → top-50 Sun 3 Jan, all 17 Feb (DML-1205-9) → +4 days (DML-1206-1) → top-50 ≈ 15 Jan (17–20 Jan), all 17–20 Feb (DML-1210-2). The 10 Dec correction was a method error: it ranked by DATA2's top 50, not the built tier. None of these has been restated for the 19 Dec release. | Rows cited | MATRIX lane (10 Dec) | The Founder approved D1b on numbers that moved by weeks | Projection not re-derived from the built artefact |
| **E23** | **Cost estimates were wrong in both directions and published as figures.** X1 exposure "≥ 0.7M per call (not measured)" turned out to be ≈ 1.9M (DML-1203-7 → DML-1204-3/-4). FIRDS `getCounts()` "1.5–3M" turned out to be ≈ 401k (DML-1204-8 → DML-1205-5). The Sunday 1.0M exposure budget was set on the high figure and never revisited. The S0 budget (E1) is the third case. | Rows cited | Lanes, by measuring | Budget decisions made on guesses | Cost not measured |
| **E24** | **The read rule was written once with a gap and then too tight.** The 600k DATA budget used "no SCAN" as the cost guard, and A05 read 703,818 (DML-1130-5). The replacement rule's item 5 had no floor, so DATA2 stopped on a 38-row query at 82k (DML-1201-2). OPS v1, already approved, had to be re-issued as v2 for a fresh approval. | DML-1130-5, DML-1201-2, -3; `MA-DEC-ASSESS.DATA_Control_v1.md` :12 | Lane budget gates | **RI:** DATA2, OPS v2. **FA:** 1 extra approval. **D:** C1b +1 day. | Rule not tested before issue |
| **E25** | **EXP.DUP.APPLY v1 timing ignored a known daily writer.** The 06:00 exposure back-fill was still adding rows to duplicates that held instrument links, so the pre-image taken the night before was stale by morning. | `MA-DEC-EXP.DUP.APPLY_Report_v1.md` line 1; DML-1209-2 | **Lane gate** (0 writes) | **RI:** v2. **FA:** 1 approval. 43,733 rows read for nothing. | Assumption not verified (data drift) |
| **E26** | **The Main Lane decided a question it had put to the Founder.** DML-1211-4 put "S14/S12 choice" to the Founder. DML-1211-7 then records "**Main Lane decisions** (per the review): S14 kept on Saturday … S12 moved to Mon 14", with no Founder words. DML-1206-1 similarly set the non-cron-day limit to 15k "as code" (+≈ 4 days on the top-50 date) as a Main Lane decision. | DML-1211-4, -7; DML-1206-1 | Nobody | Founder-owned choices made without a Founder row | Decision authority not restated |
| **E27** | **Wrong or lost citations, plus records left stale.** X10 cited DML-1210-3 for DML-1206-11 (DML-1211-1). PREP2.REVIEW found two lost citations (DML-1211-7). The Log says the Founder "chose no break (09:06)", while stop2 says the instruction arrived 09:07 and was not applied (DML-1212-2 vs stop2 §1). CLAUDE.md still calls the October `98e830e` fallback "untouched" after DML-1211-9 recorded that it has drifted, and its "Current Sprint Packet" section still points to `November_Decisions_Log.md`. `.ml-close.mjs` was moved to `_to_delete/` on 5 Dec and is still in the working tree on 12 Dec (DML-1205-2; git status). | Rows cited; CLAUDE.md DEPLOY_BRANCH and Current Sprint sections | Lanes / this audit | Small each; together, the records the Founder relies on are less reliable | Record not re-read before publishing |

**Not counted as Main Lane errors** (recorded for completeness): lease expiries in usage pauses (PREP, REHEARSAL.ONLINE), credential expiries (GitHub ×2, wrangler ×2), the classifier blocking EXPLAINs, the lane's EXP.DUP v1 probe estimate, the BND.CHECK NextEra miscount, and the GOLIVE lane's six retries (a lane error that the runbook's missing stop rule allowed; E1).

---

## 3. Causes

| Cause class | Errors | Count |
|---|---|---|
| **Assumption not verified against the artefact** (SQL, test, file, list, ledger, data) | E4, E6, E7, E8, E9, E10, E11, E12, E25 | **9** |
| **Cost estimated or inferred, not measured** (including plan treated as proof of cost) | E1, E2, E22, E23, E24 | **5** |
| **Record edited out of order, or after binding, or a control bypassed by hand** | E14, E15, E16, E17, E19, E27 | **6** |
| **Scope or consequences not restated when the plan changed** | E5, E18, E20, E21 | **4** |
| **Attribution before evidence** | E3 | 1 |
| **Environment truth stale or incomplete** | E12 (also above), E13 | 2 |
| **Decision authority not restated** | E26 | 1 |

What the pattern shows:

1. **The Main Lane verifies lanes thoroughly and verifies itself lightly.** Its "verified" rows re-run tests, check commits and recompute hashes. Its Controls are issued with no comparable check: it does not grep for pins on the files it names, read the SQL a runbook step depends on, measure the cost it budgets or read the October list it overrides. Nine of the 27 errors are exactly that.
2. **Lessons stay local.** DML-1130-5 learned that "no SCAN" does not bound cost. The rule produced from it covered direct lane SQL, not routes. The 6 Dec pin hazard (E18) did not stop the 11 Dec pin error (E15). The 4 Dec warning that one ETF-tab exposure search could exhaust the day (DML-1204-4) did not prompt a check of the other routes in the same Worker. `/api/etf-changes`, `/api/etf-overlap` and `/api/etf-compare` sit beside it, and COST.CR had already listed all three as callers.
3. **Public-route cost has been found by accident four times:** `GET /status` 2–4M (ASSESS.SEC F2), `/api/etf-exposure` ≈ 1.9M (COST.CR X1, out of scope), entity search ≈ 43k LIKE scan (DML-1209-3, in passing), and `/api/etf-changes` ≈ 70M (Cloudflare, in production). Nobody has ever been asked to cost every public route.
4. **Hand corrections are rising (2 → 12) and some now rewrite bindings (E16, E17).** Each was reasonable alone. Together they mean the factory's guarantees (approval bound to hashes, a run means a lease) hold only when the Main Lane chooses to keep them.
5. **Speed pressure.** Two pull-forwards (Thu 10, Sat 12) each compressed the review chain. E20 came from the first and E1 from the second.

---

## 4. Controls: what caught, what missed, what to add

### 4.1 What worked

- **Lane stop gates and pins:** caught E4, E6, E8, E9, E15 and E25 with **zero production writes** each time. This is the strongest control in the system. Keep it as it is.
- **Dispatcher scope check:** caught E14.
- **Per-packet read budgets with a stop at 80%:** contained E24 to ≈ 14% of a day.
- **Independent reviews:** found real defects in code (R1 concurrency, C3, M1–M6, F3). They review what they are asked to review, though, and no review was asked to measure live cost.

### 4.2 What missed

- **No control sits between the Main Lane drafting a Control and the lane reading it.** Everything Main-Lane-authored is checked only downstream, by the lane, by a reviewer, by the Founder or by Cloudflare.
- **Read budgets bound SQL that lanes type, not HTTP calls that make the Worker run SQL** (E1).
- **Reviews and rehearsals checked plans and sums, not measured costs** (E2).
- **Nothing stops the Main Lane editing a pinned or approved file**, apart from the lane noticing (E15). Nothing at all applies when the Main Lane also rewrites the binding (E16).

### 4.3 Recommended controls (specific, checkable)

**Before issuing any Control or Task — "Main Lane pre-issue check", recorded as a block in the Control:**

| # | Check | Would have prevented |
|---|---|---|
| C-1 | **Artefact check:** for every file the Control tells a lane to change, or every behaviour it asserts ("read on the day", "→ #2191", "flat file", "`set -a`"), quote the line of the artefact that makes it true: SQL, test, list, file format. No quote means the Control may not assert it. | E4, E6, E7, E9, E10, E11 |
| C-2 | **Pin search:** `grep` for hashes or pins of every file the Control allows a lane to change (tests, `*_summary.json`, evidence files) and list them in scope. | E9 |
| C-3 | **Condition feasibility:** every gate condition carried from a review is checked against the last 3 real occurrences ("has this ever been true?"). | E8 |
| C-4 | **Live-cost rule for HTTP:** any step that calls a D1-backed route (curl, browser, console tab) carries a **measured** worst-case rows-read figure for the exact inputs, plus the date and method of measurement, and a **stop on first non-200 with no retry**. "Estimated" is not accepted for any route whose plan contains a correlated subquery, `OR` across columns, `LIKE '%…'`, a self-join or a GROUP BY over a fund. | E1, E2, E23 |
| C-5 | **Consequence restatement:** when a date, scope or order changes, the Decision row lists what is no longer true in every open Control/runbook and every data set the change touches (e.g. "two more old-writer Sundays → migration set may grow"). | E5, E18, E20, E21 |

**Before a Start line (approval card):**

| # | Check | Would have prevented |
|---|---|---|
| C-6 | **Pin last, freeze after.** Append every record row first, then take pins, then show the card. From pin to `end`, the Main Lane writes nothing in the repo. This is already a stated rule; make the card generator refuse while any pinned file's mtime is later than the pin time. | E14, E15 |
| C-7 | **No post-approval edits, ever.** Any change after approval, a file name included, means a new version and a new approval. The Main Lane may never write a new hash into an existing `start_approval`. | E16 |
| C-8 | **Approval must name the exact ID** (and version, if more than one exists). Anything else gets a one-line clarification, not an interpretation. | E19 |

**Before a release:**

| # | Check | Would have prevented |
|---|---|---|
| C-9 | **Public-route cost inventory** (once, then kept current): every route of every Worker that reads D1, with measured worst-case rows for the largest fund or entity and the broadest term. Anything above 500k per call is a release blocker or gets a guard. | E1 (and the next one) |
| C-10 | **Rehearsal makes every live call the runbook will make**, at its measured cost, with d1-today read before and after each call, on a non-Sunday, outside freezes. A call that is too expensive to rehearse is too expensive to put in the runbook. | E1, E2 |
| C-11 | **Independent release-readiness check of the Main Lane's own Controls:** a reviewer with no part in drafting reads the release Control, Task and runbook against C-1, C-4 and C-6, and is told to look for Main Lane errors, not lane errors. | E1, E4, E15 |
| C-12 | **Date-change cooling-off:** a go-live date earlier than the one the Main Lane recommended needs every independent check above complete **before** the go/no-go, not on the same day. | E21, E20 |

**Standing hygiene:**

| # | Check | Would have prevented |
|---|---|---|
| C-13 | **Hand-correction budget:** any Main Lane write that moves a run state (READY → EXECUTING, EXECUTING → anything) without a lease is refused in code. Use a new run, or a recorded `outcome_override` field that does not fake a run. | E17 |
| C-14 | **Attribution rule:** when production misbehaves, the first statement to the Founder lists *this session's own* calls in the window before any external cause. | E3 |
| C-15 | **Environment truth sweep** at each release packet: CLAUDE.md DEPLOY_BRANCH, rollback sources, account id, credential expiry dates, decisions-log pointer. | E12, E13, E27 |
| C-16 | **Projection discipline:** a freshness date is published only with the method and the artefact it came from (built tier, measured capacity), and is restated whenever the release date moves. | E22 |

---

## 5. Does the remaining release work need extra independent checks?

**Yes. The Main Lane should not be the last check on any of it.** Specifically:

1. **MA-DEC-ETF.CHANGES and its review:**
   - The review must **measure**, not plan-check. Use a production-sized fixture: BND ≈ 17k rows, AGG ≈ 13k, MBB ≈ 11k per month, two months, in node:sqlite or a throwaway D1. Report rows read per call for the old and new code.
   - Live measurement before deploy is allowed **only on a small fund**, with d1-today before and after. Never call a large fund on the old code again.
   - **Overlap and Compare are in scope, not optional.** They share the self-join and `cusip OR name` shapes and are called from the same ETF tab (`ma-etf.js` :2104, :2319 per COST.CR).
   - Extend it to a **one-off cost inventory of every public D1 route (C-9)**, run by a lane independent of the ETF.CHANGES builder. This covers `/api/universe-changes`, the 13F routes, entity search (≈ 43k LIKE scan), `openfigi-status`, `/api/fi/*` and the Ops metric paths. Four of these have already surprised the project.
2. **Runbook v5:** needs its own **independent live-cost review** (not folded into a general runbook review). For every live call, the reviewer confirms the measured figure, its source, the stop-on-first-error rule and the cumulative read budget against R0, and confirms there is no retry anywhere. It must also re-derive the date-dependent items. The first new-code holdings run moves to Sun 20 04:00 at 80k, unattended, the morning after go-live, which is the same exposure the Sat 12 plan accepted. The COST set N may change after Sun 13's old-code run (re-read on the day under the `af9b951` template). The freeze dates, the watch list and the holdings projections (E22) also need restating.
3. **The rehearsal:** must perform C-10, so every S0/S5/S15 live call is made at its measured cost with d1-today bracketing, plus a dry run of the stop rule (inject a 500 and confirm the step stops). REHEARSAL2 did not call the proxy routes, and that gap is the 12 Dec failure.
4. **The release packet:** a reviewer independent of the Main Lane applies C-6, C-7, C-11 and C-15. It checks pin times against file mtimes, finds no post-approval edits, confirms every live call is costed, and confirms the environment truth (account id export, run-secret handling as corrected in DML-1211-10, FIRDS `.map` put file, current rollback targets) is right. The Founder's approval goes on the final hashes only after that reviewer's PASS.
5. **Residual risk until 19 Dec (DML-1212-3), stated plainly:** `/api/etf-changes` is public and called from the ETF tab. **One ordinary visitor opening Changes for BND, AGG or MBB is enough to cost ≈ 70M rows and take every D1 module down until 00:00Z.** That includes Sunday's 04:00 holdings run and 11:00 FIRDS run, the weekday exposure work and the site. The evidence that today's calls came from the run lowers the probability that it happened from outside. It does not lower the size of the outcome. Today's event shows the route was not in use, which says nothing about whether the route is safe. Keeping it live was the Founder's call, and the record should carry the size of that risk, not only its probability. The Main Lane should also read D1 insights for this route back as far as retention allows, to learn whether past unexplained outages since 1 Sep share this cause.

---

## 6. Record of this run

- Files written: this report only.
- D1, Cloudflare, network: none. Code: none run, none changed. Commit: none (the Main Lane commits this report unedited).
- Ended with `node tools/factory/dispatch.mjs end MA-DEC-AUDIT.ML`.
