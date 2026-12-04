# MA-DEC-ETF.EXPOSURE — bound and cache the public `/api/etf-exposure` reads (X1) + HLD.COST rollback R1 — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Engineering Lead under ETF Product Lead domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-ETF.EXPOSURE.REVIEW — independent Architect review with ETF PL sign-off (covers Part A and the Part B delta)
APPROVED BY:  Founder — DML-1203-7 (X1 High: D1 reads are a hard daily limit since 1 Sep 2026); Part B = HLD.COST.REVIEW must-fix R1 (DML-1204-2); Start Approval in MA-DEC-ETF.EXPOSURE_Status.json. Deploy with the holdings release (meridian-proxy)
PACKET:       MA-DEC-ETF.EXPOSURE · Control v1 · usage class medium · write owner Engineering Lead
```

## Part A — X1

### Why
`/api/etf-exposure` (ETF tab, `App/ma-etf.js` exposure search) is public and uncached. Before `daae367` its stock and country row queries scanned the whole holdings table (est. ≥ 0.7M rows per call; COST.CR X1). `daae367` rewrote P15/P18 to per-fund seeks over each fund's latest header month (≈ the latest-month row set, est. ≈ 240k rows per call), but P16 (trend), P17 and P19 (`meta=fc`) still plan as full index scans (≈ 0.7M entries). One user search issues several of these. With D1's 5M rows/day now a **hard** limit, a handful of searches can stop every D1-backed module until 00:00 UTC.

### Target
- **Every response cached** at the edge (`caches.default`, as the proxy already does for DCF/fund/quote routes), keyed by the normalised query and a cache-generation constant, with an explicit TTL (≥ 6 h; holdings change at most 3× a week) and `Cache-Control: s-maxage` to match. Failed or empty responses are not cached for long (≤ 5 min).
- **Every uncached call bounded:** after this packet, no `/api/etf-exposure` variant may plan a full scan of `fund_holdings_monthly` or of its indexes. Estimate rows read per uncached call for each variant (from `sqlite_stat1`/known sizes and the plan) and state it; aim ≤ 50k, and if a variant cannot be brought under 250k, say why and propose the follow-up (e.g. serve from `entity_exposure_monthly` in January — Entities domain, not this packet).
- **Same answers:** response shapes and values unchanged for complete data (it may serve fewer stale/partial months, consistent with `daae367`'s header rule).
- **Abuse guard:** input validation (length, allowed characters) so cache keys cannot be blown up by random strings; normalise case/whitespace before keying.

### Scope (Part A)
`App/ETF Refresh/src/index.js` (the `/api/etf-exposure` handler and helpers only), tests under `App/ETF Refresh/tests/`, and — only if the review requires it — `App/ma-etf.js` for request de-duplication (no UI change). No change to other routes, the holdings writer, entities-api, tomls, crons, secrets.

### Checks (Part A)
EXPLAIN every changed SQL on the live schema (0 rows, ≤ 20 statements); per-variant rows-per-call estimate table; tests for cache hit/miss, key normalisation, invalid input, TTL headers, unchanged response shape (fixture comparison against `daae367`), and the mutation check; all suites green; dry run of `meridian-proxy` (`App/ETF Refresh/wrangler.toml`) — bindings/vars/routes unchanged; live version recorded as rollback target.

## Part B — HLD.COST rollback R1 (no Worker code)
Source: `claude/packets/MA-DEC-HLD.COST.REVIEW_Report.md` (sha256 `2cc0379c36bab448764422fc585908064178b0bca9afc1e9822bc6ae36bade72`) §8 R1 and §10 item 1.
- `App/ETF Refresh/migrations/ma-dec-hld-cost-rollback.sql`: add **R0b**, the data-driven list in the review's recommended form (R0b-C: per `etf_master` series, `MAX` complete row month vs `MAX` header month; act where complete > header). R1 runs for the **union** of R0 keys and R0b pairs; R2's verification covers the same union. EXPLAIN R0b on the live schema (0 rows) and quote the plan; estimate its reads (≈ 2.5k).
- `claude/packets/MA-DEC-HLD.COST_Runbook.md` §4 step 2 and §5: the same union; plus the review's §10 release conditions 2–5 written as explicit steps (re-read rollback targets; hold holdings from migration step 1 to the writer deploy — `hold_all_jobs` or confirm no `/run` caller incl. boost (N5); post-check 3a = 0 and 3b = 0 as a hard gate before the writer (R3); order migration → proxy → entities-api → writer; never roll back readers alone while the new writer is live (M4)), and condition 6 (13/14 Dec checks incl. `per_etf w / rows ≈ 9.0`, R-EXP1 `newest_stored_month` before/after for sampled funds).
- `App/ETF Refresh/tests/hld-cost-migration.test.mjs`: a case where a fund's first chunk failed (complete rows, no header, no key) is found by R0b and reset by R1.

## Commit
One commit on HEAD `daae367`: the Part A and Part B files, this packet's Control and Task, and the Main Lane records pinned in the Task. Push `December-2026`. No deploy.

## Prohibited
D1 table-row reads or writes (EXPLAIN/system tables only, ≤ 500 rows); deploys; other routes/Workers; front end beyond the optional de-dup; secrets, `.env*`; Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned); `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete; subagents.

## Stop gates
Lock; HEAD ≠ `daae367` or ≠ origin; a pinned record differs; a variant still plans a full scan of `fund_holdings_monthly` or its indexes and cannot be fixed within scope; any suite failing; response shape changes. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
