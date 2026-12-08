# MA-DEC-BND.BUILD.REVIEW — independent review of `6d8cc54` and the `proceeds_total` re-check — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-08
EXECUTED BY:  Independent reviewer with Entities PL and Ops/Tech-Ops view (did not build BND.BUILD; did not run BND.CHECK) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-BND.BUILD.REVIEW_Status.json; the Founder decides on the re-check result whether `proceeds_total` ships
PACKET:       MA-DEC-BND.BUILD.REVIEW · Control v1 · usage class medium · write owner reviewer (report + re-check sheet only)
```

## Inputs
`claude/packets/MA-DEC-BND.BUILD_Report.md` (sha prefix `b086e5d4cbc53d0f`); diff `39b2c73..6d8cc54`; `MA-DEC-BND.CHECK_Report.md` and `_Sheet.md`; spec v2 §6.2–6.3; DML-1207-3, DML-1208-1.

## Questions (PASS / NOTE / FAIL with evidence)
1. **BND-02.** F3 contract is additive (every old field unchanged); counts follow `fiDocCounts`; plan on `idx_bi_cik_status`; budget per miss; same `fiCached` key; `#/fi` rendering correct with plain labels; no cross-domain import.
2. **`proceeds_total` fix.** The 8 F4 rows now carry the right basis (check each against its source passage); no other row changed; parser version bump; withheld guard still enforced.
3. **NextEra adjudication.** CHECK said the NextEra total ("expected to be approximately $3.712 billion (after deducting …)") was missing; BUILD says it was already correct. Read the cached filing and the 1.2.1 output; decide.
4. **Re-check (the gate).** `proceeds_total` on (a) the 8 F4 rows and (b) a **fresh** stratified sample of 20 filings that excludes November's `SAMPLE` and CHECK's 20 (deterministic rule stated first, offline from the cache). Per spec v2 §6.3 denominators: ≥ 95% correct and no blocking-class error → pass.
5. **Apply/rollback SQL and patch.** Guards correct (`INSERT OR IGNORE`/guarded, needs 1.2.0 rows present), 171 rows, rollback exact; patch removes exactly one line; write estimate.
6. **UI for the deal total.** If (4) passes: specify the smallest UI row that shows the total with its basis label (where in `ma-entities.js`, wording, test) so it can be built in one small packet before the release. If (4) fails: confirm the field stays withheld and record why.
7. Suites green except the known `ops-a` docs-mirror item; mutation check real.

## Budget / rules
D1 reads only if needed, estimated first, ≤ 2,000 rows; not Sunday; not in freeze windows. Read only otherwise: no D1 writes, deploys, code edits, commits; writes only `claude/packets/MA-DEC-BND.BUILD.REVIEW_Report.md` and `claude/packets/MA-DEC-BND.BUILD.REVIEW_Sheet.md`. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
