# MA-DEC-SEC.FIX0.BUILD — Report

```text
PACKET:    MA-DEC-SEC.FIX0.BUILD · Control v2 af932ce1…e3e3 · Task v2 4940aaf5…fc98 (both verified)
EXECUTED:  Engineering Lead, interactive Claude Code via LANE_OPENER_v3 (sha256 7aeefea2…6f8f), run r-20261128T161505Z-b179
DATE:      2026-11-28
OUTCOME:   Build complete. NOT deployed. Ready for MA-DEC-SEC.FIX0.REVIEW.
```

## 1. Commit
- `b3a9be8a0013272299eb9fd9c1423dc2b46d074d` on `December-2026`, parent `833a188`. Pushed; `git ls-remote origin refs/heads/December-2026` = `b3a9be8…`.
- Preconditions held: no `.git/*.lock`; HEAD = origin = `833a18877e39…186d` at start.
- Staged list = commit list (diffed): the 9 files below. `13F Seed/gleif-seed.js` is not in it.

| File | Change |
|---|---|
| `App/ETF Refresh/src/holdings-pipeline.js` | −23: the anonymous `GET /status` branch and `pipelineStatus()` (its only caller was that branch; grep across the repo found no other). Nothing else. |
| `App/Ops/src/control-api.js` | 4 anonymous GETs → 410 `{"ok":false,"error":"gone: retired (MA-DEC-SEC.FIX0)"}` via `jsonPrivate` (no ACAO, `no-store`), no D1. `RETIRED_GET_PATHS` set added. `listSprintBoard`, `listReleaseLedger`, `listEvents`, `driftCheck` deleted (no other callers). Every `OPTIONS` → 204 with no headers. Public 500 → `"internal error"`. Header comment updated. `/api/ops/admin/*` and the legacy-POST 401 untouched. |
| `App/Ops/tests/control-split.mjs` | `[parity]` GETs: after the meridian-ops redirect → 410, gone body, no ACAO, 0 D1 calls (counting-proxy DB). `[cors]` GETs → 410/no ACAO/0 D1; public OPTIONS → no ACAO; new source check: no `error: err.message`, public 500 = `'internal error'`. POST parity against the capture kept. Fixture unchanged. 100 → 101 checks. |
| `App/Ops/tests/ops-a.test.mjs` | Front-end fetch stub returns 410 for the 4 retired paths (was 200), to match the server. The `[O-3]` "console requests none of them" check is unchanged and passes. |
| `App/ETF Refresh/uit/tests/uit-build.test.mjs` | Control v2 change 1: `UIT_PIPELINE_SHA = 7f51ab7a…9c47`, `FIX0_PIPELINE_SHA = 43d16365…d5a5`. The line ~36 test accepts only those two shas. It rebuilds the UIT file from the FIX0 file by re-inserting the exact removed text, and asserts that equals `UIT_PIPELINE_SHA` and still passes the `export`-only check against `PIPELINE_HEAD_SHA 5558bec0…2943`. The line ~145 test pins `pipeline_sha256 === UIT_PIPELINE_SHA`. New test: `GET /status` → 200 default body with 0 D1 accesses. Titles renamed and comments cite MA-DEC-SEC.FIX0. `uit-summary.json` and `uit/apply|cache|seed`, `uit-nport-load.mjs` not touched. Negative check: a stray one-character edit to the pipeline made 2 tests fail, then the file was restored to the FIX0 sha. |
| `claude/packets/MA-DEC-SEC.FIX0.BUILD_{Control,Task}_v{1,2}.md` | Added as history and current (unchanged bytes). |

Not changed: `cases-contract.mjs`. It asserts nothing about the retired GETs; it only uses admin POSTs, which are unchanged. `console-shell.mjs`, `ops-console.test.mjs` and `preview/fixtures.js` already treat these routes as retired.

### Full `git diff 833a188 -- "App/ETF Refresh/src/holdings-pipeline.js"`
```diff
diff --git a/App/ETF Refresh/src/holdings-pipeline.js b/App/ETF Refresh/src/holdings-pipeline.js
index 1aa6d42..616f4ad 100644
--- a/App/ETF Refresh/src/holdings-pipeline.js	
+++ b/App/ETF Refresh/src/holdings-pipeline.js	
@@ -64,9 +64,6 @@ export default {
         headers: { 'Content-Type': 'application/json' }
       });
     }
-    if (url.pathname === '/status') {
-      return pipelineStatus(env);
-    }
     return new Response('Holdings Pipeline Worker', { status: 200 });
   }
 };
@@ -967,26 +964,6 @@ async function computeUniverseChanges(db) {
   console.log(`computeUniverseChanges: inserted ${allRows.length} rows for ${previousMonth} → ${currentMonth}`);
 }
 
-// ── Pipeline status ───────────────────────────────────────────────────────────
-
-async function pipelineStatus(env) {
-  const { results } = await env.DB.prepare(
-    `SELECT key, value FROM holdings_pipeline_state`
-  ).all();
-  const state = Object.fromEntries(results.map(r => [r.key, r.value]));
-
-  const counts = await env.DB.prepare(`
-    SELECT
-      (SELECT COUNT(DISTINCT series_id) FROM fund_snapshot_monthly) as snapshots,
-      (SELECT COUNT(*) FROM fund_holdings_monthly) as total_holdings,
-      (SELECT COUNT(DISTINCT series_id) FROM fund_holdings_monthly) as etfs_with_holdings
-  `).first();
-
-  return new Response(JSON.stringify({ ...state, ...counts }), {
-    headers: { 'Content-Type': 'application/json' }
-  });
-}
-
 // MA-OCT-002b B2/B3: the run summary → one contract-v1 end event (detail ≤ 2 KB: ≤ 20 per_etf entries).
 export function holdingsEvent(r) {
   if (!r) return ['success', {}];
```
It contains only the `/status` branch and `pipelineStatus()`. The `/run` auth, cron handler, pipeline, `checkHold` and all write paths are unchanged.

## 2. Tests: before → after (`ingest-contract.mjs` skipped in both runs, because it needs a live endpoint; Control v2 change 3)
| Suite | Before | After |
|---|---|---|
| Ops/admin-jobs-lateness.test | 13/13 | 13/13 |
| Ops/boost-heartbeat-resilience | 207/207 | 207/207 |
| Ops/cases-contract | 66/66 | 66/66 |
| Ops/console-shell | 12/12 | 12/12 |
| Ops/control-split | 100/100 | **101/101** |
| Ops/dq-contract | 68/68 | 68/68 |
| Ops/dq-page | 19/19 | 19/19 |
| Ops/dq-seeds | 32/32 | 32/32 |
| Ops/health-check.test | 18/18 | 18/18 |
| Ops/heartbeats-contract | 34/34 | 34/34 |
| Ops/invocations-subrequests | 4/4 | 4/4 |
| Ops/lateness.test | 42/42 | 42/42 |
| Ops/migration-m1 | 29/29 | 29/29 |
| Ops/ops-a.test | 41/41 | 41/41 |
| Ops/ops-console.test | 58/58 | 58/58 |
| Ops/patch-rel.test | 8/8 | 8/8 |
| Ops/schedules-contract | 24/24 | 24/24 |
| Ops/sweep-contract | 27/27 | 27/27 |
| Ops/sweep-ext-contract | 34/34 | 34/34 |
| ETF Refresh/tests/ops-health.test | 26/26 | 26/26 |
| ETF Refresh/uit/tests/uit-build.test | 11/11 | **12/12** |
| `node --test tools/factory/test` | 56/56 | 56/56 |

All green. After the two source edits, before the test updates, the expected failures were: control-split 89/100 (11 parity/CORS checks), and uit-build 2 hash guards.

## 3. Rollback targets (current live versions, `wrangler deployments list`)
- **meridian-holdings:** `888af088-5b5b-4923-b666-7f1cb0812126` (latest, 2026-11-06T04:07Z). The previous entries were `790a5482…` (secret change) and `57982e6b…` (MA-OCT-002b).
- **meridian-control:** `c442209c-ccaa-41a1-bfc8-9a31223d1d3d` (2026-10-24T08:21Z, the only deployment).
- Rollback: `npx wrangler rollback <id> -c <toml>` (for MA-DEC-SEC.FIX0.GO; not run here).

## 4. Dry-run (`--dry-run --outdir` in the session scratchpad, outside the repo)
| Worker | Before (833a188, same toml) | After (b3a9be8) | Bindings / vars |
|---|---|---|---|
| meridian-holdings | 20.85 KiB / gzip 6.41 | 20.09 KiB / gzip 6.25 | `DB (meridian-etf)`, `OPS_INGEST_URL`, `OPS_EMITTER` — identical |
| meridian-control | 17.27 KiB / gzip 4.90 | 15.20 KiB / gzip 4.49 | `DB (meridian-etf)`, `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD` — identical |

Neither toml changed (`git diff 833a188` empty). Holdings cron stays `0 4 * * sun`. Control has no `[triggers]`.

## 5. Three-point check
1. **Cron:** none added, changed or removed. Account count stays 4 of 5.
2. **D1 queries:** none added. Both diffs only delete queries.
3. **D1 reads removed:** each anonymous `/status` call no longer runs `SELECT * FROM holdings_pipeline_state` plus three full-table aggregates over `fund_snapshot_monthly` / `fund_holdings_monthly` (est. 2–4M rows read per call, ASSESS.SEC §2). The four control GETs no longer run their list scans (per ASSESS.SEC §2). Writes are unchanged: neither removed path wrote anything.

## 6. Part E: T2 literal in untracked `13F Seed/gleif-seed.js`
- Line 10 `const TOKEN = '<literal>'` was replaced with `process.env.CF_API_TOKEN`. If it is unset, the script prints a clear message and runs `process.exit(1)`. `node --check` passes.
- Fingerprints are `sha256(s)[0:12]` of every `[A-Za-z0-9_.-]{32,}` run:
  - Before: L8 `63b64a19a630` (32), L9 `1fe3083cfda7` (36), L10 **`0faf5d254b0a`** (93).
  - After: L8 `63b64a19a630`, L9 `1fe3083cfda7`. **`0faf5d254b0a` is absent.** L8/L9 are the account id and D1 database id, which are identifiers, not credentials, and out of scope.
- The literal was never printed. `git status --porcelain` → `?? "13F Seed/gleif-seed.js"`: still untracked, and not in the commit.
- This changes nothing about token revocation or the public-history exposure in `c3a07c7`, which stay open for the Founder per CLAUDE.md.

## 7. meridian-ops redirect note
`App/Ops/src/ops-api.js` (unchanged) still has `MOVED_GET_PATHS` with the same four paths, and `movedToControl()` returns a 302 to `https://meridian-control.navinmv1981.workers.dev<path><query>` with ACAO `*`. After FIX0.GO, those redirects will land on meridian-control's 410, which has no CORS. `control-split.mjs [parity]` asserts exactly that. The front end (`App/ma-ops.js`) requests none of the four paths (`ops-a [O-3]`). meridian-ops was not changed.

## 8. Non-actions
No `wrangler deploy` (only `--dry-run`), rollback, secret, `wrangler d1`, Cloudflare API or dashboard change. No live HTTP request to any Worker. No change to another Worker, toml, cron, front end, `docs/` or stamps. No `.env*` read. No Status, board, Tower, Main Lane, LANE_OPENER or config edits. No `git add -A`, amend, reset, rebase, pull or force. No subagents. `uit/apply|cache|seed` and `uit-nport-load.mjs` untouched.
