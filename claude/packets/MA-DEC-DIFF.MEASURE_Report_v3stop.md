STOPPED AT GATE: undecided condition before step R (amendment 5) — kit rendered/R-*.sql are unrendered (two bare ? each, all 8 byte-identical) and the R0-pick look-up has no render path; stopped before any D1 call; 0 rows read

# MA-DEC-DIFF.MEASURE — Report (Control v3, Task v3) — STOPPED BEFORE M0

```text
RUN:       r-20261216T200610Z-0d88 · interactive Claude Code via LANE_OPENER_v4 · Wed 16 Dec 2026, from 20:06Z
ROLE:      Independent measurer (did not build d7cf151, 126d9e6 or b89317a)
BASE:      d7cf151eb703813338d9cbae12090b66de1b27b5 (= HEAD = ls-remote origin refs/heads/December-2026)
OUTCOME:   STOPPED (Control v3 amendment 5: "anything this Control does not decide → stop at once"). 0 D1 calls, 0 wrangler
           calls, 0 rows read, 0 rows written. No M0, R0, R, R′, C1, C2 or C3 step ran. No ratio, verdict, Mon 21 projection
           or placeholder proposal can be given.
```

## 0. Preconditions (T0) — all passed
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `d7cf151e…27b5`. `git status -- App/`: clean.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` ✓. Control v3 `da2325a2…3eb2` ✓ and Task v3 `ad844a75…396f` ✓ (both match the Status file and the Start Approval).
  `dispatch.mjs check`: eligible = [MA-DEC-DIFF.MEASURE], running = []. `begin` → `BEGIN MA-DEC-DIFF.MEASURE run r-20261216T200610Z-0d88`.
- C-1 inputs: HARDEN.REVIEW report sha256 `594b4eeb9f4ed6ff…` ✓; MEASURE v2 stop report `0b7fc8b2…` ✓; ROUTE.COST report `3c763804be065e2e…` ✓.
- Window: Wed 16 Dec, 20:06Z (inside "until 23:30Z", outside 11:40–12:10 / 17:40–18:10).
- `node --test tests/measure-kit.test.mjs`: **11/11 pass**.
- `src/index.js:24–27`: `CHANGES_ENABLED`, `OVERLAP_ENABLED`, `COMPARE_ENABLED`, `EXPOSURE_ENABLED` all `false`.
- Not done, because the stop came first: `export CLOUDFLARE_ACCOUNT_ID` / `npx wrangler whoami` (Task step 2) and the `d1-today` GET.

## 1. The undecided condition
Step R of HARDEN.REVIEW §6 (carried unchanged by Control v3 C-1) runs `R-XLE`, `R-EEM` and "the served-month look-up for the R0
≈ 250 pick", each as a one-statement read-only `--command` call. The kit does not supply a runnable statement for any of them:

- **`COMPLETE_MONTHS_SQL` (`src/index.js:42–47`) uses bare positional `?` placeholders** (`WHERE s.series_id = ?` … `LIMIT ?`).
- **The kit's `render()` (`build-kit.mjs:148–150`) only substitutes numbered `?N`** (`/\?(\d+)/g`). The R files are made by
  `render(statements['resolve-months'], [f.series, 2])` (`:166–169`), so no substitution happens and no error is thrown.
- Result: **all 8 `rendered/R-*.sql` files are byte-identical** (sha256 `1192aa92518732ad2c0ef31961ecc3faf4da0c18df935cc627bc888e819d745e`),
  each with **two unbound `?`** and no series id. `R-XLE.sql` and `R-EEM.sql` do not name XLE or EEM.
- `measure-kit.test.mjs` is green because it checks that the kit files are up to date with the generator. It does not check that
  a rendered file has no placeholders left.
- HARDEN.REVIEW §5 checked R0 and the C/E rungs, not the R files.
- The R0-pick look-up has no rendered file at all (expected, since the pick is only known after R0). The only render path
  named anywhere (R′, "the kit's renderer") hits the same `?` problem, and R′ is for the C2 rungs, not for R.

Options, none decided by Control v3, so none taken:
1. Send the R files as they are. D1 would reject the unbound parameters (or bind NULL and return nothing), which is a D1 error
   and a stop gate, or a meaningless M-2 reading.
2. Substitute the series literal and `2` by hand. That is new SQL text produced in the session, not produced by the kit or
   checked against `statements/*.sql`. It is an in-session deviation (amendment 5).
3. Skip step R. The Control "adds nothing to that procedure and removes nothing" (C-1), and M-2 (EXISTS-probe rows) is
   required report content.

The condition is already certain before any D1 call. Running M0 (0 rows) and R0 (≤ 1,600 rows) first would only spend budget
and make R0 a "never re-run" step for the re-issue. So I stopped at once, as amendment 5 says, without waiting on a question.

## 2. Ledger (every D1 call)
| Time (start) | Step | File | sha256 | Projection | rows_read | rows_written | duration | Running total |
|---|---|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — | — | 0 |

**Total: 0 D1 calls, 0 rows read, 0 rows written. No `d1-today` GET, no HTTP to any route, no wrangler call.**
Day budget: 0 of 1,000,000 used.

## 3. Report items the Control asks for
- M0 plans vs local: **not run**. The v2 trees (report `0b7fc8b2…` §6) are the latest D1 record.
- R0 pick, M-2 EXISTS-probe rows, M-3 ratios (temp vs persistent at C1), per-statement verdicts: **not available**.
- C4 (≈ 5k pick) and C5 (BND, BND/AGG) projection for Mon 21: **not available**.
- MC-4 proposals (`DIFF_MAX_ROWS`, `DIFF_MAX_PAIRS`, `DIFF_CLAIM_RESERVE`, `DIFF_MIN_CHARGE`, call cap): **not available**.

## 4. Suggested inputs for a re-issue (for the Main Lane; this run decides nothing)
1. **Decide how step R statements are rendered.** One of these:
   - (a) the Control authorises one exact substitution for every R call: the series id as a quoted literal for the first `?`
     and `2` for the second, the result checked to equal `statements/resolve-months.sql` with only those two literals changed,
     sha256 recorded; or
   - (b) a small kit fix (its own build + review): make `render()` handle positional `?` (or render R from `?1`/`?2`
     text), and add a test that no rendered file has a `?` left. This needs a new commit, so the base would no longer be `d7cf151`.
2. Say how the R0-pick look-up is produced (the same rule as 1, applied to the series R0 returns).
3. Check the C2 R′ rendering path in the same way. `changes.sql`, `overlap.sql` and the compare statements use `?N` (their
   C1/C3 files rendered correctly), so R′ itself should be fine. The Control should still say that R′ uses `render()` on those statements only.
4. v3 amendments 1–4 stay valid. M0 can run again at 0 rows.

## 5. Scratch artefacts
None. No file was written outside the repo, and no runner was built.

## 6. What this run did not do
- No commit and no code edit.
- No switch flip, no deploy, no `docs/` change and no D1 write.
- No D1 call of any kind, no wrangler call, and no HTTP.
- No `.env*`, no secrets and no subagents.
- No Status, board, Tower, LANE_OPENER or Main Lane record touched.
- The only repo file written is this report.
