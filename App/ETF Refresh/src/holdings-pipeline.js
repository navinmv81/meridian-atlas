const SEC_UA = "MeridianAtlas contact@meridianatlas.com";
const SLEEP_MS = 200;             // delay between EDGAR HTTP fetches only
const REPORT_MONTH_LOOKBACK = 1;  // newest public NPORT-P filing only (MA-DEC-HLD.CURSOR, C1b D1a; was 2)
const PIPELINE_BATCH_SIZE = 20;    // ETFs per cron invocation

// D1 db.batch() sends up to D1_BATCH_SIZE statements per HTTP round-trip (one subrequest).
// 100 is the documented D1 batch ceiling per call.
const D1_BATCH_SIZE = 100;

// MA-DEC-HLD.DAYS item 6 (CURSOR.REVIEW F5, corrected header). Two separate Workers Free limits apply:
//  • fetch() subrequests: 50 per invocation. This Worker makes 1 discovery fetch (EFTS or the EDGAR submissions feed)
//    + REPORT_MONTH_LOOKBACK (1) XML fetch per fund, ≤ PIPELINE_BATCH_SIZE funds a run (tier + cursor funds together),
//    + 1 end heartbeat (+1 start if OPS_HEARTBEAT_START) → ≤ 20 × 2 + 2 = 42.
//  • D1 binding calls count against "subrequests to internal services", 1,000 per invocation (CURSOR.REVIEW Q2:
//    production runs of ≈ 300 D1 calls completed and saved their cursor). A db.batch() is one call.
// Each 100-row insert batch costs 3 D1 calls (batch + counter read + counter upsert) and ≈ 900 rows_written
// (9.0 per holding, MA-DEC-HLD.COST). The day's write guard therefore ends a run after ≈ limit ÷ 900 full batches:
// Sunday 80,000 ÷ 900 ≈ 89, Wed/Fri 55,000 ÷ 900 ≈ 61. MAX_BATCHES_PER_RUN only caps one fund's share of a run;
// 88 = ⌊80,000 ÷ (100 × 9.0)⌋, so on Sunday it binds no earlier than the guard and on Wed/Fri the guard binds.
// D1 calls per run stay ≤ 9 fixed + 2 tier + ≈ 12 per fund × 20 + 3 × (⌈80,000 ÷ 800⌉ full + 20 partial batches)
// = 251 + 360 ≈ 611 < 1,000, even at a pessimistic 8 writes per holding. Was 35 (sized on a 50-call model, F5).
export const MAX_BATCHES_PER_RUN = 88;

// MA-DEC-PREFLIGHT R1: the first-visit delete of a month's stale rows. Pre-check cost per row (≈ 9 measured on the
// live schema, rounded up) and the chunk size (each chunk is one D1 call; ≤ 8,800 orphan rows → ≤ 9 chunks).
export const ORPHAN_DELETE_WRITES_PER_ROW = 10;
export const ORPHAN_DELETE_CHUNK = 1_000;

// MA-DEC-HLD.DAYS item 2 (DML-1202-1, DML-1203-1: D1 daily limits are hard). The write guard's limit by UTC weekday
// (Date.getUTCDay(), 0 = Sunday — JS numbering, not Cloudflare's cron numbering). Sunday stays 80,000. Wed and Fri
// share the day with the 06:00/06:50 enrich firings and the site, so they are lower: 55,000 + ≈ 2,000 overshoot
// keeps holdings ≤ 58k (the 58k rule). Mon/Tue/Thu/Sat have no holdings cron, so only a manual /run uses them.
// MA-DEC-PREFLIGHT R2 (DAYS.REVIEW Q1): 15,000 there, not 55,000. The guard counts only writes_today_*, and the
// Tue/Thu/Sat exposure back-fill can write ≈ 75k that it does not see: 100k − 75k − 6.3k others − 2.5k overshoot
// ≈ 16k. The guard compares against writes_today_<date>, which entities-seed increments too (Monday), so a
// manual Monday run counts the seed's writes. Proof per weekday: claude/packets/MA-DEC-HLD.DAYS_Report.md §3.
export const DAILY_WRITE_LIMITS = Object.freeze([80_000, 15_000, 15_000, 55_000, 15_000, 55_000, 15_000]);
export function dailyWriteLimit(now = new Date()) { return DAILY_WRITE_LIMITS[now.getUTCDay()]; }
const WRITE_COUNTER_PREFIX = 'writes_today_';
const budgetFor = (now = new Date()) => ({ limit: dailyWriteLimit(now), day: now.toISOString().slice(0, 10) });

// MA-DEC-HLD.DAYS item 5 — tiering (top funds first). Tier = the TIER_SIZE largest funds of today's list by
// etf_master.net_assets, or, when that is NULL (≈ 155 funds), the net_assets of the fund's newest stored header
// (NPORT-P netAssets); a fund with neither ranks last. A tier fund is due when it has a stored header whose month M
// is old enough that the next quarterly public NPORT-P (period M + 3) should be out: end of month M + 3 plus
// TIER_PUBLIC_LAG_DAYS (DATA2 §5: public NPORT-P is quarterly per fund, public ≈ 60 days after period end).
// Each run visits up to TIER_MAX_PER_RUN due tier funds first (largest first; a tier fund held partial last run
// first of all), then continues the series cursor. A tier fund checked (done or errored) is not visited by the
// tier again for TIER_RECHECK_DAYS, so a fund whose filing is late costs one discovery fetch a week, not one a run.
// Funds with no stored header at all are left to the cursor. State: etf_tier_state = {"c":{series:date},"h":series}.
export const TIER_SIZE = 50;
export const TIER_MAX_PER_RUN = 10;
export const TIER_RECHECK_DAYS = 7;
export const TIER_PUBLIC_LAG_DAYS = 60;
const TIER_STATE_KEY = 'etf_tier_state';
// Newest stored header per series and its net_assets (SQLite: the bare column comes from the MAX row).
// Live plan (EXPLAIN, 5 Dec): SCAN fund_snapshot_monthly USING INDEX idx_snapshot_series — ≈ 1 index + 1 table
// read per header (≈ 735 headers today, + ≈ 241 a quarter).
const TIER_HEADERS_SQL = `SELECT series_id, MAX(report_month) AS m, net_assets AS na FROM fund_snapshot_monthly GROUP BY series_id`;

// MA-DEC-HLD.CURSOR (C1b D1): the cursor is the series_id of the next fund to process, not a position.
// etf_offset is still written (= the resolved position) for the heartbeat and the Ops views.
// Fixed invocation overhead change: the cursor read is one IN query (was one key) → +0; the
// etf_cursor_series save → +1; etf_cursor_stall / stall_<series> saves only on a zero-progress
// hold or a stall (≤ +2 more). A partial fund now ends the batch, so no later fund's cost follows it.
const CURSOR_SERIES_KEY = 'etf_cursor_series';
const CURSOR_STALL_KEY = 'etf_cursor_stall';   // {"s": series_id, "n": consecutive zero-progress partial runs}
const STALL_KEY_PREFIX = 'stall_';             // stall_<series_id>: errored for this pass by the stall breaker
const STALL_RUNS = 3;

function decodeXmlEntities(str) {
  if (!str) return str;
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

// ── Exports ───────────────────────────────────────────────────────────────────

import { heartbeat, cronTrigger } from './ops-heartbeat.js';   // MA-OCT-002b B2
export default {
  async scheduled(event, env, ctx) {
    // MA-OCT-002b B2/B3 (spec 002 §12, §9): end-only by default (1 subrequest); OPS_HEARTBEAT_START="true"
    // adds the start event once B-2 has measured room. Inert until the ingest secret is set.
    const hb = heartbeat(env, ctx, { jobId: 'cf.meridian-holdings', trigger: cronTrigger(event), endOnly: env.OPS_HEARTBEAT_START !== 'true' });
    hb.start();
    ctx.waitUntil(runHoldingsPipeline(env, { measure: hb.enabled })
      .then(r => hb.end(...holdingsEvent(r)), err => { hb.fail(err); throw err; }));
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/run') {
      // Known Issue 22.18 fix (2026-08-30 Known Issue 22.12 review): shared-secret
      // header check, checked before any hold/budget logic so an unauthenticated
      // caller learns nothing about either — same pattern as entities-enrich's
      // RUN_AUTH_SECRET (MA-SEP-010, Known Issue 22.13), distinct secret/header
      // name so the two Workers' secrets are never interchangeable.
      // `!env.HOLDINGS_RUN_AUTH_SECRET` fails closed if the binding is ever
      // missing (misconfigured deploy), rather than two undefined values
      // comparing equal and letting an unauthenticated call through.
      const providedSecret = request.headers.get('X-Holdings-Run-Secret');
      if (!env.HOLDINGS_RUN_AUTH_SECRET || providedSecret !== env.HOLDINGS_RUN_AUTH_SECRET) {
        return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      ctx.waitUntil(runHoldingsPipeline(env));
      return new Response(JSON.stringify({ ok: true, message: 'Pipeline triggered' }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return new Response('Holdings Pipeline Worker', { status: 200 });
  }
};

// ── Main pipeline ─────────────────────────────────────────────────────────────

export async function runHoldingsPipeline(env, { measure = false, now = new Date() } = {}) {
  const db = env.DB;
  const budget = budgetFor(now);   // MA-DEC-HLD.DAYS: { limit: this UTC weekday's limit, day: counter date }
  const limit = budget.limit;

  // Emergency stop — checked first, before any other work. See checkHold() above.
  if (await checkHold(db)) {
    console.log('holdings-pipeline: hold_all_jobs is set — skipping run.');
    return { skipped: 'hold' };
  }

  const startTime = now.toISOString();

  // REMOVED 8 August 2026 (MA-AUG-004 root-cause fix): this Worker ran an
  // unconditional `ALTER TABLE ... ADD COLUMN snapshot_status` on every single
  // invocation (scheduled and /run), relying on the try/catch to silently
  // swallow the "duplicate column" error after the column's first successful
  // add. The column has been live since then and is now tracked properly in
  // migrations/a1-a4-upgrade.sql (line 8) — this runtime ALTER TABLE was pure
  // redundant defensive code, not the real mechanism, and had been a no-op
  // costing one wasted subrequest/write-attempt on every invocation since.
  // Verified via a read-only SELECT against the live column before removal.

  await setPipelineState(db, 'last_full_run', startTime);

  // Get all deep-coverage ETFs with series_id from etf_master (MA-DEC-HLD.DAYS: + net_assets for the tier ranking;
  // live plan unchanged: SEARCH idx_etf_master_nport + temp b-tree for the ORDER BY)
  const { results: etfs } = await db.prepare(`
    SELECT ticker, series_id, cik, name, net_assets
    FROM etf_master
    WHERE has_nport = 1
      AND series_id IS NOT NULL
      AND LOWER(coverage_status) = 'deep'
    ORDER BY net_assets DESC NULLS LAST
  `).all();

  const total = etfs.length;

  // MA-DEC-HLD.CURSOR item 1: resolve the cursor by series_id in today's order, so an etf_master
  // order change (new fund, downgrade, net_assets move) neither skips nor re-checks funds.
  // One query reads the cursor series, the legacy offset, the stall counter and (MA-DEC-HLD.DAYS) the tier state.
  const { results: cursorRows } = await db.prepare(
    `SELECT key, value FROM holdings_pipeline_state WHERE key IN ('etf_offset', '${CURSOR_SERIES_KEY}', '${CURSOR_STALL_KEY}', '${TIER_STATE_KEY}')`
  ).all();
  const cursorState = Object.fromEntries((cursorRows || []).map(r => [r.key, r.value]));
  const { offset, fallback: cursorFallback } = resolveCursor(etfs, cursorState);
  if (cursorFallback) {
    console.log(`Holdings cursor: series ${cursorFallback === 'unset' ? 'unset' : `${cursorState[CURSOR_SERIES_KEY]} not in the list`}` +
      ` — fell back to etf_offset ${cursorState.etf_offset ?? '(none)'} → position ${offset}`);
  }
  const stallBefore = parseStall(cursorState[CURSOR_STALL_KEY]);
  const tierBefore = parseTierState(cursorState[TIER_STATE_KEY]);

  // Invocation-level write guard — skip if daily budget already approached
  // FIXED 2 August 2026 (Fix 2 / MA-AUG-004, Architect review completed):
  // this check alone only ran once per ETF, before it starts, which was the
  // gap flagged here since 28 July — a single large ETF's full insert loop
  // in storeHoldings() (up to 35 batches x ~9x multiplier, ~31,500 real
  // rows_written) had no checkpoint inside it, so one big ETF could carry
  // the day's total well past the limit before the next ETF's
  // pre-check ever fired. storeHoldings()'s own insert loop now checks the
  // real running total after every batch (via incrementWriteCount()'s
  // returned value) and breaks early if the limit is hit — see that
  // function for the actual mid-loop checkpoint. This outer check remains
  // as the cheap first line of defense before even starting a new ETF.
  // MA-DEC-HLD.DAYS: the limit is this UTC weekday's (dailyWriteLimit).
  const todayWrites = await getTodayWriteCount(db, budget.day);
  if (todayWrites >= limit) {
    console.log(
      `Daily write limit approached (${todayWrites} of ${limit} rows). ` +
      `Skipping new ETF processing until UTC reset.`
    );
    await setPipelineState(
      db,
      'last_run_status',
      `write_limit:${todayWrites}:skipped`
    );
    return { skipped: 'budget', offset, total, writes_today: todayWrites, limit };
  }

  // MA-DEC-HLD.DAYS item 5: the due tier funds, visited before the cursor's funds (one read of the header index).
  let tierQueue = [];
  let tierSet = new Set();
  if (total > 0) {
    const { results: headers } = await db.prepare(TIER_HEADERS_SQL).all();
    tierSet = new Set(tierFunds(etfs, headers || []).map(e => e.series_id));
    tierQueue = tierDue(etfs, headers || [], tierBefore, now);
  }
  const tierState = { c: { ...tierBefore.c }, h: tierBefore.h };

  let completedCount = 0; // positions the cursor moves past this invocation (done, no filings, errored, stalled)
  let errors = 0;
  const perEtf = [];      // MA-OCT-002b B3 (b): [{t, w}] from the counter reads this loop already makes
  const noFilings = [];   // item 4: tickers whose EFTS search had no NPORT-P hit
  let held = null;        // item 2: the partial fund the run ends on, {etf, rows, tier}
  let budgetStop = false; // the per-ETF guard stopped the run
  const doneThisRun = new Set();   // series finished (done or errored) by this run, tier phase or cursor phase
  const tierVisited = [];          // tickers the tier phase started
  let progressed = 0;              // distinct funds finished this run (done, no filings, errored, stalled)
  let passedDone = 0;              // cursor positions passed because the tier phase finished them this run
  let staleRowsDeleted = 0;        // MA-DEC-PREFLIGHT2 N4: stale rows the R1 first-visit delete removed this run

  // One fund, either phase: per-ETF guard → process. Returns 'budget' | 'held' | 'done' | 'error'.
  const visit = async (etf, tier) => {
    // Per-ETF write guard — stop starting new ETFs if limit reached mid-batch
    const writesBeforeEtf = await getTodayWriteCount(db, budget.day);
    if (perEtf.length) perEtf[perEtf.length - 1].w = writesBeforeEtf - perEtf[perEtf.length - 1].before;
    if (writesBeforeEtf >= limit) {
      console.log(
        `Write limit reached mid-batch at ${writesBeforeEtf} of ${limit} rows. ` +
        `Completing current ETF only — no new ETFs this invocation.`
      );
      return 'budget';
    }
    perEtf.push({ t: etf.ticker, before: writesBeforeEtf, w: null });
    try {
      const res = await processEtfHoldings(db, etf, budget);
      staleRowsDeleted += res.staleDeleted || 0;
      if (res.budgetStopped) return 'budget';   // MA-DEC-PREFLIGHT R1: the stale-row delete hit the guard
      if (!res.done) {
        // MA-DEC-HLD.CURSOR item 2: a partial fund ends the batch. It has a saved resume key
        // (offset_<ticker>_<month>); the next run resumes it first (cursor stays on it, or tier state h).
        held = { etf, rows: res.rows, tier };
        return 'held';
      }
      if (res.noFilings) noFilings.push(etf.ticker);
      return 'done';
    } catch (e) {
      console.error(`Pipeline error for ${etf.ticker}:`, e.message);
      errors++;
      return 'error'; // done for this pass: advance past a hard-errored ETF to avoid an infinite retry loop
    }
  };

  // Tier phase: due top funds first. A done or errored tier fund is recorded as checked today.
  for (const etf of tierQueue) {
    const v = await visit(etf, true);
    if (v === 'budget') { budgetStop = true; break; }
    tierVisited.push(etf.ticker);
    if (v === 'held') break;
    doneThisRun.add(etf.series_id);
    progressed++;
    tierState.c[etf.series_id] = budget.day;
    if (tierState.h === etf.series_id) tierState.h = null;
    // Rate limit between EDGAR fetches
    await new Promise(r => setTimeout(r, SLEEP_MS));
  }

  // Cursor phase: walk from the cursor. Funds this run already finished are passed (they count as moved past);
  // new funds start only while no fund is held, the guard allows, and the run has visits left (≤ PIPELINE_BATCH_SIZE
  // funds a run in all, so the fetch bound is unchanged). The first unfinished fund stops the walk: the cursor
  // stays on it (MA-DEC-HLD.CURSOR: positions moved past are contiguous).
  let visitsLeft = PIPELINE_BATCH_SIZE - tierVisited.length;
  const batch = [];       // the cursor funds this run planned to start (for items_attempted, as before)
  for (let i = offset; i < total && batch.length < visitsLeft; i++) if (!doneThisRun.has(etfs[i].series_id)) batch.push(etfs[i]);
  console.log(`Holdings pipeline: tier ${tierQueue.length} due (${tierVisited.length} started), cursor from ${offset} of ${total}, ` +
    `${batch.length} planned, limit ${limit}`);
  for (let i = offset; i < total; i++) {
    const etf = etfs[i];
    if (doneThisRun.has(etf.series_id)) { completedCount++; passedDone++; continue; }
    if (held || budgetStop || visitsLeft <= 0) break;
    const v = await visit(etf, false);
    if (v === 'budget') { budgetStop = true; break; }
    visitsLeft--;
    if (v === 'held') break;
    doneThisRun.add(etf.series_id);
    progressed++;
    completedCount++;
    if (tierSet.has(etf.series_id)) {
      tierState.c[etf.series_id] = budget.day;   // a tier fund finished by the cursor needs no tier visit this week
      if (tierState.h === etf.series_id) tierState.h = null;
    }
    // Rate limit between EDGAR fetches
    await new Promise(r => setTimeout(r, SLEEP_MS));
  }

  // MA-DEC-HLD.CURSOR item 3 — stall breaker. The same fund held with zero new rows in
  // STALL_RUNS consecutive runs is marked errored for this pass (stall_<series>) and passed.
  // A hold with progress resets the count; a run that never reached the fund leaves it as is.
  // MA-DEC-HLD.DAYS: the held fund may come from the tier phase. Stalled: recorded as checked for the tier,
  // and the cursor moves past it only if it is the cursor's fund (the first unfinished position).
  let stallAfter = stallBefore;
  let stalled = null;
  if (held) {
    const s = held.etf.series_id;
    const n = held.rows > 0 ? 0 : (stallBefore && stallBefore.s === s ? stallBefore.n : 0) + 1;
    if (n >= STALL_RUNS) {
      stalled = { t: held.etf.ticker, s };
      console.log(`Stall: ${held.etf.ticker} (${s}) held with 0 new rows for ${n} runs — errored for this pass, cursor moves past it.`);
      await setPipelineState(db, STALL_KEY_PREFIX + s, JSON.stringify({ at: startTime, runs: n, ticker: held.etf.ticker }));
      errors++;
      progressed++;
      if (held.tier) { tierState.c[s] = budget.day; if (tierState.h === s) tierState.h = null; }
      if (etfs[offset + completedCount]?.series_id === s) completedCount++;
      held = null;
      stallAfter = null;
    } else {
      stallAfter = n > 0 ? { s, n } : null;
      if (held.tier) tierState.h = s;
    }
  } else if (completedCount > 0 || (stallBefore && doneThisRun.has(stallBefore.s))) {
    stallAfter = null;   // the cursor moved, or the counted fund finished: any count belonged to a fund now done
  }
  if (JSON.stringify(stallAfter) !== JSON.stringify(stallBefore)) {
    await setPipelineState(db, CURSOR_STALL_KEY, stallAfter ? JSON.stringify(stallAfter) : '');
  }

  // Funds are processed in order and the walk ends at the first unfinished one, so the
  // positions moved past are contiguous: offset + completedCount is the first unfinished fund.
  const newOffset = offset + completedCount;
  const passComplete = completedCount > 0 && newOffset >= total;
  await setPipelineState(db, 'etfs_processed', completedCount.toString());
  await setPipelineState(db, CURSOR_SERIES_KEY, etfs[passComplete ? 0 : newOffset]?.series_id ?? '');
  if (passComplete) {
    await setPipelineState(db, 'etf_offset', '0');
    await setPipelineState(db, 'last_run_status', `complete:${completedCount}ok:${errors}err`);
    console.log(`Pipeline pass complete. Total ETFs: ${total}. Offset reset to 0.`);
  } else {
    await setPipelineState(db, 'etf_offset', newOffset.toString());
    await setPipelineState(db, 'last_run_status', `running:${newOffset}/${total}:partial:${Math.max(0, batch.length - (completedCount - passedDone))}`);
    console.log(`Batch done. Offset: ${newOffset}/${total}. Moved past: ${completedCount}, Tier: ${tierVisited.length}, Held: ${held ? held.etf.ticker : 'none'}, Errors: ${errors}, No filings: ${noFilings.length}`);
  }
  // MA-DEC-HLD.DAYS: tier state after the cursor saves (losing it costs at most a repeat tier visit). Written only
  // when it changed; entries older than TIER_RECHECK_DAYS no longer suppress a visit and are dropped.
  const tierAfter = serializeTierState(tierState, etfs, now);
  if (tierAfter !== (cursorState[TIER_STATE_KEY] ?? '')) await setPipelineState(db, TIER_STATE_KEY, tierAfter);

  // One extra counter read, only when a heartbeat will carry it: last ETF's cost + writes_today_after (B3 (a)/(b)).
  // ETF-PL C-1 (MA-OCT-002b.SIGNE): AFTER the etf_offset / last_run_status saves, so near the 50-subrequest limit
  // it can never cost the cursor save; a failure only drops the measurement.
  let writesAfter = null;
  if (measure && perEtf.length) {
    try { writesAfter = await getTodayWriteCount(db, budget.day); perEtf[perEtf.length - 1].w = writesAfter - perEtf[perEtf.length - 1].before; }
    catch (err) { console.log(`holdings-pipeline: post-run counter read failed (${err && err.message}); heartbeat sent without it.`); }
  }

  return { offset, offset_after: passComplete ? 0 : newOffset, total,
           attempted: tierVisited.length + batch.length, completed: progressed,
           errors, complete: passComplete, writes_today: todayWrites, writes_today_after: writesAfter, limit,
           per_etf: perEtf.map(({ t, w }) => ({ t, w })),
           // B3 (b): the next batch's tickers, so Ops can predict its cost without reading ETF tables.
           next: (passComplete ? etfs.slice(0, PIPELINE_BATCH_SIZE) : etfs.slice(newOffset, newOffset + PIPELINE_BATCH_SIZE)).map(e => e.ticker),
           // MA-DEC-HLD.CURSOR: what the cursor did this run (items 1–4).
           held: held ? held.etf.ticker : null, stalled, no_filings: noFilings, cursor_fallback: cursorFallback,
           // MA-DEC-HLD.DAYS: tier funds started this run (≤ TIER_MAX_PER_RUN).
           tier: tierVisited,
           // MA-DEC-PREFLIGHT2 N4: a run that only deleted stale rows (R1 budget-stop) still made progress.
           stale_rows_deleted: staleRowsDeleted };
}

// ── MA-DEC-HLD.DAYS: tiering helpers (pure) ───────────────────────────────────────────────────────────────────

const DAY_MS = 86_400_000;
// Last day of month M + 3 (UTC) plus TIER_PUBLIC_LAG_DAYS: from then on the next quarterly filing should be public.
export function tierDueDate(month) {
  const [y, m] = String(month).split('-').map(Number);
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12) return null;
  return new Date(Date.UTC(y, m + 3, 0) + TIER_PUBLIC_LAG_DAYS * DAY_MS);   // Date.UTC(y, m + 3, 0) = last day of month m + 3
}

// The tier: the TIER_SIZE largest funds of the list (etf_master.net_assets, else the newest header's net_assets).
// Ties keep the list order. headers: [{series_id, m, na}].
export function tierFunds(etfs, headers) {
  const hdr = new Map(headers.map(h => [h.series_id, h]));
  const size = (e) => { const v = e.net_assets ?? hdr.get(e.series_id)?.na; return Number.isFinite(Number(v)) && v !== null ? Number(v) : -1; };
  return etfs.map((e, i) => ({ e, i, s: size(e) })).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, TIER_SIZE).map(x => x.e);
}

// Due tier funds in visit order (the tier fund held last run first, then largest first), ≤ TIER_MAX_PER_RUN.
export function tierDue(etfs, headers, state, now) {
  const hdr = new Map(headers.map(h => [h.series_id, h]));
  const t = now.getTime();
  const due = tierFunds(etfs, headers).filter(e => {
    const h = hdr.get(e.series_id);
    if (!h || !h.m) return false;                       // never stored: left to the cursor
    const d = tierDueDate(h.m);
    if (!d || d.getTime() > t) return false;            // next public filing not expected yet
    const c = state.c[e.series_id];
    return !(c && t - Date.parse(`${c}T00:00:00Z`) < TIER_RECHECK_DAYS * DAY_MS);
  });
  const i = due.findIndex(e => e.series_id === state.h);
  if (i > 0) due.unshift(due.splice(i, 1)[0]);
  return due.slice(0, TIER_MAX_PER_RUN);
}

function parseTierState(v) {
  const out = { c: {}, h: null };
  if (!v) return out;
  try {
    const o = JSON.parse(v);
    if (o && typeof o.c === 'object' && o.c) for (const [k, d] of Object.entries(o.c)) if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) out.c[k] = d;
    if (o && typeof o.h === 'string') out.h = o.h;
  } catch { /* unreadable → empty: at worst one repeat tier visit */ }
  return out;
}

// Only tier-list series, only entries still inside the recheck window, sorted keys: '' when empty.
function serializeTierState(state, etfs, now) {
  const inList = new Set(etfs.map(e => e.series_id));
  const t = now.getTime();
  const c = {};
  for (const k of Object.keys(state.c).sort()) {
    if (inList.has(k) && t - Date.parse(`${state.c[k]}T00:00:00Z`) < TIER_RECHECK_DAYS * DAY_MS) c[k] = state.c[k];
  }
  const h = state.h && inList.has(state.h) ? state.h : null;
  return Object.keys(c).length || h ? JSON.stringify({ c, h }) : '';
}

// MA-DEC-HLD.CURSOR item 1: position of the cursor fund in today's order. The saved series wins;
// if it is unset or no longer in the list, fall back to etf_offset clamped to the list.
export function resolveCursor(etfs, state) {
  const total = etfs.length;
  const series = state?.[CURSOR_SERIES_KEY];
  if (series) {
    const i = etfs.findIndex(e => e.series_id === series);
    if (i >= 0) return { offset: i, fallback: null };
  }
  const raw = parseInt(state?.etf_offset || '0', 10);
  const offset = total === 0 ? 0 : Math.min(Math.max(Number.isFinite(raw) ? raw : 0, 0), total - 1);
  return { offset, fallback: series ? 'missing' : 'unset' };
}

function parseStall(v) {
  if (!v) return null;
  try { const o = JSON.parse(v); return o && typeof o.s === 'string' && Number.isInteger(o.n) ? { s: o.s, n: o.n } : null; }
  catch { return null; }
}

// ── Per-ETF processing ────────────────────────────────────────────────────────

// Returns { done, rows, noFilings[, budgetStopped] }. done === false when the newest month was left partial
// (it has a saved resume key) or, with budgetStopped, when the stale-row delete hit the write guard (no key); rows = holdings rows inserted for it this run.
async function processEtfHoldings(db, etf, budget = budgetFor()) {
  const { ticker, series_id, cik } = etf;

  // MA-DEC-HLD.UIT item 1: a series-less trust (SPY, DIA, MDY) is stored under the surrogate key 'C' + 10-digit
  // CIK (MA-NOV-UIT). EFTS cannot find it by that key, so its NPORT-P filings come from the CIK's EDGAR
  // submissions feed instead: still one discovery fetch, then the same primary_doc.xml fetch. Any other key
  // (QQQ's S000101292 included) keeps the EFTS search below, unchanged.
  const keyCik = surrogateCik(series_id);
  let hits;
  if (keyCik) {
    hits = await nportHitsFromSubmissions(ticker, series_id, cik, keyCik);
    if (hits.length === 0) {
      console.log(`no_filings: ${ticker} (${series_id}) — no NPORT-P in the EDGAR submissions feed of CIK ${keyCik}; done for this pass`);
      return { done: true, rows: 0, noFilings: true };
    }
  } else {
    // Find latest NPORT-P filings via EFTS
    const eftsUrl = `https://efts.sec.gov/LATEST/search-index?q=%22${series_id}%22&forms=NPORT-P&dateRange=custom&startdt=2024-01-01`;
    const searchRes = await fetch(eftsUrl, {
      headers: { "User-Agent": SEC_UA, "Accept": "application/json" }
    });

    if (!searchRes.ok) {
      throw new Error(`EFTS search failed: ${searchRes.status}`);
    }

    const searchData = await searchRes.json();
    hits = searchData?.hits?.hits;
    if (!hits || hits.length === 0) {
      // MA-DEC-HLD.CURSOR item 4: no NPORT-P hit is done for this pass. It used to return undefined, which
      // never counted as complete. (Surrogate C… keys no longer come here: MA-DEC-HLD.UIT CIK path above.)
      console.log(`no_filings: ${ticker} (${series_id}) — no NPORT-P hit on EFTS; done for this pass`);
      return { done: true, rows: 0, noFilings: true };
    }
  }

  // Sort by date descending — process latest N months
  hits.sort((a, b) =>
    new Date(b._source.file_date) - new Date(a._source.file_date)
  );

  for (const hit of hits.slice(0, REPORT_MONTH_LOOKBACK)) {
    const adsh = hit._source.adsh;
    const fileDate = hit._source.file_date;
    const periodEnding = hit._source.period_ending || '';

    // Derive report_month from period_ending (YYYY-MM-DD → YYYY-MM)
    const reportMonth = periodEnding
      ? periodEnding.substring(0, 7)
      : fileDate.substring(0, 7);

    // Per-ETF-month resume offset key: 'offset_{ticker}_{reportMonth}'
    // Exists and > 0 while an insert is in progress across cron cycles.
    const offsetKey = `offset_${ticker}_${reportMonth}`;
    const offsetRow = await db.prepare(
      `SELECT value FROM holdings_pipeline_state WHERE key = ?`
    ).bind(offsetKey).first();
    const insertOffset = parseInt(offsetRow?.value || '0', 10);

    if (insertOffset === 0 && !offsetRow) {
      // No resume in progress — check if this ETF/month is already fully complete
      const existing = await db.prepare(`
        SELECT series_id, holdings_count FROM fund_snapshot_monthly
        WHERE series_id = ? AND report_month = ?
      `).bind(series_id, reportMonth).first();

      if (existing) {
        const storedRow = await db.prepare(`
          SELECT COUNT(*) as n FROM fund_holdings_monthly
          WHERE series_id = ? AND report_month = ?
        `).bind(series_id, reportMonth).first();
        const storedCount   = storedRow?.n              || 0;
        const expectedCount = existing.holdings_count   || 0;
        if (expectedCount > 0 && storedCount >= expectedCount) continue; // fully complete
        console.log(`Incomplete snapshot for ${ticker} ${reportMonth}: ${storedCount}/${expectedCount} — re-fetching`);
      }
    } else {
      // MA-DEC-HLD.COST (review M3): the header is written last and the key deleted after it, so a run that
      // died between the two leaves a key for a month that is already complete and served. Resuming it would
      // re-insert rows key..end while the header is live (duplicates served). Header present ⇒ clear the key.
      const header = await db.prepare(
        `SELECT 1 AS h FROM fund_snapshot_monthly WHERE series_id = ? AND report_month = ?`
      ).bind(series_id, reportMonth).first();
      if (header) {
        await db.prepare(`DELETE FROM holdings_pipeline_state WHERE key = ?`).bind(offsetKey).run();
        console.log(`Resume key for ${ticker} ${reportMonth} found with its header already written — key cleared, nothing re-inserted`);
        return { done: true, rows: 0, noFilings: false };
      }
      console.log(`Resuming ${ticker} ${reportMonth} from row ${insertOffset}`);
    }

    // Fetch the holdings XML
    const filerCik = parseInt(hit._source.ciks[0], 10).toString();
    const accNoDashes = adsh.replace(/-/g, '');
    const xmlUrl = `https://www.sec.gov/Archives/edgar/data/${filerCik}/${accNoDashes}/primary_doc.xml`;

    await new Promise(r => setTimeout(r, SLEEP_MS));
    const xmlRes = await fetch(xmlUrl, { headers: { "User-Agent": SEC_UA } });
    if (!xmlRes.ok) continue;

    const xml = await xmlRes.text();
    // A surrogate key never appears in the XML: check the filing is this trust's instead (MA-DEC-HLD.UIT).
    if (keyCik ? !surrogateXmlMatches(xml, keyCik) : !xml.includes(series_id)) continue;

    const { done, nextOffset, budgetStopped, staleDeleted = 0 } = await storeHoldings(
      db, series_id, ticker, reportMonth, fileDate, xml, insertOffset, budget
    );

    // MA-DEC-PREFLIGHT R1: stopped before (or while) deleting stale rows. No key is saved, so the next visit is a
    // first visit again (it re-counts what is left); the run treats it as the write guard (no hold, no stall count).
    // MA-DEC-PREFLIGHT2 N4: staleDeleted (rows the first-visit delete removed) is passed up as progress on every path.
    if (budgetStopped) return { done: false, rows: 0, noFilings: false, budgetStopped: true, staleDeleted };

    if (done) {
      // Clear the resume offset key — this ETF/month is complete
      await db.prepare(
        `DELETE FROM holdings_pipeline_state WHERE key = ?`
      ).bind(offsetKey).run();
      return { done: true, rows: nextOffset - insertOffset, noFilings: false, staleDeleted };
    } else {
      // Save progress so the next cron cycle resumes from here
      await setPipelineState(db, offsetKey, nextOffset.toString());
      console.log(`${ticker} ${reportMonth}: inserted up to row ${nextOffset}, will resume next cycle`);
      return { done: false, rows: nextOffset - insertOffset, noFilings: false, staleDeleted };
    }
  }

  return { done: true, rows: 0, noFilings: false }; // all months skipped (complete, XML unavailable) — counts as complete for cursor purposes
}

// ── MA-DEC-HLD.UIT: CIK path for series-less trusts ───────────────────────────

// The MA-NOV-UIT surrogate key is 'C' + the trust's 10-digit CIK (uit-nport-load.mjs keyFor). Returns the CIK or null.
const SURROGATE_KEY_RE = /^C(\d{10})$/;
export function surrogateCik(seriesId) {
  const m = SURROGATE_KEY_RE.exec(typeof seriesId === 'string' ? seriesId : '');
  return m ? m[1] : null;
}

// NPORT-P filings of a surrogate-key trust from data.sec.gov/submissions/CIK##########.json (one subrequest, the
// same count as the EFTS search it replaces), shaped like EFTS hits so the per-month loop is unchanged. Only the
// feed's filings.recent block is read: no paging into filings.files (older filings; the loop uses the newest, D1a).
export async function nportHitsFromSubmissions(ticker, seriesId, etfCik, keyCik) {
  // The MA-NOV-UIT apply set etf_master.cik to this same CIK. A different value means the row moved: fail closed.
  if (etfCik != null && String(etfCik).trim() !== '' && parseInt(etfCik, 10) !== parseInt(keyCik, 10)) {
    throw new Error(`surrogate key ${seriesId} does not match etf_master.cik ${etfCik} for ${ticker}`);
  }
  const res = await fetch(`https://data.sec.gov/submissions/CIK${keyCik}.json`, {
    headers: { "User-Agent": SEC_UA, "Accept": "application/json" }
  });
  if (!res.ok) throw new Error(`EDGAR submissions fetch failed: ${res.status}`);
  const recent = (await res.json())?.filings?.recent;
  const forms = Array.isArray(recent?.form) ? recent.form : [];
  const hits = [];
  for (let i = 0; i < forms.length; i++) {
    if (forms[i] !== 'NPORT-P') continue;
    const adsh = recent.accessionNumber?.[i];
    const fileDate = recent.filingDate?.[i];
    if (!adsh || !fileDate) continue;
    hits.push({ _source: { adsh, file_date: fileDate, period_ending: recent.reportDate?.[i] || '', ciks: [keyCik] } });
  }
  return hits;
}

// A surrogate-key filing is used only if its genInfo regCik is the key's CIK and it carries no real series id
// (a real one means the trust now files under a series, which is a different key — never stored under this one).
export function surrogateXmlMatches(xml, keyCik) {
  const gi = (xml.match(/<(?:[\w-]+:)?genInfo>([\s\S]*?)<\/(?:[\w-]+:)?genInfo>/i) || [])[1] || '';
  const tag = (t) => {
    const m = gi.match(new RegExp(`<(?:[\\w-]+:)?${t}(?:\\s[^>]*)?>([^<]*)</(?:[\\w-]+:)?${t}>`, 'i'));
    return m ? m[1].trim() : null;
  };
  const regCik = tag('regCik');
  if (!regCik || !/^\d{1,10}$/.test(regCik) || parseInt(regCik, 10) !== parseInt(keyCik, 10)) return false;
  return !/^S\d{9}$/.test(tag('seriesId') || '');
}

// ── Parse & store ─────────────────────────────────────────────────────────────

// MA-DEC-HLD.DAYS: budget = { limit, day } — the run's weekday limit and counter date (default: now).
export async function storeHoldings(db, series_id, ticker, reportMonth, fileDate, xml, insertOffset = 0, budget = budgetFor()) {
  const DAILY_WRITE_LIMIT = budget.limit;
  // Lightweight tag extractor — text content only
  const getTag = (src, tag) => {
    const m = src.match(
      new RegExp(`<(?:[\\w-]+:)?${tag}(?:\\s[^>]*)?>([^<]*)</(?:[\\w-]+:)?${tag}>`, 'i')
    );
    return m ? m[1].trim() : null;
  };

  // ── Fund-level data ──
  const netAssets = parseFloat(getTag(xml, 'netAssets') || '0') || 0;
  const totAssets = parseFloat(getTag(xml, 'totAssets') || '0') || 0;
  const totLiabs  = parseFloat(getTag(xml, 'totLiabs')  || '0') || 0;
  const repPdEnd  = getTag(xml, 'repPdEnd') || '';

  // Monthly returns — rtn1/rtn2/rtn3 attributes on monthlyTotReturn elements
  const returnMatches = [...xml.matchAll(/rtn1="([^"]+)"/g)];
  const rtn1 = returnMatches[0] ? parseFloat(returnMatches[0][1]) : null;
  const rtn2Match = xml.match(/rtn2="([^"]+)"/);
  const rtn3Match = xml.match(/rtn3="([^"]+)"/);
  const rtn2 = rtn2Match ? parseFloat(rtn2Match[1]) : null;
  const rtn3 = rtn3Match ? parseFloat(rtn3Match[1]) : null;

  const derivativesFlag = xml.includes('<derivativeInfo>') ? 1 : 0;
  const lendingFlag     = xml.includes('<securityLending>') ? 1 : 0;

  // ── Parse holdings ──
  const holdingsRegex = /<(?:[\w-]+:)?invstOrSec(?:\s[^>]*)?>([\s\S]*?)<\/(?:[\w-]+:)?invstOrSec>/gi;
  const holdings = [];
  let match;

  while ((match = holdingsRegex.exec(xml)) !== null) {
    const block = match[1];

    const secName   = decodeXmlEntities(getTag(block, 'name') || getTag(block, 'title') || 'Unknown');
    const cusip     = getTag(block, 'cusip');
    const isinMatch = block.match(/isin\s+value="([^"]+)"/i);
    const isin      = isinMatch ? isinMatch[1] : null;
    const secTicker = getTag(block, 'ticker');
    const balance   = parseFloat(getTag(block, 'balance') || '0') || null;
    const valUSD    = parseFloat(getTag(block, 'valUSD')   || '0') || null;
    const pctVal    = parseFloat(getTag(block, 'pctVal')   || '0') || null;

    // Asset category — attribute format takes priority over child tag
    const assetCondMatch = block.match(
      /<(?:[\w-]+:)?assetConditional[^>]*\sassetCat="([^"]+)"/i
    );
    const assetCat = assetCondMatch
      ? assetCondMatch[1]
      : getTag(block, 'assetCat');

    const country    = getTag(block, 'invCountry');
    const restricted = getTag(block, 'isRestrictedSec') === 'Y' ? 1 : 0;

    holdings.push({
      security_name:   secName,
      cusip,
      isin,
      security_ticker: secTicker ? secTicker.toUpperCase() : null,
      position_value:  valUSD,
      weight_pct:      pctVal,
      shares:          balance,
      asset_cat:       assetCat || 'OTHER',
      issuer_country:  country,
      is_restricted:   restricted
    });
  }

  if (holdings.length === 0) return { done: true, nextOffset: 0 };

  // MA-DEC-HLD.COST (option 2, header-gated completion). Contract shared with every reader:
  //   a (series_id, report_month) is served only when its fund_snapshot_monthly header exists AND it has
  //   'complete' rows. The header is deleted FIRST on a (re-)fetch and written LAST, after every row is in,
  //   so a month without a header is invisible however many rows it has.
  // First run only (insertOffset === 0): delete the header, then any stale rows. On resume runs the header is
  // already absent and the rows are kept — skip both to save subrequests.
  // Review N4: both deletes are counted by the write guard (the rows DELETE costs ≈ 9 per deleted row).
  // MA-DEC-PREFLIGHT R1 (DAYS.REVIEW Q8): the stale-row delete is budget-checked and chunked. A killed invocation can
  // leave up to MAX_BATCHES_PER_RUN × 100 rows with no key and no header (≈ 79k writes at cap 88). The rows are counted
  // first (idx_holdings_series_month); then, before each ≤ ORPHAN_DELETE_CHUNK-row chunk, if writes today + the
  // chunk's rows × ORPHAN_DELETE_WRITES_PER_ROW reach the limit, stop (budgetStopped), and after each chunk the
  // guard is checked again. No key is saved on a stop, so the next visit is a first visit: it re-counts what is left.
  // The check is per chunk, not for all n rows at once: n × 10 for 8,800 rows is 88,000, over every day's limit, so
  // an all-at-once check would stop on that fund on every run for good.
  // MA-DEC-PREFLIGHT2 C3 (PREFLIGHT.REVIEW §3): the loop ends on a re-count, not on meta.changes (D1's self-reported
  // changes were wrong in MA-SEP-003/007). meta.changes only shortens a pass; after each pass the (series, month) COUNT
  // is re-run, and while it is > 0 another pass runs under the same per-chunk pre-check. A pass that leaves the count
  // where it was (nothing deleted) returns budgetStopped: never insert, never write a header, while stale rows remain.
  // N4: the rows actually deleted (first count − last count) are returned as staleDeleted, so a run that only deleted
  // reports progress (heartbeat detail.stale_rows_deleted) and is not judged frozen by Ops.
  let staleDeleted = 0;
  if (insertOffset === 0) {
    const countStale = async () => (await db.prepare(`
      SELECT COUNT(*) AS n FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ?
    `).bind(series_id, reportMonth).first())?.n || 0;
    const staleFirst = await countStale();
    let staleLeft = staleFirst;
    let writesSoFar = await getTodayWriteCount(db, budget.day);
    let pending = null;   // header delete rows_written, counted with the first chunk (null: not deleted yet)
    // A stop after at least one chunk re-counts, so staleDeleted is the true number (one read, stops only).
    const stopped = async () => {
      if (pending !== null) staleDeleted = staleFirst - await countStale();
      return { done: false, nextOffset: 0, budgetStopped: true, staleDeleted };
    };
    for (;;) {
      const passStart = staleLeft;
      for (;;) {
        const next = Math.min(staleLeft, ORPHAN_DELETE_CHUNK);
        if (writesSoFar + next * ORPHAN_DELETE_WRITES_PER_ROW >= DAILY_WRITE_LIMIT) {
          console.log(
            `[holdings-pipeline] Not deleting the next ${next} of ${staleLeft} stale rows of ${ticker} ${reportMonth} — ` +
            `${writesSoFar}/${DAILY_WRITE_LIMIT} writes today; budget-stopped, retried on a later run.`
          );
          return stopped();
        }
        if (pending === null) {
          const headerDel = await db.prepare(`
            DELETE FROM fund_snapshot_monthly WHERE series_id = ? AND report_month = ?
          `).bind(series_id, reportMonth).run();
          pending = headerDel?.meta?.rows_written || 0;
        }
        const rowsDel = await db.prepare(`
          DELETE FROM fund_holdings_monthly WHERE rowid IN (
            SELECT rowid FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ? LIMIT ${ORPHAN_DELETE_CHUNK}
          )
        `).bind(series_id, reportMonth).run();
        const changes = rowsDel?.meta?.changes || 0;
        writesSoFar = await incrementWriteCount(db, pending + (rowsDel?.meta?.rows_written || 0), budget.day);
        pending = 0;
        staleLeft -= changes;
        if (writesSoFar >= DAILY_WRITE_LIMIT) {
          console.log(
            `[holdings-pipeline] Daily write limit reached while deleting stale rows of ${ticker} ${reportMonth} ` +
            `(${writesSoFar}/${DAILY_WRITE_LIMIT}); budget-stopped, the rest is deleted on a later run.`
          );
          return stopped();
        }
        if (changes < ORPHAN_DELETE_CHUNK || staleLeft <= 0) break;
      }
      staleLeft = await countStale();   // C3: the re-count decides, not meta.changes
      if (staleLeft <= 0) break;
      if (staleLeft >= passStart) {
        console.log(
          `[holdings-pipeline] ${staleLeft} stale rows of ${ticker} ${reportMonth} still present after a delete pass that ` +
          `removed none — budget-stopped, nothing inserted; retried on a later run.`
        );
        return stopped();
      }
    }
    staleDeleted = staleFirst;
  }

  // Insert holdings[insertOffset..] in batches of D1_BATCH_SIZE (one subrequest per batch).
  // Rows are inserted as 'complete' (no per-row mark-complete UPDATE any more: −2 writes per row). They are
  // still never served early: every reader requires the header, which is written only after the last row.
  // Stop after MAX_BATCHES_PER_RUN batch calls: one fund's share of a run (MA-DEC-HLD.DAYS item 6; see the header).
  let batchesUsed = 0;
  let rowCursor = insertOffset;

  while (rowCursor < holdings.length && batchesUsed < MAX_BATCHES_PER_RUN) {
    const chunk = holdings.slice(rowCursor, rowCursor + D1_BATCH_SIZE);
    const batchResults = await db.batch(
      chunk.map(h =>
        db.prepare(`
          INSERT INTO fund_holdings_monthly
            (series_id, report_month, ticker, security_name, cusip, isin,
             security_ticker, position_value, weight_pct, shares,
             asset_cat, issuer_country, is_restricted, snapshot_status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'complete')
        `).bind(
          series_id, reportMonth, ticker,
          h.security_name, h.cusip, h.isin, h.security_ticker,
          h.position_value, h.weight_pct, h.shares,
          h.asset_cat, h.issuer_country, h.is_restricted
        )
      )
    );
    // FIXED 2026-07-25: was incrementing by chunk.length (logical rows),
    // not Cloudflare's actual billed rows_written. Confirmed empirically
    // that D1 meters ~9 rows_written per logical row on this table (index
    // maintenance + the snapshot_status update below), so the guard was
    // comparing the wrong unit against DAILY_WRITE_LIMIT and never tripped
    // until real usage was ~7x the free-tier daily cap. Sum the batch's own
    // reported meta.rows_written instead — same unit the cap is defined in.
    const realWritten = batchResults.reduce((sum, r) => sum + (r?.meta?.rows_written || 0), 0);
    const runningTotal = await incrementWriteCount(db, realWritten, budget.day);
    rowCursor += chunk.length;
    batchesUsed++;

    // FIXED 2 August 2026 (Fix 2 / MA-AUG-004): mid-loop write checkpoint —
    // the two existing guards (once per batch-of-ETFs, once per ETF) only
    // check headroom BEFORE a large ETF's insert loop starts. A single large
    // ETF (e.g. AGG, 13,186 rows) can still carry the day's total well past
    // DAILY_WRITE_LIMIT inside this while loop before either outer guard
    // ever runs again. Using the real ground-truth runningTotal returned by
    // incrementWriteCount() (same D1-metered meta.rows_written this file
    // already fixed once before, not an estimate) — stop immediately if the
    // limit is hit, leaving rowCursor short of holdings.length so the
    // existing done/nextOffset/offsetKey resume path (below) picks this
    // exact position back up next invocation. No data loss, no duplicate
    // inserts — this is the same resumable mechanism already used when
    // MAX_BATCHES_PER_RUN is hit, just triggered by a real budget check
    // instead of a fixed batch count.
    if (runningTotal >= DAILY_WRITE_LIMIT) {
      console.log(
        `[holdings-pipeline] Daily write limit reached mid-run (${runningTotal}/${DAILY_WRITE_LIMIT}) ` +
        `after batch ${batchesUsed} for ${ticker} ${reportMonth} — stopping at row ${rowCursor} of ` +
        `${holdings.length}. Will resume from this offset next invocation.`
      );
      break;
    }
  }

  const done = rowCursor >= holdings.length;

  // Known Issue 22.19 fix (2026-08-30 Known Issue 22.12 review): pre-check before
  // the mark-complete UPDATE, not just an after-the-fact count.
  //
  // ACTUAL FAILURE MODE (diagnosed this session, not just flagged): `done` is
  // computed purely from rowCursor vs holdings.length — it has no idea whether
  // the mid-loop budget checkpoint above just fired on this exact last batch.
  // When an ETF/month's FINAL insert batch (the one that makes rowCursor reach
  // holdings.length) is also the batch whose runningTotal crosses
  // DAILY_WRITE_LIMIT, the `if (runningTotal >= DAILY_WRITE_LIMIT) break;` above
  // fires, but `done` still evaluates true (rowCursor already reached the end),
  // so this UPDATE — which was never itself budget-checked, only counted after
  // — ran unconditionally immediately after the guard had just signaled the
  // day's budget was exhausted. This is the concrete mechanism, not a guess:
  // the guard's granularity is per-100-row-insert-batch, but this one
  // all-rows-at-once UPDATE sits entirely outside that granularity.
  //
  // Fix: check real current budget before issuing the UPDATE. If already at/over
  // limit, defer — return done:false with the same rowCursor (already at
  // holdings.length), so the resume path re-enters this exact function next cron
  // cycle, skips the insert while loop entirely (rowCursor is already at the
  // end), and retries just this mark-complete step once budget resets.
  //
  // MA-DEC-HLD.COST: the deferred step is now "legacy sweep + header write". Order (review M1): pre-check,
  // then the sweep, then the header — never the header before the sweep, or a resumed legacy month (rows
  // 0..k NULL from the old writer, k..end 'complete') would be served partial between the two statements, or
  // for good if the sweep failed. Review N4: the pre-check also needs headroom for the sweep itself
  // (2 writes per NULL row: the row + its idx_holdings_status_series_month entry).
  if (done) {
    const writesBeforeMarkComplete = await getTodayWriteCount(db, budget.day);
    // Legacy rows only (months the old writer left NULL); a month this writer inserted has none, ≈ 1 read.
    const legacy = await db.prepare(`
      SELECT COUNT(*) AS n FROM fund_holdings_monthly
      WHERE snapshot_status IS NULL AND series_id = ? AND report_month = ?
    `).bind(series_id, reportMonth).first();
    const legacyNull = legacy?.n || 0;
    if (writesBeforeMarkComplete >= DAILY_WRITE_LIMIT ||
        DAILY_WRITE_LIMIT - writesBeforeMarkComplete < 2 * legacyNull) {
      console.log(
        `[holdings-pipeline] Deferring header write for ${ticker} ${reportMonth} — ` +
        `${writesBeforeMarkComplete}/${DAILY_WRITE_LIMIT} writes today, legacy NULL rows ${legacyNull}; all ` +
        `${holdings.length} rows already inserted but the month stays unserved (no header) until budget resets.`
      );
      return { done: false, nextOffset: rowCursor, staleDeleted };
    }

    // Legacy sweep, before the header (M1). Only when the old writer left NULL rows in this month.
    if (legacyNull > 0) {
      const sweep = await db.prepare(`
        UPDATE fund_holdings_monthly SET snapshot_status = 'complete'
        WHERE snapshot_status IS NULL AND series_id = ? AND report_month = ?
      `).bind(series_id, reportMonth).run();
      await incrementWriteCount(db, sweep?.meta?.rows_written || 0, budget.day);
    }

    // All rows in and complete — write the header LAST. Only now does any reader serve the month.
    // Values are the ones parsed from this run's XML (as the old first-chunk write used).
    const headerWrite = await db.prepare(`
      INSERT OR REPLACE INTO fund_snapshot_monthly
        (series_id, report_month, ticker, net_assets, total_assets,
         total_liabilities, holdings_count, monthly_return_1,
         monthly_return_2, monthly_return_3, derivatives_flag,
         securities_lending_flag, filing_date, period_end)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      series_id, reportMonth, ticker, netAssets, totAssets,
      totLiabs, holdings.length, rtn1, rtn2, rtn3,
      derivativesFlag, lendingFlag, fileDate, repPdEnd
    ).run();
    await incrementWriteCount(db, headerWrite?.meta?.rows_written || 0, budget.day);
    console.log(`Stored all ${holdings.length} holdings for ${ticker} ${reportMonth}`);

    // AUM boundary check — downgrade sub-$200M ETFs after first successful ingestion
    if (netAssets > 0 && netAssets < 200_000_000) {
      await db.prepare(`
        UPDATE etf_master
        SET coverage_status = 'directory'
        WHERE series_id = ?
        AND LOWER(coverage_status) = 'deep'
      `).bind(series_id).run();
      console.log(
        `Downgraded ${series_id} to directory — ` +
        `net_assets ${netAssets} below $200M threshold`
      );
    }

    // v2: Update coverage_depth after successful ingestion
    // Runs once per ETF per ingestion cycle — never inside the holding-row insert loop
    try {
      const monthResult = await db.prepare(
        `SELECT COUNT(DISTINCT report_month) as month_count
         FROM fund_holdings_monthly
         WHERE series_id = ?`
      ).bind(series_id).first();

      const monthCount = monthResult?.month_count ?? 0;
      const coverageDepth = monthCount === 0 ? null
        : monthCount === 1 ? 1
        : monthCount < 6  ? 2
        : 3;

      if (coverageDepth !== null) {
        await db.prepare(
          `UPDATE etf_master SET coverage_depth = ? WHERE series_id = ?`
        ).bind(coverageDepth, series_id).run();
      }
    } catch (err) {
      // Non-fatal: log and continue. coverage_depth will be corrected on next run.
      console.error(`coverage_depth update failed for ${series_id}:`, err.message);
    }
  } else {
    console.log(`${ticker} ${reportMonth}: inserted rows ${insertOffset}–${rowCursor - 1} of ${holdings.length} (budget exhausted)`);
  }

  return { done, nextOffset: rowCursor, staleDeleted };
}

// ── Phase readiness cache ─────────────────────────────────────────────────────

/**
 * Computes phase readiness metrics and writes them to holdings_pipeline_state.
 * Called once per cron run after ingestion completes. Non-fatal.
 */
async function refreshPhaseReadinessCache(env) {
  const db = env.DB;
  try {
    const existingCache = await db.prepare(
      'SELECT value FROM holdings_pipeline_state WHERE key = ?'
    ).bind('phase_readiness_cache').first();

    let cachedMaxMonth = null;
    if (existingCache) {
      try {
        const parsed = JSON.parse(existingCache.value);
        const computedAt = new Date(parsed.computedAt);
        const ageHours = (Date.now() - computedAt.getTime()) / 3600000;
        if (ageHours < 6) {
          cachedMaxMonth = parsed.pipeline?.maxEtfsInSingleMonth ?? null;
        }
      } catch(e) {}
    }

    const [pctRow, twoMonthRow, maxMonthRow, deepRow] = await Promise.all([
      db.prepare(`
        SELECT
          ROUND(100.0 * COUNT(CASE WHEN coverage_depth >= 1 THEN 1 END) / COUNT(*), 1) as pct
        FROM etf_master WHERE coverage_status = 'deep'
      `).first(),

      db.prepare(`
        SELECT COUNT(*) as cnt FROM etf_master
        WHERE coverage_depth >= 2
      `).first(),

      cachedMaxMonth !== null
        ? Promise.resolve({ max_cnt: cachedMaxMonth })
        : db.prepare(`
            SELECT MAX(cnt) as max_cnt FROM (
              SELECT report_month, COUNT(DISTINCT series_id) as cnt
              FROM fund_holdings_monthly
              GROUP BY report_month
            )
          `).first(),

      db.prepare(`
        SELECT COUNT(*) as cnt FROM etf_master WHERE coverage_status = 'deep'
      `).first()
    ]);

    const summary = {
      status: 'ok',
      stale: false,
      pipeline: {
        holdingsCompletePct: pctRow?.pct ?? 0,
        etfsWith2PlusMonths: twoMonthRow?.cnt ?? 0,
        maxEtfsInSingleMonth: maxMonthRow?.max_cnt ?? 0
      },
      phases: {
        B: {
          name: 'ETF Briefing Narrative Intelligence',
          requiredEtfsWith2PlusMonths: 20,
          currentEtfsWith2PlusMonths: twoMonthRow?.cnt ?? 0,
          ready: (twoMonthRow?.cnt ?? 0) >= 20
        },
        C: {
          name: 'Flow Pressure Index',
          requiredEtfsWith2PlusMonths: 10,
          currentEtfsWith2PlusMonths: twoMonthRow?.cnt ?? 0,
          ready: (twoMonthRow?.cnt ?? 0) >= 10
        },
        D: {
          name: 'Implied Conviction View',
          requiredDeepEtfs: 100,
          currentDeepEtfs: deepRow?.cnt ?? 0,
          ready: (deepRow?.cnt ?? 0) >= 100
        },
        E: {
          name: 'ETF DNA Fingerprint',
          requiredEtfsInSingleMonth: 150,
          currentMaxEtfsInSingleMonth: maxMonthRow?.max_cnt ?? 0,
          ready: (maxMonthRow?.max_cnt ?? 0) >= 150
        }
      },
      computedAt: new Date().toISOString()
    };

    await db.prepare(
      `INSERT OR REPLACE INTO holdings_pipeline_state (key, value)
       VALUES ('phase_readiness_cache', ?)`
    ).bind(JSON.stringify(summary)).run();

  } catch (err) {
    console.error('Phase readiness cache refresh failed:', err.message);
    // Non-fatal: pipeline continues
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function setPipelineState(db, key, value) {
  await db.prepare(`
    INSERT OR REPLACE INTO holdings_pipeline_state (key, value, updated_at)
    VALUES (?, ?, datetime('now'))
  `).bind(key, String(value)).run();
}

// ── Write budget tracking ─────────────────────────────────────────────────────

async function getTodayWriteCount(db, today = new Date().toISOString().slice(0, 10)) {
  const key = WRITE_COUNTER_PREFIX + today;
  const row = await db.prepare(
    'SELECT value FROM holdings_pipeline_state WHERE key = ?'
  ).bind(key).first();
  return row ? parseInt(row.value || '0', 10) : 0;
}

async function incrementWriteCount(db, count, today = new Date().toISOString().slice(0, 10)) {
  const key = WRITE_COUNTER_PREFIX + today;
  const current = await getTodayWriteCount(db, today);
  const newTotal = current + count;
  await db.prepare(
    `INSERT INTO holdings_pipeline_state (key, value)
     VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).bind(key, String(newTotal)).run();
  // FIXED 2 August 2026 (Fix 2 / MA-AUG-004, Architect review completed):
  // returns the post-increment running total so callers can check it
  // immediately without a second read — see storeHoldings()'s insert loop
  // below, the mid-loop checkpoint this was added for.
  return newTotal;
}

// FIXED 3 August 2026 (MA-AUG-002 follow-up, safety-net audit): this Worker
// never had a hold_all_jobs kill switch — a real, pre-existing gap found
// while double-checking every D1-writing pipeline before resuming work after
// the 2 August incident. holdings-pipeline.js has the largest observed write
// multiplier of any pipeline (~9x on fund_holdings_monthly) and runs
// autonomously on a weekly cron, so of everything audited, this was the
// worst place to be missing the same emergency stop entities-seed.js,
// entities-enrich.js, and entities-figi.js already had.
async function checkHold(db) {
  const row = await db.prepare(
    `SELECT value FROM holdings_pipeline_state WHERE key = 'hold_all_jobs'`
  ).first();
  return row?.value === 'true';
}

// ── Universe changes pre-computation ─────────────────────────────────────────

async function computeUniverseChanges(db) {
  // FLOW STEP A — Count ETFs with 2+ months (cheap indexed query)
  const countRow = await db.prepare(`
    SELECT COUNT(DISTINCT series_id) as cnt
    FROM (
      SELECT series_id
      FROM fund_holdings_monthly
      WHERE snapshot_status = 'complete'
      GROUP BY series_id
      HAVING COUNT(DISTINCT report_month) >= 2
    )
  `).first();

  const currentCount = countRow?.cnt || 0;

  if (currentCount === 0) {
    const cached = await db.prepare(
      'SELECT value FROM holdings_pipeline_state WHERE key = ?'
    ).bind('universe_month_pair_cache').first();

    if (cached) {
      try {
        const cacheData = JSON.parse(cached.value);
        if (cacheData.etf_count === 0) {
          console.log('Universe changes: no ETF has 2 months yet (cached)');
          return;
        }
      } catch(e) {}
    }

    await db.prepare(
      'INSERT INTO holdings_pipeline_state (key, value) VALUES (?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    ).bind(
      'universe_month_pair_cache',
      JSON.stringify({
        etf_count: 0,
        cached_at: new Date().toISOString()
      })
    ).run();

    console.log('Universe changes: no ETF has 2 months yet — cached');
    return;
  }

  // FLOW STEP B — Check cache in holdings_pipeline_state
  const cacheRow = await db.prepare(
    `SELECT value FROM holdings_pipeline_state WHERE key = 'universe_month_pair_cache'`
  ).first();

  let currentMonth, previousMonth;

  if (cacheRow) {
    try {
      const cacheData = JSON.parse(cacheRow.value);
      if (cacheData.etf_count === currentCount) {
        // Cache is valid — ETF count unchanged, use cached pair
        currentMonth  = cacheData.current_month;
        previousMonth = cacheData.previous_month;
        console.log(`Universe changes: using cached month pair ${currentMonth} vs ${previousMonth} (${currentCount} ETFs)`);
      }
    } catch (_) { /* corrupt cache — fall through to rediscovery */ }
  }

  // FLOW STEP C — Discover best month pair (only on cache miss or count change)
  if (!currentMonth) {
    const pairResult = await db.prepare(`
      SELECT
        h1.report_month as current_month,
        h2.report_month as previous_month,
        COUNT(DISTINCT h1.series_id) as etf_count
      FROM fund_holdings_monthly h1
      JOIN fund_holdings_monthly h2
        ON h2.series_id = h1.series_id
        AND h2.snapshot_status = 'complete'
        AND h2.report_month = (
          SELECT MAX(f.report_month)
          FROM fund_holdings_monthly f
          WHERE f.series_id = h1.series_id
          AND f.snapshot_status = 'complete'
          AND f.report_month < h1.report_month
        )
      WHERE h1.snapshot_status = 'complete'
      AND h1.report_month = (
        SELECT MAX(f2.report_month)
        FROM fund_holdings_monthly f2
        WHERE f2.series_id = h1.series_id
        AND f2.snapshot_status = 'complete'
      )
      GROUP BY h1.report_month, h2.report_month
      ORDER BY etf_count DESC
      LIMIT 1
    `).first();

    if (!pairResult) {
      console.log('Universe changes: month pair discovery returned no result');
      return;
    }

    currentMonth  = pairResult.current_month;
    previousMonth = pairResult.previous_month;

    // Save discovered pair to cache
    await db.prepare(
      `INSERT INTO holdings_pipeline_state (key, value)
       VALUES ('universe_month_pair_cache', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).bind(JSON.stringify({
      current_month:  currentMonth,
      previous_month: previousMonth,
      etf_count:      currentCount,
      cached_at:      new Date().toISOString()
    })).run();

    console.log(`Universe changes: discovered and cached month pair ${currentMonth} vs ${previousMonth} for ${currentCount} ETFs`);
  }

  // FLOW STEP D — Idempotency check
  const existing = await db.prepare(`
    SELECT id FROM universe_changes_monthly
    WHERE current_month = ? AND previous_month = ?
    LIMIT 1
  `).bind(currentMonth, previousMonth).first();

  if (existing) {
    console.log(`Universe changes: already computed for this pair — skipping`);
    return;
  }

  // FLOW STEP E — Run computation (unchanged from original implementation)

  // new_positions: securities in current month NOT in previous month (by CUSIP)
  const { results: newPositions } = await db.prepare(`
    SELECT security_name, cusip, security_ticker, asset_cat,
      COUNT(DISTINCT series_id) as fund_count,
      SUM(weight_pct)           as total_weight,
      AVG(weight_pct)           as avg_weight,
      NULL                      as total_change
    FROM fund_holdings_monthly
    WHERE report_month = ?
      AND weight_pct > 0
      AND snapshot_status = 'complete'
      AND cusip IS NOT NULL
      AND cusip != '000000000'
      AND cusip NOT IN (
        SELECT cusip FROM fund_holdings_monthly
        WHERE report_month = ?
          AND weight_pct > 0
          AND snapshot_status = 'complete'
          AND cusip IS NOT NULL
          AND cusip != '000000000'
      )
    GROUP BY security_name, cusip
    ORDER BY fund_count DESC, total_weight DESC
    LIMIT 50
  `).bind(currentMonth, previousMonth).all();

  // Step D — exited_positions: securities in previous month NOT in current month (by CUSIP)
  const { results: exitedPositions } = await db.prepare(`
    SELECT security_name, cusip, security_ticker, asset_cat,
      COUNT(DISTINCT series_id) as fund_count,
      SUM(weight_pct)           as total_weight,
      AVG(weight_pct)           as avg_weight,
      NULL                      as total_change
    FROM fund_holdings_monthly
    WHERE report_month = ?
      AND weight_pct > 0
      AND snapshot_status = 'complete'
      AND cusip IS NOT NULL
      AND cusip != '000000000'
      AND cusip NOT IN (
        SELECT cusip FROM fund_holdings_monthly
        WHERE report_month = ?
          AND weight_pct > 0
          AND snapshot_status = 'complete'
          AND cusip IS NOT NULL
          AND cusip != '000000000'
      )
    GROUP BY security_name, cusip
    ORDER BY fund_count DESC, total_weight DESC
    LIMIT 50
  `).bind(previousMonth, currentMonth).all();

  // Step E — top_increases: weight grew from previous to current month (CUSIP join only)
  const { results: topIncreases } = await db.prepare(`
    SELECT c.security_name, c.cusip, c.security_ticker, c.asset_cat,
      COUNT(DISTINCT c.series_id)       as fund_count,
      SUM(c.weight_pct)                 as total_weight,
      AVG(c.weight_pct)                 as avg_weight,
      SUM(c.weight_pct - p.weight_pct)  as total_change
    FROM fund_holdings_monthly c
    JOIN fund_holdings_monthly p
      ON p.series_id    = c.series_id
      AND p.report_month = ?
      AND p.cusip        = c.cusip
      AND p.cusip IS NOT NULL
      AND p.cusip != '000000000'
    WHERE c.report_month      = ?
      AND c.weight_pct        > p.weight_pct
      AND c.snapshot_status   = 'complete'
    GROUP BY c.security_name, c.cusip
    ORDER BY total_change DESC
    LIMIT 50
  `).bind(previousMonth, currentMonth).all();

  // Step F — top_decreases: weight fell from previous to current month (CUSIP join only)
  const { results: topDecreases } = await db.prepare(`
    SELECT c.security_name, c.cusip, c.security_ticker, c.asset_cat,
      COUNT(DISTINCT c.series_id)       as fund_count,
      SUM(c.weight_pct)                 as total_weight,
      AVG(c.weight_pct)                 as avg_weight,
      SUM(c.weight_pct - p.weight_pct)  as total_change
    FROM fund_holdings_monthly c
    JOIN fund_holdings_monthly p
      ON p.series_id    = c.series_id
      AND p.report_month = ?
      AND p.cusip        = c.cusip
      AND p.cusip IS NOT NULL
      AND p.cusip != '000000000'
    WHERE c.report_month      = ?
      AND c.weight_pct        < p.weight_pct
      AND c.snapshot_status   = 'complete'
    GROUP BY c.security_name, c.cusip
    ORDER BY total_change ASC
    LIMIT 50
  `).bind(previousMonth, currentMonth).all();

  // Step G — write all results to universe_changes_monthly in one batch
  const computedAt = new Date().toISOString();
  const allRows = [
    ...(newPositions  || []).map(r => ({ ...r, change_type: 'new_position' })),
    ...(exitedPositions || []).map(r => ({ ...r, change_type: 'exited' })),
    ...(topIncreases  || []).map(r => ({ ...r, change_type: 'increased' })),
    ...(topDecreases  || []).map(r => ({ ...r, change_type: 'decreased' })),
  ];

  if (allRows.length === 0) {
    console.log('computeUniverseChanges: no rows to insert (no matching securities between months)');
    return;
  }

  // Insert in chunks of D1_BATCH_SIZE to respect D1 batch ceiling
  for (let i = 0; i < allRows.length; i += D1_BATCH_SIZE) {
    const chunk = allRows.slice(i, i + D1_BATCH_SIZE);
    await db.batch(
      chunk.map(r =>
        db.prepare(`
          INSERT OR IGNORE INTO universe_changes_monthly
            (computed_at, current_month, previous_month, change_type,
             security_name, cusip, security_ticker, asset_cat,
             fund_count, total_weight, avg_weight, total_change)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          computedAt, currentMonth, previousMonth, r.change_type,
          r.security_name || null, r.cusip || null,
          r.security_ticker || null, r.asset_cat || null,
          r.fund_count || 0, r.total_weight || 0,
          r.avg_weight || 0, r.total_change || null
        )
      )
    );
  }

  console.log(`computeUniverseChanges: inserted ${allRows.length} rows for ${previousMonth} → ${currentMonth}`);
}

// MA-OCT-002b B2/B3: the run summary → one contract-v1 end event (detail ≤ 2 KB: ≤ 20 per_etf entries).
export function holdingsEvent(r) {
  if (!r) return ['success', {}];
  if (r.skipped) return ['skipped', { detail: { reason: r.skipped, ...(r.writes_today != null ? { metrics: { writes_today: r.writes_today, ...(r.limit != null ? { write_limit: r.limit } : {}) } } : {}) } }];
  const metrics = { errors: r.errors, total_etfs: r.total, writes_today_before: r.writes_today, ...(r.limit != null ? { write_limit: r.limit } : {}) };
  if (r.writes_today_after != null) { metrics.writes_today_after = r.writes_today_after; metrics.rows_written_run = r.writes_today_after - r.writes_today; }
  return [r.completed < r.attempted ? 'partial' : 'success', {
    items_attempted: r.attempted, items_progressed: r.completed,
    ...(r.writes_today_after != null ? { rows_written: Math.max(0, r.writes_today_after - r.writes_today) } : {}),
    cursor: { before: String(r.offset), after: r.complete ? `complete:${r.total}` : String(r.offset_after) },
    detail: { per_etf: r.per_etf.slice(0, 20), ...(r.next ? { next: r.next.slice(0, 20) } : {}), metrics, ...(r.complete ? { pass_complete: true } : {}),
              // MA-DEC-HLD.CURSOR (inside detail only; bounded so detail stays ≤ 2 KB): held fund, stall, no-filing funds, cursor fallback.
              ...(r.held ? { held: r.held } : {}), ...(r.stalled ? { stalled: r.stalled } : {}),
              ...(r.no_filings && r.no_filings.length ? { no_filings: r.no_filings.slice(0, 20) } : {}),
              ...(r.cursor_fallback ? { cursor_fallback: r.cursor_fallback } : {}),
              // MA-DEC-HLD.DAYS: tier funds started this run (≤ TIER_MAX_PER_RUN tickers).
              ...(r.tier && r.tier.length ? { tier: r.tier.slice(0, TIER_MAX_PER_RUN) } : {}),
              // MA-DEC-PREFLIGHT2 N4: stale rows deleted this run (> 0 only); Ops counts it as progress (not frozen).
              ...(r.stale_rows_deleted > 0 ? { stale_rows_deleted: r.stale_rows_deleted } : {}) } }];
}
