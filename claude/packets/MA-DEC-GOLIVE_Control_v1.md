# MA-DEC-GOLIVE — the single December release, Saturday 12 Dec 2026 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-11
EXECUTED BY:  Go-live lane (Engineering Lead with Ops/Tech-Ops, ETF PL and Entities PL authority for their steps) — interactive Claude Code via LANE_OPENER_v4.md; **the Founder present** for every [F] step and reachable for every decision
APPROVED BY:  Founder — **this packet's Start Approval is the release approval** (DML-1204-5 single release; DML-1206-12 bonds required; DML-1211-6 Saturday 12; DML-1211-8 schedule; DML-1211-9 GO-READY)
PACKET:       MA-DEC-GOLIVE · Control v1 · usage class heavy · **production deploys and D1 writes**
```

## The runbook is the procedure
`claude/packets/MA-DEC-GOLIVE_Runbook.md` **v4** at commit `1d58e8f`, sha256 `39daa64c580d72796d00b293719f0480628eb596d8035c9ce98784c43535b864`. Every step, command, check, stop rule, rollback and the S18 records are as written there. **If the runbook and this Control disagree, stop and ask the Main Lane.**

## Additions to v4 (from REHEARSAL2, DML-1211-9)
1. **Setup:** in the lane's shell (and the Founder's Terminal for [F] wrangler steps): `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b` (account id, not a secret).
2. **S14 run secret — replaces v4's `set -a; . file` line.** `App/ETF Refresh/.env.holdings-run` holds **only the bare secret** (64 hex characters, no `NAME=`, no newline — confirmed 11 Dec by counts only, file never opened). Sourcing it would fail. The Founder runs, in his own Terminal from the repo root: `S="$(cat "App/ETF Refresh/.env.holdings-run")"`, then `curl -s -X POST -H "X-Holdings-Run-Secret: $S" https://meridian-holdings.navinmv1981.workers.dev/run` (expect `{"ok":true,"message":"Pipeline triggered"}`), then `unset S`. The lane never sees the value and never opens the file.
3. **Pages rollback source** is `November-2026` `/docs` (`7cdb345`). The October entry in v4 is a deeper fallback whose tip has drifted — do not use it without asking the Main Lane.

## Change Request (summary; full impact and rollback in runbook §2–§6)
- **What changes:** GitHub Pages → `December-2026` `/docs` (stamp `rel-20261217`); Worker deploys meridian-ops, meridian-proxy, meridian-entities-api, meridian-entities-enrich, meridian-holdings (cron `0 4 * * sun,wed,fri`, still one trigger, 4/5); secret `OPS_INGEST_KEYS`; D1: COST migration (N from pre-check 1d), registry/DAYS F2 SQL, UIT link SQL, `ptotal-apply.sql` (171 rows); LaunchAgent reinstalls (FIRDS seed, boost runner — boost stays paused); four Access paths.
- **Budget:** runbook §4 sheet; S0 gates (writes ≤ 72k so far, non-exposure reads ≤ 0.54M) re-read before the first write and after the break.
- **Rollback:** per step (runbook §3 table) and full (§6.2: trigger-first holdings; never readers alone while the new writer is live; bond decision at S6c; Pages last).
- **Not in this release:** S12 (Ops case clean-up → Mon 14), S16 (manual FIRDS — skipped; Sun 13 11:00Z observed).

## Hard limits (stop, do not improvise)
No D1 or deploy during 11:40–12:10, 17:40–18:10, or after 23:50 UTC. The COST hold (S4 → S10) closes the same day; if S10 cannot happen, roll DAYS F2 and the COST chain back the same day per v4. Every stop rule in v4 is binding. No production action without the Founder present in Block 2. No step runs in Block 1 (≈ 08:45–09:40) except S0 and the sign-in checks. **Never print, log or paste a secret.** If the auto-mode classifier blocks a write, stop and ask — the Founder may run only read-only statements by hand.

## Records (runbook S18)
The lane writes the Release Ledger December rows, the CLAUDE.md Environment Truth update (DEPLOY_BRANCH, versions, rollback sources, cron line), and `claude/packets/MA-DEC-GOLIVE_Report.md` with every version id and pause id; one commit, push; Main Lane verifies.
