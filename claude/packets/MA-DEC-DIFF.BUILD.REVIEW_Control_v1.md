# MA-DEC-DIFF.BUILD.REVIEW — independent review of b89317a + 126d9e6 — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-15
EXECUTED BY:  Independent reviewer (did not build b89317a/126d9e6, a4a9087 or 1d58e8f) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.BUILD.REVIEW_Status.json
PACKET:       MA-DEC-DIFF.BUILD.REVIEW · Control v1 · usage class heavy · write owner reviewer (one report)
```

## Main Lane pre-issue check (DML-1212-6)
- **C-1:** build report `claude/packets/MA-DEC-DIFF.BUILD_Report.md` (sha prefix `30635551c91df33c`). Commits `b89317a` (safety) and `126d9e6` (features) on `December-2026`, HEAD = origin = `126d9e6`. Control `MA-DEC-DIFF.BUILD_Control_v1.md` (sha prefix `07fb34946378`). The estimate is `MA-DEC-DIFF.EST_Report.md` (`c0cb4de83cfbe947`). Measured facts: `MA-DEC-ROUTE.COST_Report.md` (`3c763804be065e2e`) §0/§3.
- **C-2:** none (no commit).
- **C-4 / C-17:** **no D1 call of any kind, no wrangler, no HTTP to D1-backed routes, no deploy.** Local runs only. Every figure you give is labelled *local, unmeasured on D1*. You **may** read Cloudflare's public D1 and Workers limits pages with a web fetch (no Cloudflare API) to confirm the harness values.
- **C-5:** your verdict decides whether MA-DEC-DIFF.MEASURE (C-17 ladder on D1, from Thu 17) is issued on commit 2, or whether the release goes in with commit 1's switches off for some routes.

## What — verify, with quoted lines (C-1)
1. **Commit 1 is releasable alone:**
   - all four switches `false`;
   - off means 503 before any D1, cache or meter touch (read the code, not only the tests);
   - the live November page and the new page both show a sentence;
   - check out `b89317a` in a temporary worktree outside the repo folder (or use `git show`) and run its suites.
2. **Harness:**
   - limit values against Cloudflare's published page;
   - does the lint catch every per-row subquery shape that DIFF.EST §1 H1/H2 and §6 name?
   - judge the two exemptions: `EXISTS` probes, and the meter upsert `WHERE`. Is `EXISTS` in exposure's `lm` / `COMPLETE_MONTHS_SQL` the same risk class as H1? State the evidence.
   - mutation result against `a4a9087`.
3. **Commit 2 SQL:**
   - every gate is materialised and joined;
   - anti-joins are correct, including NULL CUSIP / name semantics;
   - Compare stays ≤ 5 terms in each statement and is sent as one batch;
   - the exposure `tcn` / `cand` rewrite and the `tr` join-order fix are sound;
   - equality with `1d58e8f` / `daae367` on the full fixture (re-run it).
   - **Look for any remaining construct that a per-row re-evaluation on D1 would make super-linear.**
4. **Cache and meter:**
   - the key includes the resolved months;
   - nothing wrong is cached;
   - fail-closed and concurrency behaviour;
   - `DIFF_CLAIM_RESERVE = 500,000` (the whole budget) as a placeholder: is it safe, and what does it mean for one uncached call while exposure's meter is separate?
   - meter writes against the 100k/day write limit.
5. **Build notes §7:** give a recommendation on each:
   - caching `too_large`;
   - Compare reading each month k times vs packing into 5 terms;
   - the off-shape `error` field;
   - the `ops-a` docs-mirror failure.
6. **Measurement kit:**
   - the rendered SQL equals the shipped statements;
   - the H1 and H2 variants;
   - ladder order and gaps (C2 has no ≈ 250-row fund; AVEM/BNDX months may be stranded);
   - **the exposure sizing statement**, which may read up to ≈ 0.72M rows unmeasured: propose a smaller first rung, or a separate cheaper sizing method.
   - Propose the exact C-17 step list, budget per step and stop rules for MEASURE, without running anything.
7. **Process:** the disclosed directory staging that was unstaged before commit. Confirm from the commit file lists that both commits hold only allowed files, staged by name. Also check that no `.env*`, `gleif-seed.js`, `docs/`, Status or Main Lane record file was committed.
8. **Verdict:** **PASS / PASS WITH CONDITIONS / FAIL**, separately for commit 1 and commit 2. List conditions the MEASURE packet must carry.

## Rules
Writes only `claude/packets/MA-DEC-DIFF.BUILD.REVIEW_Report.md`; **no commit**; no code edit in the repo (temporary copies outside the repo folder are allowed and must be removed or left outside); no D1, wrangler, deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records; no subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
