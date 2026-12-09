# MA-DEC-EXP.DUP.APPLY — apply the signed first duplicate set (106 merges) to production D1 — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-09 (v2 after v1 stopped at the pre-check, DML-1209-2)
EXECUTED BY:  Engineering Lead under Entities PL / Data-Identity rules — interactive Claude Code via LANE_OPENER_v4.md, Founder reachable
REVIEWED BY:  Main Lane verification of the post-checks; Data-Identity sign-off already given (DML-1209-1)
APPROVED BY:  Founder — v1's Start Approval was the Founder's **co-signature of the 106-merge set and of seed option (a) with S-1–S-4** (DML-1209-1); v2's Start Approval confirms it for the same set (DML-1209-2)
PACKET:       MA-DEC-EXP.DUP.APPLY · Control v2 · usage class medium · write owner Engineering Lead · **production D1 writes**
```

## Sources
`claude/packets/MA-DEC-EXP.DUP.REVIEW_Report.md` (sha prefix `704606adb6e641c9`) §4 (S-1–S-4), §5 (N2, N3), §7 (apply set, "before the apply"); `MA-DEC-EXP.DUP_Report.md`; `MA-DEC-EXP.DUP_Signoff.md` (reviewer column filled); commit `100b6ea` (plan script, pre-image, SQL, rehearsal); DML-1209-1. HEAD `100b6ea` = origin. **v1 report** `claude/packets/MA-DEC-EXP.DUP.APPLY_Report_v1.md` (sha prefix `b6e5a1ec45eb5d05`): items 1–2 done, item 3 drift (§4), S-2 watch statement, runner design. **Starting point:** v1's uncommitted working-tree changes (Task v2 lists their sha256) — verify them, do not redo them.

## Window and budget
Mon–Thu or Sat; not Sunday; **start the D1 work only after that day's 06:00 back-fill has ended (its `ops_job_run` end event present) and after 07:10Z**, and finish the D1 writes before 11:40Z, or 12:10–17:40Z, or 18:10–23:50Z; not 04:00–05:00Z. **Before the first write:** read the account's writes so far today (`d1-today`); GO only if today's writes (which already include the day's finished back-fill — do not add its bound again, DML-1209-2) + this apply (≈ 1,613) stay ≤ 58,000. D1 reads ≤ 60,000 rows (incl. one unindexed CIK scan of `entity_master`, estimated first).

## What (in order; stop at the first failure; one session, same morning)
1. **Verify the starting point:** the Charter Hall re-render and S-4 pre-step from v1 (shas in Task v2) are present and the rehearsal passes (56/56, rollback byte-identical).
2. **Fresh pre-image (after the day's back-fill).** Re-read the pre-image fields the guards assert for all 106 merges (exposure by `entity_id` for each duplicate and the survivor collision rows; iem; `entity_master` rows; redirect by `duplicate_id` only), EXPLAIN first, estimate first. Update the pre-image fixture, re-render all four sets with `--write`, and re-run the rehearsal (all pass, rollback byte-identical). The merge set and survivors must be **identical** to the signed 106; only guard values (counts, weights, `updated_at`) may change. Any change to the set → stop.
3. **N1 CIK uniqueness** — reuse v1's result if the 7 CIKs' holders are unchanged in the fresh pre-image; otherwise re-read.
4. **Pre-check live** within minutes of the apply (106 rows expected).
5. **Apply A → B → C → D, one statement per `--command`** (v1's runner design), comparing each `changes` with the file header's vector. **On the first mismatch: stop, run the matching rollback for the sets already applied (D→A order), verify with the post-check, and report.**
6. **Post-checks** Q1 and Q2 (`--command` each) and a search/exposure spot check: "Taiwan Semiconductor Manufacturing" returns one entity (#413); #2191 resolves to #413; moved exposure weights unchanged.
7. **Record:** writes and reads per step; the S-2 watch statement (from v1) for Mon 14 Dec after 05:00Z; S-3; the S-4 pre-step file; the exact rollback commands; for the Release Ledger.

## Commit / prohibited / stop gates
One commit: regenerated D SQL, the S-4 pre-step SQL, rehearsal changes, the report, this Control and Task, pinned Main Lane records; push. **Prohibited:** any D1 write other than the signed apply statements and, on failure, their rollback; Charter Hall, Old Republic or any id outside the 106; deploys; crons; manual mapper runs; secrets; `.env*`; Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned); `git add -A|.|<dir>`; amend; reset; rebase; pull; force; delete; subagents. **Stop gates:** lock; HEAD ≠ `100b6ea` or ≠ origin; the day's back-fill end event is missing; the re-render changes the merge set; pins differ; outside the window; the 58k budget gate fails; N1 finds a conflict; the pre-check differs; any `changes` mismatch (after rolling back); the auto-mode classifier blocks a write (stop — the Founder runs nothing by hand for writes in this packet). Report `claude/packets/MA-DEC-EXP.DUP.APPLY_Report.md`. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
