STOPPED AT GATE: M-S1 hit at M0 — C1-changes-h1-inlined plan has inner-loop SCAN prv_c LEFT-JOIN (not on the HARDEN.REVIEW §6 exemption list); Founder chose stop; 0 rows read

# MA-DEC-DIFF.MEASURE — Report (Control v2, Task v2) — STOPPED AT M0

```text
RUN:       r-20261216T071435Z-793c · interactive Claude Code via LANE_OPENER_v4 · Wed 16 Dec 2026, from 07:14Z
ROLE:      Independent measurer (did not build d7cf151, 126d9e6 or b89317a)
BASE:      d7cf151eb703813338d9cbae12090b66de1b27b5 (= HEAD = ls-remote origin refs/heads/December-2026)
OUTCOME:   STOPPED AT GATE at M0 (M-S1). 11 D1 calls, all EXPLAIN QUERY PLAN: 0 rows read, 0 rows written.
           No R0, R, R′, H, C1, C2 or C3 step ran. No ratio, verdict, Mon 21 projection or placeholder proposal can be given.
```

## 0. Preconditions (T0) — all passed
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `d7cf151e…27b5`. `App/` working tree clean.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` ✓. Control v2 `897610f3…296c` ✓ and Task v2 `c050e748…e185` ✓ (both match the Status file).
  `dispatch.mjs check`: eligible = [MA-DEC-DIFF.MEASURE], running = []. `begin` → `BEGIN MA-DEC-DIFF.MEASURE run r-20261216T071435Z-793c`.
- HARDEN.REVIEW report sha256 `594b4eeb9f4ed6ff…` ✓ (C-1).
- Window: Wed 16 Dec, first D1 call at 07:18:10Z (after 07:10Z, outside 11:40–12:10 / 17:40–18:10).
- `node --test tests/measure-kit.test.mjs`: **11/11 pass**.
- `src/index.js:24–27`: `CHANGES_ENABLED`, `OVERLAP_ENABLED`, `COMPARE_ENABLED` and `EXPOSURE_ENABLED` are all `false`.
- `CLOUDFLARE_ACCOUNT_ID` exported. `npx wrangler whoami`: logged in, `d1 (write)` scope (no D1 call).
- `d1-today` (anonymous meridian-ops GET, 0 D1), read at 07:15:16Z and 07:18:10Z: `rowsRead` 45,726, `rowsWritten` 32, 118/6 queries (well below 2.5M).

## 1. Deviation approved by the Founder in-session: transport `--command`, not `--file`
- **Control C-4 and HARDEN.REVIEW §6** say every call is `wrangler d1 execute meridian-etf --remote --json --file <rendered>`.
- **In wrangler 4.96.0, `--remote --file` goes through D1's import API.** Source: `wrangler-dist/cli.js` `executeRemotely`, line 185684 ff.
  - It warns that the database "will be unavailable to serve queries" while it runs.
  - It returns only a file-level result, with no `EXPLAIN QUERY PLAN` rows, so M0 cannot be done that way.
  - This is the same as GOLIVE.PLAN.REVIEW M1.
- **The Founder chose "Use --command" in-session, before any D1 call.**
  - Each call was `npx wrangler d1 execute meridian-etf --remote --json --command "<exact bytes of the rendered file>"`.
  - That is one statement per call, sent through the normal query API.
  - This is the form the kit README documents.
  - Each file's sha256 is in the ledger.

## 2. Ledger (every D1 call)
The runner (scratch, outside the repo) refuses a re-run, checks spent + budget ≤ 1,000,000 before each call, and records `meta`. The M0 budget is 0 (rows_read recorded anyway). No projection is needed for EXPLAIN calls.

| Time (start) | Step | File (`tests/fixtures/measure-d1/…`) | sha256 | Projection | rows_read | rows_written | duration (ms) | plan nodes | served by | Running total |
|---|---|---|---|---|---|---|---|---|---|---|
| 07:18:10Z | M0-C1-changes | `rendered/C1-changes.explain.sql` | `5dba44ceb59da9eb…` | — | 0 | 0 | 1.7567 | 84 | WEUR | 0 |
| 07:18:42Z | M0-C1-changes-h1-inlined | `rendered/C1-changes-h1-inlined.explain.sql` | `f1bcbe642e175daf…` | — | 0 | 0 | 1.5512 | 85 | WEUR | 0 |
| 07:18:42Z | M0-C1-changes-h2-notin | `rendered/C1-changes-h2-notin.explain.sql` | `2a36183de657a859…` | — | 0 | 0 | 2.0432 | 76 | WEUR | 0 |
| 07:18:43Z | M0-C1-overlap | `rendered/C1-overlap.explain.sql` | `24249b6c4407ec93…` | — | 0 | 0 | 1.4749 | 90 | WEUR | 0 |
| 07:18:44Z | M0-C1-compare-fund | `rendered/C1-compare-fund.explain.sql` | `82707d8e5f1e9066…` | — | 0 | 0 | 0.6829 | 36 | WEUR | 0 |
| 07:18:44Z | M0-C1-compare-pair | `rendered/C1-compare-pair.explain.sql` | `f84518b27ad37d17…` | — | 0 | 0 | 0.7708 | 33 | WEUR | 0 |
| 07:18:45Z | M0-C3-changes | `rendered/C3-changes.explain.sql` | `9f6d122ca1ca4032…` | — | 0 | 0 | 2.0547 | 84 | WEUR | 0 |
| 07:18:46Z | M0-C3-overlap | `rendered/C3-overlap.explain.sql` | `611a9255bdff6633…` | — | 0 | 0 | 4.0068 | 90 | WEUR | 0 |
| 07:18:46Z | M0-C3-compare-fund | `rendered/C3-compare-fund.explain.sql` | `1214a91aac9b1396…` | — | 0 | 0 | 0.8336 | 36 | WEUR | 0 |
| 07:18:47Z | M0-C3-compare-pair | `rendered/C3-compare-pair.explain.sql` | `da43f85d25b73815…` | — | 0 | 0 | 0.8313 | 33 | WEUR | 0 |

(10 rows: M0-C1-changes was run on its own first to prove the runner, then the other 9.) **Total: 10 D1 calls, 0 rows read, 0 rows written. No errors.**
Plus 0-D1 HTTP: three `d1-today` GETs (07:15:16Z, 07:18:10Z, and none after the stop).

## 3. M0 — D1 plans vs local plans, and M-S1
- **Local plans:** the same `.explain.sql` files, run in sqlite3 3.51 on the production-sized fixture DB. The DB was built in scratch by `tests/fixtures/etf-changes/fixture.mjs` `buildFixture`.
- **Comparison:** the D1 tree is rebuilt from the `id`/`parent`/`detail` rows. Subquery numbers are normalised, then the trees are compared node by node.

| Statement | Loop shape vs local (excl. Bloom notes) | Bloom-filter notes (D1 / local) | Inner-loop SCANs on D1 | `SCAN fund_holdings_monthly` / `CORRELATED` | M-S1 |
|---|---|---|---|---|---|
| C1-changes | identical | 7 / 1 | `fits → SCAN x` ×2 | none | pass (exempt gate) |
| **C1-changes-h1-inlined** | identical | 5 / 0 | **`SCAN x → SCAN prv_c LEFT-JOIN`** | none | **HIT** |
| C1-changes-h2-notin | identical | 7 / 5 | `fits → SCAN x` ×2 | none | pass |
| C1-overlap | identical | 7 / 0 | `fits → SCAN sh`, `fits → SCAN ca` | none | pass |
| C1-compare-fund | identical (byte-identical tree) | 0 / 0 | `fits → SCAN h` ×3 | none | pass |
| C1-compare-pair | identical | 2 / 0 | `fits → SCAN pr` | none | pass |
| C3-changes | identical (= C1 tree) | 7 / 1 | `fits → SCAN x` ×2 | none | pass |
| C3-overlap | identical (= C1 tree) | 7 / 0 | `fits → SCAN sh`, `fits → SCAN ca` | none | pass |
| C3-compare-fund | identical (= C1 tree) | 0 / 0 | `fits → SCAN h` ×3 | none | pass |
| C3-compare-pair | identical (= C1 tree) | 2 / 0 | `fits → SCAN pr` | none | pass |

- **Every month read on D1 is `SEARCH fund_holdings_monthly USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)`.**
- **The only D1-vs-local difference is extra `BLOOM FILTER ON <t> (…)` notes.** D1 puts them in front of the same `SEARCH … USING AUTOMATIC (PARTIAL) COVERING INDEX` loops.
  - They are not loops, and the loop order and access methods are unchanged.
  - M-S1 already lists `BLOOM` as an acceptable join form.
  - So I judged them **not** a shape difference. A stricter reading would make this a second stop reason, so it is recorded here.
- **The M-S1 hit.** In H1's left-most branch (D1 tree, `out/M0-C1-changes-h1-inlined.tree.txt`):
  ```
  SCAN x
  SCALAR SUBQUERY N        (fits, materialised once)
  SCAN prv_c LEFT-JOIN     ← inner loop over a materialised CTE, once per x row
  BLOOM FILTER ON prv_n (k=?)
  SEARCH prv_n USING AUTOMATIC COVERING INDEX (k=?) LEFT-JOIN
  ```
  - The local plan has the same node (`|--SCAN prv_c LEFT-JOIN`), so this is not a D1-only effect.
  - In the shipped `changes.sql` the same join is `SEARCH prv_c USING AUTOMATIC COVERING INDEX (k=?) LEFT-JOIN`.
  - In H1 the planner falls back to a nested scan: O(|x| · |prv_c|).
  - §6's refined M-S1 exempts only the gate scans (`fits → SCAN x/sh/ca/h/pr`). `SCAN x → SCAN prv_c` is not on that list, so the stop rule applies as written.
- **Note for the Main Lane:** HARDEN.REVIEW §3 says it ran the H1 `.explain.sql` and that "every inner-loop `SCAN` follows a one-row gate". Its local plan has this same `SCAN prv_c` node, so the exemption list (finding E) appears to have missed the H1 variant.
  - H1 is a deliberately non-shipped isolation, capped at C1 (XLE 25/26, budget 3,000; local bound ≈ 25 × 26 rows).
  - Whether to exempt it, drop it, or keep it as a stop is a Main Lane / Founder decision.

## 4. Decision and stop
- I put the hit to the Founder in-session with three options: skip H1 and continue, stop at the gate, or run H1 anyway.
- **The Founder chose "Stop at gate".** (The answer came in at ≈ 19:56Z; no D1 call was made after 07:18:47Z.)
- **Not run:** R0, R (R-XLE, R-EEM, R0-pick served month), R′ (C2 rendering), H (C1-changes, H1, H2), C1 (overlap, compare-fund, compare-pair), C2, C3.
- **Not available because of the stop:** the R0 pick, the M-2 EXISTS-probe rows, the H1/H2 result, the M-3 ratios (temp vs persistent at C1), a verdict per statement, the C4/C5 projection for Mon 21, and the MC-4 placeholder proposals (`DIFF_MAX_ROWS`, `DIFF_MAX_PAIRS`, `DIFF_CLAIM_RESERVE`, `DIFF_MIN_CHARGE`, call cap).
- **Day budget:** 0 of 1,000,000 used. Today's account D1 reads come only from the 07:15 baseline (45,726) plus the site and crons.

## 5. Suggested inputs for a re-issue (for the Main Lane; this run decides nothing)
1. **Transport:** replace `--file <rendered>` with `--command "$(cat <rendered>)"` in the Control (and §6), because of the import-API behaviour (§1).
2. **H1:** either add `SCAN x → SCAN prv_c LEFT-JOIN` (H1 only, at C1 only) to the M-S1 exemption list, or remove H1 from M0/H.
3. **Bloom notes:** say explicitly whether D1-only `BLOOM FILTER` notes count as a shape difference (this run treated them as not).
4. **If the plans have not changed, M0 can be re-used.** D1 plan shapes for all 10 files are recorded (sha256 below), so a re-run could start at R0. Whether that is allowed under "never re-run a step" is the Main Lane's call.
5. The Control allows Thu 17 from 07:10Z. Main Lane records show only enrich runs before then.

## 6. Scratch artefacts (outside the repo: `/private/tmp/claude-501/s/181499829975/scratchpad/measure/`)
| File | sha256 |
|---|---|
| `ledger.jsonl` (10 records) | `0d988549e68785fef3441cb4eec3972079a406e1880b48b9bf1ec46aa5e101a2` |
| `run.mjs` (runner) | `4bc000af25b31470109adf79827c75ed7dd161c20f9173f0057d22d4c09b1f50` |
| `plan.mjs` (plan compare + M-S1 check) | `c7f27bd3b32f4ad3ea9754a09c9dc5fefa24617b1e5807e651d822472593f625` |
| `out/M0-C1-changes.tree.txt` (= C3-changes) | `0ec4d08af50c285c0047d33f33c73692d11c425adc254410ebe67ec565b72529` |
| `out/M0-C1-changes-h1-inlined.tree.txt` | `379696521f5397f682b7161ca4b94ba0a3b51c9ae9eb5ec320df7c9a9e34da79` |
| `out/M0-C1-changes-h2-notin.tree.txt` | `60db29397d7114243ec8c740bcebf1ebbf30495c2c74439253606ca30844c886` |
| `out/M0-C1-overlap.tree.txt` (= C3-overlap) | `32f0403164c3fc7ef07034bb854aeb3a6555a83e9e9770317696daa61ce8fa5f` |
| `out/M0-C1-compare-fund.tree.txt` (= C3-compare-fund) | `178b23b4fce8da9243813de77c45ce9382ee9b9798112045591ae4f7229ef6b3` |
| `out/M0-C1-compare-pair.tree.txt` (= C3-compare-pair) | `5fe900021acf33ed8067853123324c91d67658d6f2c3748cad451381eede9492` |

The raw wrangler JSON for each call is in `out/<step>.json`, and the local plans are in `localplans/`. No re-rendered rungs exist: R′ was not reached.

## 7. What this run did not do
- No commit and no code edit.
- No switch flip, no deploy, no `docs/` change and no D1 write.
- No HTTP to any D1-backed route, only the anonymous `d1-today` GET.
- No `.env*`, no secrets and no subagents.
- No Status, board, Tower, LANE_OPENER or Main Lane record touched.
- The only repo file written is this report.
