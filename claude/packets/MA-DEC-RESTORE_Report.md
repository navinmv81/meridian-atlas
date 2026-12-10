STOPPED AT GATE: push refused — GitHub authentication failed (osxkeychain credential invalid); drill complete, commit local only, Founder must re-authenticate and push December-2026

# MA-DEC-RESTORE — D1 restore drill on a throwaway database (AUD-05) — Report

```text
PACKET:   MA-DEC-RESTORE · Control v1 f8fd031c…f90e ✓ · Task v1 aabdf163…9001 ✓ · LANE_OPENER_v4 fc17f98b…b707 ✓
RUN:      r-20261210T202640Z-17df · interactive · Thu 2026-12-10 20:26Z · branch December-2026 · no .git lock
          start HEAD 35bd82d32e94… = origin (ls-remote) ✓
ROLE:     Ops / Tech-Ops lead
OUTCOME:  DONE — restore drill passed (byte-identical); export/import round trip passed (byte-identical);
          throwaway database deleted and confirmed gone; runbook written.
D1:       meridian-etf: reads only (≈ 4,480 rows), 0 writes, 0 restores. Throwaway: 3,275 rows written.
          Workers/routes/crons/secrets/toml: unchanged. Deploys: 0. Subagents: 0.
```

## 1 Gates

| Gate | Result |
|---|---|
| `.git/*.lock` | none |
| Branch / HEAD | `December-2026`, `35bd82d` = `origin/December-2026` = `ls-remote` |
| Window | Thursday 20:26Z: after 07:10Z, not 04:00–05:00Z, not Sunday ✓ |
| Budget (`d1-today` 20:26:50Z) | `rowsWritten 133` + drill ≤ 5,000 = 5,133 ≤ 58,000 → **GO** (`rowsRead 58,261`) |
| Dispatcher | `check`: eligible = [MA-DEC-RESTORE], running = []; `begin` printed `BEGIN MA-DEC-RESTORE run r-20261210T202640Z-17df` |

## 2 Change Request (short)

- **Change:** create one D1 database `meridian-restore-drill-20261211`, run a Time Travel restore and an import on it, delete it. Read-only Time Travel info and four small table exports from `meridian-etf`.
- **Impact:** production none (reads only, ≤ 10,000 rows). The four exports run `wrangler d1 export`, which briefly holds the database while it reads; each took under 3 s. No Worker binding, no toml change, no deploy, no cron.
- **Budget:** throwaway ≤ 5,000 rows written (counts toward the account's 100k/day); production reads ≤ 10,000 rows.
- **Risk:** a command aimed at the wrong database. Mitigation: the throwaway name typed literally in every write/restore command; no command used a binding or a variable for a write or restore on `meridian-etf`.
- **Rollback:** delete the throwaway database (done). If deletion failed: stop and the Founder deletes it in the dashboard (not needed).

## 3 Production, read-only

- `wrangler d1 time-travel info meridian-etf` at 20:26:55Z: current bookmark `000014cc-00000000-0000513d-3509963bcb1ae2b4401b9101abadb185`. The CLI says nothing about retention in this output.
- `d1 info meridian-etf`: id `43e80149-5333-4917-b678-6a8218ca4f93`, 47 tables, 489 MB, region WEUR, read replication disabled. Unchanged after the drill (47 tables, 489 MB).
- **`time-travel restore` was never run against `meridian-etf`.**

## 4 Retention as observed

`time-travel info meridian-etf --timestamp=<now − N days + 10 min> --json` (read-only bookmark lookups):

| N days back | Result |
|---|---|
| 1 | `000014c4-0000032e-0000513c-…` |
| 6 | `00001491-00000008-00005137-…` |
| 7 | `00001484-00000006-00005136-…` |
| 8 | `0000147d-00000002-00005135-…` |
| 29 | `00001348-00000002-00005120-…` |
| 30 | `0000133a-00000002-0000511f-…` |
| 31 | refused by the CLI: "Please provide a timestamp within the last 30 days" |

Bookmarks resolve to 30 days back. Cloudflare's documentation says 7 days of Time Travel on Workers Free. Whether a restore to an 8–30 day bookmark works on this plan was **not tested** (it would need a restore of production or a database older than 7 days). The runbook plans on 7 days.

## 5 Throwaway database drill

`meridian-restore-drill-20261211`, id `a0c4e019-bf2f-4a63-abb4-c27d8f131fe2`, region WEUR, created 20:27:23Z from `~/MeridianAtlas-work/restore-drill/` (no wrangler config there, no binding added).

| Step | Detail | Rows written |
|---|---|---|
| Seed | `drill(id, k, v, note)`, 1,000 rows, one recursive-CTE insert | 1,002 |
| Baseline | export `dump-A.sql` SHA-256 `1f84850460e271a2b9ddab0772e4d6c08e26d7b4a36ab45979a8d73461434a48` (87,980 B); ordered-row hash `980dab78…a58c`, 1,000 rows | 0 |
| Bookmark | 20:27:56Z → `00000000-0000000c-0000513d-f2df091b67d9031411333f0ebc9484ae` | 0 |
| Mutate | update 200 rows (`id % 5 = 0`), delete 100 (`id % 10 = 3`), insert 3 | 303 |
| After mutate | 903 rows; `dump-M.sql` `5ff93a67…415e2f`; row hash `7d027eb9…f447` (changed) | 0 |
| **Restore** | `time-travel restore meridian-restore-drill-20261211 --bookmark=…f2df…84ae`, 20:28:13Z → **2,463 ms wall** | — |
| After restore | 1,000 rows; row hash `980dab78…a58c`; `dump-R.sql` `1f848504…4a48` — **`cmp` dump-A = dump-R, byte-identical** | 0 |

Wrangler also printed an undo bookmark (`00000000-ffffffff-0000513d-ec30…f735`).

**Finding (in the runbook as a warning):** in a non-interactive shell, wrangler 4.96 answers the restore's "OK to proceed (y/N)" with **yes** by itself ("Using fallback value in non-interactive context: yes"). A restore typed into a script or an agent's shell has no confirmation step.

## 6 Export / import path

Sizes estimated first with `SELECT max(rowid)` (1 row read each). `entity_merge_redirect`'s rowid is the merged entity id (max 268,571), so its size came from a bounded count (`LIMIT 3001` → 1,968 rows, 1,968 read).

Exports from `meridian-etf` (`--table`) into `~/MeridianAtlas-work/restore-drill/exports/` (outside iCloud, not in the repo):

| Table | Rows | Bytes | Wall | SHA-256 |
|---|---|---|---|---|
| `ops_job_registry` | 52 | 39,798 | 2.8 s | `183fc4a42b44b33613176428164e098fe079d56e4015389abec0cad532aeb14f` |
| `ops_job_pause` | 4 | 1,949 | 2.8 s | `0d48694d1ee1c8c45b1ca03491657ac606342cd68faf00800f15dc2e28300d6a` |
| `entity_merge_redirect` | 1,968 | 296,296 | 2.9 s | `5099c7711de757ac671f1e3800f6f877dcc4796a55b1762014ccc5a6eabe35f7` |
| `etf_master` (my ≤ 5,000-row pick) | 264 | 117,495 | 2.7 s | `14230034818ef35af40c33e05029092b5bdaa1fe57cb0e966426fd2257d16d57` |

**Secrets check:** grep for `secret|token|bearer|password|api_key|authorization|cf_api` and 40+ character strings. Hits: 8 × `"source":"cf_api"` (schedule provenance labels) and 2 × the word "token" inside `notes` text about `gleif-seed.js`. No credential values, no long token-like strings. Exports not committed.

**Import:** `entity_merge_redirect.sql` into the throwaway database: 1,970 statements, 1,970 rows written, 2,690 ms wall (22 ms server). Check: `count 1968`, `distinct 1968`, min 357, max 268,571. Re-export of the imported table: SHA-256 `5099c771…35f7` — **`cmp` identical to the production export.**

## 7 Clean-up

`wrangler d1 delete meridian-restore-drill-20261211 -y` at 20:29:41Z → "Deleted … successfully". `d1 list` now shows only `meridian-etf`; `d1 info meridian-restore-drill-20261211` → "Couldn't find DB". The database existed for 2 min 18 s.

## 8 Usage

| Item | Production rows read | Rows written |
|---|---|---|
| Time Travel info (8 lookups) | 0 | 0 |
| Table list (`sqlite_master`) | 216 | 0 |
| `max(rowid)` × 6 | 6 | 0 |
| Bounded count `entity_merge_redirect` | 1,968 | 0 |
| Four exports (row counts; export does not report reads) | ≈ 2,288 | 0 |
| **Production total** | **≈ 4,478 ≤ 10,000** | **0** |
| Throwaway: seed + mutate + import | 1,002 + 1,969 (import reads) | 1,002 + 303 + 1,970 = **3,275 ≤ 5,000** |

`d1-today` after (20:29:49Z): `rowsWritten 1,135`, `rowsRead 61,263` — analytics lag; the throwaway's writes will land in the account total (≤ 3,275 more).

## 9 Deliverable

`claude/MA-DEC-D1_Restore_Runbook.md`: who approves, what to check first, what breaks while it runs and how Workers behave (bindings unchanged, in-flight queries cancelled), restore steps with the non-interactive warning and undo bookmark, the export path, measured timings, retention as observed, and the recommendation (no build) for a monthly scheduled export of the small high-value tables in January.

## 10 Open points for the Main Lane

1. Restore time for the 489 MB `meridian-etf` is unknown; the drill database was 57 KB.
2. Whether a restore counts toward rows written per day was not measured (the drill restore was too small to show it).
3. Restore from a bookmark older than 7 days on Free is untested.
4. The January monthly export needs its own spec, Change Request and three-point check (cron capacity 4/5, or a local LaunchAgent with full controls).

## 11 Stop: push refused

- The drill, clean-up, runbook and report are complete and committed locally on `December-2026` (one commit, the four allowed files, amended in place to add this section; never pushed).
- `git push origin December-2026` failed: "remote: Invalid username or token. Password authentication is not supported for Git operations." The credential helper is `osxkeychain`; `gh` is not installed. Entering or refreshing a credential is the Founder's action.
- **To finish:** the Founder re-authenticates GitHub on this Mac (for example a new personal access token in the keychain), then runs `git push origin December-2026` from the repo and checks `git ls-remote origin refs/heads/December-2026` shows the local HEAD. `origin/December-2026` is still `35bd82d`.
