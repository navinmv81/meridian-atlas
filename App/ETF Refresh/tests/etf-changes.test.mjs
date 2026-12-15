// MA-DEC-ETF.CHANGES — /api/etf-changes, /api/etf-overlap and /api/etf-compare read each fund-month once (bounded),
// answer exactly as 1d58e8f did, and refuse a month over DIFF_MAX_ROWS with a plain reason.
// Real src/index.js fetch handler over node:sqlite on the live index set (fixture: tests/fixtures/etf-changes/).
//   node --test --no-warnings "App/ETF Refresh/tests/etf-changes.test.mjs"
//   PROXY_SRC=<another index.js> runs the same checks against that copy (mutation check: 1d58e8f must fail).
//   Full-size measurement (old vs new rows read, JSON diff, timings): tests/fixtures/etf-changes/measure.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildFixture, monthCounts, call, ROUTE_CALLS } from './fixtures/etf-changes/fixture.mjs';
import { loadProxy } from './load-proxy.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');
const { worker } = await loadProxy(SRC);   // MA-DEC-DIFF.BUILD: kill switches on for the feature checks (shipped default: off)
const oldWorker = (await import(pathToFileURL(path.join(HERE, 'fixtures/etf-changes/index-1d58e8f.js')).href)).default;

const CAP = 20000;
const BIG = { ticker: 'BIG', series: 'S000088888', size: CAP + 400, unscaled: true };   // both months > CAP
const DB = buildFixture(':memory:', { scale: 0.1, extra: [BIG] });
const N = Object.fromEntries(monthCounts(DB).map((r) => [`${r.ticker} ${r.report_month}`, r.n]));
const DIFF_RE = /\bWITH (cur|ha|h) AS MATERIALIZED\b/;   // MA-DEC-DIFF.BUILD: Compare's per-fund statement reads month h

test('fixture: the edge cases are present (scaled 0.1; BIG over the cap)', () => {
  const q = (sql) => DB.prepare(sql).get();
  const e = q(`SELECT SUM(cusip IS NULL) nul, SUM(cusip = '000000000') z, SUM(cusip = '') e, SUM(security_name IS NULL) nn,
               SUM(weight_pct <= 0) w0, SUM(issuer_country IS NULL) nc FROM fund_holdings_monthly`);
  for (const [k, v] of Object.entries(e)) assert.ok(v > 0, `${k} present`);
  assert.ok(q(`SELECT COUNT(*) n FROM (SELECT 1 FROM fund_holdings_monthly GROUP BY series_id, report_month, cusip HAVING COUNT(*) > 1)`).n > 0, 'duplicate CUSIPs in a month');
  assert.ok(N['BIG 2026-05'] > CAP && N['BIG 2026-06'] > CAP);
  assert.ok(N['BND 2026-06'] > 1500 && N['SML 2026-06'] < 50);
});

test('old vs new: byte-identical JSON for every route call on the fixture (1d58e8f is the reference)', async () => {
  for (const p of ROUTE_CALLS) {
    const [o, n] = [await call(oldWorker, DB, p), await call(worker, DB, p)];
    assert.equal(n.status, o.status, p);
    assert.equal(n.text, o.text, `${p}: JSON differs from 1d58e8f`);
  }
});

test('old vs new: tie order (equal weights, equal weight changes, equal country sums) is 1d58e8f\'s', async () => {
  const db = buildFixture(':memory:', { only: [] });
  db.exec(`INSERT INTO etf_master (ticker, name, series_id) VALUES ('TA', 'Tie A', 'STA'), ('TB', 'Tie B', 'STB')`);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, security_ticker, weight_pct,
    position_value, asset_cat, issuer_country, snapshot_status) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'EC', ?, 'complete')`);
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count, filing_date) VALUES (?, ?, ?, 12, ?)`);
  const names = ['N3', 'N1', null, 'N2', 'N5', 'N4', 'N1', 'N6', 'N0', 'N7', 'N8', 'N9'];
  const ctry = ['BB', 'AA', 'CC', 'AA', 'BB', 'CC', 'DD', 'DD', 'EE', 'EE', 'FF', 'FF'];
  names.forEach((n, i) => {
    const cusip = i % 4 === 2 ? null : i % 4 === 3 ? '000000000' : `CU${i}`.padEnd(9, '0');
    hold.run('STA', '2026-05', 'TA', n, cusip, n, 1, ctry[i]);
    hold.run('STA', '2026-06', 'TA', n, cusip, n, 2, ctry[i]);
    hold.run('STB', '2026-06', 'TB', n, cusip, n, 2, ctry[(i + 3) % 12]);
  });
  for (const [s, t, m] of [['STA', 'TA', '2026-05'], ['STA', 'TA', '2026-06'], ['STB', 'TB', '2026-06']]) snap.run(s, m, t, `${m}-28`);
  for (const p of ['/api/etf-changes?symbol=TA', '/api/etf-overlap?a=TA&b=TB', '/api/etf-overlap?a=TB&b=TA', '/api/etf-compare?symbols=TA,TB,TA']) {
    const [o, n] = [await call(oldWorker, db, p), await call(worker, db, p)];
    assert.equal(n.text, o.text, `${p}: JSON differs from 1d58e8f`);
  }
  const r = await call(worker, db, '/api/etf-changes?symbol=TA');
  assert.ok(r.body.weight_changes.length > 3 && new Set(r.body.weight_changes.map((w) => w.weight_change)).size === 1, 'all weight changes tie');
});

// MA-DEC-DIFF.BUILD: Changes and Overlap send one bounded statement; Compare sends one per fund plus one per pair, all in
// ONE db.batch() (D1's 5-term compound limit), so each Compare month is read once per statement that uses it.
const funds = (p) => new URL(`https://x${p}`).searchParams.get('symbols')?.split(',').length || 0;
test('bounded statements per call (Compare: one batch, one per fund + one per pair): months read from idx_holdings_series_month, no scan, no correlated subquery', async () => {
  for (const p of ROUTE_CALLS) {
    const r = await call(worker, DB, p);
    const diffs = r.calls.filter((c) => DIFF_RE.test(c.sql));
    const k = funds(p);
    assert.equal(diffs.length, k ? k + (k * (k - 1)) / 2 : 1, `${p}: bounded statements`);
    if (k) assert.ok(diffs.every((c) => c.batch === diffs[0].batch && c.batch > 0), `${p}: one db.batch()`);
    const holdingsReads = r.calls.filter((c) => /fund_holdings_monthly/.test(c.sql) && !DIFF_RE.test(c.sql) && !/fund_snapshot_monthly s\b/.test(c.sql));
    assert.deepEqual(holdingsReads.map((c) => c.sql.slice(0, 80)), [], `${p}: no other statement reads holdings rows`);
    let pairStatements = 0;
    for (const d of diffs) {
      const plan = DB.prepare(`EXPLAIN QUERY PLAN ${d.sql}`).all(...d.params).map((x) => x.detail);
      const fhm = plan.filter((x) => /fund_holdings_monthly/.test(x));
      assert.ok(fhm.length > 0 && fhm.every((x) => /^SEARCH fund_holdings_monthly USING INDEX idx_holdings_series_month \(series_id=\? AND report_month=\?\)$/.test(x)), `${p}: ${fhm.join(' | ')}`);
      assert.ok(!plan.some((x) => /^SCAN fund_holdings_monthly|CORRELATED/.test(x)), `${p}: ${plan.join(' | ')}`);
      assert.ok(!plan.some((x) => /idx_holdings_cusip/.test(x)), `${p}: idx_holdings_cusip (January drop list) not used`);
      if (!/ y ON y\./.test(d.sql)) continue;   // statements with pair joins (all but Compare's per-fund ones)
      pairStatements++;
      const ys = plan.filter((x) => /^(SCAN|SEARCH) y\b/.test(x));   // the matched month in every pair join
      assert.ok(ys.length >= 2 && ys.every((x) => /^SEARCH y USING AUTOMATIC (PARTIAL )?COVERING INDEX \((cusip|security_name)=\?\)$/.test(x)), `${p}: pair joins by lookup, never a nested scan — ${ys.join(' | ')}`);
      // anti-joins (Changes): key lookups on the materialised key sets, never a scan per row
      const keys = plan.filter((x) => /^(SCAN|SEARCH) (cur|prv)_[cn]\b/.test(x));
      assert.ok(keys.every((x) => /^SEARCH (cur|prv)_[cn] USING AUTOMATIC COVERING INDEX \(k=\?\)/.test(x)), `${p}: anti-joins by lookup — ${keys.join(' | ')}`);
      if (/etf-changes/.test(p)) assert.equal(keys.length, 4, `${p}: four anti-join lookups`);
    }
    assert.equal(pairStatements, k ? (k * (k - 1)) / 2 : 1, `${p}: pair statements`);
  }
});

// Rows visited per call, measured with the sqlite3 shell's .scanstats (same method as measure.mjs).
const hasCli = (() => { try { execFileSync('sqlite3', ['-version']); return true; } catch { return false; } })();
test('rows read per call ≤ 2 × (rows of the months read; Compare: k × its months) + 100 (persistent b-tree rows, .scanstats; local, unmeasured on D1)', { skip: !hasCli && 'sqlite3 shell not found' }, async () => {
  const fs = await import('node:fs'); const os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'etf-changes-')), file = path.join(dir, 'f.db');
  const fdb = buildFixture(file, { scale: 0.1 });
  const lit = (v) => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : `"'${String(v).replaceAll("'", "''")}'"`);   // shell unquotes first
  const persistent = (sql, params) => execFileSync('sqlite3', [file], { input: ['.scanstats on', ...params.map((v, i) => `.parameter set ?${i + 1} ${lit(v)}`), `${sql};`].join('\n') })
    .toString().split('\n').filter((l) => /\(loops=\d+ rows=\d+\)/.test(l) && /USING (COVERING )?INDEX (idx_|sqlite_autoindex_)|PRIMARY KEY/.test(l) && !/AUTOMATIC/.test(l))
    .reduce((s, l) => s + Number(l.match(/rows=(\d+)\)/)[1]), 0);
  const n = Object.fromEntries(monthCounts(fdb).map((r) => [`${r.ticker} ${r.report_month}`, r.n]));
  for (const p of ROUTE_CALLS) {
    const u = new URL(`https://x${p}`);
    const months = u.pathname === '/api/etf-changes' ? n[`${u.searchParams.get('symbol')} 2026-05`] + n[`${u.searchParams.get('symbol')} 2026-06`]
      : (u.searchParams.get('symbols')?.split(',') || [u.searchParams.get('a'), u.searchParams.get('b')]).reduce((s, t) => s + n[`${t} 2026-06`], 0)
        * Math.max(1, funds(p));   // MA-DEC-DIFF.BUILD: Compare reads each month in its fund statement and in each of its k − 1 pairs
    const r = await call(worker, fdb, p);
    const rows = r.calls.reduce((s, c) => s + persistent(c.sql, c.params), 0);
    assert.ok(rows >= months, `${p}: ${rows} rows counted for ${months} month rows — the counter must see each month read`);
    assert.ok(rows <= 2 * months + 100,`${p}: ${rows} rows read for ${months} month rows`);
  }
  fdb.close(); fs.rmSync(dir, { recursive: true });
});

test('guard: a month over 20,000 rows is not compared — existing fields, too_large + plain reason; the read stops at 20,001', async () => {
  let r = await call(worker, DB, '/api/etf-changes?symbol=BIG');
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body).slice(0, 7), ['ticker', 'name', 'current_month', 'previous_month', 'new_positions', 'exited_positions', 'weight_changes']);
  assert.deepEqual([r.body.new_positions, r.body.exited_positions, r.body.weight_changes], [[], [], []]);
  assert.equal(r.body.too_large, true);
  assert.equal(r.body.limit, CAP);
  assert.match(r.body.reason, /^BIG has more than 20,000 holdings in a month — too many to compare here\.$/);
  const stmt = r.calls.find((c) => DIFF_RE.test(c.sql));
  const z = DB.prepare(stmt.sql).all(...stmt.params).find((x) => x.k === 'z');
  assert.deepEqual([z.a, z.b], [CAP + 1, CAP + 1], 'each month CTE stopped at the limit + 1');

  r = await call(worker, DB, '/api/etf-overlap?a=BND&b=BIG');
  assert.equal(r.status, 200);
  assert.equal(r.body.too_large, true);
  assert.equal(r.body.error, r.body.reason, 'ma-etf.js shows data.error');
  assert.match(r.body.reason, /^BIG has more than 20,000 holdings/);
  assert.deepEqual([r.body.shared_holdings, r.body.country_overlap, r.body.shared_count, r.body.overlap_pct], [[], [], 0, 0]);
  assert.deepEqual([r.body.total_weight_a, r.body.total_weight_b], [0, 0]);

  r = await call(worker, DB, '/api/etf-compare?symbols=BND,BIG,AGG');
  const [bnd, big, agg] = r.body.etfs;
  assert.equal(big.too_large, true);
  assert.deepEqual([big.top10, big.countries, big.concentration], [[], [], null]);
  assert.ok(bnd.top10.length === 10 && agg.top10.length === 10 && !bnd.too_large && !agg.too_large, 'the other funds are still answered');
  assert.deepEqual(r.body.overlap_scores.map((o) => `${o.ticker_a}-${o.ticker_b}`), ['BND-AGG'], 'pairs with BIG are not compared');
  const ref = await call(worker, DB, '/api/etf-compare?symbols=BND,AGG');
  assert.deepEqual(r.body.overlap_scores, ref.body.overlap_scores);
});

test('guard boundary: exactly 20,000 rows is compared', async () => {
  const db = buildFixture(':memory:', { only: ['EDGE'], extra: [{ ticker: 'EDGE', series: 'S000077777', size: CAP, unscaled: true }] });
  for (const m of ['2026-05', '2026-06']) {   // trim both months to exactly CAP rows
    db.prepare(`DELETE FROM fund_holdings_monthly WHERE id IN (SELECT id FROM fund_holdings_monthly WHERE series_id = 'S000077777' AND report_month = ? ORDER BY id DESC LIMIT
      (SELECT COUNT(*) - ${CAP} FROM fund_holdings_monthly WHERE series_id = 'S000077777' AND report_month = ?))`).run(m, m);
  }
  assert.deepEqual(monthCounts(db).map((r) => r.n), [CAP, CAP]);
  const r = await call(worker, db, '/api/etf-changes?symbol=EDGE');
  assert.equal(r.body.too_large, undefined);
  assert.ok(r.body.new_positions.length > 0 && r.body.weight_changes.length > 0);
});
