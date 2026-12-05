#!/usr/bin/env node
// MA-SEP-003 — recurring local FIRDS seed (weekly, via LaunchAgent).
//
// MA-DEC-OPS.JOBS (C1b D3; ASSESS.OPS §3 JOB-01 / F3, §8 F6) — this file is the NEXT version of
// ../firds-local-seed.mjs. It is INACTIVE until the go-live: the installed LaunchAgent runs
// `cd "App/Corporate Atlas" && node firds-local-seed.mjs` (the old file, unchanged), and only
// scripts/firds-seed-install.sh (re-run at the go-live, runbook MA-DEC-OPS.JOBS_Runbook.md) points
// the agent here. Differences from the old file, and nothing else:
//   1. Ops ledger reporting (JOB-01): `start` (after the pause check, concurrent, 2 s ceiling) and one
//      terminal event (`success` after the run-log line; `failed` from main().catch, AWAITED before
//      process.exit) to meridian-ops POST /api/ops/ingest/run-event, contract v1, emitter `firds-local`,
//      job `local.firds-weekly-seed`, through lib/ops-outbox.mjs (spool on timeout/network/5xx, replay
//      on the next run with the same run_id). Key file: ~/.meridian-secrets/firds-ops-ingest.env
//      (OPS_INGEST_URL, OPS_EMITTER=firds-local, OPS_INGEST_KEY; ML-1011-2: outside the repo and iCloud).
//      No key file → the seed runs exactly as before and prints ONE warning; reporting never stops,
//      delays or fails the seed. Heartbeat output goes only to logs/firds-seed-heartbeat.log.
//      A paused run stays a true no-op (no network): cover a paused Sunday with an ops_job_pause row
//      (see scripts/firds-seed-pause.sh).
//   2. Bounded counting (F6): the old before/after `SELECT COUNT(*)` over all 5 tables (≈ 200k rows each
//      pass on 29 Nov, so ≈ 401k D1 rows read per Sunday) is replaced by `MAX(rowid)` before the run
//      (one seek per table) and `COUNT(*) WHERE rowid > <before>` after it (reads only the rows this run
//      added). FIRDS only inserts (INSERT OR IGNORE / upsert ON CONFLICT DO UPDATE) and never deletes, and a
//      new row always gets a rowid above the table's current maximum, so the number is the same "new rows"
//      delta as before — also for AUTOINCREMENT tables, whose ignored inserts leave rowid gaps (a plain
//      MAX(rowid) difference would overcount there). A table without a rowid falls back to COUNT(*).
//      The run-log line keeps its exact format and meaning (`<table>:+N … firds_ref_refreshed:R`).
//   3. rows_read / rows_written for the ledger, summed from each `wrangler d1 execute --json` result's
//      own `meta` (cost attribution only; the write path and its SQL are unchanged).
//   4. Paths: this file lives in scripts/, so it resolves CORP_DIR = App/Corporate Atlas for the pause
//      flag, logs, the pinned wrangler and src/ — the same files the old one uses.
// The D1 write path (Stmt, D1.batch, ingestRecords and its batch sizes) is unchanged; the e2e test
// (tests/firds-ops-seed.test.mjs) runs old and new against the same data and compares every write.
//
// Original header (MA-SEP-003):
// Originally built as a one-time Phase 1 bootstrap; promoted 2026-08-21 v2
// into the recurring payload for a weekly macOS LaunchAgent
// (com.meridianatlas.firds-weekly-seed, installed by
// scripts/firds-seed-install.sh) after the daily-delta-Worker approach was
// diagnosed and rejected (claude/MA-SEP-003_Escalation_Delta_File_Size.md).
// Same parsing (decompressFirdsZip/scanFirdsChunk in src/firds-parse.js), CFI-C
// filtering, ISIN dedup, and entity-linkage logic
// (findLatestFulinsCFiles/resolveEntitiesForLeis/ingestRecords in
// src/firds.js). A pause-flag check at the very top (before any network call
// or D1 write — see scripts/firds-seed-pause.sh / firds-seed-resume.sh) and a
// one-line-per-run append to logs/firds-seed.log (read by scripts/firds-seed-status.sh).
// Full control-surface design: claude/MA-SEP-003_Change_Request_Local_
// Weekly_Job.md. Kill switch: scripts/firds-seed-uninstall.sh.
//
// D1 ACCESS: via `wrangler d1 execute --remote --command` — literal-escaped SQL
// (esc()), not the Worker's bound-parameter `.bind()` path, so this script
// isn't limited by the D1 REST ~100-bound-parameter ceiling that sized
// firds.js's Worker-context batch constants.
//
// Per this project's own "meta.changes lesson" (Build Brief line 14): D1's
// self-reported change counts are not trustworthy for INSERT OR IGNORE dedup
// counting through this multi-statement raw-SQL path, so the row deltas come
// from the table itself (item 2 above), never from meta.changes.

import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, appendFileSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { decompressFirdsZip, scanFirdsChunk } from '../src/firds-parse.js';
import { findLatestFulinsCFiles, ingestRecords } from '../src/firds.js';
import { createOpsOutbox } from '../lib/ops-outbox.mjs';
import { latestLocalSlot } from '../lib/local-slot.mjs';

// This file sits in scripts/; every runtime path is relative to App/Corporate Atlas (CORP_DIR), so the
// pause flag, logs and pinned wrangler are the same ones the old ../firds-local-seed.mjs uses.
const CORP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAUSE_FLAG_PATH = path.join(CORP_DIR, '.firds-seed-paused');
const LOG_DIR = path.join(CORP_DIR, 'logs');
const LOG_PATH = path.join(LOG_DIR, 'firds-seed.log');

function appendRunLog(outcome, detail) {
  mkdirSync(LOG_DIR, { recursive: true });
  const line = `${new Date().toISOString()} | ${outcome} | ${detail}\n`;
  appendFileSync(LOG_PATH, line, 'utf8');
}

const DB_NAME = 'meridian-etf'; // matches wrangler-firds.toml's [[d1_databases]] database_name

const TABLES = [
  'firds_instrument_reference',
  'entity_isin_map',
  'instrument_master',
  'entity_enrichment_queue',
  'entity_master'
];

// --- Ops ledger reporting (JOB-01) -------------------------------------------
const SECRETS_DIR = process.env.MERIDIAN_SECRETS_DIR || path.join(homedir(), '.meridian-secrets');
const OPS_ENV_PATH = path.join(SECRETS_DIR, 'firds-ops-ingest.env');
const HEARTBEAT_LOG_PATH = path.join(LOG_DIR, 'firds-seed-heartbeat.log');
const OUTBOX_DIR = path.join(LOG_DIR, 'ops-outbox');
const OPS_JOB_ID = 'local.firds-weekly-seed';
const OPS_EMITTER = 'firds-local';
const HEARTBEAT_CEILING_MS = 2000;
const REPLAY_MAX = 10;
// The installed LaunchAgent: Sundays 11:00 local (Europe/London) — scripts/firds-seed-install.sh.
const SCHEDULE = { tz: 'Europe/London', entries: [{ weekday: 0, hour: 11, minute: 0 }] };

function appendHeartbeatLog(text) {
  try {
    mkdirSync(LOG_DIR, { recursive: true });
    appendFileSync(HEARTBEAT_LOG_PATH, `${new Date().toISOString()} | ${text}\n`, 'utf8');
  } catch { /* heartbeat logging must never affect the job */ }
}

function loadOpsConfig() {
  try {
    if (!existsSync(OPS_ENV_PATH)) return null;
    const env = Object.fromEntries(readFileSync(OPS_ENV_PATH, 'utf8').split('\n')
      .filter(l => /^[A-Z_]+=/.test(l)).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
    if (!env.OPS_INGEST_URL || !env.OPS_INGEST_KEY || (env.OPS_EMITTER || OPS_EMITTER) !== OPS_EMITTER) return null;
    return { url: env.OPS_INGEST_URL, emitter: OPS_EMITTER, key: env.OPS_INGEST_KEY };
  } catch { return null; }
}

const RUN = { ob: null, id: null, startedAt: null, trigger: 'manual', slot: null, pending: [], ended: false };

// Contract v1 body (lib/ops-outbox.mjs eventBody adds v:1 and bounds error). Never carries the key.
function runEvent(event, extra = {}) {
  const now = new Date();
  const evt = {
    run_id: RUN.id, job_id: OPS_JOB_ID, event, trigger: RUN.trigger,
    started_at: RUN.startedAt.toISOString(),
    detail: { ...(RUN.slot ? { slot: RUN.slot } : {}), fired_at: RUN.startedAt.toISOString(), ...(extra.detail || {}) }
  };
  if (event !== 'start') { evt.ended_at = now.toISOString(); evt.duration_ms = now - RUN.startedAt; }
  for (const f of ['rows_read', 'rows_written', 'items_attempted', 'items_progressed']) if (Number.isInteger(extra[f]) && extra[f] >= 0) evt[f] = extra[f];
  if (extra.error) evt.error = extra.error;
  return evt;
}

// Called once, right after the pause check. Without a key file the run carries on unreported: one warning.
function opsBegin() {
  try {
    RUN.id = randomUUID();
    RUN.startedAt = new Date();
    RUN.trigger = process.env.OPS_TRIGGER === 'launchd' ? 'launchd' : 'manual';
    // Only a scheduled fire claims a slot; a manual run is matched by time window (lateness.js), if at all.
    RUN.slot = RUN.trigger === 'launchd' ? latestLocalSlot(RUN.startedAt, SCHEDULE) : null;
    const cfg = loadOpsConfig();
    if (!cfg) {
      console.warn(`WARNING: Ops reporting off — ${OPS_ENV_PATH} missing or incomplete; this run is not reported to the ledger.`);
      appendHeartbeatLog(`not reported: ${path.basename(OPS_ENV_PATH)} missing or incomplete | run_id=${RUN.id}`);
      return;
    }
    RUN.ob = createOpsOutbox({ outboxDir: OUTBOX_DIR, name: 'firds-weekly-seed', cfg, log: appendHeartbeatLog });
    RUN.pending.push(RUN.ob.send(runEvent('start'), { ceilingMs: HEARTBEAT_CEILING_MS }));   // never awaited here
  } catch { RUN.ob = null; /* reporting never stops the seed */ }
}

// Terminal event, only AFTER the run-log line. Same rules as the boost runner: replay older spooled
// events only if this run's own terminal event was delivered; spool this run's undelivered events last.
// Never throws, never prints.
async function opsEnd(event, extra) {
  if (!RUN.ob || RUN.ended) return;
  RUN.ended = true;
  try {
    const terminal = RUN.ob.send(runEvent(event, extra), { ceilingMs: HEARTBEAT_CEILING_MS });
    RUN.pending.push(terminal);
    const results = await Promise.allSettled(RUN.pending);
    const own = await terminal;
    if (own.delivered) await RUN.ob.replay({ max: REPLAY_MAX, ceilingMs: HEARTBEAT_CEILING_MS });
    for (const r of results) if (r.status === 'fulfilled' && r.value.spoolable) RUN.ob.spool(r.value.body);
  } catch { /* never affects the job */ }
}

// error.class for a failed run: the Cloudflare code wranglerCause() appended (e.g. CF_API_10000), else a
// coarse class by where it failed.
function errorClassFor(err) {
  const msg = String((err && err.message) || '');
  const m = msg.match(/cause: codes=(\d{3,6})/);
  if (m) return `CF_API_${m[1]}`;
  if (/^wrangler d1 execute failed/.test(msg) || /^pinned wrangler not found/.test(msg)) return 'wrangler_failed';
  if (/^(ESMA Solr|Fetch failed for|Truncated fetch for)/.test(msg)) return 'esma_fetch';
  if (/^scanFirdsChunk did not finish/.test(msg)) return 'parse_incomplete';
  return 'fatal';
}

// ── Minimal D1 client shim over `wrangler d1 execute` ──────────────────
//
// Implements just enough of the Workers D1 binding surface
// (env.DB.prepare(sql).bind(...args), .all(), env.DB.batch([...])) for
// firds.js's findLatestFulinsCFiles/resolveEntitiesForLeis/ingestRecords to
// run completely unmodified in logic — only the transport differs.

function esc(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return `'${String(v).replace(/'/g, "''")}'`;
}

// IMPORTANT: `wrangler d1 execute --file` was tried first and rejected —
// it routes through a bulk-import path that returns only an execution
// *summary*, never actual result rows. `--command` (single argv string, no
// shell involved via execFileSync) returns real per-statement `results`
// arrays for both single and multi-statement SQL.
// MA-OCT-002a A4 (CR-5, spec §8.3, A-8): wrangler is pinned to 4.96.0 in this
// folder's package.json (exact devDependency + lockfile, `npm ci`) and called by
// absolute path — never `npx` (which resolved other versions: 006 D7-5, F6).
const WRANGLER_BIN = path.join(CORP_DIR, 'node_modules', '.bin', 'wrangler');

// D1's own per-statement cost counters, summed over the run (ledger rows_read / rows_written).
const D1_META = { rows_read: 0, rows_written: 0, statements: 0 };
function addMeta(parsed) {
  for (const r of Array.isArray(parsed) ? parsed : [parsed]) {
    const m = r && r.meta;
    if (!m) continue;
    if (Number.isFinite(m.rows_read)) D1_META.rows_read += m.rows_read;
    if (Number.isFinite(m.rows_written)) D1_META.rows_written += m.rows_written;
    D1_META.statements++;
  }
}

function execWrangler(sqlText, { timeoutMs = 300000, label = 'query' } = {}) {
  if (!existsSync(WRANGLER_BIN)) {
    throw new Error(`pinned wrangler not found at ${WRANGLER_BIN} — run \`npm ci\` in ${CORP_DIR}`);
  }
  try {
    const out = execFileSync(
      WRANGLER_BIN,
      ['d1', 'execute', DB_NAME, '--remote', '--json', '--command', sqlText],
      { maxBuffer: 1024 * 1024 * 64, timeout: timeoutMs, encoding: 'utf8' }
    );
    const jsonStart = out.search(/[[{]/);
    const parsed = JSON.parse(jsonStart >= 0 ? out.slice(jsonStart) : out);
    try { addMeta(parsed); } catch { /* cost counters never affect the run */ }
    return parsed;
  } catch (err) {
    throw new Error(`wrangler d1 execute failed (${label}): ${err.message}${wranglerCause(err)}\nSQL (first 500 chars): ${sqlText.slice(0, 500)}`);
  }
}

// MA-OCT-002b B4 (spec 002 §15, AC-b4): record WHY wrangler failed. execFileSync's error carries wrangler's own
// stdout/stderr; the Cloudflare error codes in it (10000 auth, 7403, …) were never logged, so the post-pin
// Sunday failures (18, 25 Oct) could not be classified. 32-hex ids are redacted; no credential is in that output.
export function wranglerCause(err) {
  const text = [err && err.stdout, err && err.stderr].filter(Boolean).map(String).join('\n');
  if (!text) return '';
  const codes = [...new Set([...text.matchAll(/"code"\s*:\s*(\d{3,6})|\[code:\s*(\d{3,6})\]/g)].map(m => m[1] || m[2]))];
  const msg = (text.match(/"text"\s*:\s*"([^"]{1,200})"/) || text.match(/✘ \[ERROR\] ([^\n]{1,200})/) || [])[1] || '';
  const red = s => s.replace(/[0-9a-f]{32}/gi, '<id>');
  return `\ncause: codes=${codes.length ? codes.join(',') : 'none'}${msg ? ` message="${red(msg)}"` : ''}`;
}

class Stmt {
  constructor(sql) { this.sql = sql; this.params = []; }
  bind(...args) { this.params = args; return this; }
  toLiteralSql() {
    let i = 0;
    return this.sql.trim().replace(/\?/g, () => esc(this.params[i++]));
  }
  async all() {
    const parsed = execWrangler(this.toLiteralSql(), { label: 'select' });
    const results = parsed?.[0]?.results ?? [];
    return { results };
  }
}

class D1 {
  prepare(sql) { return new Stmt(sql); }
  async batch(stmts) {
    if (!stmts.length) return [];
    const sqlText = stmts.map(s => s.toLiteralSql()).join('; ') + ';';
    execWrangler(sqlText, { label: `batch of ${stmts.length}` });
    // Real write counts come from the table itself (rowid marks), not from
    // here — see file header re: the meta.changes lesson.
    return stmts.map(() => ({ meta: { changes: 0 } }));
  }
}

const env = { DB: new D1() };

// ── Row counting (F6): rowid marks, bounded ─────────────────────────────

// Before the run: one MAX(rowid) seek per table (D1 rows_read 1 each). A table without a rowid
// (WITHOUT ROWID) cannot take this path and keeps the old COUNT(*) for that table only.
async function takeMarks() {
  const out = {};
  for (const t of TABLES) {
    try {
      const { results } = await env.DB.prepare(`SELECT MAX(rowid) AS m FROM ${t}`).all();
      out[t] = { mode: 'rowid', mark: Number(results[0]?.m ?? 0) };
    } catch (err) {
      if (!/no such column: rowid/i.test(String(err.message))) throw err;
      const { results } = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).all();
      out[t] = { mode: 'count', mark: Number(results[0].n) };
    }
  }
  return out;
}

// After the run: rows above each mark (a rowid range seek, so it reads only those rows).
async function newRowsSince(marks) {
  const out = {};
  for (const t of TABLES) {
    const k = marks[t];
    const sql = k.mode === 'rowid' ? `SELECT COUNT(*) AS n FROM ${t} WHERE rowid > ${Number(k.mark)}` : `SELECT COUNT(*) AS n FROM ${t}`;
    const { results } = await env.DB.prepare(sql).all();
    const n = Number(results[0].n);
    out[t] = k.mode === 'rowid' ? n : n - k.mark;
  }
  return out;
}

// ── Main ─────────────────────────────────────────────────────────────────

async function main() {
  console.log('=== MA-SEP-003: FIRDS local weekly seed ===\n');

  // Pause check MUST be the very first thing — before any network call or
  // D1 write (Spec Requirement 6 / Build Brief "2026-08-21 update v2").
  // A paused run costs nothing: no fetch, no D1 read, no Ops event, nothing.
  if (existsSync(PAUSE_FLAG_PATH)) {
    console.log(`Pause flag present at ${PAUSE_FLAG_PATH} — paused, skipping this run.`);
    appendRunLog('paused', 'skipped run — pause flag set, no network/D1 activity');
    return;
  }

  opsBegin();

  console.log('Taking BEFORE rowid marks (one MAX(rowid) seek per table)...');
  const marks = await takeMarks();
  for (const t of TABLES) console.log(`  ${t}: ${marks[t].mode === 'rowid' ? 'max rowid' : 'COUNT(*)'} ${marks[t].mark.toLocaleString()}`);

  console.log('\nQuerying ESMA Solr for latest FULINS_C file(s)...');
  const files = await findLatestFulinsCFiles(env);
  console.log(`Found ${files.length} part(s) for publication_date ${files[0].publicationDate}:`);
  for (const f of files) console.log(`  ${f.fileName}`);

  const totals = { recordsFiltered: 0, nonCSkipped: 0, firdsRefWritten: 0, firdsRefRefreshed: 0, entityMasterCreated: 0, isinMapWritten: 0, instrumentWritten: 0 };

  for (const file of files) {
    console.log(`\n--- ${file.fileName} ---`);
    console.log('  Fetching zip...');
    const zipResp = await fetch(file.downloadLink);
    if (!zipResp.ok) throw new Error(`Fetch failed for ${file.fileName}: HTTP ${zipResp.status}`);
    const zipBytes = await zipResp.arrayBuffer();
    console.log(`  Compressed: ${zipBytes.byteLength.toLocaleString()} bytes`);

    const contentLength = zipResp.headers.get('content-length');
    if (contentLength && zipBytes.byteLength !== parseInt(contentLength, 10)) {
      throw new Error(`Truncated fetch for ${file.fileName}: got ${zipBytes.byteLength} bytes, Content-Length said ${contentLength}`);
    }

    console.log('  Decompressing + scanning full file (no chunk/record limit — local run)...');
    const textStream = decompressFirdsZip(zipBytes);
    const result = await scanFirdsChunk(textStream, { startIndex: 0, limit: 1_000_000, maxWallMs: 30 * 60 * 1000 });
    console.log(`  Raw <RefData> records scanned: ${result.nextIndex.toLocaleString()}`);
    console.log(`  Unique-ISIN records extracted: ${result.records.length.toLocaleString()}`);
    console.log(`  Stream fully consumed (done): ${result.done}`);
    console.log(`  publication_date (from file): ${result.publicationDate}`);
    if (!result.done) {
      throw new Error(
        `scanFirdsChunk did not finish ${file.fileName} within the local safety limits ` +
        `(1,000,000 record cap / 30min wall clock) — refusing to trust partial output. ` +
        `Increase the limits in this script and retry rather than proceeding.`
      );
    }

    console.log('  Writing to D1 (large batches via wrangler d1 execute — this is the slow part)...');
    const stats = await ingestRecords(env, result.records, file.publicationDate, file.fileName, {
      // Sized to keep each `wrangler d1 execute --command` argv comfortably
      // under macOS's ~1MB ARG_MAX (live-tested: 1000 firds_ref-shaped
      // statements ≈ 330KB, ~1.7s) — not the Worker's D1 REST bound-parameter
      // ceiling, which doesn't apply to this literal-inlined SQL path.
      firdsRef: 1000,
      isinMap: 1500,
      instrumentMaster: 1000,
      entityMaster: 300
    });
    console.log(`  ingestRecords stats:`, stats);

    for (const k of Object.keys(totals)) totals[k] += stats[k] ?? 0;
  }

  console.log('\n=== Ingest pass complete. Counting rows added above the BEFORE marks... ===');
  const added = await newRowsSince(marks);

  console.log('\n=== Results — rows added this run (rowid above the BEFORE mark) ===');
  console.log('(not self-reported write counts — see file header)\n');
  const deltaParts = [];
  for (const t of TABLES) {
    const delta = added[t];
    console.log(`  ${t.padEnd(28)} ${marks[t].mode === 'rowid' ? 'max rowid' : 'COUNT(*) '} ${String(marks[t].mark).padStart(8)}   (Δ ${delta >= 0 ? '+' : ''}${delta})`);
    deltaParts.push(`${t}:${delta >= 0 ? '+' : ''}${delta}`);
  }

  // Known Issue 22.8 fix (MA-SEP-007): refresh count doesn't show up in the
  // row deltas above (an UPDATE never adds a row) so it needs its own
  // explicit log line.
  console.log(`\n  firds_instrument_reference rows refreshed (existing ISIN, changed data): ${totals.firdsRefRefreshed}`);
  console.log(`  D1 cost this run (wrangler meta): rows_read ${D1_META.rows_read.toLocaleString()}, rows_written ${D1_META.rows_written.toLocaleString()} over ${D1_META.statements} statements`);
  appendRunLog('success', deltaParts.join(' ') + ` firds_ref_refreshed:${totals.firdsRefRefreshed}`);

  await opsEnd('success', {
    rows_read: D1_META.rows_read, rows_written: D1_META.rows_written,
    items_attempted: totals.recordsFiltered,
    // > 0 every week so far (new + refreshed reference rows), so F4 job_frozen does not misfire.
    items_progressed: added.firds_instrument_reference + totals.firdsRefRefreshed,
    detail: { publication_date: files[0].publicationDate, parts: files.length,
              deltas: Object.fromEntries(TABLES.map(t => [t, added[t]])), firds_ref_refreshed: totals.firdsRefRefreshed,
              counting: TABLES.every(t => marks[t].mode === 'rowid') ? 'rowid' : 'rowid+count' }
  });
  console.log('\nDone.');
}

main().catch(async err => {
  console.error('\nFATAL:', err.message);
  console.error(err.stack);
  try {
    appendRunLog('error', err.message.replace(/\n/g, ' ').slice(0, 500));
  } catch (logErr) {
    console.error('(also failed to write run log:', logErr.message, ')');
  }
  // Awaited before exit (the old file exited synchronously): delivered, or spooled for the next run.
  try {
    await opsEnd('failed', { rows_read: D1_META.rows_read, rows_written: D1_META.rows_written,
                             error: { class: errorClassFor(err), summary: err.message.replace(/\n/g, ' ') } });
  } catch { /* never affects the exit code */ }
  process.exit(1);
});
