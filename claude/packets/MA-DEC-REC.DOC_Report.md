# MA-DEC-REC.DOC — Report (records and current-state reconciliation + Main Lane records commit)

```text
PACKET:        MA-DEC-REC.DOC · Control v1 (sha256 44ee9eda…70c4fe, verified) · Task v1 (sha256 ed4ea166…e90dbc, verified)
EXECUTED BY:   Documentation Lead (LANE-DOC) — interactive Claude Code, LANE_OPENER_v3 (sha256 7aeefea2…6f8f, verified)
RUN:           r-20261128T151538Z-3c78 · 2026-11-28 (Saturday), begun 15:15:38Z
PRECONDITIONS: no .git/*.lock · branch December-2026 · HEAD 5af13515d799 = origin/December-2026 · 15 of 15 pins matched (checked twice: before work and right before staging)
OUTCOME:       Complete. All six items written up in the note. One commit, pushed. Nothing else changed.
```

## Deliverable
- `claude/Current_State_v15_Reconciliation.md` — sha256 `85dcba0bdc0c2dd0b43e71e94b41e125df8bfad594067ff9f66d31c6c198c5e9`

## Commit
- **`833a18877e3940fe270c8df1feb616fb6dda186d`**, parent `5af1351`. Message: `MA-DEC-REC.DOC: current-state reconciliation (REC-01–05, AUD-06); Main Lane records 28 Nov`.
- Pushed `December-2026`, fast-forward `5af1351..833a188`. `git ls-remote origin refs/heads/December-2026` = `833a188…` = HEAD. `November-2026` is unchanged at `9cb8dc7`.
- 16 files changed, 1084 insertions(+), 7 deletions(-).

## Staged list (`git diff --cached --name-only` = commit list, 16 paths, diffed before commit)
| Path | Change | sha256 observed (= pin) |
|---|---|---|
| `claude/Current_State_v15_Reconciliation.md` | A | `85dcba0b…c5e9` (this packet) |
| `claude/December_Decisions_Log.md` | M | `352d74bb…5978` ✓ |
| `claude/packets/MA-DEC-BOOT_Status.json` | M | `dab8e2ec…2a80` ✓ |
| `claude/packets/MA-DEC-FACTORY.LABEL_Status.json` | A | `7681a8e2…edbe` ✓ |
| `claude/packets/MA-DEC-FACTORY.LABEL_Report.md` | A | `5f061e25…fe58` ✓ |
| `claude/packets/MA-DEC-FACTORY.REVIEW_Control_v1.md` | A | `3c35c503…1ad7` ✓ |
| `claude/packets/MA-DEC-FACTORY.REVIEW_Task_v1.md` | A | `39c47cf7…453a` ✓ |
| `claude/packets/MA-DEC-FACTORY.REVIEW_Status.json` | A | `b06eeb9a…0e42` ✓ |
| `claude/packets/MA-DEC-FACTORY.REVIEW_Report.md` | A | `2d9f2632…628e` ✓ |
| `claude/packets/MA-DEC-ASSESS.SEC_Control_v1.md` | A | `3c210aaa…4f27` ✓ |
| `claude/packets/MA-DEC-ASSESS.SEC_Task_v1.md` | A | `07d1d353…2c65` ✓ |
| `claude/packets/MA-DEC-ASSESS.SEC_Status.json` | A | `feaecb2b…4694` ✓ |
| `claude/packets/MA-DEC-ASSESS.SEC_Report.md` | A | `d7779eaa…78e3` ✓ |
| `claude/packets/MA-DEC-CARRY_Status.json` | A | `dede2e3e…52e6` ✓ |
| `claude/packets/MA-DEC-REC.DOC_Control_v1.md` | A | `44ee9eda…c4fe` ✓ |
| `claude/packets/MA-DEC-REC.DOC_Task_v1.md` | A | `ed4ea166…0dbc` ✓ (= Status file) |

Every pinned record was committed byte-for-byte as found. None was opened for writing.

## Item outcomes
- **REC-01 (KI 22.38):** the records contradict each other.
  - v14 and v15 §24.6 say "INERT". The source is the Founder statement of 24 Sep, `October_Decisions_Log.md:16`.
  - v15 §25.10 says "revocation unconfirmed — carried from v14". The source is the CLAUDE.md note of 23 Sep. v14 did not in fact carry the tokens as open.
  - Current wording: OPEN, evidence pending. The Founder statements of 24 Sep and 28 Nov (DML-1128-9) are on record, but there is no dashboard evidence (ASSESS.SEC F1, §4). Replacement row given.
- **REC-02 (FIRDS):** **settled from the runner log.** Source: `App/Corporate Atlas/logs/firds-seed.log`, lines 16–22.
  - Last success 27 Sep. Five failed Sundays: 4, 11, 18 and 25 Oct and 1 Nov. Recovered 8 Nov.
  - v15 is correct. v14's "since 18 Oct" counted only the failures after the 14 Oct wrangler pin. The 4 and 11 Oct runs failed under `npx`.
  - No D1 query needed, so nothing was handed to ASSESS.OPS.
- **REC-03:** three contradictions, each with replacement text:
  - 3a: §10 says "Cases and DQ tabs / seven views" and also "four tabs".
  - 3b: §10 still says bootstrap sends run events, but its cron was removed on 27 Nov.
  - 3c: §15 says both "push October-2026" and "push November-2026".
  - Also noted, outside scope: CLAUDE.md still says the script tags carry no version stamp.
- **REC-04:** replacement wording given. The 2.34M is one `d1-today` reading taken at 21:31Z. 2,031,185 rows of it (≈ 87 %) came from the single whole-database `PRAGMA quick_check`. Source: `MA-NOV-BOND.APPLY_Report.md:95, 154, 157, 161, 201`.
- **REC-05:** the approving row exists: **NML-1110-6** (10 Nov, Founder 20:16, "approve scope as recommended", including "keep Drift & Budget"; based on SA1 Q3). Wording given.
- **AUD-06 (files):**
  - Board and Status files agree: 60 packets CLOSED, and all 60 are named in the log.
  - Mismatches:
    - M-1: 13 closes are not stated in words in the log.
    - M-2: 3 closes predate `transitions.jsonl` (expected).
    - M-3: the outcome records BOND, EXP, HOME and OPS are still DRAFT.
    - M-4: the **ledger omits the C1R2 production deploy `866c6cb2` (13 Nov)**.
    - M-5: BFS.ON's 10:14Z is not in the log.
    - M-6: `e6ddf979` is not in v15.
  - `Sprint_Board.md` (Project mirror) is not in the repo, so it could not be checked.
  - Legacy-table readers: the only one is meridian-control `control-api.js`, through 4 anonymous GETs that have no caller (= ASSESS.SEC F3, closing in SEC.FIX0). The front end, factory and scripts have none. November records were not fixed.

## Non-actions
- No `.docx`, Main Lane record, Status file, board, Tower, LANE_OPENER, `config.json`, `CLAUDE.md`, product code or `docs/` was edited. The `.docx` files were read through python `zipfile` only.
- Not committed: `claude/factory/transitions.jsonl`, this packet's Status or Report, `STATUS_BOARD.md`, `control-tower.html`, `13F Seed/gleif-seed.js`, `.claude/settings.local.json`, `~$*` files, `Meridian_Atlas_Current_State_v13.docx` or any other untracked file. No `git add -A/./<dir>`, amend, reset, rebase, pull, force or delete.
- No D1, wrangler, Cloudflare API, secrets or `.env*` access. The only network use was `git ls-remote` and `git push`, both inside the Control's commit step. The FIRDS log was read only.
- No subagents. Scratch files (text extractions, pin list) stayed in the session scratchpad, outside the repo.
