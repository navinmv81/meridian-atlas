# MA-DEC-FACTORY.FIX1 — factory review notes 1, 2, 5, 6 and the early-stop report rule — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-29
EXECUTED BY:  Engineering Lead — LANE-DEC-ENG, interactive Claude Code via LANE_OPENER_v3.md (fixed line)
REVIEWED BY:  Independent light delta review (MA-DEC-FACTORY.REVIEW2, fresh session) before the change is relied on
APPROVED BY:  Founder — "go FIX1" (29 Nov 09:40) = scope; Start Approval in MA-DEC-FACTORY.FIX1_Status.json
PACKET:       MA-DEC-FACTORY.FIX1 · Control v1 · usage class light · write owner Engineering Lead
```

## Sources
`claude/packets/MA-DEC-FACTORY.REVIEW_Report.md` (notes 1, 2, 5, 6); DML-1128-11 (early-stop finding from MA-DEC-SEC.FIX0.BUILD v1).

## What (only these; `tools/factory/` only)
1. **Note 1 — other-month runs visible.** The board's **Running** line, the Tower's lease badge, page status and *Start a run* must reflect `running(root)` and the eligibility result across **all** `PACKET_PREFIXES`, not only the board month. A live, stale or eligible packet of another month appears in a one-line "Other months" row (id, state, lease/eligibility). Board rows themselves stay filtered to `board.prefix`.
2. **Note 2 — unknown board prefix refused.** If `config.board.prefix` is set and not in `PACKET_PREFIXES`, `project.mjs` writes no board/Tower and exits non-zero with a clear message (fail closed). `dispatch.mjs` is unaffected (it never sees such packets).
3. **Note 5 — wording.** `dispatch.mjs` usage comment ("November packet") and the `begin` refusal text "no such November packet" → "factory packet". Comments that cite November packets as history stay.
4. **Note 6 — id validation.** `statusPath` (and therefore `readStatus` / `writeStatus`) refuses any id that does not match `CLOSURE_ID_RE` (`/^MA-[A-Z0-9][A-Z0-9.-]*$/`) — no `/`, no `..`. Refusal throws before any file access.
5. **Early-stop report rule.** In `end` (interactive) and the headless equivalent: if the report file exists and its **first non-empty line** starts with `STOPPED AT GATE:`, the outcome is **BLOCKED** with `blocked_reason` = the rest of that line (trimmed, ≤ 300 chars), and `report_sha256` is still recorded. Otherwise behaviour is unchanged. Update `LANE_OPENER` wording? **No** — the opener files are Main Lane documents; report in the run report what the opener should say, and the Main Lane issues it.
6. **Tests** (same harness, temp repos) for 1–5, including: an `MA-NOV-*` live lease shows in "Other months" on a December board; unknown prefix → non-zero, no files written; `writeStatus('../packets/MA-DEC-X', …)` throws for every writer; `STOPPED AT GATE:` report → BLOCKED with reason and hash; a normal report → REVIEW_NEEDED. All existing tests pass. README: a short paragraph each for "Other months" and "Stopping at a gate".
7. Regenerate nothing in the real repo (`project.mjs` not run). One commit of the changed `tools/factory/` files plus this packet's Control and Task, and these Main Lane records committed exactly as on disk (pinned in the Task, not edited). Message `MA-DEC-FACTORY.FIX1: other-month runs, prefix guard, id validation, STOPPED AT GATE (review notes 1,2,5,6)`. Push `December-2026`.

## Prohibited
Changes outside `tools/factory/` (except the report); changing the transition table, lease, global lock, scope-check logic or ownership guard beyond item 4; editing Status files, board, Tower, `config.json`, LANE_OPENER files, Main Lane records; committing `transitions.jsonl`, this packet's Status/Report, `STATUS_BOARD.md`, `control-tower.html`, untracked files not listed; wrangler, D1, network, secrets, installs, subagents; `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete.

## Stop gates
Lock; HEAD ≠ `b3a9be8` or ≠ origin; a pinned record differs; any test failing; staged list ≠ commit list. If you stop, write the report in the repo with first line `STOPPED AT GATE: <reason>` (today's `end` will still say REVIEW_NEEDED; the Main Lane treats it as a stop).

## Success
All five items done with tests; all suites green; one commit = origin; report; `end` → REVIEW_NEEDED, 0 scope violations.
