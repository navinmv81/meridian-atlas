# MA-DEC-GOLIVE.PREP5 — runbook v5.4 → v5.5 (C11B fixes F-1, F-2, F-3)

```text
PACKET:   MA-DEC-GOLIVE.PREP5 · Control v1 18477c7e…f732 · Task v1 cfb26c9c…1320 (both match _Status.json)
RUN:      r-20261222T121841Z-1607 · LANE_OPENER_v4 fc17f98b…b707 (verified) · Tue 22 Dec 2026
BASE:     9102b70 = HEAD = origin/December-2026 at start · no .git/*.lock · all 7 pinned records match their sha256
ACTIONS:  desk only. No D1, deploy or code. No HTTP except git. No key file opened, listed or read.
```

## 1. Result
**F-1, F-2 and F-3 are done; both setup blocks and the S3 check block run as written in an interactive zsh.** No step, figure, stop or patch changed.

| File | sha256 before | sha256 after |
|---|---|---|
| `MA-DEC-GOLIVE_Runbook.md` (v5.5) | `fd13658fb914b0939fee35043d102dbb0ceeaab3e827adbaa8db34fbd51fb14d` | `bb85fb58217c654841df14117077b0a2dbc30402d95b9c897458813ba49dcc93` |
| `MA-DEC-GOLIVE_Change_Request.md` | `8f59dc5cf9f871d3b076ef6a375ac5317b647f5d305fb6f7177e67f747e37d27` | `bff409e0f16024b8c6c36352e4d1a37dc69555e272d1e8f6986e171d195bc549` |

## 2. The edits (line numbers are v5.5)

| Fix | Where | Edit |
|---|---|---|
| Header | Runbook `:1`, `:4–9` | Title and VERSION → v5.5, with the change list. The v5.4 entry stays below as history |
| F-1 | Runbook `:70–84` | Setup block: three comments moved to a list above the block. Commands otherwise unchanged |
| F-1 | Runbook `:86–93` | D1R/D1Q/TODAY block: three comments moved to text above the block. Commands otherwise unchanged |
| F-2 | Runbook S3, `:310–322` | Key-file load before the two `ingest-contract` commands and `unset OPS_INGEST_KEY` after them; each old emitter has its own key file and `OPS_JOB_ID`; the JOBS `W` line is excluded by name; how to read a failed check |
| F-3 | Runbook §5.1, `:808–811` | RP25 approved on Thu 24 after the go-live lane has ended; covers Thu 24 evening and Fri 25; second trigger → RP25B (all-off only), approved only after RP25 has ended |
| F-3 | Change request `:107` | The same, in the Founder's approvals row |

**F-2 quote.** The four lines are `MA-DEC-OPS.JOBS_Runbook.md` §2 step 5, `:82–85`, compared line by line (identical):
```bash
set -a; . ~/.meridian-secrets/firds-ops-ingest.env; set +a
OPS_JOB_ID=local.firds-weekly-seed node App/Ops/tests/ingest-contract.mjs auth
OPS_JOB_ID=local.firds-weekly-seed node App/Ops/tests/ingest-contract.mjs validation
unset OPS_INGEST_KEY
```

**F-2, a failed check.** S3's stop rule is unchanged: "counts/names disagree, or an old emitter fails auth → roll back the put". The new text applies it:
- "Set OPS_INGEST_URL, …" means the key file was not loaded. Nothing was sent (`ingest-contract.mjs:21–24`), so it says nothing about the put.
- An old emitter that gets 401 on `validation` with its own key file loaded meets the stop rule: roll back.
- Any other failure, `firds-local` included, is not in the stop rule: stop, do not retry (M4), tell the Main Lane.

## 3. zsh test
The blocks were extracted verbatim from the edited file and fed to `zsh -i`, started in a scratch folder outside the repo. v5.4 was the control. Each version ran twice: with no settings file, and with the Founder's own zsh settings. `interactivecomments` was off in all four runs, and the two runs of each version gave the same result.

| Name | v5.4 | v5.5 |
|---|---|---|
| zsh errors | 6 (`unknown sort specifier`, `unknown file attribute: h`, `parse error near '#'`) | none |
| `W` | empty | `/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)/App/Corporate Atlas/node_modules/.bin/wrangler` (exists, executable) |
| `CLOUDFLARE_ACCOUNT_ID` | empty | `ea36070477560935a68ad9110a2fd40b` |
| `P` | set | `https://meridian-proxy.navinmv1981.workers.dev` |
| `E` | set | `https://meridian-entities-api.navinmv1981.workers.dev` |
| `O` | set | `https://meridian-ops.navinmv1981.workers.dev` |
| `GL` | set | `<HOME>/MeridianAtlas-work/ma-dec-golive-24` |
| `D1R`, `D1Q`, `TODAY` | not defined | all three are functions (not called) |

- `HOME` was a scratch folder, so the test did not touch the real `~/MeridianAtlas-work` or `~/.meridian-secrets`.
- **S3 block:** run in the same shell with a dummy key file and a stub in place of `node`. Both commands saw all the variables, the key was unset afterwards, and `W` kept its value. **The real check was not run**: it needs the real key and a live call.

## 4. Scan for other `[F]` blocks with a `#` comment
**None left.** All code blocks and inline commands were scanned. Seven blocks still have comments; the lane runs all of them, so they were left alone: S0.7 (`:241`), S0.8a (`:257`), S1 verify (`:278`), S4 (`:377`), S6b (`:424`), §6.2 #4 (`:898`), R-P (`:915`). The Founder should not paste these into a plain zsh. The Founder's S11 blocks have no comments.

## 5. For the Main Lane (seen, not edited: outside this Control)
1. **Version wording still says v5.4:** change request `:5` and `:64`; runbook §8.2 `:998` ("v5.4 (this file)").
2. **Pins to update** to the new sha256 values and v5.5: the go-live Control, Task and Status, and RP25's Control, Task and Status. The pinned records are committed here unchanged, so they still name v5.4.
3. **RP25B has no packet files yet.** The runbook and change request now refer to it.
4. F-4, F-5 and F-6 remain with the Main Lane, as the Control says.
