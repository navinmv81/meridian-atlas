STOPPED AT GATE: runbook change would need code — DML-1210-7 (3) data-driven S4.2 gate conflicts with the literal "= 6" guard in ma-dec-hld-cost-2-delete.sql (and the 1a/1c stop rule and hld-cost test pinned to 6)

# MA-DEC-GOLIVE.PREP2 — Report (stopped at gate)

```text
PACKET:   MA-DEC-GOLIVE.PREP2 · Control v1 (b0688c3d…30c9 verified) · Task v1 (2f76879a…481e0a verified)
RUN:      r-20261211T064334Z-886f · interactive · Fri 11 Dec 2026, 06:43–06:50Z
ROLE:     Engineering Lead (Ops/Tech-Ops view)
BASE:     December-2026, HEAD b92fdce132678092f823df8434fb1778b16c8955 = origin (verified with ls-remote)
OUTCOME:  STOPPED at the Control's stop gate "any runbook change would need code". No commit, no push.
          0 D1, 0 deploys, 0 Cloudflare calls, no secrets or .env* opened.
```

## 1. Preconditions: all passed
- No `.git/*.lock`. Branch `December-2026`. HEAD = `ls-remote origin refs/heads/December-2026` = `b92fdce…8955`.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` matched the fixed line. `dispatch check`: eligible = [MA-DEC-GOLIVE.PREP2], running = [].
- All 18 Task pins matched their sha256 exactly.

## 2. The gate: why runbook v3 cannot be written as instructed

DML-1210-7 (3) says: "the S0.8/S4 leftover-marker set is **read on the day** (8 today, may grow Sun 13), with the S4.2 `changes` gate taken from that read, never a fixed 6."

The reviewed COST migration files cannot do this. They are fixed at 6 in the SQL itself, not just in the runbook text:

| File | What is fixed at 6 |
|---|---|
| `App/ETF Refresh/migrations/ma-dec-hld-cost-2-delete.sql` (`bd3580b6…dd65034a`) | The fail-closed guard `AND (SELECT COUNT(*) … ) = 6`. With 8 header months in the set, the statement deletes **nothing** (`changes` = 0). |
| `ma-dec-hld-cost-1-precheck.sql` | Its STOP RULE says step 2 must not run unless 1a is exactly the six AVEM/BND/BNDX/IGLB/MBB/ONEQ months and 1c lists exactly those six keys. It calls any other month "a strand the CR did not analyse (review M6)". |
| `ma-dec-hld-cost-3-postcheck.sql` | The 3b template lists the 6 pairs. |
| `App/ETF Refresh/tests/hld-cost-migration.test.mjs:58,63` | `assert.equal(b.length, 6)` and `assert.equal(Number(del.changes), 6)` |

**SPAB and SPDW 2026-09 will be in 1a, not just in 1c.** The old writer (`b3a9be8`, `holdings-pipeline.js` ≈ :372–390) writes the `fund_snapshot_monthly` header on a month's first visit (`insertOffset === 0`) and then inserts NULL-status rows. Sun 6 left SPAB and SPDW 2026-09 partial (REHEARSAL.ONLINE F1; Matrix §2.1: 8 stranded months). So on Thu 17, 1a will return ≥ 8 rows. The Sun 13 old-code run may add more.

**What happens on the day if only the runbook text changes:**
- If the runbook says to take the gate from the read, S4.2 returns `changes` 0. The hard gate 3a then fails (n ≥ 8). By S4's own rules, no reader and never the writer deploys, so the holdings chain falls to §6.4.
- If the lane renders a different delete statement by hand on the day, it runs unreviewed migration SQL. It would also delete headers the CR did not analyse (M6). That is a code change, not a runbook edit.

Either way, the decision needs a SQL and test change with a review. A runbook-only packet cannot make it. I stopped there.

**Inputs for the Main Lane's next packet (not adopted, no code written):**
1. **Builder change** to `ma-dec-hld-cost-{1,2,3}.sql` and `hld-cost-migration.test.mjs`. Replace the literal 6 with a self-checking guard, for example: "every NULL-row header month has a matching `offset_<TICKER>_<YYYY-MM>` key, and the count equals N", where N comes from that day's 1a. Test with 6, with 8 (SPAB, SPDW), and with a mismatching extra month (must delete nothing).
2. **CR addendum or review** covering the 2 or more new months (M6). It should also confirm the R3 backup and restore figures: 8 headers ≈ 24 writes, and more if Sun 13 adds months.
3. Then PREP2 v2, or a PREP3, writes runbook v3 against the new files. The S0.8, S4.1–S4.3, S15-lite and §6.2 #4/#8 wording depends on them.

## 3. Work done before the gate (left uncommitted in the working tree as the v2 starting point)

Item 1, the stamp `rel-20261217`, is complete and green. It is **not committed**:

| File | Change | sha256 |
|---|---|---|
| `App/index.html` | 9 local `<script src>` stamps `rel-20261210` → `rel-20261217` | `654221d9…66021e5e` |
| `App/Ops/src/console-page.js` | `CONSOLE_RELEASE_STAMP = 'rel-20261217'` (stamp line only) | `ef60d11e…f5d601d8` |
| `App/Ops/tests/patch-rel.test.mjs` | pin → `rel-20261217` | `682275f8…7e2b1a9a` |
| `App/Ops/tests/ops-secure.test.mjs` | the "[S] a bumped stamp reaches both tags" probe used `rel-20261217` as its *different* stamp. It now equals the real stamp, so the check no longer proves a bump. Changed the probe value to `rel-20991231` (test-only, 2 lines) | `7676ea3a…a69e902c` |
| `docs/` | `node generate-docs.mjs`: 11/11 copied, `docs/.nojekyll` kept; every `docs/` file `cmp`-identical to `App/`. Changed: `docs/index.html` (`654221d9…`), `docs/ma-entities.js` (`0a0c8578…9c94337c`, catches up BND.SHOW + EXP.CAP) | — |

Suites on this working tree (Node v24.14.1, §1.4 commands): all green.
- **Ops loop:** 24 files, all rc 0, including `ops-a` **41/41**, `ops-secure` 89/89, `patch-rel` 8/8, `registry-days-f2`, `preflight-f1`, `preflight2-n4`.
- **ETF Refresh + UIT:** 105/105, including `uit-build`.
- **Corporate Atlas:** 168 tests, 142 pass, 0 fail, 26 skipped (env-gated). Includes `bnd-02`, `bnd-show`, `bond-ui`, `exp-cap`, `fi-009-worker`. `firds-ops-seed` prints `(old path)`, which is correct before S11 (X7).
- **tools/factory:** 63/63.
- **`boost-heartbeat-resilience` with `BOOST_RUNNER`:** ALL PASSED.

Not done because of the gate: item 2 (runbook v3), the Worker dry runs and toml checks, the `generate-docs --dry-run` comparison (only `patch-rel`'s built-in dry-run check ran, and it passed), the commit and the push.

## 4. App/ files changed since `rel-20261210` (stamp commit `8c363cd` → `b92fdce`)

37 files under `App/`. Front end: **`App/ma-entities.js`** (BND.SHOW "Proceeds, whole deal" + `#/fi` header; EXP.CAP plain reason). Worker source: **`App/Corporate Atlas/src/entities-api.js`** (BND-02 counts, un-withheld `proceeds_total`). Bonds: `bonds/bonds-offering.mjs`, `bonds/apply/ptotal-{apply,rollback}.sql`, `ptotal-build.mjs`, `ptotal-*.tsv/json`, `ptotal-withheld.patch`, 2 fixtures + manifest, 3 bond tests. Duplicates: `migrations/ma-dec-exp-dup-*` (applied 9 Dec, `db868c7`) + plan, test, fixture. Tests: `bnd-02`, `bnd-show`, `bond-ui`, `exp-cap`, `exp-ui`, `firds-ops-seed` (+3 lines), `App/Ops/tests/registry-days-f2.test.mjs` (+25). This confirms DML-1210-7 (1): the stamp bump is needed.

## 5. Other observations for runbook v3 (record only; no edit made)
- **X10:** the Control writes "X10 per DML-1210-3: no credit deadline". DML-1210-3 in the log is the RESTORE drill and says nothing about credit. The intent is clear (D-7 already says there is no credit deadline), but the citation should be checked.
- The ptotal rollback order in the Control ("revert patch → redeploy → `ptotal-rollback.sql`") and BND.SHOW.REVIEW N-2 (a source rollback leaves `bnd-show.test.mjs` red) can go into v3 as written. Neither needs code.

## 6. Budget
0 D1 rows read or written. 0 Cloudflare API calls. One `git ls-remote` (GitHub read).
