# MA-DEC-OPS.JOBS — go-live runbook (FIRDS ledger + counting, registry rows, boost labels, case clean-up)

```text
WRITTEN BY:   MA-DEC-OPS.JOBS build run r-20261205T134846Z-2a86 (Operations Lead), 2026-12-05
FOR:          the go-live packet (not issued yet). Nothing below has been run.
NEEDS:        a Founder-approved go-live Control with its change request (/change-request): secret change on
              meridian-ops, D1 writes (registry + cases), two LaunchAgent reinstalls. Each step marked [Founder] is
              the Founder's, in their own Terminal.
```

## 0. What changes, and when the new code first runs

| Piece | Live today | After the go-live | Switch |
|---|---|---|---|
| FIRDS seed | `App/Corporate Atlas/firds-local-seed.mjs` (agent runs it; no Ops events; 10 × `COUNT(*)`) | `App/Corporate Atlas/scripts/firds-local-seed.mjs` (start/terminal events as `firds-local`; rowid counting) | step 5: `scripts/firds-seed-install.sh` |
| Boost runner (paused to 15 Jan) | `App/Corporate Atlas/entities-enrich-boost-run.mjs` (fixed-UTC slot labels) | `App/Corporate Atlas/scripts/entities-enrich-boost-run.mjs` (London-slot labels) | step 6: `scripts/entities-enrich-boost-install.sh` |
| Registry | bootstrap cron/active, financialfact held, expbf no `observed_since`, boost `utc_targets`, FIRDS no emitter, 13 one-offs active | per `registry-2026-12-jobs-apply*.sql` | step 3 |
| Cases | ≈ 104+ false `job_missed` open | dismissed `false_positive` | step 7 |

**Sun 6 Dec is unaffected.** The FIRDS agent runs the unchanged root file at 11:00 London; registry FIRDS has no
emitter, so its slot stays `unobserved`. The new FIRDS code runs for the first time at the **first Sunday 11:00
London after step 5**. If the go-live is done on or before Sat 12 Dec, that is **Sun 13 Dec 11:00Z** (GMT), the
same day as the holdings first-Sunday checks (CURSOR.REVIEW C2). Registry #5 sets `observed_since` to that
Sunday 10:30Z, computed by the SQL itself at apply time (valid for an apply before 28 Mar 2027).

**Order matters:** key hash in `OPS_INGEST_KEYS` (step 2) → registry #5 (step 3) → FIRDS agent switch (step 5).
Before #5 the ingest answers 403 for `firds-local` and those events are dropped, not spooled (tested).

**Window:** not Sunday; outside the freeze windows 05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z; D1
budget is tiny (≈ 700 row-writes, a few thousand reads, §8).

## 1. Preconditions

```bash
cd "/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)"
git status --short -- "App/Corporate Atlas/scripts" "App/Corporate Atlas/lib" App/Ops   # clean at the build commit
node --test "App/Corporate Atlas/tests/firds-ops-seed.test.mjs"
node --test App/Ops/tests/jobs-registry-cases.test.mjs
BOOST_RUNNER="App/Corporate Atlas/scripts/entities-enrich-boost-run.mjs" node App/Ops/tests/boost-heartbeat-resilience.mjs
"App/Corporate Atlas/scripts/firds-seed-status.sh"; "App/Corporate Atlas/scripts/entities-enrich-boost-status.sh"
```
All green; boost shows **Paused: YES** (flag since 2 Dec) and its `ops_job_pause` row (to 15 Jan) is open.

## 2. FIRDS ingest key and `OPS_INGEST_KEYS` [Founder]

Method: Architect K-1..K-5 (MA-OCT-011 Architect Review; used by MA-OCT-SAT24.ENG1 and MA-OCT-002b M2b). The key
is never printed, pasted or shown to Claude; the secret holds hashes only.

1. Key file (ML-1011-2: outside the repo and iCloud). The URL is the same one the boost uses:
   ```bash
   mkdir -p ~/.meridian-secrets && chmod 700 ~/.meridian-secrets
   URL="$(grep '^OPS_INGEST_URL=' ~/.meridian-secrets/ops-ingest.env | cut -d= -f2-)"   # a URL, not a key
   KEY="$(openssl rand -hex 32)"
   umask 077; printf 'OPS_INGEST_URL=%s\nOPS_EMITTER=firds-local\nOPS_INGEST_KEY=%s\n' "$URL" "$KEY" > ~/.meridian-secrets/firds-ops-ingest.env
   HASH="$(printf %s "$KEY" | shasum -a 256 | cut -d' ' -f1)"; unset KEY
   ```
2. New canonical map = the MA-OCT-002b canonical map (7 entries: `boost-local`, `health-check-local`, `local-bonds`,
   `holdings-cf`, `bootstrap-cf`, `entities-seed-cf`, `entities-enrich-cf`) **plus** `firds-local`. No
   `OPS_INGEST_KEYS` put has been recorded since 002b M2b (`cbb86f62…`, 4 Nov); if the canonical file and the
   key files disagree, stop.
   ```bash
   W=~/MeridianAtlas-work/ma-dec-ops-jobs; mkdir -p "$W" && chmod 700 "$W"
   BASE=~/MeridianAtlas-work/ma-oct-002b/ops-ingest-keys.canonical-map.002b.json
   node -e 'const m=require(process.argv[1]); if(Object.keys(m).length!==7||m["firds-local"]) process.exit(1); m["firds-local"]=process.argv[2]; console.log(JSON.stringify(m))' "$BASE" "$HASH" > "$W/ops-ingest-keys.canonical-map.jobs.json"
   chmod 600 "$W/ops-ingest-keys.canonical-map.jobs.json"
   node -e 'const a=require(process.argv[1]),b=require(process.argv[2]);const k=Object.keys(b).filter(x=>!(x in a));if(k.join()!=="firds-local"||Object.keys(a).some(x=>a[x]!==b[x]))process.exit(1);console.log("old list plus one:",k)' "$BASE" "$W/ops-ingest-keys.canonical-map.jobs.json"
   ```
3. Record the meridian-ops version **before** the put (rollback target). Last recorded: `d9c3c386-e6e1-45bd-afd9-26cc3a06d409`
   (DML-1203-4). If the holdings release (Ops C1 deploy) happened first, it is that release's version.
   ```bash
   cd App/Ops && ../"Corporate Atlas"/node_modules/.bin/wrangler deployments list -c wrangler-ops.toml | tail -20
   ```
4. Put, JSON on stdin (one put):
   ```bash
   ../"Corporate Atlas"/node_modules/.bin/wrangler secret put OPS_INGEST_KEYS -c wrangler-ops.toml < "$W/ops-ingest-keys.canonical-map.jobs.json"
   ```
   Record the new meridian-ops version (Secret Change). **It is also the new rollback base for the holdings
   release** (FROZEN.REVIEW N7: re-record when a meridian-ops secret is rotated before that release).
5. Check, with no rows written (`auth` and `validation` record nothing; never run `idempotency` here):
   ```bash
   cd "/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)"
   set -a; . ~/.meridian-secrets/firds-ops-ingest.env; set +a
   OPS_JOB_ID=local.firds-weekly-seed node App/Ops/tests/ingest-contract.mjs auth
   OPS_JOB_ID=local.firds-weekly-seed node App/Ops/tests/ingest-contract.mjs validation
   unset OPS_INGEST_KEY
   ```
   `auth`: wrong or missing key → 401. `validation`: the `firds-local` key with invalid bodies → **400** (the key
   authenticates; nothing written). Then re-probe the old emitters the same way, each from its own key file
   (K-3: the old list still authenticates).

**Rollback (step 2):** re-put `ops-ingest-keys.canonical-map.002b.json` (7 entries), or
`wrangler rollback <version before the put> -c App/Ops/wrangler-ops.toml`. Delete the key file. FIRDS then runs
unreported (one warning per run).

## 3. Registry rows (#1–#5, #7)

From the repo root; `W="App/Corporate Atlas/node_modules/.bin/wrangler"`.

1. Pre-check (read-only; 18 rows): `"$W" d1 execute meridian-etf --remote --file App/Ops/migrations/registry-2026-12-jobs-precheck.sql`
   Expect `needs_change = 1` and `applied_events = 0` on all 18 rows (values listed in the file header), and the
   FIRDS `observed_since` it would set (the next Sunday, `T10:30:00Z`).
2. **Founder confirms the #7 list** (13 completed one-offs, file header lists what is *not* proposed). To keep one,
   delete its block in `registry-2026-12-jobs-apply-manual.sql` before applying.
3. Apply: `registry-2026-12-jobs-apply.sql`, then `registry-2026-12-jobs-apply-manual.sql` (same command, `--file`).
4. Post-check: `registry-2026-12-jobs-postcheck.sql` → `done = 1`, `events = 1` on every applied row.

**Rollback:** `registry-2026-12-jobs-rollback.sql` — restores each field from the apply event's recorded
pre-image, only on rows still holding this packet's values. Rolling back #5 means FIRDS events get 403 again:
also roll back step 5.

A later `App/Ops/tools/registry-sync.mjs` run agrees with these rows (tested): it retires bootstrap/financialfact,
knows `firds-local`, drops the boost UTC fields, carries an `observed_since` forward and never un-retires a row.

## 4. Sweep check (read-only, after step 3)

On the next health-check sweep (or `GET /api/ops/admin/jobs` in the console): bootstrap shows no slots and no new
`job_missed`; FIRDS slots before `observed_since` are `unobserved`; expbf 15–21 Nov `unobserved`.

## 5. Switch the FIRDS agent to the new seed [Founder]

Not on a Sunday before 11:00 London; never while a run is in progress (`firds-seed-status.sh`).
```bash
"App/Corporate Atlas/scripts/firds-seed-install.sh"
plutil -p ~/Library/LaunchAgents/com.meridianatlas.firds-weekly-seed.plist | grep -E 'firds-local-seed|OPS_TRIGGER'
```
Expect: `Ops reporting: key file present`, ProgramArguments ending `scripts/firds-local-seed.mjs`, and
`OPS_TRIGGER => launchd`. The schedule is unchanged (Sunday 11:00 local).

**Rollback:** `SEED_SCRIPT_REL=firds-local-seed.mjs "App/Corporate Atlas/scripts/firds-seed-install.sh"` (old file;
the env var is ignored by it).

## 6. Switch the boost agent to the new runner [Founder] — boost stays paused

```bash
ls -la "App/Corporate Atlas/.entities-enrich-boost-paused"     # must exist before and after
"App/Corporate Atlas/scripts/entities-enrich-boost-install.sh"
plutil -p ~/Library/LaunchAgents/com.meridianatlas.entities-enrich-boost.plist | grep -E 'boost-run|Hour'
```
Expect the runner path `scripts/entities-enrich-boost-run.mjs` and hours 11 and 17 at :50 (unchanged). The script
refuses unless the Mac's zone is `Europe/London`. Fires stay no-ops while the flag exists. When the boost is
resumed (decision due by 15 Jan), its runs carry London slot labels, so a resume raises no false `job_missed`.

**Rollback:** `RUN_SCRIPT_REL=entities-enrich-boost-run.mjs "App/Corporate Atlas/scripts/entities-enrich-boost-install.sh"`.

## 7. Case clean-up

1. Pre-check (read-only): `"$W" d1 execute meridian-etf --remote --file App/Ops/migrations/cases-2026-12-cleanup-precheck.sql`
   First result: one row per group with its live count `n` and case refs. ASSESS.OPS counted on 1 Dec: G1 boost 73,
   G2 bootstrap 24, G3 expbf 7, I1 1, I2 1, I3 2, I4 3. **G1 and G2 may be higher** (boost slots 1 Dec 17:50Z and
   2 Dec before its pause; bootstrap 6 a day until registry #1). Second result: boost cases since 25 Oct with no
   stale-label run (real misses) — they stay open.
2. **Founder confirms** the counts and which individual reviews to apply (I1 schedule_drift → fixed, I2 bootstrap
   job_frozen → superseded, I3 bootstrap 6 Nov misses → transient, I4 Oct boost misses → transient).
3. Render the apply file from the confirmed numbers, then run it:
   ```bash
   node App/Ops/tools/case-cleanup.mjs --apply --G1 <n> --G2 <n> --G3 <n> --with I1,I2,I3,I4 --out App/Ops/migrations/cases-2026-12-cleanup-apply.sql
   "$W" d1 execute meridian-etf --remote --file App/Ops/migrations/cases-2026-12-cleanup-apply.sql
   ```
   A group whose live count no longer equals the confirmed `n` writes nothing; re-run the pre-check and re-render.
   I1/I2 apply only after registry #1.
4. Post-check: `cases-2026-12-cleanup-postcheck.sql` → G1–G3 `dismissed/false_positive = n`; I1–I4 `resolved/<code>`.

**Rollback:** `cases-2026-12-cleanup-rollback.sql` reopens exactly these cases to their earlier status, with a
`reopened` event each. The sweep never auto-resolves a reopened case, so these then need closing by hand.

## 8. Cost of the go-live

| Step | D1 reads | D1 writes |
|---|---|---|
| 3 registry (pre, apply ×2, post) | ≈ 200 | ≈ 18 rows + 18 events (+ indexes) ≈ 90 |
| 7 cases (pre, apply, post) | ≈ 2–3k (index ranges on `ops_exception`, ≤ 2 `ops_job_run` index rows per boost case) | ≈ 2 rows per case, ≈ 120 cases → ≈ 600 with indexes |

## 9. First FIRDS Sunday after step 5 (Sun 13 Dec if the go-live is by Sat 12 Dec) — checks

1. `App/Corporate Atlas/logs/firds-seed.log`: one `success` line, same format as before
   (`firds_instrument_reference:+N … firds_ref_refreshed:R`), deltas of the usual size (+20 … +250).
2. `logs/firds-seed-heartbeat.log`: `start` and `success` with `HTTP 201`; outbox `logs/ops-outbox/firds-weekly-seed.jsonl` empty.
3. Ops console, Jobs: `local.firds-weekly-seed` slot `<Sun>T11:00Z` **on_time**; run with `items_attempted` ≈ 18–19k,
   `items_progressed` > 0, `rows_read` / `rows_written` present. **Record `rows_read`**: this is the first real
   measurement of the seed's D1 read cost (ASSESS.OPS §13 "not delivered"). The counting part alone falls from
   ≈ 401k rows read (2 × the five tables, 29 Nov sizes) to ≈ 5 + the new rows; the rest is the ingest itself
   (`firds.js` refresh pass and lookups, unchanged).
4. No new FIRDS case. If the run fails, a `job_failed` case appears (sev3; sev2 after 3 failures in a row); if it
   does not run, `job_missed` sev2 after 23:00Z.
5. A FIRDS pause that spans a Sunday now also needs an `ops_job_pause` row (`scripts/firds-seed-pause.sh` header).

## 10. Follow-ups (not this packet)

- Delete the superseded root copies (`firds-local-seed.mjs`, `entities-enrich-boost-run.mjs`) once the new ones have
  run clean (one FIRDS Sunday; the boost after its resume), and point `tests/firds-wrangler-cause.test.mjs` and the
  boost-resilience default at `scripts/`. Registry `source_path` for both jobs then needs the manifest updated.
- CLAUDE.md already says the FIRDS seed lives under `scripts/`; after the deletion that is true.
