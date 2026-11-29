# MA-DEC-SEC.FIX0.REVIEW — Report

```text
PACKET:    MA-DEC-SEC.FIX0.REVIEW · Control v1 f8b4cfbc…c99ac · Task v1 a04a9eda…f8332 (both verified)
EXECUTED:  Architect (REVIEW-A) + ETF Product Lead sign-off, interactive Claude Code via LANE_OPENER_v3 (sha256 7aeefea2…6f8f)
RUN:       r-20261128T163839Z-a202 · session dbc7276d-2743-46f1-8b90-9f4544fa1177 (≠ 6acfa650… v1, ≠ cbe49382… v2 build)
REVIEWS:   MA-DEC-SEC.FIX0.BUILD commit b3a9be8 (git diff 833a188 b3a9be8) vs Control v2 af932ce1…e3e3, report 45beb382…1d69 (verified)
DATE:      2026-11-28
VERDICT:   PASS_WITH_NOTES   ·   ETF PL sign-off: SIGNED WITH CONDITIONS
```

A PASS is not deploy permission. MA-DEC-SEC.FIX0.GO needs its own release approval.

## 0. Preconditions
- Branch `December-2026`; HEAD `b3a9be8a0013272299eb9fd9c1423dc2b46d074d` = `origin/December-2026`; no `.git/*.lock`.
- Working tree: only Main Lane / factory files modified (`December_Decisions_Log.md`, `control-tower.html`, `transitions.jsonl`, `STATUS_BOARD.md`). None of them is in FIX0 scope.
- All work below ran in a `git archive b3a9be8` copy in the session scratchpad. The repo was not touched except for this report.

## 1. Q1: Does the change do exactly Control v2 §What A–C, and nothing more?
**Yes.** `git diff --stat 833a188 b3a9be8` lists 9 files: the 2 sources, 3 test files, and the 4 v1/v2 Control/Task files. This matches Control v2 §F.

- **A, `holdings-pipeline.js`:** the diff has two hunks, −23 lines in total. They remove the `/status` branch and `pipelineStatus()`. Nothing else changes. Hash checks: the file at 833a188 = `7f51ab7a…9c47` (= `UIT_PIPELINE_SHA`), and at b3a9be8 = `43d16365…d5a5` (= `FIX0_PIPELINE_SHA`). `wrangler-holdings.toml` is unchanged (cron `0 4 * * sun`).
- **B, `control-api.js`:**
  - The 4 GETs return 410 `{"ok":false,"error":"gone: retired (MA-DEC-SEC.FIX0)"}` through `jsonPrivate`: no ACAO, `Cache-Control: no-store`, no D1 access.
  - `OPTIONS` returns 204 with no headers.
  - A public 500 now returns `"internal error"`.
  - The 4 list functions are deleted; repo-wide grep finds no other caller.
  - The header comment is updated.
- **Unchanged behaviour:**
  - `handleAdmin` and `verifyAccessJwt` are outside every hunk. `verifyAccessJwt` still runs before any D1 access (`control-api.js` `handleAdmin`, first statement).
  - The `LEGACY_POST_RE` → 401 line is byte-identical and still sits before the 410 check, so a POST to a retired path still gets 401.
  - The only change on the admin path is admin `OPTIONS`, which already returned `{}` headers. It is now the same code line, with the same result.
- **Still anonymously reachable on meridian-control after FIX0:**
  - `OPTIONS` (204, no D1)
  - legacy POSTs (401, no D1)
  - retired GETs (410, no D1)
  - everything else (404, no D1)
  - `/api/ops/admin/*` (Access at the edge, plus a fail-closed JWT check before D1)

  **No anonymous route returns D1 data.**

## 2. Q2: Do the tests prove the new behaviour, and are any guards weakened?
Suites in the temp copy match the build report exactly. All are green, and `ingest-contract.mjs` was skipped (it needs a live endpoint):

| Suite | Count | Suite | Count |
|---|---|---|---|
| admin-jobs-lateness | 13/13 | migration-m1 | 29/29 |
| boost-heartbeat-resilience | 207/207 | ops-a | 41/41 |
| cases-contract | 66/66 | ops-console | 58/58 |
| console-shell | 12/12 | patch-rel | 8/8 |
| **control-split** | **101/101** | schedules-contract | 24/24 |
| dq-contract / dq-page / dq-seeds | 68 / 19 / 32 | sweep / sweep-ext | 27 / 34 |
| health-check | 18/18 | ETF ops-health | 26/26 |
| heartbeats-contract | 34/34 | **uit-build** | **12/12** |
| invocations-subrequests | 4/4 | lateness | 42/42 |
| `node --test tools/factory/test` | 56/56 | | |

**What the tests prove:**
- `control-split [parity]` and `[cors]`: the 4 GETs, both direct and after the meridian-ops 302, return 410 with the exact gone body, `acao === null`, and **0 D1 accesses**. The DB is a counting Proxy that throws on any property access.
- Public and admin `OPTIONS` carry no ACAO.
- A source check confirms no `error: err.message` remains.
- `uit-build` test 2: `GET /status` returns 200 `Holdings Pipeline Worker`, with 0 accesses to a throwing DB Proxy. The source contains no `/status` literal and no `pipelineStatus`.

**Negative experiments (temp copy; file restored and sha re-checked after each):**

| # | Edit | uit-build result |
|---|---|---|
| E1 | one space appended at end of `holdings-pipeline.js` | **FAIL** 10/12: test 1 (UIT-or-FIX0 sha guard) and test 12 (summary provenance) |
| E2 | one char in the `/run` secret header name | **FAIL** 10/12 (same 2) |
| E3 | one char on the `checkHold` body line | **FAIL** 10/12 (same 2) |
| E4 | one char in the `scheduled()` cron handler | **FAIL** 10/12 (same 2) |
| E5 | file reverted to the UIT version (with `/status`) | **FAIL** 11/12: test 2 (`/status` must not reach D1) |
| E6 | unmodified FIX0 file | PASS 12/12 |
| C1 | control 410 sent via `json()` (adds ACAO `*`) | control-split **FAIL** 91/101 |
| C2 | control 410 path runs `env.DB.prepare('SELECT 1')` | control-split **FAIL** 91/101 |

**Conclusion: no guard is weakened.**
- `uitPipelineSource()` only reconstructs from an input whose sha is exactly `FIX0_PIPELINE_SHA`. Any other content fails `assert.equal(sha, FIX0_PIPELINE_SHA)` before reconstruction.
- The reconstructed text must hash to `UIT_PIPELINE_SHA`, and must still reduce to `PIPELINE_HEAD_SHA 5558bec0…` once `export` is removed. So the original MA-NOV-UIT `export`-only guarantee holds.
- `uit-summary.json` and `uit/apply|cache|seed` are untouched by the diff.

## 3. Q3: Rollback targets and missed callers
**Rollback targets.**
- `meridian-holdings 888af088-5b5b-4923-b666-7f1cb0812126` and `meridian-control c442209c-ccaa-41a1-bfc8-9a31223d1d3d` agree with the repo records: `Release_Ledger_October_2026.md` rows 14 and 27 and the version table (lines 83 and 90), and ASSESS.SEC §1.2 and §1.6.
- Git history agrees too. The last commit to touch `control-api.js` before FIX0 is `7330a7f` (A6, deployed as `c442209c`). For `holdings-pipeline.js`:
  - `7c0ad2e` (002b, sha `5558bec0…`, deployed 11-06 as `57982e6b…` and then `888af088`)
  - then `e4f2f02` (UIT `export`, **never deployed**; see N3)
- I could not re-check them live: wrangler is prohibited in this packet. FIX0.GO must re-list deployments immediately before deploying (§6).
- They are sufficient to undo the deploy:
  - Both changes are code-only. No D1 schema or data changes, no toml/binding/var/cron changes, and no secrets are involved (control has 0 secrets).
  - `wrangler rollback` restores the previous code in one step. Cron triggers are script settings and unaffected.
  - Caveat: if any secret on meridian-holdings changes between now and GO, the rollback target must be re-chosen.

**Callers.** I searched the whole repo, including untracked files, `docs/`, `.docs-dry-run/`, scripts, tools and tests (`.env*` excluded), plus `~/Library/LaunchAgents`:
- **holdings `/status` / `pipelineStatus`:** none outside the new `uit-build` assertions. No `meridian-holdings…workers.dev` URL exists in any code file.
- **control GETs:**
  - `App/ma-ops.js` and `docs/ma-ops.js` (identical) reference them only in a comment: "no longer requested" (line 633). `ops-a [O-3]` proves the console requests none of them.
  - `App/Ops/src/ops-api.js` has `MOVED_GET_PATHS`, the 302 redirect. Its target is now the 410, as asserted by control-split.
  - `App/Ops/seed-ops-tables.js` is the retired seeder. It POSTs the legacy paths (already 401) and prints `curl` hints for the GETs. It is not run.
  - The remaining hits are tests and fixtures: `preview/fixtures.js` already treats the paths as retired, and the a6 capture fixture is used for the POST section only. `August_Operating_Layer_Blueprint.md` is history.
- **LaunchAgents:** none of these calls any of the routes:
  - `entities-enrich-boost` runs `entities-enrich-boost-run.mjs`
  - `firds-weekly-seed` runs `firds-local-seed.mjs`
  - `health-check` runs `13F Seed/check-pipeline-health.js`, which only fetches `cfg.sweepUrl`, the ops ingest sweep
  - `_retired-meridian/financialfact-backfill` is retired

**The assessment missed no caller.**

## 4. Q4: ETF Product Lead sign-off on meridian-holdings
**SIGNED WITH CONDITIONS.**

**Domain safety.** The diff (§1 A) does not touch any of these:
- `scheduled()` (heartbeat + `runHoldingsPipeline`) and the cron `0 4 * * sun`
- `/run` (the `X-Holdings-Run-Secret` check, fail-closed on a missing binding)
- `checkHold`, `storeHoldings` and every other write path
- `holdingsEvent`
- the budget constants (`DAILY_WRITE_LIMIT 80_000`, `MAX_BATCHES_PER_RUN 35`, `PIPELINE_BATCH_SIZE 20`)
- the UIT load path (`uit-nport-load.mjs`, `uit/apply|cache|seed`)

E2–E4 show that any edit to those areas is caught by the guards. The removed `/status` route never wrote anything. It only read state and counts, so no ETF number can change, and HLD-06 is honoured. Pipeline-state visibility remains for operators through proxy `/api/ops-health` (console Health tab) and the cf.meridian-holdings heartbeat.

**Deploy timing.** Monday 30 Nov, after the Sunday cycle, is acceptable and preferred. The cron runs Sundays 04:00Z in batches of 20 ETFs, and the run continues in `ctx.waitUntil`. A Monday deploy cannot cut a run in progress.

**Conditions:**
1. **Before deploying, check the 29 Nov 04:00Z run** in the ops console (Heartbeats/Jobs or Health tab, no new D1 queries):
   - The `cf.meridian-holdings` end event for 29 Nov is present and `success`, or a documented `skipped: hold`.
   - `hold_all_jobs` is not set.
   - The pipeline state shows no run stuck mid-cycle.
   - Writes today were within `DAILY_WRITE_LIMIT`.

   If the run failed or is missing, do not deploy holdings. Raise it with the Main Lane first, so a FIX0 deploy is not confused with a pipeline fault.
2. Re-run `wrangler deployments list` right before the deploy. The latest version must still be `888af088…`, with no secret change since. Otherwise, stop.
3. N3 below is acknowledged. This deploy also ships the inert MA-NOV-UIT `export` on `storeHoldings`, for the first time.

## 5. Findings
No must-fix findings. **Nothing blocks GO.**

| # | Type | Finding | Blocks? |
|---|---|---|---|
| N1 | note | The public `404` and the legacy-POST `401` on meridian-control still carry ACAO `*` (via `json()`). This is unchanged by design (Control v2 B leaves them alone), and neither returns data or touches D1. A later Ops tidy could make them `jsonPrivate`. | No |
| N2 | note | `HEAD` on a retired path returns 404 with ACAO, not 410, because the 410 check is `GET`-only. The meridian-ops 302 for `HEAD` therefore lands on 404. No data, no D1. Harmless. | No |
| N3 | note | Live `888af088` was built from `7c0ad2e`. Deploying `b3a9be8` also ships `e4f2f02`'s `export` on `storeHoldings`, its first deploy. The change is inert: the deployed module already has a named function export (`holdingsEvent`), and the dry-run showed identical bindings and vars. Record it in the GO release note. | No |
| N4 | note | The rollback ids come from the build session's `wrangler deployments list`, corroborated by repo records but not re-verified live here (wrangler is prohibited). Covered by GO checklist step 1. | No |
| N5 | note (follow-up) | Some code becomes dead hops or allowances after GO: meridian-ops `MOVED_GET_PATHS` (302 to a 410), the `console-page.js` CSP `connect-src` comment and allowance for meridian-control "Board/Ledger/Events/Drift", and the `seed-ops-tables.js` curl hints. Candidates for the SEC-02 option A/B follow-up. Not FIX0 scope. | No |
| N6 | note | The control-split `[cors]` source check pins the literal `json({ ok: false, error: 'internal error' }, 500)`. Reformatting that line would fail the test even if behaviour is the same. This is acceptable as a guard. | No |
| N7 | note | ASSESS.SEC F3's data (actor emails in `operationalevents.payload`) stays in D1 but is no longer served anonymously. Any copies of it taken before GO cannot be recalled. | No |

## 6. FIX0.GO checklist
**Order.** Deploy meridian-control first. It is Ops-only, has no ETF dependency, and can go any time on Mon 30 Nov. Deploy meridian-holdings second, after ETF PL condition 1. Do one at a time, and verify each before starting the next.

**Before each deploy:**
1. Run `npx wrangler deployments list -c <toml>`. The latest must be the recorded target (control `c442209c…`, holdings `888af088…`), with no secret change since. Otherwise, stop.
2. Check `git rev-parse HEAD`: the deploy source contains `b3a9be8`, and `git diff b3a9be8 -- <src> <toml>` is empty.
3. Holdings only: ETF PL condition 1 (the Sunday 29 Nov run is healthy).

**meridian-control:**
- Deploy: `npx wrangler deploy -c App/Ops/wrangler-control.toml`, then record the new version id.
- Live checks (anonymous, `redirect: manual`):
  - The 4 GETs (`/api/ops/sprint-board`, `/release-ledger`, `/events`, `/drift`) return 410 with the gone body and no ACAO.
  - `OPTIONS /api/ops/events` returns 204 with no ACAO.
  - `POST /api/ops/sprint-board` returns 401.
  - `GET /api/ops/admin/sprint-board` returns 302 to the Access login.
  - `GET /api/ops/budget-risk` returns 404.
  - meridian-ops `GET /api/ops/sprint-board` returns 302; following it gives 410.
  - The operator console Board/other tabs still load. They make no requests to these paths.
- Rollback: `npx wrangler rollback c442209c-ccaa-41a1-bfc8-9a31223d1d3d -c App/Ops/wrangler-control.toml`

**meridian-holdings:**
- Deploy: `npx wrangler deploy -c "App/ETF Refresh/wrangler-holdings.toml"`, then record the new version id.
- Live checks (anonymous):
  - `GET /` returns 200 `Holdings Pipeline Worker`.
  - `GET /status` returns 200 `Holdings Pipeline Worker` (text, not JSON).
  - `GET /run` returns 401.
  - The schedule is still `0 4 * * sun` (ops console schedules/drift view, or `wrangler triggers`/deployments output).
  - Bindings: `DB`, `OPS_INGEST_URL`, `OPS_EMITTER` are present.
- Do not call `/run`.
- Next Sunday (6 Dec 04:00Z): confirm the `cf.meridian-holdings` end event is `success`. This is the first cron run on the new version.
- Rollback: `npx wrangler rollback 888af088-5b5b-4923-b666-7f1cb0812126 -c "App/ETF Refresh/wrangler-holdings.toml"`

**After both:**
- Update CLAUDE.md Environment Truth and the release ledger with the new version ids and the rollback ids above.
- The cron count is unchanged (4 of 5), so no three-point check is needed.

## 7. Non-actions
- No edit outside this report.
- No commit or push.
- No wrangler command of any kind, D1 access, Cloudflare API call or live HTTP request.
- No `.env*` read and no secret printed.
- No install and no subagents.
- No `project.mjs`, and no `dispatch.mjs` other than `check`/`begin`/`end` per the opener.
- `13F Seed/gleif-seed.js` was not opened.
- All suites and experiments ran in a scratchpad `git archive` copy, and every edited temp file was restored and its sha re-checked.
