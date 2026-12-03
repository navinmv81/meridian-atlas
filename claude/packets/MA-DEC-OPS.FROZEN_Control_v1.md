# MA-DEC-OPS.FROZEN — Ops: a held-with-progress holdings run is not frozen (CURSOR.REVIEW C1) + CLAUDE.md facts — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-03
EXECUTED BY:  Operations Lead — interactive Claude Code via LANE_OPENER_v4.md (fixed line)
REVIEWED BY:  MA-DEC-OPS.FROZEN.REVIEW — independent Architect review (fresh session)
APPROVED BY:  Founder — C1b D3 (false alarms) and CURSOR.REVIEW condition C1 (DML-1203-3); Start Approval in MA-DEC-OPS.FROZEN_Status.json. The meridian-ops deploy is part of the holdings release packet
PACKET:       MA-DEC-OPS.FROZEN · Control v1 · usage class light · write owner Operations Lead
```

## Source
`claude/packets/MA-DEC-HLD.CURSOR.REVIEW_Report.md` §1 F1 and §5 condition C1 (exact lines and test cases). Branch `December-2026`, HEAD `4ef2203` = origin.

## Part A — Ops change (meridian-ops source only)
1. `App/Ops/src/lateness.js` run mapping (~:154–171): add `held = detail.held || null` and `held_w` = the `w` of the last `detail.per_etf` entry whose `t === held` (null if absent).
2. `jobState()` (~:184–191): exclude runs with `held && held_w > 0` from both frozen branches (last-3-same-cursor and F4). A held run with `w = 0` or `null`, and any run with `detail.stalled`, still counts as no progress.
3. `App/Ops/src/sweep-ext.js` `frozenBranches()` (~:29–36): the same rule, keeping parity with `lateness.js`.
4. `App/Ops/src/etf-cycle.js` (~:20) `frozen`: the same rule.
5. Nothing else in these files changes; no other job's behaviour changes; no new D1 query (the fields come from the run detail already read).

## Part B — tests
Extend `App/Ops/tests/lateness.test.mjs`, `sweep-contract.mjs` and `heartbeats-contract.mjs`: (i) one head-held run with progress → no case; (ii) a held run with `w = 0` → case; (iii) three consecutive held runs with progress → no case; (iv) three runs with the same cursor and no `held` → case (unchanged behaviour); (v) a `stalled` run → counted as no progress. Run every `App/Ops/tests` suite (skip `ingest-contract.mjs`), the `App/ETF Refresh` suites and `node --test tools/factory/test`; all green; counts before/after.

## Part C — CLAUDE.md (Environment Truth, two edits only)
6. Replace the D1 line's "These are soft caps — over-cap writes are accepted without data loss, but must still be respected." with: "**Hard limits since 1 Sep 2026:** Cloudflare now fails every D1 query (binding and REST, reads included) for the rest of the UTC day once the account exceeds 100k row writes or 5M row reads — the live site included. Budget every job and packet so the account stays below both (DML-1203-1)."
7. Add one bullet under DEPLOY_BRANCH: "**Worker versions changed in December (Release Ledger December):** meridian-control `0b832475-0141-4471-a9ab-85f81980f193` (rollback `c442209c…`), meridian-holdings `b12dc029-1da4-44be-925d-e459b8fc049b` (rollback `888af088…`)." Update the "Last updated" line to 2026-12-03 (MA-DEC-OPS.FROZEN). Nothing else.

## Part D — release prep (no deploy)
`npx wrangler deployments list -c App/Ops/wrangler-ops.toml` → record the live version (rollback target). `npx wrangler deploy --dry-run --outdir <tmp outside repo> -c App/Ops/wrangler-ops.toml` → bindings, vars, secrets list and routes unchanged; bundle size before/after.

## Commit
One commit: the changed Ops source and test files, `CLAUDE.md`, this packet's Control and Task, and the Main Lane records pinned in the Task (unedited). Message `MA-DEC-OPS.FROZEN: held-with-progress holdings runs are not frozen (CURSOR.REVIEW C1); CLAUDE.md D1 hard limits + December Worker versions — not deployed`. Push `December-2026`.

## Prohibited
Deploy (non-dry-run), rollback, any D1 query or write, other Workers/tomls/crons/secrets, holdings source, front end, `docs/`, registry rows, case clean-up (later packet), `.env*`, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents.

## Stop gates
Lock; HEAD ≠ `4ef2203` or ≠ origin; a pinned record differs; any suite failing that cannot be fixed within scope; the change needs a new D1 query or touches another job's frozen logic; dry run shows a binding/var/route change. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Report
Diff per item 1–7; tests before/after with the five new cases named; rollback version; dry-run result; non-actions. Then `end`.
