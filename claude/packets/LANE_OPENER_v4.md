# LANE_OPENER v4 — standing start procedure for every Claude Code run (interactive, December)

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-29
EXECUTED BY:  Any Claude Code session the Founder starts with the fixed line
REVIEWED BY:  MA-NOV-P1.REVIEW (Architect)
APPROVED BY:  Founder — "go interim" (6 Nov 21:01) and "sign-in: B" (7 Nov 09:27): runs stay interactive; the dispatcher brackets them
STATUS:       Supersedes LANE_OPENER_v3.md (sha256 7aeefea2…6f8f). Changes: the fixed line names the packet (step 4); stop reports use the plain `STOPPED AT GATE:` first line (steps 7–8), wording per MA-DEC-FACTORY.FIX1 report and REVIEW2 Q6 (DML-1129-3). v1–v3 stay on disk unchanged as history.
```

The Founder types one fixed line. This file tells the session what to run and how to record it.

## Procedure

1. **Place.** Work in `/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)`. `ls .git/*.lock`: any lock → stop and report.
2. **Verify this file.** Its SHA-256 must equal the one in the fixed line. Mismatch → stop.
3. **Session check.** If this session has already run a packet, stop and say: "Open a new Claude Code session and type the fixed line again." (Every run gets a fresh session; reviews always need one.)
4. **Find approved work.** The fixed line starts with the packet ID (`<ID> — <title>. Follow …`). Run `node tools/factory/dispatch.mjs check`.
   - If `running` lists anything → stop: "Another run is in progress (<id>)."
   - `eligible` must be exactly one packet **and equal the ID in the fixed line**. None → reply "No Founder-approved packet is waiting" and stop. A different packet, or more than one → list them and stop: "The fixed line names <ID>; eligible is <list>." Do not run anything.
5. **Begin.** Run `node tools/factory/dispatch.mjs begin <ID>`. It must print `BEGIN <ID> run <run_id> …`. Any other output → stop and report it verbatim. Do nothing else before this line appears.
6. **Run.** Read the Control and Task named in `claude/packets/<ID>_Status.json`; confirm their SHA-256 values match that file. Take the role named in the Control's `EXECUTED BY`. Execute the Task under the Control exactly — its allowed/prohibited actions and stop gates govern. Write only the files the Control allows. Never edit `STATUS_BOARD.md`, any `_Status.json`, `claude/factory/` files, any LANE_OPENER file, or Main Lane records; never run `dispatch.mjs run`, `begin` for another packet, or `project.mjs`.
7. **End — always.** When the work is finished, write the report the Control asks for, at the path the Control names, then run `node tools/factory/dispatch.mjs end <ID>`. If you stop at a gate or on an error, still write the report at that path, and make its **first line exactly** `STOPPED AT GATE: <reason>` — plain text, no `#`, `**`, backticks, quotes or leading spaces. `end` then records BLOCKED with that reason and exits with code 3; that is expected. If the run was already blocked for another reason (for example a scope violation), `end` keeps that reason. Never move a report out of the repo. If you cannot write a report at all, run `end` anyway; it records BLOCKED.
8. **Reply** in ≤ 5 lines: packet, outcome (the `END …` outcome: REVIEW_NEEDED or BLOCKED), report path + SHA-256, the `END …` line, stop reason. The Founder only needs to tell the Main Lane "done".

## Fixed line (the Founder keeps this)

```
<PACKET-ID> — <short title>. Follow claude/packets/LANE_OPENER_v4.md (sha256 <hash>) and run that Founder-approved packet.
```
