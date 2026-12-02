# MA-DEC-FACTORY.REVIEW2 — Report (independent delta review of MA-DEC-FACTORY.FIX1)

```text
PACKET:       MA-DEC-FACTORY.REVIEW2 · Control v1 (a15626ec…f62d) · Task v1 (a8ee88ab…6d75), both verified on disk
EXECUTED BY:  Architect (REVIEW-A), fresh interactive Claude Code session ec968084-0895-4cca-bdd4-b2029715d70f
              (≠ FIX1 session ae629d65-640c-4819-836c-6747a289f9c4), LANE_OPENER_v3.md sha256 7aeefea2…6f8f verified
RUN:          r-20261129T123557Z-ca7c
REVIEWED:     git diff b3a9be8 0681d2f -- tools/factory/ against MA-DEC-FACTORY.FIX1_Control_v1.md items 1–6
              and MA-DEC-FACTORY.FIX1_Report.md (sha256 f502c1719dbfa831116422acb70b0198fb3d6a89551eab9fa3cc124a64561f0c)
VERDICT:      PASS_WITH_NOTES — no blocking finding
```

## Preconditions (Task step 1)

- No `.git/*.lock`. Branch `December-2026`. HEAD = `origin/December-2026` = `0681d2fef2b2b42898b2b339e902bb0decba20a3`.
- This session's id differs from FIX1's `run.session_id`.
- FIX1 Report on disk hashes to `f502c171…1f0c`, which matches the Control's reference.

## Method

- I read the FIX1 Control, Task and Report, the full `tools/factory/` diff, and the unchanged code it calls: `lib/eligibility.mjs` `packetLease`/`evaluate`, `lib/lease.mjs`, `dispatch.mjs` `running`/`statusRevs`/`endPacket`/`runPacket` decide, and `project.mjs` write path.
- I ran `git archive` of `tools/factory`, `claude/packets` and `claude/factory/config.json` at `0681d2f`, and separately at `b3a9be8`, into the session scratchpad. I ran the suite in both copies.
- I ran experiments for Q2–Q4 in the `0681d2f` copy only, using a throwaway script that I deleted afterwards. The real repo was not written to, apart from this report and the dispatcher's own `begin`/`end` files.

## Test counts

| Tree | Result |
|---|---|
| `b3a9be8` (baseline) | 56 tests, 56 pass, 0 fail |
| `0681d2f` | **63 tests, 63 pass, 0 fail** |
| `0681d2f` code + the **old** `month-label.test.mjs` from `b3a9be8` | 63 tests, 62 pass, 1 fail (test 54) |

Test 54 is expected to fail on the new code, because note 1 requires the eligible `MA-NOV-TA` to appear. This confirms that the narrowing was necessary.

## Answers

**Q1. Does each item do exactly what the Control says, and nothing more?** Yes.
- `lib/eligibility.mjs`, `lib/lease.mjs`, `lib/util.mjs` and `lib/tower-logic.mjs` are unchanged.
- In `lib/state.mjs` the only changes are these:
  - `CLOSURE_ID_RE` moved, with the same value and the same export;
  - `InvalidIdError` was added;
  - the guard was added at the top of `statusPath`.
- Nothing else changed:
  - the transition table, `checkOwnership`, `checkClosure`, the lease and the global lock are untouched;
  - in `dispatch.mjs`, the scope check (`scopeViolations`/revs/refs) is untouched. The diff touches only the two wording lines, `stoppedAtGate`, and the outcome/hash lines of `finishRun`.
- `project.mjs` has two incidental changes beyond the items. Both are harmless:
  - `pickObj` and `LEASE_KEYS` were hoisted to module scope so that `otherMonths` can use them;
  - there are new CSS classes `.other` and `.now`.
- One behaviour change sits inside item 5 as written: `report_sha256` is now recorded when a gate report meets an already-BLOCKED run, for example a scope violation. Before, the hash was recorded only on REVIEW_NEEDED. The Control asks for exactly this ("`report_sha256` is still recorded").

**Q2. Can any id form reach a file outside `claude/packets/` or skip the guard? Is the legacy effect acceptable?**
- **No id form escapes.** The guard requires a string, `^MA-[A-Z0-9][A-Z0-9.-]*$` with no `i`/`u`/`m` flags, and no `..`. I tested these forms and all were refused:
  - `\n` or NUL suffix, leading or trailing space;
  - Cyrillic `М`/`А` look-alikes, fullwidth `Ｔ`, `∕` (U+2215);
  - `\..\`, `%2F..`, a trailing `/`, `MA-.`, `MA-.-.`;
  - lowercase, a `String` object, `null`/`undefined`/number/empty (the last four are covered by test 60).
- JS `$` without `m` does not match before a trailing newline, so `"MA-X\n"` is refused.
- The id is limited to `[A-Z0-9.-]` and contains no `..`, so `path.join(packetsDir, id + '_Status.json')` cannot leave `claude/packets/`.
- `readStatus`, `writeStatus` and `writeStatusFresh` all resolve through `statusPath` before any read, so the ownership guard cannot be bypassed by the id path.
- `dispatch begin ../packets/MA-DEC-TA` is refused at eligibility ("no such factory packet"), and `end` with such an id is refused at "no lease".
- **The legacy effect is acceptable.** Exactly six Status files fail the regex: `MA-OCT-002a`, `MA-OCT-002a.A6R`, `MA-OCT-002b.BUILD`, `.DEPLOY`, `.SIGND` and `.SIGNE`.
  - No code outside `tools/factory/` imports the state library. `git grep` at `0681d2f` finds only Markdown/JSON mentions.
  - Inside the factory, the directory readers (`listStatus`, `statusRevs`) do not call `statusPath`, and `begin`/`run` refuse non-`PACKET_PREFIXES` ids before `readStatus`.
  - In practice, `dispatch check` and `begin` ran cleanly on the real repo (189 Status files, these six included) with the new code at the start of this session.
- See finding 4 for `leasePath`.

**Q3. Can a normal report be misread as `STOPPED AT GATE`, or a stop report recorded as REVIEW_NEEDED? Is the hash recorded? Is headless consistent?**
- **A normal report cannot be misread.**
  - Only the first non-empty line counts. A later line, even line 2 after `# Report`, gives null (tests 62 and 63, and my experiment).
  - A BOM, a double BOM, leading spaces, a tab and NBSP are tolerated, and the result is still a gate. That is lenient, but it can only fire when the author wrote the gate text as the first line.
- **A stop report can be recorded as REVIEW_NEEDED** if the gate line is decorated or mistyped:
  - `# STOPPED AT GATE:`, `**STOPPED AT GATE:**`, or the text in backticks;
  - lowercase, or a double space;
  - a missing colon;
  - a leading zero-width space (U+200B is not trimmed by JS).
  - All of these give null. See finding 1 and the Q6 wording.
- **The hash is recorded.** `report_sha256` and `report_file` are in Status `run` and `run.json` for gate-BLOCKED runs, as tests 62 and 63 assert.
- **Headless is consistent.** `run` and `end` share `finishRun`. A headless gate run goes to BLOCKED with the reason and hash, and exits 3 (test 63). When a run would have been BLOCKED anyway, its existing reason is kept (test 62, scope-violation case).

**Q4. Item 1: does the Other months row ever hide or misstate a live, stale or eligible packet? Item 2: is fail closed really closed?**
- **Item 1.** The row never hides or misstates one.
  - `otherMonths` reads every `PACKET_PREFIXES` Status file that is not on the board.
  - It reads the lease with `packetLease`: the lease file first, then the Status lease, the same source as `evaluate` and `running()`.
  - It includes every packet with a lease, in any state (live, expired-alive or stale), and every eligible packet.
  - The Running line and Start-a-run exclude `stale`, which matches `running()`.
  - Tests 57 and 58 and my experiment confirm all of this.
  - Two edges sit outside the item's definition (findings 2 and 3):
    - a board-month **stale** lease still counts as "in progress" on the new Start-a-run line;
    - an other-month packet in `EXECUTING` with **no** lease is not shown, while a board-month one would be.
- **Item 2.** Fail closed holds.
  - `checkBoardPrefix` runs first in `project()`, before the snapshot and before either `atomicWrite`.
  - Experiment: I generated a December board and Tower, then switched `board.prefix` to `MA-JAN-` and ran `project()` again. It threw, both files stayed byte-identical, and no `.tmp` file was left.
  - Test 59 covers the CLI paths: both `project.mjs` and `--check` exit non-zero, and no files are created. It also confirms that dispatch `check` and `begin` still work.
  - An empty, null or `0` prefix counts as unset (all months on the board). That matches "if `config.board.prefix` is set".

**Q5. Do the new tests prove the items? Was any existing assertion weakened?**
- Tests 57–63 cover each item:
  - item 1: board, Tower badge, page-status expression, Start-a-run, `dispatch check` agreement, stale and eligible cases, and no row without `config.board`;
  - item 2: the prefix guard;
  - item 3: the wording;
  - item 4: every writer plus `worker`, `mutate` never called, the target file byte-identical, no transition logged;
  - item 5: gate, normal, gate plus violation, headless, and the parsing edges.
- No assertion was weakened in substance.
  - `FAKE_REPORT_TEXT` uses `??`, so the default stub report is byte-unchanged and the earlier tests are unaffected.
  - Test 54 keeps every absence check outside the row it now must contain:
    - board text minus the `**Other months:**` line;
    - the Tower minus the `.other` row, the `#start-now` line and the snapshot JSON;
    - `MA-NOV-OUT` and `MA-NOV-*` still absent from the whole Tower.
  - Test 54 also adds positive assertions for the row and `snap.other_months`.
  - The only other existing-file change is the one import line in `pilot.test.mjs`.
- The page-status check in test 57 asserts that the tick expression is present in the HTML. It does not execute the tick. That is acceptable, because `towerStatus` itself is unchanged and is tested elsewhere.

**Q6. Is the proposed LANE_OPENER step 7/8 wording correct against the new `end`?** Yes, it is correct. I recommend four additions, so that a stop is not silently recorded as REVIEW_NEEDED (finding 1):

> 7. **End — always.** When the work is finished, write the report the Control asks for, then run `node tools/factory/dispatch.mjs end <ID>`. If you stop at a gate or on an error, still write that report, at the path the Control names, with the **first line exactly** `STOPPED AT GATE: <reason>`. Use plain text: no `#`, `**` or backticks, upper case as shown. Then run `end`. It records BLOCKED with that reason and keeps the report hash, and it exits 3; that exit is expected, not an error. If the run is already BLOCKED for another reason (scope violation, lease expired), that reason is recorded instead. Run `end` without a report only if you cannot write one; it then records BLOCKED "no report".
>
> 8. … "outcome" = the `END …` line's outcome (REVIEW_NEEDED or BLOCKED).

## Findings

| # | Severity | Blocks? | Finding |
|---|---|---|---|
| 1 | Low | No | **A decorated gate line is recorded as REVIEW_NEEDED.** The gate is detected only when the first non-empty line literally starts with `STOPPED AT GATE:`. A Markdown-decorated form (`#`, `**`, backticks), a case variant or a leading U+200B gives REVIEW_NEEDED. This is the behaviour the Control specifies. The fix is in the opener wording: Q6 says "first line exactly, plain text". The Main Lane's review step still reads the report, so this is a safety net, not the only control. |
| 2 | Low | No | **Start-a-run disagrees with `running()` on board-month stale leases.** The board-month part of the new Start-a-run line (`project.mjs`, `runIds`) counts a packet as in progress if it is `EXECUTING` or has **any** lease, stale included. This copies the existing `runningText` rule. The other-month part, and `dispatch running()`, exclude stale leases. So when a board-month lease is stale, the Tower can say "Another run is in progress (…)" while `dispatch check` would BLOCK the stale run and report `running: []`. The page-status pill already shows STALE RUN in that case, so the Founder is not misled into starting a run. Suggest a later one-line follow-up that excludes `lease_state === 'stale'` on both lines. |
| 3 | Info | No | **An other-month `EXECUTING` packet with no lease is not shown.** It does not appear in Other months or on Running. The board-month equivalent does appear on Running. This state is not live, stale or eligible under item 1. `dispatch running()` and `check` do not report it either, and it can arise only from a manual edit or a crash between writes. Acceptable as is. |
| 4 | Info | No | **`leasePath` does not validate the id.** `lib/lease.mjs` `leasePath(root, id)` is unchanged and unvalidated. `dispatch end <non-id>` therefore reads `claude/factory/leases/<id>.lease`, which could be a path outside `leases/`, before `readStatus` → `statusPath` refuses. That access is a read only: nothing is written, and `end` is refused either at "no lease" or by `InvalidIdError`. It is outside item 4's scope (`statusPath` only). Optional hardening: validate the id at the top of `endPacket`, or in `leasePath`. |
| 5 | Info | No | **The legacy lowercase `MA-OCT-002*` ids are affected only for direct calls.** A direct `readStatus` / `writeStatus` on one of the six now throws `InvalidIdError`. No code path does that (see Q2). If the Main Lane ever needs to edit one through the library, it must rename the file or edit it by hand. |
| 6 | Info | No | **`MA-DEC-TA.` (trailing dot) is accepted.** It resolves to `claude/packets/MA-DEC-TA._Status.json`, inside the folder. Harmless; noted for completeness. |

## Non-actions

- No commits, push, wrangler, D1, network, secrets, installs or subagents. `project.mjs` was not run.
- No edits to Status files, the board, the Tower, `config.json`, either LANE_OPENER file or Main Lane records.
- The temp copies and the experiment script live only in the session scratchpad.
