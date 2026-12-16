# MA-DEC-DIFF.MEASURE — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-15
EXECUTED BY:  Independent measurer — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-DIFF.MEASURE_Control_v1.md (sha256 35689e0fd6568f721a0c6f5aaebc84d9bcb5bafbdf8900fd0a7f38cbc23bc8bf)
BASE:         d7cf151 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
WINDOW:       Thu 17 Dec 2026, from 07:10Z; not 11:40–12:10Z or 17:40–18:10Z
```

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `d7cf151…`; HARDEN.REVIEW report sha prefix `594b4eeb9f4ed6ff`; window. Uncommitted Main Lane records are expected; leave them.
2. `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`; `npx wrangler whoami` (no D1).
3. HARDEN.REVIEW §6 exactly (T0 → End), within the Control's gates.
4. Report; then `node tools/factory/dispatch.mjs end MA-DEC-DIFF.MEASURE`. Reply ≤ 8 lines: rows spent, verdict per statement, Mon 21 projection.
