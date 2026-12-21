# MA-DEC-RUNBOOK5.REVIEW — Report (Control v1, Task v1)

```text
PACKET:   MA-DEC-RUNBOOK5.REVIEW · Control v1 (9baffce2e850bc3bf5eb08436542da9e76d9fcbd930c29f9d948946c023bedd8, verified)
          · Task v1 (7f0c8aa2140448b2d709efd5d248b7169e685b71b903f7e0dd70615cf3755888, verified)
RUN:      r-20261221T082007Z-05fb · LANE_OPENER_v4.md sha256 fc17f98b…b707 (verified) · Mon 21 Dec 2026
ROLE:     Independent reviewer (did not write runbook v4 or v5), interactive Claude Code
SUBJECT:  claude/packets/MA-DEC-GOLIVE_Runbook.md v5 (c2f48d8bc2faa84d…) at 74b64eb; drafter's report de73e53848fa6915…
VERDICT:  FAIL — four runbook edits needed (E-1…E-4, §7). All are small desk edits. None changes the step order,
          the day totals' method or the go-live date. Everything else holds; the rehearsal and release-packet conditions are in §8.
SCOPE:    Desk only. 0 D1, 0 wrangler, 0 deploy, 0 HTTP except one `git ls-remote origin`. No subagents, no commit.
          Local only: repo reads, the repo's own node test suites, and scratch copies of the proxy source and the kill-switch
          test under the session scratchpad (outside the repo). The runbook and code are unedited.
```

## 0. Preconditions (Task step 1)
- No `.git/*.lock`. Branch `December-2026`. `git rev-parse HEAD` = `ls-remote origin refs/heads/December-2026` = `74b64eb4e1fa5a90b54e2b00861c707a05c0c769`.
- Runbook sha256 `c2f48d8bc2faa84d…` ✓; drafter's report `de73e53848fa6915…` ✓ (both match the Control).
- `dispatch.mjs check`: eligible = [MA-DEC-RUNBOOK5.REVIEW], running = []. `begin` printed `BEGIN MA-DEC-RUNBOOK5.REVIEW run r-20261221T082007Z-05fb`.
- Every source cited in §4.4 was re-hashed and matches the runbook's prefixes: v8 `f5f824378ccc4e04`, EXPO `a387755221209033`, E1D `69ede8a4d87e90e8`, CTRY `2183b488cbdb5652`, SWITCHON.REVIEW `f827028596dabd7b`, EXP.SWITCHON.REVIEW `cc1ff38e038cc83e`, ROUTE.COST `3c763804be065e2e`, stop2 `8c953cc2232e61d7`, AUDIT.ML `2f2965cf58afbe83`.
- The uncommitted Main Lane records in the working tree were left untouched.

## 1. Item 1 — the route-call table

### 1.1 Totals, recomputed with `node` (scratch script; inputs are the §4.1 budgets, N = 8)
Every figure the runbook gives reproduces exactly:

| Figure | Runbook | Recomputed |
|---|---|---|
| Unmetered go-live (S0 11,133 · S2 171,493 · S4 3,858 · S6 9,559 · …) | 201,516 | 201,516 |
| Diff rows / charged | 105,248 / 106,246 | 105,248 / 106,246 |
| Exposure | 787,909 | 787,909 |
| **Go-live reads / writes** | **1,094,673 / 325** | **1,094,673 / 325** |
| Per-block sum (0…6) | 1,094,673 | 1,094,673 |
| Worst reads excl. R0 | 4,520,516 | 4,520,516 |
| R0 gate / W0 gate | 329,484 / 92,873 | 329,484 / 92,873 |
| Block-4 gate | 516,218 | 516,218 |
| Expected day | 1,166,691 / 2,260 | 1,166,691 / 2,260 |
| S14 gates | 75,698 / 69,484 | 75,698 / 69,484 |
| Stop figures C5-2…C5-8, C5-10 | 2,004 · 33,094 · 44,574 · 24,346 · 42,120 · 29,637 · 36,038 · 497,030 | same |

Arithmetic nit: the S4 sum uses 791 for the delete, but C4-3 budgets 791 + N. The difference is 8 rows (3,866, not 3,858). Immaterial.

### 1.2 Each cost against its source
| Call | Runbook | Source check | Result |
|---|---|---|---|
| C5-3/4 Changes VOO/IVV | 16,547 / 22,287 | v8 ledger `D2c-changes-*` (d1m run `…074504Z-76d6`, at `13d8ff5`) | ✓ The kit `changes.sql` is unchanged from `13d8ff5` to HEAD, and `measure-kit.test` (34/34) shows the kit = shipped SQL. These are the exact shipped statement. |
| C5-6 Overlap IVV/VOO | 21,060 | v8 `D2c-overlap-IVV-VOO` | ✓ `overlap.sql` is unchanged since `13d8ff5`. |
| C5-8 Compare IVV,VOO | 20,912 = 6,622 + 6,736 + 7,554, labelled **M** | v8 | **Basis mislabelled (N-1).** v8 measured `compare-pair` at `13d8ff5` (07:45Z, 18 Dec). `f8471a7` (08:15Z) then added the `po` CTE (`git diff 13d8ff5 HEAD -- …/compare-pair.sql`). So 7,554 is the old form, exactly as for C5-7. The stop rule already uses R-2's 2 × 11,340, so safety holds; the label should read "M (funds) + old-form pair; `po` unmeasured (R-2)". |
| C5-2, C5-5, C5-7 (XLE) | 1,002 · 12,173 (R) · 11,267 | v4stop / C2 rungs | ✓ R ratios as quoted (22.88, 8.10). |
| C5-10 Exposure APPLE INC | 248,515 | E1D `E1D-full-APPLE`, shipped `EXPOSURE_STOCK_SQL` at `9bc023d`, 19 Dec | ✓ |
| C5-12 Exposure US | 539,394 | CTRY `CT2-full-US` at `02ab548`, 21 Dec; served-set delta 5,585 ≤ 8,968 | ✓ The bound stays valid on Thu 24. No holdings run happens before S10, and expbf (old code, runs Tue/Wed/Thu 06:00) writes only `entity_exposure_monthly` / `fund_exposure_coverage`, never the served set. |
| C0-8…10 / C6-1…3 R-EXP1 | 786 / 742 / 6,503 | W1R5 steps c / e / a | ✓ (measured in November; small; stop on status) |
| C0-11 / C6-4 `/api/fi/coverage` | 1,528 | BND.CHECK §5: 1 + 34 + 943 + 550 = 1,528 **after** BND-02; ≈ 1,223 before | ✓ Conservative for C0-11. C6-4's "(+≈ 305)" is already inside 1,528 (N-3). |
| C0-2…5, C4-1/2 COST reads | 9 / 791 / 750 | stop2 §2 S0.8 | ✓ |
| C2-1 Health | 491 | inventory row 15 | ✓ (cited) |
| C2-2 openfigi | 171,000, labelled **M** | ASSESS.SEC O2: "≈ 171,000 (4 full COUNTs: ≈ 72.8k + 41k + 28.6k + 28.6k)" | **Derived from table sizes, not a measured `rows_read` (N-4).** A COUNT(*) reads the table, so the figure is sound, but the basis should say "derived". The response's own `rows_read` is recorded at S2. A **second recount** is not budgeted: see E-4. |
| T-n `d1-today` | 0 D1 | `ops-api.js:392–425`: one GraphQL subrequest, no `env.DB` | ✓ |
| C2-3/C13-1 401 probes | 0 D1 | `authenticateEmitter` (`ops-api.js:565–574`) parses the secret only. The dead-man check returns 401 before any D1 (`:1146`). | ✓ |
| C6c-1/2 page loads | 1,528 / ≤ 1,528 | Every page load also runs `doRefresh`/`doNews`/`fetchIPOCalendar`. These hit the proxy's quote and IPO pass-through (`?url=`, `?ipos=1`), which has no `env.DB`, so 0 D1 ✓. **But see E-3**: the bond URL named does not call the F2 route. | E-3 |
| B rows (C8-1, 3b, C6b-1, C7-1, C10-1) | marked B, rehearsal R14 | Registry reads `ops_case_event` by the UNIQUE `idempotency_key` and `ops_job_registry` by `job_id IN (…)`: seeks, so the ≤ 250 budget is plausible | ✓ labelling; conditions in §8 |

### 1.3 Other item-1 checks
- **No old-proxy route calls:** none are made by the lane (S0.12; §4.1 "Removed"); the S1/S6c page rules forbid the ETF tab. ✓
- **Smallest first:** Changes XLE → VOO → IVV; Overlap and Compare XLE+IVV → IVV+VOO; Exposure stock before country, each gated. ✓
- **One call each, no retry; stop on the first unexpected status (M4).** ✓
- **No `--file`:** `grep -n -- '--file'` matches only M1's prohibition text (lines 45–46). The D1R/D1Q helpers use `--remote --json --command`. ✓
- **Stop rules and actors:** every row in §4.1 has both. ✓
- **Exposure meter arithmetic** matches the code: `max(rows, 2,000)` (`src/index.js:360`, `:879`); reserve 780,000 (`:464`); 2.5M Mon–Sat (`:458`); diff 500,000 / 165,000 (`:271`, `:276`).

## 2. Item 2 — ordering, windows, meter, separate tracks
- **Date and calendar:** 21 Dec is a Monday, so Thu 24 / Fri 25 / Sun 27 are correct. Blocks 0–7 avoid every freeze window; S4 must end by 11:35; S9 is outside 05:50–07:10; S10 cannot straddle 17:40. ✓
- **Crons:** `wrangler-holdings.toml:52` = `0 4 * * sun,wed,fri` (named days, as CLAUDE.md requires); enrich `toml:36` = `0 6 * * *`, `50 6 * * *`; the proxy `wrangler.toml` has no trigger. The count stays 4 of 5. The first new-code holdings run is the **Fri 25 04:00Z** cron. ✓
- **expbf:** `SKIP_UTC_DAYS = [0, 1, 3, 5]` (`src/exp-backfill.js:39`), so Fri 25 is skipped and the first run is Sat 26. ✓
- **FIRDS `observed_since`:** the date rule gives 2026-12-27 for any time on Thu 24. ✓
- **Meter at switch-on (R-5):** S0.9 reads both `…_2026-12-24` keys. The live proxy has no meter (`git show 7cdb345:…/index.js` has 0 matches for `exposure_meter_|exposure_rows_|diff_meter_`), so no row is expected. A row found gets the documented single-key delete, with the Founder's yes. ✓
- **Pages / Worker / docs tracked separately (RF-4):** S1 (Pages) and S5 (proxy deploy) are separate steps with separate checks and S18 ledger rows; D-3/P4 verify `docs/`. ✓
- **Code references:** `src/index.js:31–35` switches, `:82` 700, `:94` 2,000, `:269` d3, `:455` x4, `:464`; `entities-api.js:1137` g4; `console-page.js:25` and `patch-rel.test.mjs:34` (`rel-20261217` today, bumped by P2/P3). All correct.

## 3. Item 3 — rollback
- Every step has a rollback (§3 table). S6 is entities-api-only before S10; the §6.2 order puts the trigger first. ✓
- **Proxy rollback is the switch-off source edit plus a deploy, never `9253b611`** (S0.4, S5, §6.2 #6, R-P). ✓
- **Drafter's finding 2 (`SHIPPED_ON`) is not fully handled.** I tested this locally on scratch copies, using `PROXY_SRC` and the repo's own test helpers:

| Scenario (source edit + `SHIPPED_ON` edit only, as the runbook prescribes) | `kill-switch.test.mjs` |
|---|---|
| HEAD as is | 8/8 pass |
| **Release flip** (`:35` → true, `SHIPPED_ON` + country) — P5 | **5 pass / 3 fail**: "shipped as is" (`:84–96`, asserts country off), "EXP.SWITCHON shipped" (`:127–141`), "Exposure off refuses the whole route…" (`:143–147`, `flipped` mismatch) |
| R-P Changes off · Overlap off · Compare off (today's HEAD) | 8/8 each |
| **R-P Exposure off** (`:34` false, out of `SHIPPED_ON`) | **5 pass / 3 fail** (the three EXP.SWITCHON tests load `on: []` and expect the stock search to answer) |
| **§6.2 #6 all off** (`SHIPPED_ON` empty) | **5 pass / 3 fail** (same three) |

The other proxy suites (`d1-limits` 61/61, `etf-changes`, `etf-diff-cache-meter`, `etf-diff-harden`, `etf-exposure` 37/37, `holdings-proxy`, `holdings-uit-routes`, `ops-health`) pass against the flipped source.

So as written, P5 leaves D-4/S0.3 red. And the two most likely emergency rollbacks (Exposure off, all off) fail at "`kill-switch.test` green", which stops the lane mid-incident. The runbook also says "all Exposure `:34`" alone. With country listed in `SHIPPED_ON`, a test that loops over `SHIPPED_ON` expecting answers fails, because country cannot answer with `:34` off (`REQUIRES`, `:46`). → **E-1, E-2.**

## 4. Item 4 — what the rehearsal (Tue 22, C-10) must measure, and with what limits
Read-only, after 07:10Z, outside the windows. `TODAY` is read before and after; it must be ≤ 2,000,000 before the first statement. Smallest first. One run per statement, no retry. Record `meta.rows_read` per statement in the release packet; on the day, the per-statement stop is 2 × that figure.

| # | Statement(s) | Order | Limit (stop the rehearsal if exceeded) |
|---|---|---|---|
| M-1 | G2 `etf_master` PK, 3 tickers (C10-1) | 1st | > 20 |
| M-2 | DAYS F2 post-check (read-only) and `registry-2026-12-jobs-precheck.sql` (D1Q, 18 rows) and `…-jobs-postcheck.sql` before any apply | 2nd | > 250 for the set; any single statement > 100 |
| M-3 | COST 3b rendered from Tue's 1a (N PK probes) | 3rd | > 2 × N + 10 |
| M-4 | S6b precondition 1.2.0 / 1.2.1 and the post-check (pre-apply: expects n 0) | 4th | > 1,000 for the set |
| M-5 | UIT P1–P5, G3, Q1–Q4 (pre-apply) | 5th | > 1,100 for the set |
| M-6 | EXPLAIN of every **apply** and **rollback** statement the day runs (registry ×2 + rollback, DAYS, ptotal, UIT, COST delete E4, R3) | any (0 rows) | any `SCAN` of a table over 1,000 rows, other than the documented E4 `SCAN s` |

- Applies cannot be measured read-only. On the day their per-statement limit is their EXPLAIN-proven seek count × 2, not "2 × rehearsal figure", which they will not have (§8 C-3).
- **S14 (O-3):** not measurable without running the new holdings code; it stays off on Thu 24.
- **S12 pre-check (≈ 2–3k est.):** measured on its own day, not on Tue 22.

## 5. Item 5 — secrets
- No key or secret value appears in the runbook. The only long hex string is the account id (`:30`), which Control C-5 specifies and which is not a secret. `.env.holdings-run` is named by path, never by value.
- Every secret step belongs to the Founder: S3 put, contract probes and key files [F]; S14 `cat` → `curl` → `unset` [F]; Access S13 [F]; Pages S1 [F]; signed-in console [F]. ✓

## 6. Item 6 — verdict
**FAIL.** Each of E-1…E-4 requires the runbook text to change (Control: a condition needing the runbook edited means FAIL). The edits are local to §1.2/§1.3, §6.2, S6c, §4.2 and §5. Desk-only, they can be made and re-reviewed before the Tue 22 rehearsal without moving Thu 24. Everything else checked in §1–§5 passes.

## 7. Required runbook edits
- **E-1 (P5, §1.3, D-3): the release commit's test edit is larger than `SHIPPED_ON`.**
  - Say that the country flip must also rewrite the three `kill-switch.test.mjs` tests that hard-code "country off" (`:84–96`, `:127–141`, `:143–147`).
  - Require the rewrite to derive every expectation from `SHIPPED_ON` and `REQUIRES`. Then a switch-off needs only the constant(s) plus `SHIPPED_ON`.
  - D-3 keeps the file allowed, with this scope named.
- **E-2 (§6.2 R-P and step 6; O-5): make the switch-off variants a prepared, tested artifact.**
  - "Exposure off" means `:34` **and** `:35` false, both removed from `SHIPPED_ON`.
  - O-5's "may prepare and test the five one-switch-off variants" becomes **must**: all five single-route variants plus all-off, each green on the full proxy suite (§1.3 ETF line). Add this as a D-row and to rehearsal R2 (each variant's dry-run bundle).
  - An R-P on the day then applies a pre-tested patch, not a new edit.
- **E-3 (S6c, C6c-2): the bond page URL.**
  - `#/fi/cik/92122` calls F1b `/api/fi/ciks/92122/bonds?limit=25&documents=1` (`ma-entities.js:2748`), not the F2 bond route.
  - "Proceeds, whole deal" renders only in the bond layer (`_fiOfferingHtml`, `:2411`, via `_navRenderBond` → `/api/fi/bonds/{acc}/{seq}`, `:2609`).
  - As written, the check either cannot see the field or needs a third route call (a click) that §4.1 does not list.
  - Fix: load `#/bond/0000092122-24-000083/<seq>` directly (seq from `ptotal-rows.tsv` / tranche 0) and name C6c-2 as F2.
- **E-4 (§4.2 worst day, §4.3, §5 "Thu 24 end of day"): the second `openfigi` recount.**
  - `ops-api.js:125–134, 160–190`: a snapshot is reused only while it is younger than 720 min, and the code allows up to 2 recounts a day (≈ 342k).
  - S2 recounts at ≈ 09:20Z. A signed-in Drift & Budget load after ≈ 21:20Z (the watch list's "Thu 24 end of day… (cached openfigi)") recounts again, +171,000.
  - At the R0 gate that makes the worst day 320,000 + 4,520,516 + 171,000 = **5,011,516 > 5,000,000**.
  - Fix, either:
    - the Thu 24 watch-list check uses the Cloudflare dashboard D1 metrics only, and nobody opens Drift & Budget after S2 + 11 h; or
    - add 171,000 to the worst day and lower the R0 gate to ≤ 158,484 (use 150,000).

## 8. Conditions for the rehearsal / release packet (no runbook edit)
- **C-1 (rehearsal):** the measurements in §4 with those limits; the figures go into the release packet's §4.1 copy (R15 diffs it).
- **C-2 (release packet):** fix the basis labels and nits N-1…N-6:
  - N-1: C5-8's pair is the old form.
  - N-2: the S4 sum is 8 rows low.
  - N-3: C6-4's "+305" is already in 1,528.
  - N-4: C2-2 is derived, not measured.
  - N-5: D1 `rows_written` counts index entries, so S6b/S7/S8 write figures run low. Immaterial against 100k.
  - N-6: §4.2 "worst day" excludes 08:45Z (S1) to ≈ 12:10Z (S5), when the old unbounded proxy routes are public (D-9; one EEM Changes call measured 5,946,020). State it beside the worst-day line so it is not read as a bound.
- **C-3 (release packet):** for D1Q applies (C8-1, C6b-1, C7-1, R3), replace the per-statement stop "> 2 × its rehearsal figure" with "> 2 × the EXPLAIN-proven seek count" plus the step's total budget. Applies have no rehearsal read figure.
- **C-4 (C-11 readiness review / Founder, O-3 + O-4):**
  - The first new-code holdings run is the **unattended Fri 25 04:00Z cron**.
  - Its reads are as unmeasured as S14's (DAYS est. ≤ 260k; the pipeline has no read cap).
  - The same cron ends the country-bound proof (O-4).
  - The release packet should state the Fri 25 worst day (background + 3,945,000 metered + holdings est.) and name who is alerted and what they do. That covers Cloudflare's usage alert, and the action is R-P Exposure off with the E-2 prepared patch.
- **C-5 (release packet):** the D-3 diff check must also list the kill-switch test rewrite of E-1. Rehearsal R2 runs the full proxy suites on each E-2 variant.

## 9. Files and actions
- **Written:** this report only.
- **Not written:** the runbook, code, `docs/`, Status, board, Tower, LANE_OPENER, CLAUDE.md, Decisions Log. No commit, no push.
- **Network:** one `git ls-remote origin refs/heads/December-2026`. No D1, no wrangler, no deploy, no route call, no secret or `.env*` read.
- **Local runs:**
  - `kill-switch.test.mjs` (HEAD: 8/8);
  - the same test with `SHIPPED_ON` edited, against scratch proxy copies (results in §3);
  - the other 8 proxy suites against the flipped copy (all green);
  - `measure-kit.test.mjs` (34/34);
  - a node arithmetic script.

  Scratch files are under the session scratchpad (`…/scratchpad/ks/`, `totals.mjs`), outside the repo.
