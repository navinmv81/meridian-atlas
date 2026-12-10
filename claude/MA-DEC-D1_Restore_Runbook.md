# D1 restore runbook — `meridian-etf` (AUD-05)

```text
WRITTEN BY:  MA-DEC-RESTORE (Ops lead), 2026-12-10, from a drill on a throwaway database
EVIDENCE:    claude/packets/MA-DEC-RESTORE_Report.md
SCOPE:       Emergency point-in-time restore of meridian-etf with D1 Time Travel; table export/import as the second path
STATUS:      Drill-tested on a 57 KB throwaway database only. A restore of meridian-etf (489 MB) has never been run.
```

## 1 When to use this

Use it only when production data in `meridian-etf` is wrong and cannot be fixed forward. Examples: a bad bulk write, a dropped table, or a migration that corrupted rows.

Prefer a fix-forward when it is possible. A Time Travel restore rewinds **every table**, so it also throws away every good write made after the bookmark (holdings, entities, ops runs, bond data).

## 2 Who approves

- **The Founder approves every restore of `meridian-etf`, in words** (for example "approve restore meridian-etf to <bookmark>"). There is no standing approval.
- Write a short Change Request first: what broke and when, the chosen bookmark or timestamp, what will be lost after it, and the undo bookmark (step 5.6).
- The Main Lane records the decision in the month's Decisions Log.

## 3 Check first (all read-only)

1. **When did it break?** Find the first bad write: `ops_job_run`, `operationalevents`, the Worker logs and the packet's own report. Choose a time **just before** it.
2. **Retention.** Cloudflare documents 7 days of Time Travel on Workers Free. The CLI accepted timestamps up to 30 days back and returned bookmarks for 8 and 30 days ago (drill, §4 of the report), but a restore from more than 7 days back was **not tested**. **Plan on 7 days.** If the break is older, use the export path (§6) or a fix-forward.
3. **Get the bookmark** (read-only):
   ```bash
   npx wrangler d1 time-travel info meridian-etf --timestamp=<RFC3339 or unix seconds>
   ```
   Also record the **current** bookmark (`npx wrangler d1 time-travel info meridian-etf`); that is the undo point.
4. **Budget.** Read `https://meridian-ops.navinmv1981.workers.dev/api/ops/cf/d1-today`. Whether a restore counts toward the account's 100k rows-written/day was not measured. Do not restore when the day is already near the cap; after 1 Sep 2026 the account fails every query once over it.
5. **Window.** Not 04:00–05:00Z (holdings Sun, entities-seed Mon), not 06:00–07:00Z (entities-enrich 06:00 and 06:50 daily). Check `claude/MA-OCT-000_Job_Manifest.md` for the local LaunchAgents.

## 4 What breaks while it runs

- Cloudflare's own prompt says: "This will overwrite all data in database … In-flight queries and transactions will be cancelled."
- Every Worker bound to `meridian-etf` (holdings, entities-*, control, ops, entities-api, the site's API) will see failed or cancelled queries during the restore. The site shows errors for that time.
- **Bindings do not change.** The database keeps its id, so no Worker needs a redeploy or rebind.
- Any job that writes during or just after the restore writes on top of the restored state. Pause them first (§5.2).
- The drill restore of a 57 KB database took **2.5 s** wall clock. The time for 489 MB is **unknown**; allow minutes and keep the site's outage in mind.

## 5 Restore steps

1. Change Request written; Founder approval in words; d1-today read; window checked.
2. **Pause writers.** Set the hold in D1 (`hold_all_jobs` in `holdings_pipeline_state`, and `ops_job_pause` rows per job, as described per job in `ops_job_registry.kill_switch_ref`), or wait until no cron is due. Stop local LaunchAgents with their own pause scripts. Note: anything written to D1 to pause jobs is itself rewound by the restore, so re-check the pause state afterwards.
3. Record the current bookmark (undo point) and the target bookmark in the CR.
4. Run, **in an interactive terminal**, with the database name typed in full:
   ```bash
   npx wrangler d1 time-travel restore meridian-etf --bookmark=<target bookmark>
   ```
   **Warning:** in a non-interactive shell (scripts, CI, an agent's Bash tool) wrangler 4.96 answers the "OK to proceed (y/N)" prompt with **yes** by itself ("Using fallback value in non-interactive context: yes"). There is no second chance. Never put this command in a script, and never run it with a binding name or a variable.
5. Wrangler prints "restored back to bookmark …" and an **undo bookmark** ("To undo this operation, you can restore to the previous bookmark: …"). Copy it into the CR at once.
6. **Verify:** row counts of the affected tables and of `ops_job_registry`, `entity_merge_redirect`, `etf_master`; the site's main pages; `d1-today`.
7. **Resume writers** only after verification, then watch the next scheduled run of each.
8. If the result is wrong, restore to the undo bookmark (same command, same approval).

## 6 Second path: table export and import

Use it for one or a few tables, for a break older than retention (only if you hold an export from before it), or to inspect data without touching production.

- **Export** (reads only; Cloudflare notes that an export blocks other queries on the database while it runs, so keep it to small tables or a quiet time):
  ```bash
  npx wrangler d1 export meridian-etf --remote --table <table> --output <file>.sql
  ```
  The file holds `PRAGMA defer_foreign_keys=TRUE;`, the `CREATE TABLE` and one `INSERT` per row. Keep exports outside iCloud (`~/MeridianAtlas-work/…`), never in the repo.
- **Import into a scratch database first**, never straight into production:
  ```bash
  npx wrangler d1 create <scratch-name>
  npx wrangler d1 execute <scratch-name> --remote --file <file>.sql
  ```
  Compare counts, then re-export the scratch table and compare the file hash with the original (the drill got a byte-identical round trip). Delete the scratch database afterwards (`npx wrangler d1 delete <scratch-name>`).
- Putting rows back into `meridian-etf` from an export is a production write. It needs its own packet, Change Request and Founder approval, and it counts toward the daily write cap (one row written per row inserted, plus index rows).

## 7 Measured in the drill (2026-12-10)

| Step | Result |
|---|---|
| Create database | one command (20:27:23Z); region WEUR; no binding; time not measured separately |
| Seed 1,000 rows (one statement) | 1,002 rows written |
| Mutate (update 200, delete 100, insert 3) | 303 rows written; 903 rows; hash changed |
| **Time Travel restore to bookmark** | **2.5 s wall**; dump after restore **byte-identical** to the dump at the bookmark (SHA-256 `1f848504…4a48`) |
| Export one table from `meridian-etf` | 2.7–2.9 s each (52, 4, 264 and 1,968 rows; mostly wrangler start-up) |
| Import 1,968 rows into scratch | 2.7 s wall, 22 ms on the server; 1,970 rows written; re-export byte-identical |
| Delete database | one command (20:29:41Z); gone from `d1 list` and `d1 info`; time not measured separately |

## 8 Retention as observed

- `time-travel info meridian-etf --timestamp` returned bookmarks for 1, 6, 7, 8, 29 and 30 days back.
- 31 days back was refused by the CLI: "Please provide a timestamp within the last 30 days".
- Cloudflare's documentation says 7 days on Workers Free. Whether the 8–30 day bookmarks can actually be restored on this plan was not tested (it would need a restore of production, or a scratch database older than 7 days). **Treat 7 days as the limit.**

## 9 Recommendation for January (no build)

A **monthly scheduled export** of the small high-value tables (`ops_job_registry`, `ops_job_pause`, `entity_merge_redirect`, `etf_master`, `fi_serving_gate`, `bond_*` serving tables), kept outside iCloud, with a hash list:

- It covers breaks older than 7 days, which Time Travel alone does not.
- Cost is small: about 2,300 rows read for the four drill tables.
- It must stay inside Cloudflare or run on the Founder's Mac (CLAUDE.md). A local LaunchAgent needs the install / pause / resume / kill switch / status controls, TCC Desktop access and an explicit `PATH`. A Worker-side export would need a Cron Trigger (4 of 5 in use).
- Large tables (`entity_master`, `fund_holdings_monthly`, `firds_instrument_reference`, 13F tables) are out of scope for a monthly export on Free: an export blocks the database and reads every row. Time Travel stays their only net.
- It needs its own spec, Change Request and three-point check.
