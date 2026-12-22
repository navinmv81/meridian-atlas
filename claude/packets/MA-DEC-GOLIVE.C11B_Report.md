# MA-DEC-GOLIVE.C11B — C-11 re-review (diff only)

```text
PACKET:   MA-DEC-GOLIVE.C11B · Control v1 c0b77c72…dd0a · Task v1 256112f6…31bf (both match _Status.json)
RUN:      r-20261222T115200Z-2311 · LANE_OPENER_v4 fc17f98b…b707 (verified) · Tue 22 Dec 2026
BASE:     9102b70 = HEAD = origin/December-2026 · no .git/*.lock · every sha in the Control matches
ACTIONS:  desk only. No D1, wrangler, deploy, commit or edit. HTTP: git ls-remote only. Tests ran in a scratch clone outside the repo.
```

## 1. Verdict: NOT READY

**Every C-11 finding assigned to PREP4 is closed, and the numbers, the rollback and the release code hold.** Six text faults remain, so an edit is needed and the Control's rule makes this NOT READY. No code, patch or figure changes.

| # | Fault | Effect | File to edit |
|---|---|---|---|
| **F-1** | The setup block fails when the Founder types it in their own Terminal | S3 cannot run: `W` and the account id stay empty | Runbook, setup block (`:64–71`) |
| **F-2** | S3's check command is incomplete | It exits with an error before sending anything | Runbook S3 (`:295`) |
| **F-3** | The runbook and change request have the Founder approve RP25 **at release approval**; RP25's Control says **after the go-live lane ends** | If approved early, two packets are eligible and the go-live refuses to start | Runbook §5.1 (`:781`), change request (`:107`) |
| **F-4** | RP25 leaves out two of the four no-deploy windows | It would allow a deploy at a time the runbook forbids | RP25 Control, Step 1 |
| **F-5** | RP25 can run only once | A second trigger, or one false start, leaves no packet to turn routes off | RP25 Control and Task |
| **F-6** | The go-live Control cites S18.4 for the report; it is now S18.5 | Wrong pointer only | Go-live Control v3, Records |

F-1 and F-2 were in v5.3 too, and C-11 did not catch them. F-3 to F-6 came in with the fixes.

## 2. The faults and their edits

### F-1 — the setup block must change (Control item 7)
- I ran the block, as written, in an interactive zsh on this Mac, both plain and with the Founder's own settings. `interactivecomments` is off in both.
- Three lines fail (`unknown sort specifier`, `unknown file attribute`), because zsh reads each `# …(…)` comment as part of the command.
- Result: `W=[]` and `CLOUDFLARE_ACCOUNT_ID=[]`. `P`, `E`, `O` and `GL` are set.
- S3 is Founder-only and needs `"$W"` for both the secret put and its rollback. The lane's own shell is not affected.
- **Edit:** move the three comments out of the command lines, to text above the block. With the comments removed, the same test sets `W` and the account id correctly.
- The D1R/D1Q/TODAY block has the same comments. Only the lane uses it, so changing it is optional.

### F-2 — S3's check needs its key file loaded
- As written, `OPS_JOB_ID=local.firds-weekly-seed node App/Ops/tests/ingest-contract.mjs auth` stops with "Set OPS_INGEST_URL, OPS_EMITTER, OPS_INGEST_KEY and OPS_JOB_ID" (exit 2). I ran it without those variables; it made no call.
- The missing lines are in `MA-DEC-OPS.JOBS_Runbook.md` §2 step 5. Control v3 calls the runbook self-contained, so they belong in S3.
- S3's stop rule could be read as calling for a rollback of a good secret put.
- **Edit:** before the two commands add `set -a; . ~/.meridian-secrets/firds-ops-ingest.env; set +a`, and after them `unset OPS_INGEST_KEY`. Say that each old emitter uses its own key file and its own `OPS_JOB_ID`.
- Do not send the Founder to JOBS §2 as a whole: it sets `W` to a work folder, which would break the go-live's `W`.

### F-3 — when RP25 is approved
- I ran the shipped eligibility code on scratch copies of both Status files:

| Case | Eligible |
|---|---|
| Go-live approved, RP25 not | go-live only |
| **Both approved** | **both**, so LANE_OPENER step 4 stops the go-live |
| Go-live ended, RP25 approved | RP25 only |

- **Edit:** in runbook §5.1 and the change request's approvals row, say "approved on Thu 24 after the go-live lane has ended". Say too that RP25 covers **Thu 24 evening and Fri 25**; both files describe it for Fri 25 only.

### F-4 — RP25's windows
- Runbook §5.1 says "outside the §0 windows". Those are 05:50–07:10, 11:40–12:10, 17:40–18:10 and 23:50–00:10Z.
- RP25 Step 1 lists only the last two. The 80 % notice can arrive at any time, so the other two matter.
- **Edit:** list all four. If the Main Lane wants all-off to be allowed inside a window, it must say so and give the reason in both files.

### F-5 — RP25 is used up by its first run
- Once a report exists, the dispatcher no longer offers the packet (tested: nothing eligible). Three cases leave the Founder without a packet:
  1. Exposure-off at 08:00, then the 80 % notice. Runbook §5.1 expects all-off to be possible here.
  2. A session opened for "anything else" (trigger 3), which writes a report and ends.
  3. A trigger that arrives inside a window, if the lane stops and reports.
- Case 1 is not urgent by the arithmetic: if Exposure-off is live before 3,811,000, the day stays at or below 4,850,000. Cases 2 and 3 are the real gap.
- **Edit:** make the lane **wait** for a window to end instead of stopping. Tell the Founder to open the session only on trigger 1 or 2. For a second trigger, either issue a second standby packet (approved only after the first ends) or state that the Main Lane re-issues it on the day.

### F-6 — pointer
- v5.4 put the lease note at S18.4 and moved the release report to S18.5. **Edit:** "S18.4" → "S18.5".

Each edit to the runbook, change request or a Control changes its sha256. The pins in the go-live Control, Task and Status and in RP25's Control, Task and Status then need updating.

## 3. Closure of the C-11 findings (item 1)

| Finding | Closed at | Result |
|---|---|---|
| B-1 schedule check | Runbook `:437`, `:569`; CR `:41` | Closed: deploy output and Cloudflare dashboard, also for "4 of 5" |
| B-2 patches do not stack | Runbook §6.2 R-P, #6, §5.1, S5; CR rollback plan | Closed (§5) |
| B-3 allowed paths | Go-live Control v3 Rules; Status `run_profile` | Closed |
| B-4 two false cases | Runbook S8, §5, §5.2; CR `:33`, `:80` | Closed. The shipped `computeLateness()` gives Fri 18 and Wed 23 missed at 12:00 and 22:00 on Thu 24, Sun 20 on time. Neither is in the S12 groups |
| E-5 Fri 25 rule | Control v3, RP25, §5.1 | Closed in substance; see F-3 to F-5 |
| E-6 unlisted calls | Runbook C2-0, C2-2, C3-1; S2 check 2 | Closed. Console claims match `ma-ops.js` |
| E-7 refused searches | Runbook §4.2 RC-2; CR `:53`; Control v3 | Closed |
| E-8 CLAUDE.md | Lines 7, 29, 30, 36, 81 | Closed |
| E-9 Status title | Status | Closed: "Thu 24 Dec 2026 (runbook v5.4 @ 9102b70)" |
| E-10 Thu 24 notice | Runbook S5, §5.1; CR `:55` | Closed |
| §8 notes | S18.4, S5, §6.2, v4-only commands | Closed, except S3's check (F-2) |

## 4. PREP4's corrections and the numbers (items 2, 3)
- **S3 probe: correct.** The 3 auth probes and 14 invalid bodies are refused before any D1 statement. The last probe reaches the registry read (`ops-api.js:721`), asks for two keys and gets 422: at most 2 rows.
- **RC-2: correct.** The look-ups run once per fund before the meter: Changes 5 + 2 = 7, Overlap up to 12, three-fund Compare up to 17. 100,000 refused requests therefore read up to **≈ 1.7M**.
- **Size for the Founder's decision:** at 1.7M the worst day would be **6,547,442** at the R0 gate and 6,309,000 on Fri 25. The runbook gives day totals only for the 0.7M case.
- **All changed figures recomputed with a script; no difference.** Unmetered 237,442 · go-live 1,130,599 (equals the block sum) · expected day 1,202,617 · worst day **4,847,442** (2,558 spare) · R0 margin **122,558** · Blocks 0–3 187,960 · Block 4 gate 310,518 and 307,960 at the R0 gate · S14 −137,442 · L **531,000** · cut-off **3,811,000** · Thu notice 4,594,482, or 5,259,482 with Exposure off only.
- The old figures remain only in the runbook header's v5.3 history.

## 5. R-P, run as written (item 4)

| Case (scratch clone at `9102b70`) | Result |
|---|---|
| Each of the 6 patches from `c99256d` | 6 of 6: sha matches MANIFEST, kill-switch 8/8, only the intended switches off |
| All-off after each single patch, uncommitted and committed | 10 of 10: 8/8, all five switches off |
| A second patch without the restore | 25 of 25 refused |
| Roll forward (restore only) | All five switches on |

- **No case stacks two single patches.** If the lane skipped the "look first" rule and applied a second single patch, the restore would turn the first route back on. The rule prevents this.
- **"Look first" decides correctly** in all 10 cases. It must run before the restore; the text puts it there.
- The deploy line was left out of the test. The full ETF line on each patch is RELEASE.BUILD's result.

## 6. Records and RP25 (items 5, 6)
- **Go-live packet:** Control v3, Task v4 and Status agree on every sha. `allowed_write_paths` equals the Control's paths plus Control and Task. S18 and R-P write nothing else in the repo. Lease note present.
- **RP25 agrees with the runbook on:** the triggers, the 531,000 line, both patch choices, the R-P steps, and the allowed paths. It makes no D1 or route call, and the Founder types no deploy command.
- **RP25 does not agree on:** approval time (F-3), windows (F-4), repeat use (F-5).

## 7. PREP4 §6 notes (item 7)

| Note | Result |
|---|---|
| CLAUDE.md lines 35 and 87 | Both in S18.2 ("Release path", "Go-live plan line"). Line 87 says v5.3 until then; acceptable |
| Thu 24 evening | Covered by RP25's Control; the runbook and change request do not say so (F-3) |
| C5-u | 20 more rows fit in the 2,558 spare |
| Block 4 | Tight as described: with normal background, expect to skip the Exposure checks above R0 ≈ 103,000 |
| Comments in the Founder's block | **Must change** (F-1) |

## 8. The Founder's approval conditions, once the edits pass
1. Accept the refused-search flood risk (RC-2) **by name**, at up to ≈ 1.7M rows.
2. Accept that the old proxy stays open to the public from S1 to S5.
3. Confirm the Fri 25 check at 08:00 UK.
4. Do D-7, D-8, D-9 and D-11 on Wed 23.
5. Approve RP25 only after the go-live lane has ended on Thu 24.

**Next review:** the lines changed for F-1 to F-6 and the new pins are enough. §3 to §5 need not be repeated.

## 9. Not verified
- Nothing live was read: registry rows, Worker versions, today's D1 usage and the dashboard layout come from earlier reports.
- The Cases read (≤ 1,200) is still an estimate.
- S3 was not run with real keys. I counted the entries in `~/.meridian-secrets` but listed no names and opened no file.
- `.git/objects/maintenance.lock` exists (empty, dated 4 Sep). It does not match the `.git/*.lock` check and I left it alone.
