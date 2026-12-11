# MA-DEC-FAC: Delivery factory friction report (FAC-01–03)

```text
PACKET:    MA-DEC-FAC · Control v1 d5ddf261…9236 · Task v1 96dc81ad…196c
RUN:       r-20261210T205251Z-6ff3 (interactive, LANE_OPENER_v4)
ROLE:      Analyst with Tech-Ops view
BASELINE:  HEAD = origin/December-2026 = b92fdce; no .git lock
SCOPE:     Records only. No D1, no Cloudflare, no code or config edits, nothing scheduled, no subagents.
DATE:      2026-12-10
```

## Summary

- **Founder touches per packet: median 3 in both months** (one approval, one paste of the fixed line, one "done"). November: 173 touches over 60 packets. December so far: 184 over 59.
- **Two of every three touches are relays.** The paste and the "done" make up 112 of November's 173 touches and 122 of December's 184. They carry no decision. The approval is the only touch where the Founder decides something.
- **Speed.** When the Founder was at the desk, a run started a median of about 2 minutes after the approval. The Main Lane picked up a finished run a median of 4 minutes (November) and 10 minutes (December) after it ended. Measured over all runs, the medians are 13 minutes and the spread is long. One run in five waited more than an hour, usually overnight.
- **Failures that cost extra Founder time.** These were credential expiry (GitHub token twice, wrangler sign-in twice), leases expiring during long pauses (twice), the classifier blocking EXPLAINs (once, a 14-hour stall), and session titles the Founder couldn't tell apart (once, since fixed). Main Lane hand corrections rose from 2 in November to 12 in December, and 4 of those carry a recorded `main_lane_correction`.
- **Headless sign-in** is technically possible, but it is not safe as the default for this project today. The reasons are in FAC-02 §2.3.
- **Proposal (FAC-03).** The Main Lane opens each lane session itself in the Claude desktop app, right after the Founder's "approve <ID>", and gets the lane's end note back directly. That removes both relays and leaves approval, sign-in, scope, concurrency and autonomy as they are. Undo it by going back to the paste.

---

## FAC-01 — Measurement

### 1.1 How each number was derived

| Measure | Source | Rule |
|---|---|---|
| Packet set | `claude/packets/MA-NOV-*_Status.json`, `MA-DEC-*_Status.json` | Packets without a `kind` field. Records (`founder-request`, `outcome`, `plan`, `carry-over register`) are excluded, and so is MA-DEC-FAC itself. Month comes from the ID prefix, so the MA-DEC packets run 28–30 Nov count as December, matching the board. |
| Approve | `start_approval.at`, `previous_start_approval[].at`, `superseded_approval.at`, `previous_runs[].start_approval.at` | Distinct timestamps per packet. |
| Paste of fixed line | `claude/factory/runs/*/run.json` | One interactive run equals one paste, because every interactive run is started by a pasted fixed line (LANE_OPENER v2–v4). The one headless run (`r-20261107T092212Z-c0da`, which has `exit_code`) needed no paste and is not counted. |
| "done" | same | **Estimate:** one "done" per interactive run. The relay itself has no timestamp. NML-1111-6 records the operating rule "approve-here + fixed line + done". |
| Main Lane correction | `claude/factory/transitions.jsonl` | Main Lane (`writer: main-lane`) transitions out of `BLOCKED` or `EXECUTING`, meaning state was moved by hand. Cross-checked against `main_lane_correction` in Status. |
| Manual runs by the Founder for a lane | `claude/November_Decisions_Log.md`, `claude/December_Decisions_Log.md`, Status `main_lane_correction` | Keyword search (token, login, pasted, relayed, own Terminal, pushed, switched, reset credit). **May be incomplete:** only what the logs record. |
| Approval → run start | `run.started` minus the latest approval at or before it (60 s tolerance) | November approvals are recorded to the minute, so these values are ±1 min. |
| Run end → "done" | `run.ended` → first Main Lane transition for that packet at or after it | **Proxy, upper bound.** The Main Lane writes its transition after the "done" arrives *and* after its own checks. The relay itself is shorter. |
| "Same sitting" | the two intervals above, ≤ 60 min | Separates the Founder's at-desk latency from overnight or away gaps. |

### 1.2 Totals

| | November (baseline) | December (to 10 Dec) |
|---|---:|---:|
| Packets | 60 | 59 |
| … with a run record | 56 | 58 |
| … without (ran before the factory, or a record-only boot) | 4 (NOV-000, NOV-BOOT, P1.BUILD, P1.FIX) | 1 (DEC-BOOT) |
| Interactive runs | 56 | 61 |
| Headless runs | 1 (failed: not signed in) | 0 |
| **Approvals** | 61 | 62 |
| **Pastes of the fixed line** | 56 | 61 |
| **"done" relays** (estimate) | 56 | 61 |
| **Founder touches (approve + paste + done)** | **173** | **184** |
| … of which relays (paste + done) | 112 (65%) | 122 (66%) |
| Manual runs by the Founder for a lane (logged) | 3 | 5 |
| Main Lane hand moves of state | 2 (2 packets) | 12 (8 packets) |
| Packets re-run (second approval + paste) | 1 (P1.DEMO) | 3 (SEC.FIX0.BUILD, EXP.DUP, EXP.DUP.APPLY) |
| Founder Request records answered | 19 (FR1–FR19) | 0 as records |
| Days with runs | 15 | 13 |
| Runs per run-day | median 3, max 8 (21 and 22 Nov) | median 3, max 10 (6 Dec) |

### 1.3 Per-packet distribution (Founder touches = approve + paste + done)

| Touches | November | December |
|---:|---:|---:|
| 0 | 1 | — |
| 1 | 3 | 1 |
| 3 | 54 | 55 |
| 4 | 2 (BOND.UI: two approvals; P1.DEMO: headless try + re-approval) | — |
| 6 | — | 3 (SEC.FIX0.BUILD, EXP.DUP, EXP.DUP.APPLY: v1 stopped, v2 re-approved and re-pasted) |
| **Median** | **3** | **3** |

Counting Main Lane hand moves as well, the December distribution is {2: 1, 3: 51, 5: 4, 7: 3} (median 3). November's is {0: 1, 1: 3, 3: 52, 4: 4} (median 3).

### 1.4 Timing

| Interval (minutes) | Nov n | Nov median | Nov p75 | Nov p90 | Dec n | Dec median | Dec p75 | Dec p90 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Approval → run start (all) | 56 | 2.7 | 6.7 | 34.7 | 61 | 2.7 | 7.9 | 52.9 |
| Approval → run start (same sitting, ≤ 60) | 52 | 2.2 | | | 55 | 1.9 | | |
| Run end → Main Lane pick-up (all; proxy for "done") | 55 | 12.6 | 119.8 | 638 | 61 | 13.4 | 33.9 | 131 |
| Run end → Main Lane pick-up (same sitting, ≤ 60) | 35 | 4.1 | | | 48 | 10.3 | | |
| Run duration | 56 | 9.8 | | 21.3 | 61 | 8.5 | | 20.7 |

- Approvals given ahead of the run (more than 60 min before it started): November 4 (EXP.SPEC 760 min, P1.REVIEW3 696, BOND.CR 121, BOND.REVIEW 114). December 6 (MATRIX 767, OPS.ALARM 763, REHEARSAL.ONLINE 648 for its window, EXP.CAP.REVIEW 613, ETF.EXPOSURE 157 for the freeze, HLD.DAYS.REVIEW 95). Most of these are planned "approve now, run later" cases, not friction.
- Run end → pick-up of more than 60 min: November 20 of 55, December 13 of 61. Almost all are overnight or the Founder away. December's long tail is shorter, but its at-desk median is longer (4.1 → 10.3 min). That fits December's heavier Main Lane verification (pinned records, D1 re-checks) more than slower relays. Inferred, not measured.
- Same-sitting time spent waiting on the two relays: approval → start 324 min (Nov) and 352 min (Dec); end → pick-up 394 min (Nov) and 572 min (Dec). These are wall-clock totals that include the Main Lane's own work. They are not hands-on Founder time.

### 1.5 Manual runs the Founder did for a lane (logged)

| Date | Packet | What the Founder did | Source |
|---|---|---|---|
| 10 Nov | P1.FIX4 | Renewed the expired GitHub token and pushed from Terminal | NML-1110-3 |
| 11 Nov | BQ1 → BQ2 | Re-did the wrangler OAuth login after Cloudflare code 10000. BQ1 was superseded and BQ2 re-issued. | NML-1111-1 |
| 26 Nov | REL.GO | Switched Pages manually (a designed release step) | NML-1126-3 |
| 28 Nov | SEC.FIX0.BUILD v1 | Relayed the lane's reply to the Main Lane (16:02). The lane had moved its report out of the repo. | DML-1128-11; Status `previous_runs[0].real_reason` |
| 6 Dec | GOLIVE.PREP | Applied the usage-reset credit at the end of a paused run (the lease expired meanwhile) | Status `main_lane_correction` |
| 7 Dec | REHEARSAL.ONLINE | Ran EXPLAINs E2/E3 in his own Terminal and pasted the output (classifier blocked the lane, 8 attempts) | Status `main_lane_correction`; DML-1207-1 |
| 10 Dec | RESTORE | Regenerated the expired GitHub token, cleared the keychain entry and pushed | Status `main_lane_correction`; DML-1210-3 |
| 10 Dec | RESTORE (side event) | Ran `npx wrangler login`: wrangler was found logged out | DML-1210-3 |

### 1.6 Main Lane corrections (state moved by hand)

| Packet | Moves | Reason | Fault |
|---|---:|---|---|
| NOV-EXP.C1 | 1 | Scope violation on the decisions log | Lane scope / re-plan |
| NOV-REL.GO | 1 | `.docs-dry-run/` scope flag (generator scratch) | Tooling |
| DEC-BOOT | 1 | Record-only boot | Process |
| DEC-SEC.FIX0.BUILD, EXP.DUP, EXP.DUP.APPLY | 1 each | Moved out of BLOCKED for a v2 re-issue after a real gate stop | None (the designed path) |
| DEC-HLD.COST.REVIEW | 2 | Main Lane wrote files during the run, which triggered a scope block | Main Lane (DML-1204-2) |
| DEC-GOLIVE.PREP | 2 | Lease expired during a usage-limit pause | Capacity |
| DEC-REHEARSAL.ONLINE | 2 | Lease expired during a 14 h stall (classifier) | Classifier |
| DEC-RESTORE | 2 | Push refused, GitHub token expired | Credential |

---

## FAC-02 — Cost of the two manual touches, and headless sign-in

### 2.1 Cost of the paste and the "done"

| | November | December |
|---|---:|---:|
| Relays (paste + done) | 112 | 122 |
| Relays per run-day | median 6, max 16 | median 6, max 20 |
| Hands-on time per relay pair (**estimate**: about 1 min to open a session and paste, about 0.5 min to switch and type "done") | ≈ 1.5 min | ≈ 1.5 min |
| Hands-on time per month (**estimate**) | ≈ 84 min | ≈ 92 min (10 days) |
| Hands-on time on the busiest day (**estimate**) | ≈ 12 min (8 runs) | ≈ 15 min (10 runs) |
| Same-sitting wall-clock behind the relays (measured, includes Main Lane work) | ≈ 12 h | ≈ 15 h |

The minutes are small. The real cost is that **the Founder has to stay at the desk and context-switch twice per packet**. Each packet then waits on him twice, and a missed "done" leaves a finished run idle until the next sitting. Twenty November runs and thirteen December runs waited more than an hour for pick-up. With ~2–3 Founder hours a day (CLAUDE.md), 6–20 switches a day is a sizeable share of the attention budget.

### 2.2 Failure modes seen

| Failure | Count | Cases | Effect | Current mitigation |
|---|---:|---|---|---|
| Session titles indistinguishable | 1 | 12 Nov (NML-1112-5) | Founder couldn't tell lanes apart | Fixed: the fixed line starts with the packet ID (LANE_OPENER v4 step 4) |
| Lease expired during a pause | 2 | GOLIVE.PREP (128 min run, usage pause), REHEARSAL.ONLINE (853 min) | BLOCKED, 2 hand moves each | Hand correction only. Lease TTL is 7200 s (`config.json`). |
| Classifier block on EXPLAIN | 1 | REHEARSAL.ONLINE, E2/E3, 8 attempts | 14 h stall; Founder ran the commands in Terminal | None |
| Credential expiry | 4 | GitHub token 10 Nov and 10 Dec; wrangler sign-in 11 Nov (code 10000) and 10 Dec (logged out) | Push refused or re-run; Founder fixes by hand | Founder reminder (DML-1210-3) only |
| Headless not signed in | 1 | 7 Nov `r-…c0da`: "Not logged in · Please run /login" after 61 ms, `apiKeySource: none` | Run failed instantly | Sign-in option B: interactive only (NML-1107-8) |
| Lane output relayed by hand | 1 | SEC.FIX0.BUILD v1 | Founder pasted the lane's reply | v4 forbids moving reports. The `STOPPED AT GATE` first line records the reason. |
| Main Lane writing during a run | 1 | HLD.COST.REVIEW | False scope block | Rule: no Main Lane writes while a lease is held (DML-1204-2) |

### 2.3 Headless sign-in: can a lane start and report back without the Founder, safely?

**Evidence found:**
- `tools/factory/dispatch.mjs` already has a full headless path (`runPacket`). It takes the lease and global lock, runs `claude -p` with `--permission-mode`, `--permission-prompts none`, `--tools`/`--allowedTools` from `run_profile`, and `--setting-sources project`, then checks scope, sign-in (`detectSignin`) and quota (`CAPACITY_HOLD`). It is parked ("kept for later; Founder chose interactive, sign-in option B"). The only live attempt failed because the CLI had no credential in a non-interactive context.
- `dispatch check` today warns "no complete run_profile — headless dispatch run would refuse" for MA-DEC-FAC. December packets don't carry `allowed_tools`/`permission_mode`, so none is headless-ready as written.
- P2.AUTORUN (headless CLI sign-in plus a LaunchAgent with install/pause/kill/status plus its own CR) was proposed on 11 Nov and parked by the Founder the same day ("Skip Autorun, we park that for now", NML-1111-6).
- LaunchAgent precedent exists (`com.meridianatlas.firds-weekly-seed`, `…health-check`, `…entities-enrich-boost`), and so do its known needs: TCC Desktop access and an explicit `PATH` (CLAUDE.md, `claude/Escalation_LaunchAgent_TCC_Permission.md`).

**What it would need:**
1. **Trigger:** a local LaunchAgent that polls `dispatch check` and calls `dispatch run <ID>` when exactly one packet is eligible. It would need the install, pause/resume, kill-switch and status scripts CLAUDE.md requires. The desktop app's local scheduled tasks are a possible alternative, but they are not tested here. **Cloud triggers are excluded:** Founder architecture rule (Cloudflare or local only, 21 Aug), and the cloud sandbox cannot reach the Cloudflare API.
2. **Credential on the Mac:** a Claude credential the CLI accepts without a browser, in a `launchd` context. That means either an API key, which bills separately from the Founder's subscription, or a long-lived sign-in token if the Founder's plan offers one. Neither is verified here. It must live in the keychain, not in the plist, which is plain text. The lane would also use the existing **wrangler OAuth** (account-wide `workers_scripts` + `d1` scope) and the **GitHub token** unattended.
3. **Approvals:** unchanged and already enforced. The dispatcher refuses any packet without a hash-bound Founder Start Approval. Headless only removes the paste and the "done", not the approve.
4. **Complete `run_profile`s:** `allowed_tools` and `permission_mode` per packet. With `--permission-prompts none`, any step that needs a prompt or hits the classifier ends BLOCKED instead of waiting.
5. **Report-back:** already exists. `end` writes REVIEW_NEEDED/BLOCKED and the Tower shows it. The Main Lane still has to be told or has to look. Headless doesn't solve that half by itself.

**Risks it adds:**
- **Unattended D1 writes.** Write packets this month include EXP.DUP.APPLY (407 statements) and November's BOND.APPLY (≈16.8k writes). Since 1 Sep, going over 100k writes or 5M reads in a UTC day fails **every** query, live site included, for the rest of that day. Two December lanes stopped at their own read stop rule (ASSESS.DATA 703,818 rows read; EXP.DUP 1,862 vs 400). Both stops held, but with no one present the next approval → re-run loop would still need the Founder.
- **Auth scope.** The wrangler OAuth on disk is account-wide. A headless worker running under a LaunchAgent widens who and what can use it unattended. A Claude credential stored for `launchd` is a new standing secret.
- **Credential expiry becomes silent.** Four expiries in six weeks. Unattended, each one becomes a BLOCKED run found later rather than a fix made on the spot.
- **Usage pauses.** Two leases expired during pauses even with the Founder present. Unattended, every pause turns into a stale lease.
- **Presence-bound steps remain.** Deploys, the Pages switch and "Founder present" release packets (REL.GO, FIX0.GO/GO2, the 17 Dec go-live) need him anyway.

**What the Free plan and current tools allow:** the Cloudflare Workers Free plan is not a constraint here, because the lane runs on the Mac and needs no cron slot (4/5 in use). Claude Code itself cannot run inside a Worker. The CLI supports headless `-p` runs, and the dispatcher is built for them. The missing piece is a non-interactive credential plus a trigger.

**Verdict:** possible, but **not safe as the default** for this project's write and deploy packets in December. The danger is an unattended D1 write against hard daily limits, plus three standing credentials used with no one present. A narrower variant (report-only packets with zero D1 writes, a complete `run_profile`, Founder-installed kill switch) could be judged in January, through its own CR. It is **not** proposed here. The proposal below removes the same two touches without making anything run unattended.

---

## FAC-03 — Proposal (one): the Main Lane opens the lane session and receives its end note

**Change.** After the Founder writes "approve <ID>" in the Main Lane chat, the Main Lane starts a **new local session in the Claude desktop app**. That session gets a fresh context and the same repo folder, and its first message is the unchanged fixed line. When the lane ends its turn, the app sends the Main Lane a note quoting the lane's final reply. The Main Lane verifies from that note and the records, without waiting for "done". The Founder can still open, watch or stop the lane session from the sidebar, which titles it from the fixed line.

**Why this one.** It removes both relays (the paste and the "done") with no new credential, no scheduler and no unattended run. The lane still runs in the Founder's own signed-in app, on his Mac, while he is in the Main Lane session. Availability: a tool to start sessions and receive their end notes is in this lane's own tool list (Claude desktop app, Code tab). It is **not tested** from the Main Lane, and the app may ask once to trust the folder.

| | |
|---|---|
| **Expected saving** | 2 of the median 3 Founder touches per packet (approve stays): ≈ 112–122 relays a month, ≈ 1.5–1.6 h of hands-on time a month (**estimate**), and up to 20 context switches on a busy day. End → pick-up becomes event-driven instead of waiting on "done". The same-sitting median was 10.3 min in December; most of the remainder is Main Lane verification, so the true gain is smaller than that figure (upper bound). Runs that finish while the Founder is away are picked up when the Main Lane next runs, not the next morning. |
| **Risk** | (1) The lane may hit a permission prompt or classifier block in a session the Founder isn't looking at. It would sit, as REHEARSAL.ONLINE did, until he looks. Mitigation: the lane session shows in the sidebar as waiting. (2) The Main Lane is active while a lease is held, so the DML-1204-2 rule (no Main Lane repo writes during a run) needs more discipline. (3) The lane's end note is a report, not proof. Main Lane verification of the records stays mandatory, as now. (4) The tool is untested in the Main Lane. A first trial on a light, report-only packet should come before relying on it. |
| **Does not change** | Founder approval (still required, hash-bound, recorded by the Main Lane). One session per packet, always fresh (LANE_OPENER step 3). The fixed line and LANE_OPENER_v4 text (same hash). Dispatcher `check`/`begin`/`end`, global lock, one run at a time (concurrency unchanged). Scope checks and stop gates. Sign-in (interactive, option B). No headless runs, no scheduled tasks, no new credentials. Autonomy (nothing starts without the Founder's words). Scope of packets. |
| **Decision needed** | A Founder decision for January, recorded in the Decisions Log: "approve <ID>" given to the Main Lane also authorises it to open that one lane session. A per-approval opt-out stays ("approve <ID>, I'll paste"). |
| **How to undo** | Founder says "back to paste". The Main Lane stops opening sessions and the Founder pastes the fixed line and says "done" as today. Nothing in the repo, config or dispatcher changes, so there is nothing to roll back. |

---

## Limits of this report

- The "done" relay has no timestamp. Its count is one per interactive run, and its timing is a proxy (the first Main Lane transition after `end`) that includes Main Lane verification.
- Hands-on minutes are estimates. Only the wall-clock intervals are measured.
- Manual Founder steps come from keyword search of the two Decisions Logs and the Status `main_lane_correction`/`previous_runs` fields. Unlogged steps are not counted.
- December covers 28 Nov – 10 Dec only (13 run-days), against November's 15.
- Approval timestamps in November are minute-precision (±1 min on approval → start).
