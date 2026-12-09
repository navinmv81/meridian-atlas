# MA-DEC-EXP.DUP.APPLY — apply the signed first duplicate set (106 merges) to production D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-09
EXECUTED BY:  Engineering Lead under Entities PL / Data-Identity rules — interactive Claude Code via LANE_OPENER_v4.md, Founder reachable
REVIEWED BY:  Main Lane verification of the post-checks; Data-Identity sign-off already given (DML-1209-1)
APPROVED BY:  Founder — this packet's Start Approval is the Founder's **co-signature of the 106-merge set and of seed option (a) with S-1–S-4** (DML-1209-1)
PACKET:       MA-DEC-EXP.DUP.APPLY · Control v1 · usage class medium · write owner Engineering Lead · **production D1 writes**
```

## Sources
`claude/packets/MA-DEC-EXP.DUP.REVIEW_Report.md` (sha prefix `704606adb6e641c9`) §4 (S-1–S-4), §5 (N2, N3), §7 (apply set, "before the apply"); `MA-DEC-EXP.DUP_Report.md`; `MA-DEC-EXP.DUP_Signoff.md` (reviewer column filled); commit `100b6ea` (plan script, pre-image, SQL, rehearsal); DML-1209-1. HEAD `100b6ea` = origin.

## Window and budget
Mon–Thu or Sat; not Sunday; start after 07:10Z and finish the D1 writes before 11:40Z, or 12:10–17:40Z, or 18:10–23:50Z; not 04:00–05:00Z. **Before the first write:** read the account's writes so far today (`d1-today`); GO only if today's writes + this apply (≈ 1,613) + the 06:00 back-fill bound stay ≤ 58,000. D1 reads ≤ 60,000 rows (incl. one unindexed CIK scan of `entity_master`, estimated first).

## What (in order; stop at the first failure)
1. **Re-render without Charter Hall** (D105, 223774 → 27580): regenerate the D apply/rollback SQL from the plan script with the HOLD excluded; re-run the rehearsal (all checks pass, rollback byte-identical). Commit the regenerated files.
2. **N1 CIK uniqueness (live).** One read of `entity_master` for the 7 CIKs being filled (estimate first; it is an unindexed scan). Any CIK already held by an entity outside its case → stop.
3. **Pre-check live** (the single-statement pre-check, `--command`, 106 rows expected). Any difference from the pre-image → stop and report (re-render needed; not in this packet).
4. **Apply A → B → C → D, one statement per `--command`** (or the October 013 runner, if it observes per-statement `changes`), comparing each statement's `changes` with the file header's vector. **On the first mismatch: stop, run the matching rollback for the sets already applied (D→A order), verify byte-equivalence with the post-check, and report.**
5. **Post-checks** Q1 and Q2 (`--command` each) and a search/exposure spot check: "Taiwan Semiconductor Manufacturing" returns one entity (#413); #2191 resolves to #413; exposure totals unchanged for the moved rows.
6. **S-1–S-4 recorded in the report:** S-1 ticket KI-DEC-DUP-SEED (already logged, DML-1209-1); S-2 the exact read-only watch statement for Mon 14 Dec after 05:00Z (Main Lane runs it); S-3 the no-manual-mapper rule; S-4 the guarded rollback pre-step SQL (delete the 6 re-created empty rows and their queue rows only if they match the empty shape), written to `App/Corporate Atlas/migrations/ma-dec-exp-dup-rollback-0-seed-prestep.sql` and rehearsed.
7. **Record** writes and reads per step, and the rollback commands, for the Release Ledger.

## Commit / prohibited / stop gates
One commit: regenerated D SQL, the S-4 pre-step SQL, rehearsal changes, the report, this Control and Task, pinned Main Lane records; push. **Prohibited:** any D1 write other than the signed apply statements and, on failure, their rollback; Charter Hall, Old Republic or any id outside the 106; deploys; crons; manual mapper runs; secrets; `.env*`; Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned); `git add -A|.|<dir>`; amend; reset; rebase; pull; force; delete; subagents. **Stop gates:** lock; HEAD ≠ `100b6ea` or ≠ origin; pins differ; outside the window; the 58k budget gate fails; N1 finds a conflict; the pre-check differs; any `changes` mismatch (after rolling back); the auto-mode classifier blocks a write (stop — the Founder runs nothing by hand for writes in this packet). Report `claude/packets/MA-DEC-EXP.DUP.APPLY_Report.md`. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
