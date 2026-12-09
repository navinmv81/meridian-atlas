# MA-DEC-EXP.DUP.REVIEW — Data-Identity review and sign-off of the first duplicate set (`100b6ea`) — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-08
EXECUTED BY:  Independent Data-Identity reviewer with Entities PL, ETF PL (exposure effects) and Ops view (did not build EXP.DUP) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-EXP.DUP.REVIEW_Status.json; the Founder co-signs the final set before the apply packet
PACKET:       MA-DEC-EXP.DUP.REVIEW · Control v1 · usage class medium · write owner reviewer (report + filled sign-off columns only)
```

## Inputs
`claude/packets/MA-DEC-EXP.DUP_Report.md` (sha prefix `473c595b282daf26`), `_Report_v1.md`, `_Signoff.md` (sha prefix `e8169e49bc00cce1`); commit `100b6ea` (migrations, plan script, pre-image fixture, rehearsal test); `claude/MA-OCT-013_*` reviews (esp. Architect M-5 seed re-creation); `claude/MA-OCT-002b_Data-Identity_Signoff.md`; DML-1208-5, DML-1208-6.

## Questions (PASS / NOTE / FAIL with evidence)
1. **Identity, per merge.** Sample ≥ 30 of the 107 rows across all four sets (all of A, B and D; ≥ 20 of C): same legal entity? Survivor choice right (LEI holder; no redirect chains; older/linked row)? Fill-only CIK carry-overs safe (CIK unique in the 6 Nov export)?
2. **TSMC (A).** #2191 truly has no Filings/13F-owned links (re-read the evidence); R-EXP1/UAT follow #2191 → #413; the ADR (US8740391003) and ordinary share (TW0002330008) both resolve to #413 afterwards.
3. **S1 (D).** GLEIF legal-name/form evidence for JDE Peet's (B.V. vs N.V.) and Ferrovial (N.V. vs SE) — if the evidence is not available offline, recommend HOLD. Agree or disagree with **HOLD** for Charter Hall (stapled group).
4. **Seed re-creation (the main condition).** 6 empty no-LEI rows would be re-created by the Monday seed. Recommend one: (a) accept + a ticket, with evidence that the empty rows cannot attract instruments before January (the `gate2` path); (b) apply only the 52 unaffected cases now and the 6 after a seed alias fix; (c) a seed alias fix in December (size it: file, test, deploy, cron impact) — note that would be a code change shipping in the 17 Dec release.
5. **SQL and rehearsal.** Guards, per-statement vectors, merge-sum for `entity_exposure_monthly` PK collisions, rollback order D→A and byte-identical restore; race handling; write total ≈ 1,629 and the day's budget; pre/post-checks are single statements for `--command`.
6. **Exposure effect.** 24 rows move, weights unchanged; no `fund_exposure_coverage` change; any user-visible change in search and exposure listed.
7. **Fill the sign-off sheet's reviewer columns** (SIGNED / SIGNED WITH CONDITION / HOLD / REJECT) and give the final apply set for the Founder's co-signature.

## Rules
Read only (offline evidence; D1 reads only if essential: EXPLAIN first, ≤ 2,000 rows, redirect by `duplicate_id` only, not Sunday, not freeze windows). No D1 writes, deploys, code edits, commits. Writes only `claude/packets/MA-DEC-EXP.DUP.REVIEW_Report.md` and the reviewer columns of `claude/packets/MA-DEC-EXP.DUP_Signoff.md`. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
