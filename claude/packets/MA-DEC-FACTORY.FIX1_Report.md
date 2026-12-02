# MA-DEC-FACTORY.FIX1 — Report

```text
PACKET:       MA-DEC-FACTORY.FIX1 · Control v1 (b1828e3f…3c33) · Task v1 (0121ce80…ecee6)
EXECUTED BY:  Engineering Lead — LANE-DEC-ENG, interactive Claude Code, LANE_OPENER_v3.md (sha256 7aeefea2…6f8f verified)
RUN:          r-20261129T102553Z-6218 (begun 2026-11-29T10:25:53Z)
OUTCOME:      All five items done with tests; suite 63/63 green; one commit = origin; pushed.
REVIEW:       MA-DEC-FACTORY.REVIEW2 (independent, light, fresh session)
```

## Commit

- `0681d2fef2b2b42898b2b339e902bb0decba20a3` on `December-2026`, parent `b3a9be8a0013272299eb9fd9c1423dc2b46d074d`.
- Message: `MA-DEC-FACTORY.FIX1: other-month runs, prefix guard, id validation, STOPPED AT GATE (review notes 1,2,5,6)`
- Pushed. `git ls-remote origin refs/heads/December-2026` → `0681d2fef2b2b42898b2b339e902bb0decba20a3`.

## Preconditions observed (Task step 1)

- No `.git/*.lock`. Branch `December-2026`. HEAD = origin = `b3a9be8a0013272299eb9fd9c1423dc2b46d074d`, both before work and again immediately before staging.
- Control and Task on disk match the Status/approval hashes.
- All 9 pins matched, before work and again before staging (`shasum -a 256 -c`: all OK):

| File | sha256 (observed = pinned) |
|---|---|
| `claude/December_Decisions_Log.md` | `39d7c8bc4fa84d64d50e7235687855db103ad0a2f8fa994dab8204071e7928f2` |
| `claude/packets/MA-DEC-REC.DOC_Report.md` | `65d9d9936491d637acec56f1999ca7ab04688454656b1c9e13a45b7f2b7edd48` |
| `claude/packets/MA-DEC-REC.DOC_Status.json` | `8932857d292dd2c136de705b16ff10297597534cd4507db1cce0b67997748af7` |
| `claude/packets/MA-DEC-SEC.FIX0.BUILD_Report.md` | `45beb382c01e6eec2538b323be51da581d5e462ac48383ecb8bb96a092551d69` |
| `claude/packets/MA-DEC-SEC.FIX0.BUILD_Status.json` | `a370ed4a469714d29d974518ac4cfe1d18ba0d93abbf41435d9a77f4962e51cc` |
| `claude/packets/MA-DEC-SEC.FIX0.REVIEW_Control_v1.md` | `f8b4cfbc563012d20f485964c02bf9b957f4810f4d80fe8893a148fed07c99ac` |
| `claude/packets/MA-DEC-SEC.FIX0.REVIEW_Report.md` | `cb5146c0ecdcb2dad65c2d71459308bd5cd8a06eccb864319238676949f056cd` |
| `claude/packets/MA-DEC-SEC.FIX0.REVIEW_Status.json` | `09a3a8c52dc58b6fcc175be9ec8c01d8b1c032cfffdd360085adee7ce74bdf97` |
| `claude/packets/MA-DEC-SEC.FIX0.REVIEW_Task_v1.md` | `a04a9eda8431c6824db7cd6e474fc2c7adce5ddd96ff78ff9692609e6cbf8332` |

## Staged list (`git diff --cached --name-only` = commit list, 19 files, diffed equal)

```
claude/December_Decisions_Log.md
claude/packets/MA-DEC-FACTORY.FIX1_Control_v1.md
claude/packets/MA-DEC-FACTORY.FIX1_Task_v1.md
claude/packets/MA-DEC-REC.DOC_Report.md
claude/packets/MA-DEC-REC.DOC_Status.json
claude/packets/MA-DEC-SEC.FIX0.BUILD_Report.md
claude/packets/MA-DEC-SEC.FIX0.BUILD_Status.json
claude/packets/MA-DEC-SEC.FIX0.REVIEW_Control_v1.md
claude/packets/MA-DEC-SEC.FIX0.REVIEW_Report.md
claude/packets/MA-DEC-SEC.FIX0.REVIEW_Status.json
claude/packets/MA-DEC-SEC.FIX0.REVIEW_Task_v1.md
tools/factory/README.md
tools/factory/dispatch.mjs
tools/factory/lib/state.mjs
tools/factory/project.mjs
tools/factory/test/fix1.test.mjs            (new)
tools/factory/test/fixtures/fake-claude.mjs
tools/factory/test/month-label.test.mjs
tools/factory/test/pilot.test.mjs
```

These were staged by explicit path (`git add -- <list>`). Not committed: `transitions.jsonl`, `STATUS_BOARD.md`, `control-tower.html`, this packet's Status and Report, the lease, the run folders, and every other untracked file (including `13F Seed/gleif-seed.js`).

## Per-item diff summary

1. **Note 1, other-month runs visible** (`project.mjs`).
   - New `otherMonths(root, boardIds, ev, nowMs)`. It lists the `PACKET_PREFIXES` packets that are not on the board and either hold a lease or are eligible. A lease counts whether it is live, expired-alive or stale. It is read with `packetLease` (the lease file first, then the Status lease), the same source that `running()` and `evaluate()` use.
   - The snapshot gains `other_months: [{id, state, eligible, lease_state, lease}]`.
   - Board: the **Running** line now also lists other-month runs whose lease is not stale (as `<id> (other month) — …`). A new one-line `**Other months:** …` row sits under Running, giving id, state, lease state, run and expiry, and `eligible`.
   - Tower:
     - the lease badge (`anyLease`) counts other-month leases;
     - the page-status tick takes leases from `snap.packets.concat(snap.other_months)`, so an expired other-month lease gives STALE RUN;
     - *Work* shows a `<p class="other">Other months: …</p>` row;
     - *Start a run* gets a line (`#start-now`) with the `dispatch check` answer across all months: another run in progress, the one eligible packet, more than one eligible, or none.
   - Board rows themselves stay filtered to `board.prefix`.
   - Without `config.board` the list is always empty and nothing new renders, so the November output is unchanged.
2. **Note 2, unknown board prefix refused** (`project.mjs`).
   - New `checkBoardPrefix(cfg)`, called first in `project()` before the snapshot is built or anything is written, `--check` included.
   - A `config.board.prefix` that is not in `PACKET_PREFIXES` throws: `config.board.prefix "<p>" is not in PACKET_PREFIXES (…) — board and Tower not written; …`. The CLI prints it and exits 1.
   - `dispatch.mjs` is unchanged: it already wraps `project()` in try/catch and logs the message.
3. **Note 5, wording** (`dispatch.mjs`).
   - Usage comment: "one line per November packet" → "one line per factory packet".
   - `begin` refusal: "no such November packet" → "no such factory packet".
   - History comments that cite November packets are untouched.
4. **Note 6, id validation** (`lib/state.mjs`).
   - `CLOSURE_ID_RE` moved above `statusPath`, with the same value and the same export.
   - New exported `InvalidIdError`.
   - `statusPath` throws `InvalidIdError` for a non-string id, an id that fails `CLOSURE_ID_RE`, or an id that contains `..`. It does so before building a path, so `readStatus`, `writeStatus` and `writeStatusFresh` all refuse before any file access. The `mutate` callback is never called.
   - `checkClosure` is unchanged. Its own regex check still runs first.
   - Nothing else in the transition table, ownership guard, lease, global lock or scope check changed.
5. **STOPPED AT GATE rule** (`dispatch.mjs`).
   - New exported `stoppedAtGate(file)`. It reads the first non-empty line, ignoring a BOM and CR. If that line starts with `STOPPED AT GATE:`, it returns the rest of the line, trimmed and cut to 300 characters, or `(no reason given)` when the rest is empty. Otherwise it returns null.
   - `finishRun` serves both `end` and headless `run`. When a report exists and carries the gate line, the outcome becomes **BLOCKED**:
     - if `decide` said REVIEW_NEEDED, `blocked_reason` becomes the gate reason;
     - if `decide` had already said BLOCKED (scope violation, lease expiry and so on), that reason is kept;
     - in both cases `report_file` and `report_sha256` are recorded in the Status `run` and in `run.json`.
   - With no gate line, behaviour is unchanged.
6. **Tests and README.**
   - New `test/fix1.test.mjs` with tests 57–63, imported from `pilot.test.mjs` like the other files. It covers:
     - an `MA-NOV-*` live lease shown in Running and Other months on a December board, and on the Tower badge, status input and Start-a-run line;
     - eligible and stale other-month packets, and no row without `config.board`;
     - an unknown prefix: non-zero exit for both `project.mjs` and `--check`, no files written, dispatch `check` and `begin` unaffected;
     - `writeStatus` / `writeStatusFresh` / `readStatus` / `statusPath('../packets/MA-DEC-TA', …)` and 8 other bad ids, which throw for every writer in `WRITERS` plus `worker`, while the target file stays byte-identical and no transition is logged;
     - the wording;
     - a `STOPPED AT GATE:` report leading to BLOCKED with reason and hash (interactive and headless), a normal report leading to REVIEW_NEEDED, a gate report plus a scope violation keeping the violation reason, and the parsing edge cases.
   - `test/fixtures/fake-claude.mjs` gains one optional env, `FAKE_REPORT_TEXT`, for the headless case. The default is unchanged.
   - README: an "Other months" paragraph and a "Stopping at a gate" paragraph; one sentence each on the prefix guard and on `InvalidIdError`; the test count updated.

### One existing test changed (flag for the reviewer)

`month-label.test.mjs` test 54 asserted that `MA-NOV-` appears nowhere on a December board or Tower. Its fixture has an **eligible** `MA-NOV-TA`, which note 1 now requires to appear in the Other months row. So the assertion contradicted item 1 directly.

I narrowed it:
- the board, minus the `**Other months:**` line, has no `MA-NOV-`;
- the Tower, minus the Other-months row, the Start-a-run line and the embedded snapshot JSON, has no `MA-NOV-TA`;
- the November outcome record and the `MA-NOV-*` glob still appear nowhere at all.

I also added positive assertions for the new row and `snap.other_months`. All the rest of test 54 is unchanged. No other existing test was touched, apart from the one import line in `pilot.test.mjs`.

## Tests

- Before: `node --test tools/factory/test` gave **56 tests, 56 pass, 0 fail**.
- After: **63 tests, 63 pass, 0 fail** (56 existing, with 54 narrowed as described above, plus 7 new).

## Suggested LANE_OPENER wording (item 5; for the Main Lane to issue, not edited here)

Replace step 7 with:

> 7. **End — always.** When the work is finished, write the report the Control asks for, then run `node tools/factory/dispatch.mjs end <ID>`. If you stop at a gate or on an error, write the report anyway with the first line `STOPPED AT GATE: <reason>`, then run `end`. That records BLOCKED with that reason and keeps the report hash. Run `end` without a report only if you cannot write one; it then records BLOCKED "no report".

And in step 8: "outcome" = the `END …` outcome (REVIEW_NEEDED or BLOCKED). Controls can then drop the caveat "today's `end` will still say REVIEW_NEEDED".

## Observations (no action taken)

- Six legacy Status ids, `MA-OCT-002a`, `MA-OCT-002a.A6R`, `MA-OCT-002b.BUILD`, `MA-OCT-002b.DEPLOY`, `MA-OCT-002b.SIGND` and `MA-OCT-002b.SIGNE`, contain lowercase letters and so do not match `CLOSURE_ID_RE`.
  - The factory never addresses them by id. `listStatus` and `statusRevs` read the directory, and `begin`/`run` refuse non-`PACKET_PREFIXES` ids at eligibility before `readStatus` is called. So nothing changes for them.
  - A direct `readStatus('MA-OCT-002a')` would now throw `InvalidIdError`.
- `project.mjs` was **not** run against the real repo. `claude/factory/control-tower.html` and `claude/packets/STATUS_BOARD.md` were regenerated by `dispatch.mjs begin` (pre-change code), as they are on every begin.
- The `end` run below uses the new code, so this run's own regeneration will show the new rows. With the real config (`board.prefix` `MA-DEC-`), no `MA-NOV-*` packet is live or eligible, so no Other months row is expected.

## Non-actions

- No wrangler, D1, network fetches other than `git ls-remote` and `git push` of `December-2026`, secrets, installs or subagents.
- No edits to Status files, the board, the Tower, `config.json`, either LANE_OPENER file or the Main Lane records. The pinned records were committed byte-identical.
- The transition table, lease, global lock, scope-check logic and ownership guard were not changed beyond item 4.
- No `git add -A`/`.`/`<dir>`, amend, reset, rebase, pull, force or delete.
- `project.mjs` was not run, and `dispatch.mjs run` was not run against the real repo (only inside temp test repos).
