# MA-DEC-GOLIVE.PREP5 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22
EXECUTED BY:  Builder lane — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-GOLIVE.PREP5_Control_v1.md (sha256 18477c7ee81c3136beab72c158788b6eb9b58f277506e95fdc3435c82fd3f732)
BASE:         9102b70 (must equal ls-remote origin refs/heads/December-2026)
```

## Pinned records (commit them unchanged with your work; verify each sha first)
- `claude/packets/MA-DEC-GOLIVE.C11B_Control_v1.md` sha256 c0b77c72ffc0b57e38cc4fd133996845865d4f2eeb211224d16dd8426a2cdd0a
- `claude/packets/MA-DEC-GOLIVE.C11B_Report.md` sha256 04fc2c5f9f560a5f1b3a5850bf803d9cf6c0803eb705a874647e98afd9490998
- `claude/packets/MA-DEC-GOLIVE.C11B_Task_v1.md` sha256 256112f6fec7126da095cfbe9ba0430afc7716400ff816cebab471b6abcc31bf
- `claude/packets/MA-DEC-GOLIVE.RP25_Control_v1.md` sha256 253c955cca88672b9c7272275c6b41a47bdd3038bb781ca99c80d36a5dd4904b
- `claude/packets/MA-DEC-GOLIVE.RP25_Task_v1.md` sha256 fb0af9e3162f18b0f614f9d941946af9c0d4d69892579806f1f565e1b59830bb
- `claude/packets/MA-DEC-GOLIVE_Control_v3.md` sha256 851dd295d3336c34271c4cde93d710ec0753aefe87dc5fa721d63810f5a9b505
- `claude/packets/MA-DEC-GOLIVE_Task_v4.md` sha256 ec043bcf99c5fd1e49e39a16384c76bcf24bc57dfe79a6474ba242144d0cc57b

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `9102b70…`; pinned shas match. Uncommitted Main Lane records (Decisions Log, board, Tower, transitions, Status) are expected: leave them, do not stage them.
2. Control "What" 1–5.
3. Report `claude/packets/MA-DEC-GOLIVE.PREP5_Report.md`: each edit with its line; the zsh test output (non-secret values only); the scan result; both sha256.
4. `git add` the named paths; commit `MA-DEC-GOLIVE.PREP5: runbook v5.5 (F-1…F-3)`; push; HEAD = origin. Then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE.PREP5`. Reply ≤ 5 lines.
