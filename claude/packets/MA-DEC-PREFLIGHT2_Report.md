# MA-DEC-PREFLIGHT2 — Report (R1 ends on a re-count; R1 test gaps; R1 stop reported as progress — build only)

```text
PACKET:     MA-DEC-PREFLIGHT2 · Control v1 (07722a9a…e97e8) · Task v1 (b11222f9…2e3b) — both match _Status.json
RUN:        r-20261206T102037Z-085c · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   Engineering Lead (ETF and Ops domain rules for their own files)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD = ls-remote = ce2a544cd9b4ed87557942b9167849e220890dfe · all 7 Task pins matched
COMMIT:     9006cbe88857d6d2eabc48a0d9ac494525aa9497 on ce2a544, pushed; ls-remote origin refs/heads/December-2026 = 9006cbe…
ACTIONS:    code + tests + UIT re-pin + one commit + push. No D1 (Sunday), no deploy, no Cloudflare API call, no secret,
            no .env*, no subagent. Mutation / old-code runs in scratch trees outside the repo.
OUTCOME:    all five items built; review needed (MA-DEC-PREFLIGHT2.REVIEW).
```

## 1. What changed

### C3 — R1 ends on a re-count (`App/ETF Refresh/src/holdings-pipeline.js`, `storeHoldings`)
- The first-visit stale-row delete is now two nested loops:
  - The **inner** loop is the PREFLIGHT chunk loop, unchanged: the per-chunk pre-check, the header DELETE before chunk 1, the chunk DELETE, counting the writes, and the post-chunk guard. `meta.changes` may still end a pass early.
  - After each pass, the existing `(series_id, report_month)` COUNT is run again. If it is 0, the loop goes on to insert. If it is > 0, another pass runs under the same per-chunk pre-check.
- **No-progress stop.** If a pass leaves the count where it was (nothing deleted), the function returns `budgetStopped`. It never inserts and never writes a header while stale rows remain. This also bounds the loop: every pass that continues must lower the count.
- **Cost.**
  - Normal case (D1 reports truthfully): + 1 COUNT read per first visit.
  - Lying meter: + 1 COUNT per pass.
  - Budget stop after at least one chunk: + 1 COUNT, so the deleted figure is exact.
  - No new write statement, no new table, route, cron or secret.

### N4 — the delete is reported as progress
- `storeHoldings` returns `staleDeleted`, computed as first COUNT − last COUNT, never from `meta.changes`.
- That value flows up the chain: `processEtfHoldings` (every return path) → `visit()` sums it into `staleRowsDeleted` → the run summary `stale_rows_deleted` → `holdingsEvent()` `detail.stale_rows_deleted`. The field is added only when it is > 0, so the detail stays well under 2 KB. `items_progressed` is unchanged.
- **Ops.** A new pure, import-free rule in `App/Ops/src/lateness.js`: `staleDeleteProgress(detail)`. It is true when `Number(detail.stale_rows_deleted) > 0`. All three sites use it, the same way as the F1 tier exemption:
  - `lateness.js`: a `stale_progress` field per run, plus `progressRun`. This covers both the cursor×3 branch and the F4 branch.
  - `sweep-ext.js`: `progressRun`.
  - `etf-cycle.js`: the `frozen` condition.
- `sweep-ext.js` and `etf-cycle.js` still import only `./lateness.js`. There is no cross-domain import, and the ETF tests do not import Ops.

### N1–N3 — tests only (no code change)
See §2.

## 2. Tests

**New tests**

| Test | File | Covers |
|---|---|---|
| PREFLIGHT2 C3 (1) | `ETF Refresh/tests/holdings-days.test.mjs` | `changes: 0` with the real deletes. Every DELETE runs before the first insert; final rows = 3 (no stale row left); header written; `stale_rows_deleted` 2,500 |
| PREFLIGHT2 C3 (2) | same | Over-reported `changes: 5000`. Same assertions |
| PREFLIGHT2 C3 (3) | same | No-op DELETE reporting `changes` 0, and separately 1000. One pass, then: no insert, no header, the 2,000 stale rows still present, no key, not held, no new fund started |
| PREFLIGHT2 N1 | same | One 500-row chunk that is also the last. Pre-check passes (54,999 < 55,000); real cost 10,000 trips the post-chunk guard. Expect: no insert batch, no key, not held |
| PREFLIGHT2 N2 | same | Boundary. 45,000 + 1,000 × 10 = 55,000 → no delete. 44,999 → delete |
| PREFLIGHT2 N4 | same | Delete-only budget stop. `items_progressed` 0, `detail.stale_rows_deleted` 1,000, detail ≤ 2 KB. A stop with nothing deleted → no field |
| F3 (5) | `Corporate Atlas/tests/preflight-enrich.test.mjs` | 301/302/303/307/308 with a valid-looking JSON body (`{ok:true,rowsWritten:1234}`, which parses) → null on the binding path and on the URL path |
| N4 (1)–(5) | `Ops/tests/preflight2-n4.test.mjs` | Delete-only run(s) not frozen in lateness, sweep and etf-cycle. 0 or missing → still frozen. Rule edge cases. Shared-import check |

**Test-harness fix (same file).** The `inflateDeletes` wrapper in `holdings-days.test.mjs` handed wrapped statements to `d1.batch()`. Those statements have no `_rec`, so any insert *through the wrapper* threw and became a fund error. Existing R1 tests never reached an insert, so this was latent. But it would have hidden an N1 mutation, because the insert never lands. Both wrappers now unwrap for `batch` (`_st`).

**Re-pin.** In `Ops/tests/preflight-f1.test.mjs` F1 (6), the import regex now requires `import { tierProgress, staleDeleteProgress } from './lateness.js';`. The "no other import" check is unchanged.

### Mutation check A — new tests on `ce2a544` code (`git archive ce2a544` + the new test files)
- **ETF `holdings-days`: 5 fail, 15 pass.** The failures are C3 (1), (2) and (3), N1 and N4.
  - On the old code, N1 fails only on the new `stale_rows_deleted` assertion. The guard itself exists there.
  - N2 passes, as expected: the `>=` is unchanged.
- **Ops `preflight2-n4`: 4/5 fail.** N4 (3), "still frozen without the field", passes on the old code, as it should.
- **Entities `preflight-enrich`: 7/7 pass.** F3 (5) covers no code change.

### Mutation check B — on the new code (scratch copies; `PIPELINE_SRC` / `OPS_SRC` / `ENRICH_SRC`)

| Mutation | Caught by |
|---|---|
| N1: post-chunk guard removed (`if (false)`) | PREFLIGHT2 N1 (1 fail) |
| N2: R1 pre-check `>=` → `>` | PREFLIGHT2 N2 (1 fail), and UIT pin |
| C3: re-count ignored (break after the pass, as before) | C3 (1), (2), (3) |
| C3: no-progress stop removed | C3 (3). It stops on the wrapper's 50-call bound instead of hanging |
| N3: F3 `!r.ok` → `r.status >= 400` (3xx treated as ok) | F3 (5) only. This is the mutation PREFLIGHT.REVIEW reported as surviving |
| N4: `lateness.js` drops `stale_progress` | N4 (1), (2) |
| N4: `sweep-ext.js` drops the rule | N4 (1), (2), (5) |
| N4: `etf-cycle.js` drops the rule | N4 (1), (2), (5) |
| N4: `> 0` → `>= 0` | N4 (3), (4) |

### Full suites (repo working tree, Node v24)

| Suite | Result |
|---|---|
| ETF `node --test tests/*.test.mjs uit/tests/*.test.mjs` | 105/105 (was 99, + 6 new) |
| Entities `node --test` (default discovery) | 265 pass, 26 skip, 0 fail on two consecutive full runs. **One earlier full run had 1 fail:** `firds-ops-seed.test.mjs` "[writes unchanged]" (spawned-subprocess test, 2.3 s). The file and the code it tests are untouched by this packet (last changed `9281c50`). It passed 3/3 in isolation and in both reruns. I judged it a transient concurrency flake, not a regression, and did not stop. The reviewer may want to watch it. |
| Ops `*.test.mjs` | all pass, except `ops-a` 0/1: the known `[REL.GO M-2] docs/ mirror` item (`ma-etf.js`, `ma-ops.js`). New: `preflight2-n4` 5/5; `preflight-f1` 6/6 |
| Ops contract scripts | all pass: boost, cases 66, console-shell, control-split 101/101, dq ×3, heartbeats 39/39, invocations 4, migration-m1 29, schedules 24, sweep, sweep-ext 34. `ingest-contract.mjs` is a live script that needs ingest env/secrets; not run (by rule) |

### UIT re-pin (eighth accepted state)
- `holdings-pipeline.js` sha256 = `a66883a41e5e515ca5df99a637aaa5605933cfb991f32e2a058cff28f211ca24` (`PREFLIGHT2_PIPELINE_SHA`).
- `storeHoldings` slice = `18738f60…54a4`; re-count R1 block = `7a78dc49…dc65`.
- **The undo is proved.** The new R1 block is swapped back for the PREFLIGHT block, and `staleDeleted` is dropped from the two later returns. The result equals the PREFLIGHT slice (`58f90a56…3c1b`) byte for byte, then the DAYS slice, then the COST slice, as before.
- The PREFLIGHT block is kept as the fixture `App/ETF Refresh/tests/fixtures/preflight-r1-block.txt`. Its sha is checked against the existing `PREFLIGHT_R1_BLOCK_SHA` (`1ebd282b…8fa1`), so the fixture verifies itself.
- **Accepted set:** UIT, FIX0, CURSOR, COST, UITCIK, DAYS, PREFLIGHT, PREFLIGHT2. uit-build 13/13.
- **Negative experiment.** A one-byte change (`>=` → `>`) to the pipeline in a scratch copy → uit-build 2 fail (the pipeline-state test and the summary test). The unmutated copy → 13/13.

## 3. Dry runs (no deploy)

`wrangler deploy --dry-run -c <toml> --outdir <scratch>` (wrangler 4.96.0) was run on the working tree and on `git archive ce2a544`. Exit 0 on all four.

| Worker | Bindings and vars versus ce2a544 |
|---|---|
| meridian-holdings | identical: DB (meridian-etf), OPS_INGEST_URL, OPS_EMITTER |
| meridian-ops | identical: DB + 14 vars |

`wrangler-holdings.toml` and `wrangler-ops.toml` are unchanged since `ce2a544`, so the crons are unchanged.

## 4. Go-live notes (for the go-live packet; no change to PREFLIGHT §4 order)
- **C3 is closed by the fix, so no Main Lane acceptance is needed.** PREFLIGHT.REVIEW §3 C3 offered a post-delete stored-COUNT check as the alternative to fixing. It is no longer required, but it stays a cheap confirmation.
- **N4.** Step 6, "no false `job_frozen`": a delete-only run now carries `detail.stale_rows_deleted` and is not judged frozen, but only once **both** meridian-holdings (emits the field) and meridian-ops (reads it) are deployed. The PREFLIGHT §4 order already deploys Ops (step 1) before holdings (step 4). Until both are live, the PREFLIGHT.REVIEW N4 note still applies.
- **C1 (EXPLAIN at step 0) still applies unchanged.** The COUNT is the same statement, now also run after each pass.
- **The D1-call bound still holds.** Each pass adds ≤ 1 COUNT. Passes are bounded by budget per chunk and by strictly falling counts.

## 5. Non-actions
- No D1 of any kind, no Cloudflare API call, no deploy, no secret, no `.env*`, no subagent.
- No front end, no other Worker or route.
- Not touched: Status, STATUS_BOARD, Tower, LANE_OPENER, config, `13F Seed/gleif-seed.js`, `_to_delete/`.
- Main Lane records were committed only as pinned, unedited (7 files, shas re-checked just before the commit).
- `git add` used explicit paths only. No amend, reset, rebase, pull, force or delete in the repo.
- `MA-DEC-PREFLIGHT2_Status.json` is not committed. This report is written after the commit and is not in it.
- Scratch trees (`git archive ce2a544`, a working-tree copy, mutation copies, dry-run bundles) are in the session scratchpad, outside the repo.
