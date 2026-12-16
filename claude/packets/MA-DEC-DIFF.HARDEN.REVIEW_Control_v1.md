# MA-DEC-DIFF.HARDEN.REVIEW — independent review of d7cf151 — desk only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-15
EXECUTED BY:  Independent reviewer (did not build d7cf151, 126d9e6, b89317a or a4a9087) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-DIFF.HARDEN.REVIEW_Status.json
PACKET:       MA-DEC-DIFF.HARDEN.REVIEW · Control v1 · usage class heavy · write owner reviewer (one report)
```

## Main Lane pre-issue check (DML-1212-6, C-17 DML-1215-7)
- **C-1:**
  - the build report is `claude/packets/MA-DEC-DIFF.HARDEN_Report.md` (sha prefix `dd680c455c641df1`);
  - the commit is `d7cf151` on `126d9e6`, with HEAD = origin = `d7cf151`;
  - the conditions are in `MA-DEC-DIFF.BUILD.REVIEW_Report.md` (`0e5764ee8144238b`) §8 S-1…S-6, R-1, §3.4 F1 and §6 G1–G5;
  - the build's notes for the reviewer are §5 items 1–7, including the reserve placeholder of 100,000 and the fact that a call costing more than the reserve can still overrun by its excess.
- **C-2:** none (no commit).
- **C-4 / C-17:** **no D1 call, no wrangler, no HTTP to D1-backed routes, no deploy.** Every figure you give is labelled *local, unmeasured on D1*. You may read Cloudflare's public D1 and Workers limits pages.
- **C-5:** your verdict decides whether MA-DEC-DIFF.MEASURE is issued on `d7cf151` for **Thu 17 from 07:10Z**.

## What — verify, with quoted lines (C-1)
1. **Each condition** S-1…S-6 and F1 is met, and the tests prove it. That covers:
   - the call cap and the minimum charge;
   - the admission rule;
   - the `waitUntil` and expired-claim charge for **both** meters;
   - the `pairs` guard (answers unchanged under the cap, refused above it);
   - `too_large` cached and keyed by the cap;
   - the lint extensions and the 50-byte LIKE check;
   - exposure's 48-byte cap applied before the claim, including on the alias's name.
2. **All four switches are still `false`.** Off still means zero D1, cache or meter touches. R-1 holds.
3. **No new per-row subquery** or other super-linear construct, especially in the new `pairs`-in-`fits` gate. Do the plans remain `SEARCH`/automatic index/Bloom?
4. **Equality.** Re-run `1d58e8f`/`daae367` equality and the full suites. Mutation check against `126d9e6`.
5. **Meter accounting.** Give the writes per call and the daily worst case against the 100k write limit. Say whether a crash or retry loop can leak budget or writes.
6. **Kit** regenerated from this commit:
   - its statements equal the shipped SQL;
   - gaps G2, G4, G5 and R0 are closed;
   - the E0/E1′ statements are cheap index-seek forms.
   Then **write the exact MEASURE step list for Thu 17**: day cap 1.0M; M0 EXPLAINs; R0/R; H variants at C1 only; C1→C3 with a projection before each step. Leave C4/C5 for Mon 21 and Exposure for its own day. Give every step's budget and stop rule.
7. **Process.** The commit holds only allowed files, staged by name. No `.env*`, `gleif-seed.js`, `docs/`, Status or Main Lane record file is in it.
8. **Verdict: PASS / PASS WITH CONDITIONS / FAIL,** with the conditions that MEASURE must carry.

## Rules
Writes only `claude/packets/MA-DEC-DIFF.HARDEN.REVIEW_Report.md`. **No commit.** No code edit in the repo (temporary copies outside the repo folder only). No D1, wrangler, deploy, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
