# MA-DEC-GOLIVE.RP25 — standby: turn proxy routes off on a trigger, from the end of the Thu 24 go-live to Fri 25 23:50Z — no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22 12:05Z
EXECUTED BY:  Standby lane — interactive Claude Code on the Founder's Mac via LANE_OPENER_v4.md, opened by the Founder only on a trigger
APPROVED BY:  Founder — Start Approval in MA-DEC-GOLIVE.RP25_Status.json, given on Thu 24 **after** the go-live lane has ended (so it is never eligible beside MA-DEC-GOLIVE)
PACKET:       MA-DEC-GOLIVE.RP25 · Control v1 · usage class light · one production action: a meridian-proxy deploy of one tested patch
```

## Goal
If reads threaten the 5M daily limit after go-live, turn proxy routes off with a **pre-tested patch**, exactly as runbook v5.4 §6.2 R-P and §5.1 say. If no trigger happens, this packet never runs. The Main Lane closes it on Sat 26.

## The procedure
- **Runbook:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` v5.4, sha256 `fd13658fb914b0939fee35043d102dbb0ceeaab3e827adbaa8db34fbd51fb14d`: §6.2 "R-P" (restore, one patch, test, deploy) and §5.1.
- **Patches:** `claude/packets/golive-patches/` at `91a36af`, MANIFEST sha256 `2c3d83f9dee1ab8f8a2a43256f035c903ad4a39968572a4f139c852a9c7b48cd`.

## Triggers (the Founder states which one, and the reading, at the start of the session)
1. **Cloudflare's 80 % notice** (4,000,000 rows read), at any time in the window → **all-off**.
2. **Fri 25, the 08:00 UK check:** the D1 usage page shows rows read **> 531,000** → **exposure-off**. **If any switch is already off** (look at `sed -n 31,35p "App/ETF Refresh/src/index.js"` and the go-live report), use **all-off**.
3. **Anything else:** no action. Stop, and tell the Main Lane.

## Steps
1. **Preconditions:**
   - `date -u` is inside the window: from this packet's Start Approval on Thu 24 to Fri 25 23:50Z;
   - not in 17:40–18:10 or 23:50–00:10Z;
   - no `.git/*.lock`; branch `December-2026`; HEAD = origin;
   - runbook and MANIFEST sha256 match.
2. The runbook's setup block (repo folder, `CLOUDFLARE_ACCOUNT_ID`, `W`).
3. **R-P exactly as runbook §6.2:**
   - `git restore --source c99256d -- "App/ETF Refresh/src/index.js" "App/ETF Refresh/tests/kill-switch.test.mjs"`;
   - the patch's sha256 must equal MANIFEST;
   - `git apply --check`, then `git apply`;
   - kill-switch test 8/8 (**red → do not deploy; stop**);
   - deploy the proxy. **The lane runs these commands; the Founder types none.**
4. Record the new proxy version and the time. **No route call to check it, and no D1 call.**
5. Commit the two files and the report; push; HEAD = origin. Then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE.RP25`.

## Rules
- **Allowed paths:** `App/ETF Refresh/src/index.js`, `App/ETF Refresh/tests/kill-switch.test.mjs`, `claude/packets/MA-DEC-GOLIVE.RP25_Report.md`, plus this Control and Task.
- No D1, no route call, no other deploy, no Pages, no secrets or `.env*`.
- Never `rollback 9253b611`. Never two single patches stacked.
- Never `git add` `13F Seed/gleif-seed.js`. Use `git add` with named paths only.
- **No in-session deviations.**
- Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
