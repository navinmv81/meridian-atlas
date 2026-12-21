STOPPED AT GATE: runbook v5.1 §7.1 M-4 / §4.1 C6b-1 is wrong — the S6b checks cost far more than their 1,000-row limit (local copy of the bond facts: 1.2.0 precondition ≈ 1,990 rows; 1.2.1 and the post-check are full SCANs of bond_offering_fact, 11,576 rows each), so the rehearsal stops at M-4 and never reaches M-5. Also M-6 cannot run in the tool, as the Control anticipated. The plan is built and dry-run to the runbook as written; the Main Lane must amend M-4 before Wed 23.

# MA-DEC-D1TOOL.REH — Report (rehearsal measurement plan reh.json; desk, no D1)

```text
PACKET:   MA-DEC-D1TOOL.REH · Control v1 1b58e997…0356 · Task v1 53881bb9…181 · run r-20261221T131222Z-81be
ROLE:     Builder lane (LANE_OPENER_v4, sha256 fc17f98b…b707)
BASE:     91a36af = origin/December-2026 · release commit c99256d · runbook v5.1 6dacb30986d11e3c… · release build report 380697786b07f68e…
D1/HTTP:  none (no D1 call, no deploy, no route call; git to GitHub only)
OUTCOME:  STOPPED AT GATE (runbook §7.1 M-4 / §4.1 C6b-1 — §1). Deliverables committed for the Main Lane review.
```

## 1. Why the run stops (the gate)

**Finding G-1: M-4 cannot stay within its §7.1 limit, so a plan built to that limit ends the rehearsal at M-4, before M-5.**
- **What §7.1 says.** M-4 = "S6b precondition 1.2.0 / 1.2.1 and the post-check", limit "> 1,000 for the set". §4.1 C6b-1 budgets the whole S6b step at ≤ 1,000. Its only basis is "guard ≈ 350–520 (BND.BUILD §4, *est.*)". That figure is for the **apply's guard** (an EXISTS that stops at its first row), not for these three read-only statements.
- **Schema.** `bond_offering_fact` has `PRIMARY KEY (accession_number, tranche_seq, field) WITHOUT ROWID` and no other index anywhere in the repo (`ma-nov-bond-cr2.sql`).
- **What the statements do on that schema:**
  - **1.2.0** (`tranche_seq = 0 … accession_number IN (171)`) does a PK-prefix seek per accession and reads every tranche-0 fact row of each.
  - **1.2.1** and the **post-check** (`field = 'proceeds_total' AND parser_version = 'bonds-offering-1.2.1'`) cannot seek. They are a full `SCAN bond_offering_fact`.
- **Local copy.** I loaded the 25 Nov offering load into node:sqlite: `offer-apply-run1/2.sql`, with their bond_issuance guards stripped. This is a local estimate, not a D1 figure (C-17).
  - It holds **11,576 facts**, the exact figure in `Release_Ledger_November_2026.md`.
  - The 171 accessions have **1,990 tranche-0 rows**.
  - `EXPLAIN QUERY PLAN` gives `SEARCH … USING PRIMARY KEY (accession_number=? AND tranche_seq=?)` for 1.2.0, and `SCAN bond_offering_fact` for 1.2.1 and the post-check. Running `ANALYZE` changes neither plan.
- **Result.** The set costs about 1,990 + 2 × 11.6k ≈ 25k rows against a 1,000 limit. With §7.1's order (M-4 before M-5), the plan stops in one of two places:
  - at `REH-M4-pre-120`, after its call (≈ 1,990 > 520 rows read);
  - or at `REH-M4-pre-121-plan`, where M-S1 forbids `SCAN bond_offering_fact`.

  Either way **M-5 (S7 UIT, C7-1) is never measured**, and D-6 cannot be met for S6b or S7. The same arithmetic makes §4.1 C6b-1's "≤ 1,000 total" and the S6b step-total stop wrong for Thu 24.
- **Not decided here (Main Lane).** Options include:
  - new M-4 limits and budgets backed by a measured figure (also changing §4.1/§4.2);
  - running M-5 before M-4;
  - rewriting the 1.2.1 and post-check statements to use the PK (e.g. `accession_number IN (…) AND tranche_seq = 0 AND field = 'proceeds_total'`).

  Each is a runbook change: Control "No in-session deviations".

**Finding G-2: M-6 is not runnable with this tool (Control item 2: "say so and list it").**
- `render.mjs` `checkReadOnlySingle` refuses an `EXPLAIN QUERY PLAN` that is not followed by `SELECT`/`WITH`, or that contains a write keyword. That covers all 90 M-6 statements:
  - 88 reproducible statements: registry apply 10, apply-manual 26, registry rollback 36, DAYS apply 2 and rollback 2, ptotal apply 5 and rollback 5, UIT apply 1 and rollback 1;
  - 2 day-rendered statements: COST delete E4 and R3.
- `kits/reh/manifest.json` `m6` lists each one with its refusal. The test "M-6: the tool refuses…" checks every one.
- No tool change was made: Control item 2 prescribes listing them, and item 4 says "no new tool feature just for this". So the C-3 per-apply stop on Thu 24 ("2 × the EXPLAIN-proven seek count") still has no M-6 source.
- REHEARSAL2 shows D1 itself accepts these EXPLAINs (PT1: `EXPLAIN QUERY PLAN` of ptotal-apply statement 1). The open question is a tool decision, not a D1 limit.

**Note N-1 (no action):** runbook §7 still says "C-10, Tue 22". This Control says Wed 23 after 08:15Z, and the plan follows the Control.

## 2. What was built (allowed paths only: `tools/d1-measure/`, this report, the Control and Task)

| File | sha256 | What |
|---|---|---|
| `tools/d1-measure/plans/reh.json` | `ea17c3fd3d7525693960ea7885b67036bdfb1dd2ff9df641c73fbabc083d21fa` | the plan: 39 steps (20 explains at budget 0, 19 reads), runnable |
| `tools/d1-measure/kits/reh/build-kit.mjs` | `91fd0759…c9ec` | builds the statement kit from `git show c99256d:` and the runbook lines; `--check` |
| `tools/d1-measure/kits/reh/wrangler-splitter-4.96.0.mjs` | `c6af1f3d…a7d990` | the release build's splitter, vendored (body sha `dae7a5ff…77cf` = MA-DEC-RELEASE.BUILD §8's copy) + 5-line provenance header |
| `tools/d1-measure/kits/reh/statements/*.sql` (20), `rendered/*.sql` (40), `manifest.json` (`7003ca6e…4284243`) | — | the statements, their renderings (the dry-run cross-check), sources, M-6 list |
| `tools/d1-measure/test/reh.test.mjs` | `076ae03a…e604` | 10 tests |
| `tools/d1-measure/test/fixtures/reh-ledger/{ledger,attempts}.jsonl` | `c2688df4…1e7c` / `7d82bb90…00c8` | the real ledger copied byte for byte (66 + 66 lines, after MEASURE.CTRY2; `cmp` identical) |
| `tools/d1-measure/README.md` | `0d129e89…5267` | "Plans" entry, including the date note |

**Tool code (`d1m.mjs`, `render.mjs`, `tree.mjs`): not changed** (Control item 7). The kit builder and its test are new files, not tool changes.

## 3. Statement → source (Control item 1)

Every D1Q statement is taken from `c99256d`; these files are identical at HEAD (tested). Comment lines are dropped as D1Q drops them (`grep -v '^[[:space:]]*--'` inside `$(…)`; tested against bash). The text is then split with wrangler 4.96.0's splitter, which keeps `;` inside string literals. D1R texts are taken from the runbook line, with the shell expansion the runbook's command performs.

| Step ids | Kit statement | Form | Source |
|---|---|---|---|
| REH-M1-g2(-plan) | m1-g2 | D1R | v5.1 S10 (2) G2 |
| REH-M2-jobs-pre-2 | m2-jobs-precheck-2 | D1Q | `App/Ops/migrations/registry-2026-12-jobs-precheck.sql` statement 2 of 2 |
| REH-M2-days-post | m2-days-postcheck | D1Q | `registry-2026-12-holdings-days-postcheck.sql` 1 of 1 |
| REH-M2-jobs-pre-1 | m2-jobs-precheck-1 | D1Q | `registry-2026-12-jobs-precheck.sql` 1 of 2 |
| REH-M2-jobs-post | m2-jobs-postcheck | D1Q | `registry-2026-12-jobs-postcheck.sql` 1 of 1 |
| REH-M3-pair(-plan) | m3-pair-read | **helper** | not a go-live statement. Control item 4 (b) wants the pair taken from a read in the plan; this is a PK point read of AVEM `S000066454` `2026-05` |
| REH-M3-3b-plan | m3-cost-3b | D1R | v4 `1d58e8f` S4.3 3b (v5.1: "as v4 S4.3"); `$PAIRS` → `(?1, ?2)`, one tuple in the jq format |
| REH-M4-pre-120 | m4-ptotal-pre-120 | D1R | v4 S6b.2 first D1R (v5.1: "as v4 S6b.2"). `$ACC` from `ptotal-rows.tsv@c99256d` equals the v4 shell line run as written (tested; 171 distinct accessions) |
| REH-M4-pre-121 | m4-ptotal-pre-121 | D1R | v4 S6b.2 second D1R |
| REH-M4-post | m4-ptotal-post | D1R | v4 S6b.4 |
| REH-M5-p1…p5 | m5-uit-p1…p5 | D1Q | `ma-dec-hld-uit-link-1-precheck.sql` statements 1–5 |
| REH-M5-g3 | m5-uit-g3 | D1R | v4 S7.2 G3 (v5.1: "the v4 S7.2 statement") |
| REH-M5-q1…q4 | m5-uit-q1…q4 | D1Q | `ma-dec-hld-uit-link-3-postcheck.sql` statements 1–4 |

**Byte-identity, stated exactly:**
- **D1R statements and the pieces of multi-statement D1Q files:** the exact text.
- **One-statement D1Q files:** wrangler returns these unsplit, and the tool trims every statement (`render.mjs`). So the kit text is the D1Q text without its leading and trailing whitespace. Only `m2-jobs-postcheck` loses anything: one leading newline (`day_text_edge_whitespace_trimmed: true` in the manifest). The trailing `;` is kept.
- **Server-side split:** D1 splits a remote `--command` itself (release build §8), which cannot be observed offline. The kit uses wrangler's split.
- **P2 and Q2** are byte-identical text (pre-apply). Both are kept, because the day runs both.

**M-3 choice: (b).** Option (a) is not available: the tool cannot render 3b from 1a's output (its only result-fed parameters are a R0-style `pick` and a `months_as` month look-up).
- `REH-M3-pair` reads the pair's month with `months_as`, `expect_months ["2026-05"]`.
- `REH-M3-3b-plan` is rendered with that month.
- The pair comes from the day's 1a set (MA-DEC-HLD.COST.FIX.REVIEW "Today's set", 11 Dec; REHEARSAL2 E5 used the same set) and is a header row in R0 (17 Dec).
- On Thu 24 the 3b stop is 2 × N + 10.

## 4. Order, budgets and limits (Control items 3 and 5)

- **Order:** M-1 → M-2 → M-3 → M-4 → M-5 (§7.1). Each statement's explain (budget 0: any row read stops) runs right before its one read. Inside a group, statements go smallest first, by their plan shape.
- **Per-statement stop:** each read has `stop_at_rows_read = budget + 1`, so it stops when rows_read > budget. That is tighter than the tool's own 2 × budget stop.
- **Set limits:** the tool cannot enforce a set, so the budgets of each group add up to exactly its limit (Control item 3).

| § 7.1 | Limit | Budgets (reads, in run order) | Sum | Check |
|---|---|---|---|---|
| M-1 | > 20 | g2 20 | 20 | stop at > 20 = limit |
| M-2 | > 250 set; > 100 single | jobs-pre-2 10 · days-post 40 · jobs-pre-1 100 · jobs-post 100 | 250 | 250 ≤ 250; each ≤ 100 |
| M-3 | > 2 × N + 10 (N = 1 → 12) | pair read 10 · 3b explain 0 | 10 | 10 ≤ 12 |
| M-4 | > 1,000 set | pre-120 520 · pre-121 240 · post 240 | 1,000 | 1,000 ≤ 1,000 (but see G-1) |
| M-5 | > 1,100 set | p1 10 · p2 10 · p3 10 · q1 10 · q2 10 · q4 20 · p5 175 (measured 167, REHEARSAL.ONLINE X9) · p4 285 · q3 285 · g3 285 (`fund_entity_link` 264, ROUTE.COST L6) | 1,100 | 1,100 ≤ 1,100 |

- **Gates:**
  - d1-today < 2,000,000 on every call (plan field), and set explicitly on the first query step `REH-M1-g2`;
  - day cap 10,000 (today's ledger spend + the next budget).
- **Date:** the tool cannot refuse other days — it has no date gate, only its window and Sunday blocks. The rule "run only on Wed 23 Dec 2026, after 08:15Z" is written in the plan note and the README.
- **M-S1** (plan-wide, so M-1…M-5 explains get it too):
  - `forbid` `SCAN` of `fund_holdings_monthly`, `bond_offering_fact` (11,576), `ops_case_event` (no size on record) and `fund_snapshot_monthly` (744). The only allowed SCAN of the header table is the documented E4 `SCAN s` (runbook v5.1 §7.1 M-6; S0.8a at `:186`), and E4 is not in this plan.
  - Also `forbid` `ANY(`: a skip-scan reads the whole table without the word SCAN.
  - No inner-loop SCAN exemption.
  - Allowed small scans: `fund_entity_link` 264 and `sqlite_master` 167. An advisory local EXPLAIN of all 20 statements shows no inner-loop scan and only these scans, plus the two M-4 ones of G-1.
- **Worst case (Control item 5), computed:**

```
node -e 'const p=require("./tools/d1-measure/plans/reh.json");let w=0;for(const s of p.steps)w+=2*s.budget;console.log(w)'
→ 4760   (= 2 × (20 + 250 + 10 + 1,000 + 1,100) = 2 × 2,380) ≤ 10,000
```

## 5. Dry-run (Control item 6)

`node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/reh.json --show-sql --ledger tools/d1-measure/test/fixtures/reh-ledger` → exit 0, 259 lines (output sha256 `289a8a34…751c`).
- The fixture is the real ledger copied byte for byte: 66 records, `c2688df4…1e7c`; attempts 66, `7d82bb90…00c8`. Its result: step-id collisions none, after_stop ok, runnable yes.
- **All 39 rendered statements are printed**: 131 SQL lines; nothing is DEFERRED. 3b is a preview, using the month the pair read is expected to return.
- Each rendering equals the kit's `rendered/` file.
- Planned maximum 2,380 ≤ day cap 10,000.

## 6. Tests

`node --test --no-warnings tools/d1-measure/test/*.test.mjs` → **105 pass, 0 fail**: the existing 95 plus 10 new ones in `reh.test.mjs`. They check:
- **Kit:** the kit equals a fresh build; the D1Q sources at `c99256d` equal the working tree; the D1Q rendering equals bash `grep -v` in `$(…)`; `$ACC` equals the v4 shell line run as written; 3b and the pair read have the exact text; every vendored splitter function appears verbatim in the installed wrangler 4.96.0 `cli.js`.
- **M-6:** all 90 statements are refused by the tool.
- **Plan structure:** order, explain before every read, stops, set sums, worst case 4,760, new ids.
- **Dry-run** against the fixture.
- **Canned Wednesday run** with the fake wrangler: 39 calls, each sending exactly the kit's rendered file.
- **Stops:**
  - M-2 statement at 101;
  - M-4 pre-120 at 1,990 (before M-5);
  - `SCAN bond_offering_fact` and the skip-scan `ANY(` at M-4's explain;
  - the pair header gone;
  - an explain reading a row;
  - d1-today at 2,000,000;
  - Sunday and the 11:40 window;
  - the day cap.

## 7. Left unmeasured / open
- **M-4 (G-1):** stops on Wed as built, so **M-5 is not reached** until §7.1 / §4.1 is amended.
- **M-6 (G-2):** none of the 90 statements is explained by this plan. COST delete E4 and R3 are also not reproducible byte for byte before the day: they are rendered from S4's own 1d/1b output.
- **3b:** explain only, by design (option (b)). It does not measure an N-pair read.
- **The helper read `m3-pair-read`** is the one plan statement that the day does not send.
- **D1's server-side split** of multi-statement `--command` text cannot be observed offline. The release build said to check the result count when S8 runs.
- **Day/time:** not enforced by the tool (note in the plan and the README).
