# MA-DEC-GOLIVE.PREP — Report (release preparation and runbook v2 for Thu 10 Dec — build only)

```text
PACKET:     MA-DEC-GOLIVE.PREP · Control v1 b0c41ac3…5e43b · Task v1 9e1e30dc…3fb2 (both match _Status.json)
RUN:        r-20261206T142222Z-21f3 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified) · Sun 6 Dec 2026
EXECUTED:   Engineering Lead (ETF, Entities and Ops domain rules, each for its own files)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD bc4ab7b = ls-remote origin (full sha) · all 6 pins match (re-checked before commit)
COMMIT:     8c363cd26fd70d0d4025b96030bc2612152f796f on bc4ab7b · pushed · ls-remote origin refs/heads/December-2026 = 8c363cd
RESULT:     P1–P8 done. Suites green, with one pre-existing intermittent test (§3, F1) that fails the same way at bc4ab7b.
            No D1, no deploy, no Cloudflare API call, no secret, no .env*, no subagent.
```

## 1. P-item → file → proof

| # | File(s) | Change | Proof |
|---|---|---|---|
| P1 | `App/index.html` (`a0842e9c…`) | 9 local `<script src>` stamps `rel-20261127` → `rel-20261210` | `grep -c 'v=rel-20261210"'` = 9, old stamp 0; `ops-secure` [S] equality 89/89; `patch-rel` 8/8 |
| P2 | `App/Ops/src/console-page.js:25` (`260f4c72…`) | `CONSOLE_RELEASE_STAMP = 'rel-20261210'` | `ops-secure.test.mjs:206–208` passes (same stamp as the 9 tags) |
| P3 | `App/Ops/tests/patch-rel.test.mjs:34` (`ee1db2ea…`) | the pinned stamp → `rel-20261210` | the test, 8/8 |
| P4 | `docs/` (3 changed: `index.html`, `ma-etf.js`, `ma-ops.js`) | `node generate-docs.mjs`; `docs/.nojekyll` kept (e3b0c442…, empty) | `cmp` 11/11 identical to `App/`; `git ls-tree 8c363cd docs/` = 12; `ops-a` **41/41** |
| P5 | `App/ETF Refresh/wrangler-holdings.toml` (`b70aa913…`) | `[observability]` `enabled = true` (+1 comment line) | `git diff` shows only that 4-line block; pipeline sha `a66883a4…ca24` unchanged (no diff to `holdings-pipeline.js`); `uit-build` **13/13**; dry run below |
| P6 | `App/Corporate Atlas/tests/firds-ops-seed.test.mjs` (`d167de23…`) | `[safe for Sun 6 Dec]` → `[installer path]`: installer default `scripts/firds-local-seed.mjs`; an installed plist may run the old **or** the new path, and the test prints which | passes; prints `installed FIRDS agent runs: firds-local-seed.mjs (old path)` on this Mac today. It accepts the new path after S11 by its regex |
| P7a | `App/Ops/migrations/registry-2026-12-holdings-days-apply.sql` (`f84a8e08…`) | Appendix A apply, SQL unchanged; header gives `--remote --yes --file` | P7d |
| P7b | `…-holdings-days-postcheck.sql` (`b25c7e21…`) | **one statement** for `--command`; returns `exprs`, `done`, `events`, `rollback_events` | P7d asserts it is a single statement |
| P7c | `…-holdings-days-rollback.sql` (`f4c591f7…`) | **Fix 1:** the guard is the whole value (`intended_schedule` = the apply event's `to_value.intended_schedule`). **Fix 2:** a rollback audit event (`registry-rollback:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings`) goes first, and the UPDATE needs it | P7d; plus a scratch proof: with a later `grace_s` change, the v1 Appendix A rollback overwrote it (7200), and the P7c file kept it (9000) |
| P7d | `App/Ops/tests/registry-days-f2.test.mjs` (`d0603782…`) | node:sqlite with real 002/003/004 and the 10-12 / 10-13 / 11-20 loads | **9/9**: precondition; apply (exprs, 1 event with the exact pre-image, other columns, keys and key order unchanged, no other row touched); re-apply no-op; after the JOBS apply + manual with no interference either way (the JOBS post-check still passes); rollback gives the exact pre-image text plus 1 rollback event, and a re-run is a no-op; rollback after an unrelated field changed makes **no change**; rollback with no apply does nothing; invalid JSON refused; `registry-sync.mjs` proposes no holdings change after the apply, and does propose it before (the check works) |
| P8 | `claude/packets/MA-DEC-GOLIVE_Runbook.md` → v2 (`dc935aaf…`, 695 lines) | M1–M3, N1–N7, the 31 §5.1 date lines, the §5.3 order, D-10, R13; header FALLBACK; new §8 change list | 107 anchored edits, each matched exactly once (the script refused to write otherwise), then §8 appended; a sweep for leftover v1 dates found 1 (W-gate "Fri 18"), now fixed. The code line refs cited (`holdings-pipeline.js:85,95,104,116,169,277,342`, `case-cleanup.mjs:183–185`) checked against the files |

**Dry run (Control):** `WRANGLER_SEND_METRICS=false wrangler 4.96.0 deploy --dry-run --outdir <scratchpad> -c "App/ETF Refresh/wrangler-holdings.toml"`.
- Total Upload 36.29 KiB, gzip 10.54 KiB.
- Bindings: `env.DB (meridian-etf)`, `env.OPS_INGEST_URL`, `env.OPS_EMITTER ("holdings-cf")`. Ends `--dry-run: exiting now.`
- As M3 says, no crons and no observability are printed. The toml `grep` shows `crons = ["0 4 * * sun,wed,fri"]` and `[observability] enabled = true`.
- No `.wrangler/` state in the repo.

## 2. Runbook v2 change list (mapped to review IDs)

The full map is in the runbook's own §8.1 (review IDs and the 31 §5.1 rows → v2 locations). §8.2 lists every line a Thu 17 fallback changes. In short:

| ID | Where |
|---|---|
| **M1** | `D1R` / `D1Q` / `D1F` macros (with `--yes`) and the M1 rule at the top. `--command` for every pre/post-check and for the gated single-statement applies: S4.2 delete, S7.3 link apply, S7 rollback. `--file --yes` only for multi-statement applies (gated by the post-check): S4, S7, S8, S12, §6.2 #4/#5, R13 |
| **M2** | S15 split into S15-lite (Thu 10: state and deploy facts) and the full table at the **Fri 11 04:00Z** cron (`ops_job_run` from `2026-12-11T03:55Z`, `write_limit` 55000). The S14 stop rule reads the tail. "Empty `ops_job_run` after a manual `/run` is expected" |
| **M3** | R2: `WRANGLER_SEND_METRICS=false`; crons and observability checked from the toml with `grep -A1` |
| N1–N7 | D-9, S5 rollback, §6.2 #6 (1.9–4M) · S9 stop rule + S10 gates (N2) · S10 check 2 (N3) · S5 checks 3 and 7 + §4.2 (N4) · S12.3 `--I3/--I4` (N5) · S0.4 full UUIDs (N6) · S0.6 after 07:10Z (N7) |
| D-10, R13 | §1.2, §7 |
| §5.3 order | §0: Founder block S0–S3 → S8 → S9 → S11 → S13. Lane block S4 → S5 (freeze pause) → S6 → S7 → S10 → S15-lite → S17 → S18. S12 / S14 deferred to Mon 14 / Tue 15. S16 dropped. Step times re-set |
| §5.1 rows 1–31 | all applied (runbook §8.1 table). Row 29 (the freeze date) is recorded as a **Main Lane decision needed**, recommended to stay Fri 18 |
| Header | v2 version line; issued Wed 9; DML-1206-6; **FALLBACK** block: a move to Thu 17 changes only the stamp (P1–P4, optional) and the date lines listed in §8.2 |

## 3. Suites (§1.4 + P7d)

| Suite | Result |
|---|---|
| `App/Ops/tests/*.mjs` (24 files, `ingest-contract` skipped as live) | 24/24 PASS — incl. `ops-a` 41/41, `ops-secure` 89/89, `patch-rel` 8/8, `jobs-registry-cases`, `registry-days-f2` 9/9, `preflight-f1`, `preflight2-n4` |
| ETF Refresh `tests/*.test.mjs` + `uit/tests/*.test.mjs` | 105/105; `uit-build` 13/13 |
| Corporate Atlas `tests/*.test.mjs` | 127 pass, 0 fail, 26 skip (environment-gated tests in other files; none from `firds-ops-seed`) |
| `tools/factory/test` | 63/63 |
| boost-heartbeat-resilience (with `BOOST_RUNNER`) | ALL PASSED |

**Invocation note (runbook §1.4 text).** On this Mac's Node v24.14.1, `node --test "<dir>/"` fails with `Cannot find module` (Node 24 does not expand a directory argument to `--test`). I ran the same files with globs: `node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs` and `node --test "App/Corporate Atlas/tests/"*.test.mjs`. The §1.4 text is unchanged in v2 because it is outside the review's §6 scope. **Recommend** the reviewer fold the glob form into §1.4 / R1 / S0.3, or the S0.3 check would show red on the day.

**F1 — `firds-ops-seed` "[writes unchanged]" fails intermittently. This is pre-existing and not caused by this packet.**
- **Working tree:** the full suite passed it. Run alone 5 times, it failed 3 (2 of the failing runs have TAP kept).
- **Base commit:** on an unchanged `git archive bc4ab7b` tree it failed **3 of 6**, with the identical assertion.
- **The failure:** line 259, the re-run comparison. The new seed's run-log says `firds_ref_refreshed:5` where the old says `:0`. Every failing run ends at ≈ 2,000–2,025 ms; passing runs end just under.
- **Relation to [PF2.R] N-c:** it is the test the runbook's §1.4 rule covers ("re-run it alone; keep the full TAP output"). But the assertion that fails differs from PF2.R's hypothesis (its hypothesis was the ingest `recv` assertion), and today's rate (≈ 50 %) is far above PF2.R's 0/29.
- **Why this is not a stop:** P6 changed only the first test in the file; neither seed and not this test changed.
- **Go-live impact:** S11 runs this whole file as its check, so it can show a false red on the day. **For the reviewer:** run only the P6 test at S11 (`--test-name-pattern 'installer path'`), and promote N-c (test hardening) before the rehearsal.
- TAP kept in the session scratchpad: `suites/firds2.tap`, `firds3.tap`, `head-firds{1,2,4}.tap`.

## 4. Commit contents

`8c363cd`, 21 files:
- the 12 `App/` / `docs/` files (only the §1.3 files: `git diff bc4ab7b 8c363cd --stat -- App/ docs/` = 12 files);
- the runbook;
- this packet's Control and Task;
- the 6 pinned Main Lane records, unedited (sha re-verified just before staging).

Staged by name only. Not staged: `_Status.json` of this packet, `STATUS_BOARD.md`, `claude/factory/*`, `13F Seed/gleif-seed.js`, `_to_delete/`.
**Packet rollback:** `git revert 8c363cd`. Nothing in production changed.

## 5. Non-actions

- No D1 (local node:sqlite only), no `wrangler` command except `--version` and the one `deploy --dry-run` (metrics off).
- No deploy, no Cloudflare or GitHub API call (only `git ls-remote` / `git push`), no secret or `.env*` read.
- No Pages setting change, no Status / board / Tower / LANE_OPENER / config edit, no amend / reset / rebase / pull / force, no subagent.
- Scratch work (the v1-vs-P7c proof, the HEAD test runs, the dry-run outdir) is in the session scratchpad only.
