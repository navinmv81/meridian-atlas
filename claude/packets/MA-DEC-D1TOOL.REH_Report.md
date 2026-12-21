# MA-DEC-D1TOOL.REH v2 — Report (rehearsal plan v2: M-4 limits, M-6 explains of write statements, runbook v5.2; desk, no D1)

```text
PACKET:   MA-DEC-D1TOOL.REH · Control v2 fd19c272…a99e · Task v2 26b6dbd1…8a1d · run r-20261221T144932Z-760a
ROLE:     Builder lane (LANE_OPENER_v4, sha256 fc17f98b…b707)
BASE:     4926acb = origin/December-2026 (checked) · release commit c99256d · runbook v5.1 6dacb30986d11e3c… (79bf174)
          · pinned v1 report MA-DEC-D1TOOL.REH_Report_v1stop.md dec05371…8288 (checked)
D1/HTTP:  none (no D1 call, no deploy, no route call; git to GitHub only). No write statement was run anywhere; the
          88 M-6 statements were only planned by a LOCAL node:sqlite EXPLAIN (advisory, §6), never against D1.
OUTCOME:  done — plan v2 + tool feature + runbook v5.2, for Main Lane review.
```

## 1. Results

| Item | Value | Command |
|---|---|---|
| Plan `tools/d1-measure/plans/reh.json` | sha256 `8171706556ff57995ee6737152dcbbe54d3b0189289d8b1ecd2997319f25b252` | `shasum -a 256` |
| Plan worst case | **70,760** ≤ 100,000 (= 2 × (20 + 250 + 10 + 34,000 + 1,100 + 0)) | `node -e 'const p=require("./tools/d1-measure/plans/reh.json");let w=0;for(const s of p.steps)w+=2*s.budget;console.log(w)'` → `70760` |
| Plan shape | 127 steps: 108 explains (20 M-1…M-5 + 88 M-6), 19 reads; day cap 100,000; d1-today < 2,000,000 | same `node -e`, step counts |
| Runbook `claude/packets/MA-DEC-GOLIVE_Runbook.md` v5.2 | sha256 `c07327b22a9773cad6b7d134cb83cee5f13c41aaeeb8614d82487d6c5e399ec9` | `shasum -a 256` |
| Tests | **107 pass, 0 fail** (95 before + 1 new transport test + 11 in `reh.test.mjs`, 10 of them rewritten for v2, 1 new) | `node --test --no-warnings tools/d1-measure/test/*.test.mjs` |
| Kit | 237 files, identical to a fresh build | `node tools/d1-measure/kits/reh/build-kit.mjs --check` |
| Dry-run | exit 0, 879 lines, output sha256 `dc52dfe1…a8f5`; runnable yes; 66 ledger records, no collision, after_stop ok; nothing DEFERRED; **all 127 statements printed**, each `= kit rendered/…`; 88 lines `EXPLAIN QUERY PLAN INSERT/UPDATE/DELETE…`; "planned maximum (every step at budget): 35,380 rows ≤ day cap 100,000" | `node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/reh.json --show-sql --ledger tools/d1-measure/test/fixtures/reh-ledger` |

## 2. Decision 1 — M-4 limits (plan)

- **Budgets.** `REH-M4-pre-120` is 4,000 (stop at 4,001). `REH-M4-pre-121` is 15,000 (stop at 15,001). `REH-M4-post` is 15,000 (stop at 15,001). **The set is 34,000.** The statements are unchanged: the kit's M-4 files are byte-identical to v1's.
- **M-S1 scope: plan-wide (the tool cannot scope it).**
  - `m_s1` is a plan-level field only. `STEP` has no `m_s1` (`d1m.mjs:91–94`), and the Control authorised no other tool feature.
  - So `SCAN bond_offering_fact` is removed from `forbid` for the whole plan.
  - Still forbidden: `SCAN fund_holdings_monthly`, `SCAN ops_case_event`, `SCAN fund_snapshot_monthly` and `ANY(`. There is no inner-loop exemption.
- **Correction to the Control's premise.** The Control says "only M-4 touches that table". That is not so: the **10 M-6 ptotal statements** do too (apply ×5 `INSERT … bond_offering_fact`, rollback ×5 `DELETE FROM bond_offering_fact`).
  - With the plan-wide allowance, a `SCAN bond_offering_fact` in their trees would **not** stop the tool.
  - A LOCAL advisory EXPLAIN (§6, not a D1 figure) shows PK seeks for all 10:
    - apply: `SCAN n-ROW VALUES CLAUSE` + `SEARCH o EXISTS USING PRIMARY KEY (accession_number=? AND tranche_seq=?)`;
    - rollback: `SEARCH bond_offering_fact USING PRIMARY KEY (accession_number=?)`.
  - Their recorded D1 trees must be read after the run. The runbook M-6 row says so (v5.2).

## 3. Decision 3 — tool feature (`render.mjs` only) and tests

- **The change.** `checkReadOnlySingle(text, 'explain')` now also accepts `EXPLAIN QUERY PLAN` followed **straight** by `INSERT`, `REPLACE`, `UPDATE` or `DELETE`.
  - For such a step, only those four DML words are exempt from the forbidden list.
  - These stay refused: `UPSERT`, `RETURNING`, every schema, transaction and `PRAGMA` word, `WITH … <write>`, and a second statement.
  - A `query` step is unchanged: SELECT/WITH only, no write word.
  - Unchanged files: `d1m.mjs` (`20a8ef34…`) and `tree.mjs` (`282310d0…`), so the stops are untouched. An explain stops at rows_read > 2 × 0. Any explain stops at rows_written > 0 (or `changes` / `changed_db`).
- **Existing assertion changed.** The `d1m.test.mjs` assertion "`EXPLAIN QUERY PLAN DELETE FROM t` is refused" now asserts it is accepted, and that `EXPLAIN QUERY PLAN DROP TABLE t` is refused.
- **New test** "transport (REH v2 …)" covers four groups of cases:
  - **Accepted:** INSERT, INSERT OR IGNORE … SELECT, INSERT OR REPLACE, REPLACE INTO, UPDATE with a subquery, DELETE with a trailing `;`, `ON CONFLICT … DO UPDATE`, and a comment after the prefix.
  - **Bare writes refused:** DELETE, INSERT, UPDATE, REPLACE and `EXPLAIN DELETE`, as both an explain step and a query step. `EXPLAIN QUERY PLAN DELETE` in a query step is refused too.
  - **Hidden writes refused:**
    - the prefix inside a `--` or `/* */` comment;
    - `SELECT 1; DELETE`;
    - `; DELETE` after a `--` comment;
    - DELETE after `/* ; */`;
    - two writes;
    - `/* ; */; DROP`;
    - `-- ;` then `PRAGMA`;
    - `';'` in a literal then `; INSERT`;
    - `WITH … DELETE`;
    - `DELETE … RETURNING`;
    - `CREATE`, `DROP`, `PRAGMA` and `EXPLAIN` after the prefix;
    - `ATTACH` inside an INSERT.
  - **Through the CLI:**
    - an explain step of the fixture `delete` statement sends exactly `EXPLAIN QUERY PLAN DELETE FROM fund_snapshot_monthly WHERE series_id = 'S'`;
    - a canned rows_written 1 stops it, and so does a canned rows_read 1;
    - a `with-update` explain is refused with 0 calls.

## 4. M-6 in the plan (decision 3, second half)

- **Kit.** `build-kit.mjs` adds 88 explain-only kit statements, `m6-<file>-<n>`.
  - They are split from the release files exactly as the D1Q statements are (comment lines dropped, wrangler 4.96.0 splitter).
  - The test checks each against `git show c99256d:<file>`.
  - Counts: registry apply 10 (`jobs-apply`), apply-manual 26 (`jobs-manual`), rollback 36 (`jobs-rollback`); DAYS apply 2, rollback 2; ptotal apply 5, rollback 5; UIT apply 1, rollback 1.
  - Each has only a `rendered/<name>.explain.sql`, with no read rendering.
  - The manifest's `m6` gives each its `kit_statement` and the tool's verdict: `tool_refusal: null` for all 88.
- **Plan.** 88 steps `REH-M6-<name>-plan` come **last** (after M-5): kind explain, budget 0, params none, with M-S1 as in §2.
  - Each tree is recorded by the tool (`out/<id>.tree.txt`, `tree_sha256` in the ledger). These are the C-3 per-apply seek counts for Thu 24.
  - The canned Wednesday test sends 127 calls, each byte-equal to the kit rendering; 88 of them are `EXPLAIN QUERY PLAN INSERT|UPDATE|DELETE`.
  - Stops tested on an M-6 step (`REH-M6-jobs-rollback-02-plan`): rows_written 1, rows_read 3, and `SCAN ops_case_event`. Each stops with nothing later sent, and no bare write is ever sent.
- **The 2 day-rendered statements stay on the day.**
  - COST delete E4 runs at S0.8a. Its text is `WITH st AS MATERIALIZED (…) DELETE`, which the narrow feature still refuses; tested.
  - R3 runs at S4 and is rendered from the day's 1b.
  - Both are listed in manifest `m6` with `kit_statement: null`.

## 5. Changed numbers (runbook v5.1 → v5.2), with the command

One command computes every figure: `/private/tmp/claude-501/s/343827996361/scratchpad/v52.mjs` (scratch). Its inputs are the §4.2 budgets with S6b = 34,000 + 1,000. The same arithmetic as one line:

```
node -e 'const S6b=4000+15000+15000+1000,un=11133+171493+250+3866+37+9559+S6b+3056+1100+10+20,base=un+3945000+374000,b5=9559+S6b+3056+1100;
console.log({S6b,un,golive:un+105248+787909,expected:72018+un+105248+787909,base,worst:base+171000,r0max:4850000-base-171000,
worstAtGate:120000+base+171000,block5:b5,toCome:37+b5+30,s5acct:4850000-3945000-(37+b5+30)-374000-171000,s5atGate:120000+186742,
s14:4850000-base-171000-260000,planWorst:2*(20+250+10+34000+1100)})'
→ S6b 35000 · un 235524 · golive 1128681 · expected 1200699 · base 4554524 · worst 4725524 · r0max 124476 · worstAtGate 4845524
  · block5 48715 · toCome 48782 · s5acct 311218 · s5atGate 306742 · s14 −135524 · planWorst 70760
```

| Where | v5.1 | v5.2 |
|---|---|---|
| §4.1 C6b-1 budget / step-total stop | ≤ 1,000 / > 1,000 | ≤ 35,000 (M-4 set 34,000 + apply guard ≤ 1,000) / > 35,000; source column names the 1,990 *est.* and the two 11,576-row scans |
| §4.2 unmetered go-live (S6b term) | 201,524 (S6b 1,000) | **235,524** (S6b 35,000) |
| §4.2 GO-LIVE READS / table "Go-live, planned" / per-block Total | 1,094,681 | **1,128,681** |
| §4.2 Expected day | ≈ 1,166,699 (23 %) | **≈ 1,200,699 (24 %)** |
| §4.2 Worst day | R0 + 4,691,524 | **R0 + 4,725,524** |
| §4.2 Block 5 planned reads | 14,715 | **48,715** |
| §4.2 Margins: base / R0 max / gate / worst at gate | 4,520,524 / 158,476 / 150,000 / 4,841,524 | **4,554,524 / 124,476 / 120,000 / 4,845,524** |
| S0.6 go/no-go and §4.3 "At S0.6" | R0 ≤ 150,000 | **R0 ≤ 120,000** |
| §4.3 Before S5 (Block 4 gate) | still to come 14,782; account ≤ 345,218 (use 345,000); at gate 336,742 | **48,782; ≤ 311,218 (use 311,000); at gate 306,742** |
| §4.3 Before S14 / S14 text ×2 / S17 / O-3 | R0 ≤ −101,524 | **R0 ≤ −135,524** (still cannot pass: S14 off) |
| §7.1 M-4 limit | > 1,000 for the set | **> 34,000** (1.2.0 > 4,000; 1.2.1 > 15,000; post-check > 15,000) |
| §7.1 M-6 | 90 to explain | 88 at the rehearsal (last), 2 on the day; ptotal trees checked by reading them (plan-wide allowance) |
| Rehearsal day | Tue 22 | **Wed 23, after 08:15Z, before 11:37Z** — header FOR, §1.1 title, D-6, S12 (`:362`, see N-1), O-1, §7 title + §7.1 intro, `:695` S12 note |

Unchanged:
- W0 gate 90,000 / 92,869;
- Blocks 0–3 total 186,742;
- the metered ceiling, the rest of the day and the E-4 recount;
- §5 / §5.1 (Fri 25 has no S6b; §5 holds no figure that depends on S6b or R0).

The header carries the v5.2 VERSION entry and change list (R-1…R-4), with v5.1 kept below it. §8.2 History names v5.2 as this file and v5.1 at `79bf174`.

**Grep (`grep -nE "Tue 22|150,000|158,476|4,520,524|201,524|1,094,681|1,166,699|4,691,524|14,715|14,782|345,|336,742|101,524|4,841,524|1,000 total|> 1,000\b"`)**: what remains is history only.
- lines 7, 9 and 10 are the v5.2 change list, stating old → new;
- line 17 is the v5.1 change list ("R0 gate 320,000 → 150,000").

No stale C6b-1 "1,000", "150,000" gate or derived figure is in force.
- "RC-4" does not occur in the runbook. I read "RC-4/Block gates" as the §4.3 Block 4 (before S5) gate, and re-derived it.

## 6. Advisory local check of the 88 (not a D1 figure, C-17)

What was loaded into node:sqlite:
- the schemas `002-ops-control-plane.sql`, `ma-nov-bond-cr2.sql` and `App/ETF Refresh/schema.sql`, all at `c99256d`;
- `fund_entity_link` as in the exp test fixture.

On that copy:
- **All 88 statements EXPLAIN without error.**
- Every registry and DAYS statement is a `SEARCH ops_job_registry … (job_id=?)` and/or `SEARCH ops_case_event … (idempotency_key=?)`.
- The ptotal statements are as in §2.
- UIT apply has one `SCAN fund_entity_link` (264 rows, allowed), inside scalar subquery 3.

The tool's own `mS1()` was run over the 88 local trees with the plan's v2 rules and found **0 hits**. D1's plans on Wed are the record.

## 7. Notes

- **N-1:** runbook S12 (`:362`, v5.1 `:354`) said "not at the Tue 22 rehearsal". The Control's line list (`:16, :127, :135, :530, :652, :687`) missed it. I changed it to Wed 23 under decision 4's rule ("change the runbook's Tue 22 rehearsal mentions"), and it is named in the change list.
- **N-2:** §7.1 M-3 still reads "COST 3b rendered from Tue's 1a". This is not a "Tue 22" mention, so I left it as is (no in-session deviation). The plan's M-3 uses option (b), the fixed AVEM pair (v1 report §3), not the rehearsal day's 1a. The Main Lane may want the row to say so.
- **N-3:** `build-kit.mjs` now reads the G2 line from runbook v5.1 at `79bf174` (sha-checked). Before, it read the working tree, which is v5.2 now. A new test checks that the G2 line appears unchanged and exactly once in v5.2.
- **Pinned record:** `MA-DEC-D1TOOL.REH_Report_v1stop.md` (`dec05371…8288`) is committed. The v1 path now holds this v2 report. Control v2 and Task v2 are committed as packet records.

## 8. Still unmeasured after this packet (until Wed 23 runs)

- **All D1 figures:** M-1…M-5 rows_read, including M-4's real 1.2.0 cost (1,990 is a local estimate only) and the 1.2.1 and post-check scans, and the 88 M-6 D1 trees and their seek counts (C-3 per-apply stops).
- **COST delete E4 and R3:** explained only on the day (S0.8a / S4).
- **The 3b N-pair read:** explain only (option (b)). The helper pair read is not a go-live statement.
- **D1's server-side split** of multi-statement `--command` text: cannot be observed offline (S8 result count on the day).
- **S12 pre-check:** on its own day (≥ Mon 28). **S14:** off on Thu 24; Fri 25 cron is its first measurement.
- **Day/time:** not enforced by the tool. The plan note and README say Wed 23, after 08:15Z, before 11:37Z.

## 9. Files committed (explicit paths)

- **Tool code:** `tools/d1-measure/render.mjs` (`e348ff58…`).
- **Kit:** `kits/reh/build-kit.mjs` (`7ea92540…`), `kits/reh/manifest.json` (`a1d447f4…`), and `kits/reh/statements/m6-*.sql` and `rendered/m6-*.explain.sql` (88 + 88 new).
- **Plan:** `plans/reh.json` (`81717065…`).
- **Tests:** `test/reh.test.mjs` (`7706ab47…`) and `test/d1m.test.mjs` (`e0957ea6…`).
- **Docs:** `README.md` (`54fe7d22…`).
- **Runbook:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` (`c07327b2…`).
- **Packet records:** this report, `MA-DEC-D1TOOL.REH_Report_v1stop.md`, `MA-DEC-D1TOOL.REH_Control_v2.md`, `MA-DEC-D1TOOL.REH_Task_v2.md`.
- **Not staged:** Status, board, Tower, Decisions Log, CLAUDE.md, `13F Seed/gleif-seed.js`.
