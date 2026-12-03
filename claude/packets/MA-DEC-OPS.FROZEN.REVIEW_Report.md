# MA-DEC-OPS.FROZEN.REVIEW — Report (independent review of the Ops frozen-signal change)

```text
RUN:       r-20261203T195743Z-4101 (interactive, LANE_OPENER_v4 sha256 fc17f98b…b707 verified)
SESSION:   00d11649… (not the build session 85802cb5…)
ROLE:      Architect (REVIEW-A)
CONTROL:   MA-DEC-OPS.FROZEN.REVIEW_Control_v1.md  3743e3c4…3c41 (verified)
TASK:      MA-DEC-OPS.FROZEN.REVIEW_Task_v1.md     c54fa4d6…cd2a (verified)
BASE:      December-2026 HEAD f099080 = origin, contains f099080; no .git lock
REVIEWED:  git diff 4ef2203 f099080 -- App/Ops CLAUDE.md, against MA-DEC-OPS.FROZEN Control v1 (9edc3895…c0e9) items 1–7,
           its report (78e89b58…6809), and MA-DEC-HLD.CURSOR.REVIEW_Report.md §1 F1 / §5 C1
VERDICT:   PASS_WITH_NOTES — the change satisfies C1 exactly and nothing more. No must-fix. 7 notes, none blocks the release.
```

A PASS is not deploy permission. The meridian-ops deploy belongs to the holdings release packet.

## Findings

| # | Kind | Blocks? | Finding |
|---|---|---|---|
| N1 | note (residual risk) | No | **There is no limit on how long a held-with-progress streak can last.** Experiment E11 (8 consecutive held-with-progress runs on the same cursor) gives `ok` in all three files, where the old code said `frozen`. In practice the streak is bounded. `w` comes only from `incrementWriteCount()` after real inserts, which also move `rowCursor` and save `offset_<ticker>_<month>`. So each held-with-progress run moves forward through a finite row list. The one way to loop forever is D1a: a newer filing restarts the fund at row 0 before it finishes. That needs a fund to take longer than the gap between public N-PORT filings (about 13 weekly runs); BND takes about 5. **Acceptable now.** Suggested follow-up (not this packet): count a run as frozen when the same `held` ticker appears in K consecutive runs (for example K = 6), or raise a sev3 `held_long`. |
| N2 | note | No | **The `stalled` clause only matters for runs holdings never sends.** A real stall run has `held = null`, `completedCount + 1` and a moving cursor (`holdings-pipeline.js:203–215`). It was never frozen, before or after this change (E8). Test case (v) uses `held` and `stalled` together, which holdings does not emit. The rule is correct as a second line of defence; the fixture is synthetic. |
| N3 | note | No | **Some false cases can still happen, all on the cautious side.** They come up when the post-run counter read fails (`w = null`, E12), the run crosses UTC midnight (the per-day counter key changes, so `w < 0`, E5), or `per_etf` is missing (E1). Each of these counts as no progress and raises a case. Holdings fires at 04:00Z, so all are unlikely. Accept. |
| N4 | note (record accuracy) | No | The build report says "only `meridian-holdings` emits `held`". That is imprecise: `App/Corporate Atlas/scripts/merge-013.mjs` (:530) and `bonds/bonds-ingest.mjs` also put a `held` field in their run detail. Its conclusion still holds. The rule also needs a matching `per_etf` entry, and `per_etf` is emitted only by `holdings-pipeline.js` (grep of `App/` and `13F Seed/`). No other job's state can change. |
| N5 | note (tests) | No | `w = null` and "held but `per_etf` missing" are asserted only in `lateness.test.mjs`. My experiments E1/E12 show all three files agree on both. Adding them to `sweep-contract.mjs` / `heartbeats-contract.mjs` is optional. |
| N6 | note (CLAUDE.md) | No | **The D1 statement is accurate** (Q4 below). The D1 release-notes page still has a 2025-01-13 entry announcing enforcement "from 2025-02-10". The 1 Sep 2026 changelog post is the current authority, so "since 1 Sep 2026" stands. |
| N7 | note (release) | No | **The rollback target `d9c3c386…` is sufficient** (Q5 below). One caveat: it also restores the 5 Nov secret set. If any meridian-ops secret is rotated before the release, re-record the rollback target. |

## Q1 — Same rule in all three files, and can a frozen cycle be hidden?

**The rule is the same in all three files, and it matches C1.**

- **`lateness.js`:**
  - `groupRuns` adds `held = detail.held || null`.
  - It adds `held_w` = the `w` of the last `per_etf` entry with `t === held` (`?? null`).
  - It adds `stalled = !!detail.stalled`.
  - `heldWithProgress(r) = !!r.held && r.held_w > 0 && !r.stalled`.
- **`sweep-ext.js` / `etf-cycle.js`:** they compute the same predicate straight from `detail`.
- **Where the predicate applies:**
  - It is ANDed into each run of the last-3-same-cursor `every()`, and into F4 on the latest run.
  - In `etf-cycle`, it is ANDed into `frozen`.
  - A held-with-progress run breaks the frozen condition; it is not filtered out of the run list. That is the right choice: filtering would make an older run "latest" for F4.

**Parity experiment.** I ran 12 edge cases through `jobState(groupRuns())`, `frozenBranches()` and `cycleFrom()`, at f099080 and at 4ef2203. The script is `/private/tmp/claude-501/s/375125832271/scratchpad/frozen-review/exp/edge.mjs`. At f099080 the three files agree on every case, both overall and per branch.

| Case | f099080 (all three) | 4ef2203 |
|---|---|---|
| E1 held, `per_etf` missing | frozen | frozen |
| E2 held BND, only another fund has w > 0 | frozen | frozen |
| E3 held BND twice, last entry w = 0 | frozen (last-entry rule) | frozen |
| E4 w as string "31500" | ok | frozen |
| E5 w negative (midnight) | frozen | frozen |
| E6 malformed detail JSON | frozen | frozen |
| E7 held + stalled + w > 0 | frozen | frozen |
| E8 real stall run (held null, cursor 0→1) | ok | ok |
| E9 held-with-progress, then 2 runs with zero progress on the same cursor | frozen (F4) | frozen |
| E10 2 non-held runs, then a held-with-progress run as the latest | ok | frozen |
| E11 8 held-with-progress runs in a row | ok | frozen |
| E12 held, w = null | frozen | frozen |

- **The held field is set but `per_etf` is missing (E1):** the run still counts as frozen. This cannot hide a frozen cycle.
- **`w` from a different fund (E2):** the run still counts as frozen. The match is on `t === held`, and the last such entry is used (E3).
- **E4:** holdings always emits an integer `w` (the difference of two `parseInt` values), so the string case does not arise in practice.
- **Repeated held runs with small progress that never completes (E11):** this is the only way a stuck cycle could be hidden. See N1: bounded in practice, residual accepted, follow-up suggested.

## Q2 — Other jobs, other behaviour, new D1 queries

- **New D1 query:** none. The diff adds no `prepare`, SQL or `fetch` line. The new fields come from the `detail` already read by `L2_SQL` and the `holdingsCycle` query.
- **Fields exposed by the API:** `computeLateness` returns `runs` mapped to `{run_id, state, started_at, end_only, matched_slot}`. So `held`, `held_w` and `stalled` stay internal; the API response shape is unchanged.
- **Other uses of `frozenBranches`:** its only other caller is the GLEIF E1 suppression (`ops-api.js:858`). GLEIF rows carry no `per_etf`, so the predicate is false there and nothing changes.
- **Other jobs:** the predicate is false for any job without a holdings `per_etf` (see N4). Lateness, freshness, slot matching and the registry-status `'held'` (`lateness.js:241`, `schedules.js`) are untouched; that is a different concept, the job-registry status.
- **Diff size:** 3 source files, +31 / −6. Nothing else under `App/` changed between 4ef2203 and f099080.

## Q3 — Tests

All suites were run in a temp copy (`git archive f099080`), with `ingest-contract.mjs` skipped. All green, and the counts equal the build report.

| Suite | Result |
|---|---|
| lateness.test.mjs | 49/0 |
| heartbeats-contract.mjs | 39/0 |
| sweep-contract.mjs | 37/0 |
| admin-jobs-lateness | 13 |
| boost-heartbeat-resilience | 207 |
| cases-contract | 66 |
| console-shell | 12 |
| control-split | 101/101 |
| dq-contract | 68 |
| dq-page | 19 |
| dq-seeds | 32 |
| health-check | 18 |
| invocations-subrequests | 4 |
| migration-m1 | 29 |
| ops-a | 41 |
| ops-console | 58 |
| patch-rel | 8 |
| schedules-contract | 24 |
| sweep-ext-contract | 34 |

**Negative control, repeated.** I ran the new tests against the 4ef2203 versions of the three source files:

- **lateness:** 46/3 — fails C1 i, C1 iii and the `held_w` last-entry check.
- **sweep-contract:** 33/4 — fails unit i and iii, and sweep end-to-end i and iii (the old code raised a false `job_frozen`).
- **heartbeats-contract:** 37/2 — fails C1 i and iii.

The old tests on the old sources give 42/0, 27/0 and 34/0. This matches the build report exactly.

**Were existing assertions weakened?** No. `git diff --numstat` shows the three test files at +12/−0, +21/−0 and +35/−0, so the change is additions only. The five cases (i–v) are in all three suites. Case (iv) confirms the old behaviour for runs without `held`. Coverage notes: N2, N5.

## Q4 — CLAUDE.md

- **Changes to CLAUDE.md:** exactly the two Control edits plus the "Last updated" line: 3 changed lines in `git diff`. Nothing else changed.
  - The D1 line now carries the Control's text verbatim.
  - The December Worker-versions sub-bullet is under DEPLOY_BRANCH, verbatim.
- **Accuracy against Cloudflare's documentation (read 3 Dec 2026):**
  - **Changelog, "D1 enforces free tier daily query limits", 1 Sep 2026** (`/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/`). It says that from 1 Sep 2026, D1 queries on the Workers Free plan fail when an account goes over the daily row-read or row-write limit. Queries via the Workers Binding API and the REST API return errors until the limit resets at midnight UTC.
  - **D1 Pricing page (last updated 30 Oct 2026):** Free is 5 million rows read per day and 100,000 rows written per day. When the account hits the daily read or write limit, you cannot run queries against D1.
- **Conclusion:** "fails every D1 query (binding and REST, reads included) for the rest of the UTC day once the account exceeds 100k row writes or 5M row reads" is accurate. The limit is per account, so it covers the live site's Workers too.
- **Points to keep in mind** (no edit needed):
  - the Pricing FAQ says queries from the dashboard and Wrangler also count;
  - stored data is not affected.

## Q5 — Release

- **Rollback target `d9c3c386-e6e1-45bd-afd9-26cc3a06d409`:** this is sufficient.
  - **What a version holds:** per the Workers "Versions & deployments" page (last updated 28 Nov 2026), a version captures the whole Worker: bundled code, bindings (secrets included) and compatibility settings. A new version is created on every code upload or settings/secret change.
  - **What a rollback does:** it makes a new 100% deployment of the chosen version (Rollbacks page, 19 Nov 2026).
  - So rolling back to the Secret Change version restores **both** the 7c0ad2e / `2af53666` code and the secret set as of 5 Nov. Rolling back to `2af53666` would **not** be right: it would bring back the earlier secret set.
  - **Retention:** a version is deleted after 30 days unless it is one of the 100 most recent or is deployed. `d9c3c386` is deployed now and will be next-to-newest after the release, so it stays.
  - **Rollback leaves D1 alone:** "resources connected to your Worker will not be changed", and C1 needs no data change.
- **Deploy order:**
  - meridian-ops first, then holdings, both before Sunday 13 Dec (CURSOR.REVIEW §7).
  - Ops first is safe on its own: the live holdings code emits no `held`, so the new rule is a no-op until holdings ships.
  - Reverse risk: rolling back meridian-ops after holdings is live brings the false `job_frozen` cases back. That is noise, not damage.

## Release notes for the meridian-ops deploy

1. **Before the deploy (read-only):**
   - `npx wrangler deployments status -c App/Ops/wrangler-ops.toml` must still show `d9c3c386…` as live. If not, re-record the target.
   - `npx wrangler versions list` must still list it.
   - No meridian-ops secret may have changed since 5 Nov (N7).
2. **Dry run:** `npx wrangler deploy --dry-run --outdir <tmp outside repo> -c App/Ops/wrangler-ops.toml` from a commit containing f099080. Expect `env.DB (meridian-etf)` + 14 vars, no routes, and a bundle of about 147.87 KiB / gzip 39.28 KiB.
3. **Deploy** meridian-ops from that commit. Record the new version id.
4. **Rollback command:** `npx wrangler rollback d9c3c386-e6e1-45bd-afd9-26cc3a06d409 -c App/Ops/wrangler-ops.toml`. No data step.
5. **Live check after the first held run** (Sun 13 Dec, read-only):
   - **Find the run:** the `ops_job_run` end event for `cf.meridian-holdings` where `detail.held` is set, the last `detail.per_etf` entry for that ticker has `w > 0`, and `cursor_before = cursor_after`.
   - **Confirm there is no case:** no new open `ops_exception` row with `exception_type = 'job_frozen'` and `job_id = 'cf.meridian-holdings'` from the sweeps after that run.
   - **Confirm the metric:** the holdings cycle metric reports `frozen: false` (etf-cycle).
   - **If the held fund shows `w = 0`:** a `job_frozen` case **is** expected, and is correct.
   - **If no run held a fund that day:** record the check as "not exercised" and repeat it on the next run.

## Non-actions

- No D1 query or write. No wrangler command (only documentation was read). No deploy or rollback.
- No commit or push. No secrets read, and no `.env*` read or written. No installs. No subagents.
- No `project.mjs`. No edits to Status, board, Tower, LANE_OPENER, `claude/factory/` or Main Lane records.
- Suites and experiments ran only in the session scratchpad (`git archive` copies).
- Documentation was read in the built-in browser:
  - D1 pricing, limits and release notes;
  - changelog post 2026-09-01;
  - Workers versions and rollbacks.
- The only file written is this report.
