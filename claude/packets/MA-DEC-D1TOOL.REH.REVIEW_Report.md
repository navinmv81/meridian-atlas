# MA-DEC-D1TOOL.REH.REVIEW — Report (Control v1)

```text
PACKET:     MA-DEC-D1TOOL.REH.REVIEW · Control v1 (sha256 14cdf5df…f049c) · Task v1 (sha256 dbfad421…1509) — both verified
RUN:        dispatcher r-20261221T201858Z-ac49 (interactive), Mon 21 Dec, from 20:18Z
ROLE:       Independent reviewer (did not build the tool, the plan or the runbook) — LANE_OPENER_v4.md (sha256 fc17f98b…b707, verified)
BASE:       f6b4ff721d94c81e49a5fe51f6417c3acc3eff96 = ls-remote origin refs/heads/December-2026
D1/HTTP:    none, except git ls-remote. No wrangler, no deploy, no commit, no edit. Scratch scripts only, outside the repo.
VERDICT:    PASS WITH CONDITIONS — reh.json may run Wed 23 Dec, 08:15–11:37Z.
            Conditions are run facts (§5) and one release-packet item (C-A). None needs code, plan or runbook edited.
```

The Status note planned this review for Wed 23, after the usage reset. The Founder started it on Mon 21; `begin` accepted it. It is desk-only, so the date changes nothing in the result.

## 1. Result

- **No write path.** I found no input that makes the tool send a statement that writes. 80 named attempts and 400,000 random ones changed nothing.
- **Reads are bounded.** The largest read in the plan is one full scan of `bond_offering_fact` (11,576 facts on record), done twice. Worst case by the plan's own rule is 70,760, recomputed.
- **Runbook v5.2 is arithmetically right,** and its diff holds only the authorised changes.
- **One thing to settle before Thu 24, not before Wed 23 (C-A):** an EXPLAIN tree shows seeks, not rows. A stop of "2 × seek count" read literally could stop a correct bond apply.

## 2. Preconditions: all passed

| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch; HEAD = origin | `December-2026`; both `f6b4ff7…` |
| `plans/reh.json` | `8171706556ff5799…b252`, matches |
| Runbook v5.2 | `c07327b22a9773ca…9ec9`, matches |
| Build reports | v2 `33369d60e000ea42…`, v1stop `dec0537182a5d9c0…`, match |
| Working tree under `tools/`, `App/`, `docs/` | clean |
| Test suite | 107 pass, 0 fail |
| `build-kit.mjs --check` | 237 files identical |
| Dry-run against the **real** ledger (read only) | exit 0; 66 records, sha256 `c2688df4…`; no id collision; 127 of 127 statements equal the kit's rendered file |

## 3. The tool feature

**The diff.** Only `render.mjs` changed in the tool's code. `d1m.mjs` and `tree.mjs` are untouched. The explain prefix is added by the tool itself (`d1m.mjs`, `renderStep`), never taken from a kit file, and every statement is checked again at the point it is sent.

**Attempts on the checker.** Each accepted text was also executed on a local SQLite database, comparing change count, schema and attached databases before and after.

| Attempt | Result |
|---|---|
| Bare DELETE, INSERT, UPDATE, REPLACE; lower and mixed case; tabs, newlines, BOM, non-breaking space; after comments | refused (9 of 9) |
| Bare write as an explain step without the prefix; `EXPLAIN` without `QUERY PLAN`; the prefix in a query step | refused |
| Prefix hidden in a `--` comment, a `/* */` comment, a string or a quoted name | refused |
| Second statement after `;`: plain, after comments, after a `';'` literal, after `''`, `""`, `[ ]` and backtick quoting, `/*/`, nested comment, NUL | refused |
| CTE-wrapped DELETE, INSERT, UPDATE, REPLACE; `RETURNING` | refused |
| ATTACH, DETACH, PRAGMA, VACUUM, REINDEX, ANALYZE, CREATE, DROP, ALTER, BEGIN, COMMIT, SAVEPOINT, each as explain and as query | refused (26 of 26) |
| `EXPLAIN QUERY PLANX DELETE …`; `EXPLAıN` with a dotless i | the checker accepts them; SQLite rejects both as syntax errors. Unreachable: the tool writes the prefix itself |
| `WITH … REPLACE (a) INTO t`; `pragma_user_version(7)` | accepted; SQLite rejects both. Not new in this commit |
| `SELECT 1 -- c<CR>; DELETE …` | accepted; harmless, because the comment runs to the newline in SQLite too |
| `EXPLAIN QUERY PLAN` + INSERT, INSERT OR REPLACE, REPLACE, UPDATE, DELETE | accepted; ran locally; nothing changed |
| 400,000 random token mixes | 20,251 accepted (8,419 with a write word); **0 changed anything** |

**End to end** (scratch copy of the tool, the repo's fake wrangler):

| Case | Result |
|---|---|
| Clean explain of a write | exit 0, one call |
| Explain with rows_read 1; rows_written 1; `changes` 1; `changed_db` true; rows_read missing; two results | each stops, exit 3 |
| Kit file holding a bare DELETE, used as a query step | refused, 0 calls |
| Two statements, CTE write, or a file with its own `EXPLAIN` prefix, as either kind | refused, 0 calls |

**Between the tool and wrangler.** All 127 statements passed through the real `npx` to a stand-in `wrangler` byte for byte (largest 13,499 bytes). Quotes, newlines and `;` in literals survive.

**D1 itself.** Two earlier D1 records already show EXPLAIN of a DELETE with 0 rows read: REHEARSAL.ONLINE E2 (also `changed_db` false) and REHEARSAL2 E4. PT1 shows the same for the first ptotal INSERT. I found no D1 record yet for an EXPLAIN of an UPDATE.

## 4. Plan against runbook §7.1

| Check | Result |
|---|---|
| Order | M-1 → M-2 → M-3 → M-4 → M-5 → M-6; every read directly follows its own explain; no `m6-*` statement is ever a query step |
| Byte identity | **all 101** file-based statements equal the release files at `c99256d`, using a splitter I wrote myself; 17 of them hold a `;` inside a literal. G2 matches v5.2; 1.2.1, the post-check, G3 and the 1.2.0 template match v4 |
| The 171 accessions | equal `ptotal-rows.tsv` and the accessions in the apply, which splits 40/40/40/40/11 |
| Budgets | M-1 20 · M-2 250 (each ≤ 100) · M-3 10 (limit 12) · M-4 34,000 · M-5 1,100 · M-6 0; every read stops at budget + 1 |
| Worst case | 2 × 35,380 = **70,760** ≤ 100,000 |
| d1-today gate | < 2,000,000 before every call (the runbook says ≤; the tool is stricter) |

**M-4 on a local copy (not D1 figures).** I loaded the November fact files: 11,576 facts, 1,990 tranche-0 rows for the 171 accessions. The budgets of 4,000 / 15,000 / 15,000 fit.

**Local plans.** All 108 explains ran on a local schema copy with 0 M-S1 hits. D1's own trees on Wednesday are the record.

**Is the plan-wide `bond_offering_fact` allowance safe? Yes, for Wednesday.**
- Only the three M-4 statements and the ten ptotal explains touch the table. The explains read nothing.
- If D1 chose a scan for 1.2.0, the read would be about 11,576 rows and would stop at 4,001. An inner-loop scan is still refused before the read.
- The cost: a scan in a ptotal tree does **not** stop the tool. I confirmed that. A person must read those ten trees (F-7).

## 5. Runbook v5.2

Every changed figure was recomputed in Python from the §4.1 and §4.2 inputs:

| Figure | Recomputed | Runbook |
|---|---|---|
| Unmetered go-live | 235,524 | same |
| Go-live, planned (equals the sum of the blocks) | 1,128,681 | same |
| Expected day | 1,200,699 (24 %) | same |
| Worst-day base | 4,554,524 | same |
| R0 margin / gate | 124,476 / 120,000 | same |
| Worst day at the gate | 4,845,524 | same |
| Block 5 / still to come before S5 | 48,715 / 48,782 | same |
| Block 4 gate / account at the R0 gate | 311,218 (use 311,000) / 306,742 | same |
| S14 read gate | −135,524 | same |

The diff is 46 lines added and 37 removed. All are decisions 1–4 of REH Control v2, the header, the history line, and the S12 date the builder declared (its N-1). No old gate or figure is still in force.

**Two notes, no edit needed for Wednesday:**
- **§7.1 M-3 still says "rendered from Tue's 1a".** The plan explains 3b with one fixed pair (AVEM 2026-05) that it reads first. REH Control v1 item 4 (b) allows this. So 3b gets a plan on Wednesday, **not a measured figure**; D-6 should record it that way, with a Thursday stop of 2 × N + 10.
- **§7 R6 asks for EXPLAINs E1–E5.** They are not in `reh.json`. They were last explained 11–12 Dec and run again on the day at S0.7 and S0.8a.

## 6. Conditions

### Run facts for the measurement Control (Wed 23)

- **F-1 Window.** Wed 23 Dec only; first call after 08:15Z, last before 11:37Z. The tool has no date gate, so check `date -u` first. Earlier runs averaged about 0.8 s per step, so expect a few minutes.
- **F-2 Pins.** HEAD = origin. Plan `81717065…b252`; `d1m.mjs` `20a8ef34…`, `render.mjs` `e348ff58…`, `tree.mjs` `282310d0…`. If HEAD has moved past `f6b4ff7`, `git diff f6b4ff7 HEAD -- tools/d1-measure` must be empty.
- **F-3 Ledger.** Before the run: 66 lines in `ledger.jsonl`, sha256 `c2688df4380b61b6…1a7c`, and 66 in `attempts.jsonl`. Anything else → stop. A clean run adds 127 lines to each.
- **F-4 Sign-in and environment.** `npx wrangler whoami` shows a login with `d1` scope. Set `CLOUDFLARE_ACCOUNT_ID` as in the MEASURE.CTRY Control. Leave `NODE_ENV`, `D1M_TEST_*` and `CLOUDFLARE_API_TOKEN` unset. The summary must show `"test_hooks": []` and `"node_env": null`, or the run is void.
- **F-5 Account.** Record `d1-today` before and after. Do not assume a low start: Mon 21 already stood at 1,001,420 at 07:52Z.
- **F-6 One run.** `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/reh.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`. No re-run, whatever the exit code. A stop at any step also loses every later step, including all of M-6, because used step ids are refused. The rest would then need a new plan file.
- **F-7 Read the trees.** Check all 88 M-6 trees for any `SCAN`. Expected: only `SCAN n-ROW VALUES CLAUSE` (ptotal apply) and `SCAN fund_entity_link` (UIT apply, 264 rows). **`SCAN bond_offering_fact` in any of the ten ptotal trees fails M-6**, even though the tool will not stop.
- **F-8 Record.** For each M-1…M-5 read: rows_read, rows_written and result. For M-4 also the results: 1.2.0 = 171, 1.2.1 = 0, post-check n = 0. For M-6: the tree, its sha256, and the C-A table.

### C-A — define the apply stop before Thu 24 (release packet)

C-3 stops an apply at "2 × the EXPLAIN-proven seek count". The tree says *how* a row is found, not how many times, nor how many rows each seek reads. Read literally, the rule can stop a correct apply:

| Statement | Seeks | Rows likely read | 2 × seeks |
|---|---|---|---|
| ptotal apply, 40 rows | 40 | about 80–120 (BND.BUILD §4: 350–520 for all 171, *est.*) | 80 |
| ptotal rollback 1–4, 40 accessions each | 40 | 1,357 / 1,620 / 1,998 / 1,921 (local copy) | 80 |
| ptotal rollback 5, 11 accessions | 11 | 528 (local copy) | 22 |
| UIT apply | a few key seeks | those plus a 264-row scan | far below 264 |

- **What to do:** the measurer records, per M-6 statement, the number of seeks (from the statement's list or rows), the rows each seek can read, and any small scan. The release packet turns that into an expected **rows read** figure and stops at 2 × that figure.
- **Why it matters:** the stop is checked after the statement has run, so a false stop would come after a correct write and could trigger a needless rollback.
- **The day's totals are safe.** The ptotal rollback is about 7,400 rows on the local copy and is not in the C6b-1 budget. It fits inside the 150,000 margin.
- This wording dates from v5.1; v5.2 did not introduce it. It can be met by figures in the release packet, without editing the runbook.

## 7. Not verified

- Anything on D1: real rows_read, D1's own trees, and D1's `meta` for an EXPLAIN of an UPDATE. If D1 reported `changes` above 0 there, the tool would stop; that is safe, but it would end the run.
- The live wrangler login and the live `d1-today` endpoint.
- The local figures in §4 and §6 come from the November load files, not from the live table.
