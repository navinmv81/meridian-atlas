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

// MA-DEC-DIFF.SWITCHON: DIFF_MAX_ROWS = 700 (DML-1218-7, MEASURE v8 §6) — was 20,000 (placeholder); this suite follows
// the new value. Two fixtures: IN (scale 0.035, every month ≤ 700: BND 640/665) proves byte equality with 1d58e8f for
// every call within the limit; DB (scale 0.04: BND 731/759 over, AGG/MBB/SML within; BIG = 1,100 rows) proves that
// every call touching a month over the limit is too_large and every part within it still equals 1d58e8f.
const CAP = 700;
const BIG = { ticker: 'BIG', series: 'S000088888', size: CAP + 400, unscaled: true };   // both months > CAP
const IN = buildFixture(':memory:', { scale: 0.035 });
const DB = buildFixture(':memory:', { scale: 0.04, extra: [BIG] });
const counts = (db) => Object.fromEntries(monthCounts(db).map((r) => [`${r.ticker} ${r.report_month}`, r.n]));
const N = counts(DB), NIN = counts(IN);
const DIFF_RE = /\bWITH (cur|ha|h) AS MATERIALIZED\b/;   // MA-DEC-DIFF.BUILD: Compare's per-fund statement reads month h
// The fund-months a call compares: Changes its two months; Overlap and Compare each symbol's newest (2026-06).
const callMonths = (p) => {
  const u = new URL(`https://x${p}`);
  if (u.pathname === '/api/etf-changes') return [`${u.searchParams.get('symbol')} 2026-05`, `${u.searchParams.get('symbol')} 2026-06`];
  return (u.searchParams.get('symbols')?.split(',') || [u.searchParams.get('a'), u.searchParams.get('b')]).map((t) => `${t} 2026-06`);
};

test('fixtures: the edge cases are present at both scales; IN is within the limit everywhere; DB has months over it', () => {
  for (const db of [IN, DB]) {
  const q = (sql) => db.prepare(sql).get();
  const e = q(`SELECT SUM(cusip IS NULL) nul, SUM(cusip = '000000000') z, SUM(cusip = '') e, SUM(security_name IS NULL) nn,
               SUM(weight_pct <= 0) w0, SUM(issuer_country IS NULL) nc FROM fund_holdings_monthly`);
  for (const [k, v] of Object.entries(e)) assert.ok(v > 0, `${k} present`);
  assert.ok(q(`SELECT COUNT(*) n FROM (SELECT 1 FROM fund_holdings_monthly GROUP BY series_id, report_month, cusip HAVING COUNT(*) > 1)`).n > 0, 'duplicate CUSIPs in a month');
  }
  assert.ok(Object.values(NIN).every((n) => n <= CAP), JSON.stringify(NIN));
  assert.ok(NIN['BND 2026-06'] > 600 && NIN['SML 2026-06'] < 50);
  assert.ok(N['BIG 2026-05'] > CAP && N['BIG 2026-06'] > CAP && N['BND 2026-05'] > CAP && N['BND 2026-06'] > CAP);
  assert.ok(N['AGG 2026-06'] <= CAP && N['MBB 2026-06'] <= CAP && N['SML 2026-06'] <= CAP);
});

test('old vs new: byte-identical JSON for every route call within the limit (IN fixture; 1d58e8f is the reference)', async () => {
  for (const p of ROUTE_CALLS) {
    assert.ok(callMonths(p).every((m) => NIN[m] <= CAP), `${p}: within the limit`);
    const [o, n] = [await call(oldWorker, IN, p), await call(worker, IN, p)];
    assert.equal(n.status, o.status, p);
    assert.equal(n.text, o.text, `${p}: JSON differs from 1d58e8f`);
    assert.equal(n.body.too_large, undefined, p);
  }
});

// Above the limit: every call that touches a month over 700 is too_large (nothing compared for it); every part that is
// within the limit still equals 1d58e8f; the statement for an over-limit month reads at most 701 rows of that month and
// returns only its size row(s) — no list is computed (scan stats of each statement: etf-diff-harden W-2 test).
test('mixed fixture: within the limit = 1d58e8f byte for byte; over it = too_large, the month read stops at 701, only size rows come back', async () => {
  let over = 0, within = 0;
  for (const p of [...ROUTE_CALLS, '/api/etf-changes?symbol=BIG', '/api/etf-overlap?a=BIG&b=AGG', '/api/etf-compare?symbols=AGG,BIG,MBB']) {
    const months = callMonths(p);
    const big = months.filter((m) => N[m] > CAP).map((m) => m.split(' ')[0]);
    const [o, n] = [await call(oldWorker, DB, p), await call(worker, DB, p)];
    assert.equal(n.status, 200, p);
    if (!big.length) { within++; assert.equal(n.text, o.text, `${p}: JSON differs from 1d58e8f`); continue; }
    over++;
    for (const c of n.calls.filter((x) => DIFF_RE.test(x.sql))) {
      const rows = DB.prepare(c.sql).all(...c.params);
      const z = rows.filter((r) => r.k === 'z' || r.k === 'k' || r.k === 'p');
      const reads = [z[0]?.a, z[0]?.b, z[0]?.d, z[0]?.e, ...rows.filter((r) => r.k === 'z').map((r) => r.n1)].filter((v) => typeof v === 'number' && v > CAP);
      assert.ok(reads.every((v) => v === CAP + 1), `${p}: an over-limit month CTE stops at ${CAP + 1} (${reads})`);
    }
    const u = new URL(`https://x${p}`);
    if (u.pathname === '/api/etf-changes') {
      assert.equal(n.body.too_large, true, p);
      assert.equal(n.body.limit, CAP, p);
      assert.deepEqual([n.body.new_positions, n.body.exited_positions, n.body.weight_changes], [[], [], []], p);
      const stmt = n.calls.find((c) => DIFF_RE.test(c.sql));
      assert.deepEqual(DB.prepare(stmt.sql).all(...stmt.params).map((r) => r.k), ['z'], `${p}: only the size row`);
    } else if (u.pathname === '/api/etf-overlap') {
      assert.equal(n.body.too_large, true, p);
      assert.equal(n.body.error, n.body.reason, p);
      assert.deepEqual([n.body.shared_holdings, n.body.country_overlap, n.body.overlap_pct], [[], [], 0], p);
      const stmt = n.calls.find((c) => DIFF_RE.test(c.sql));
      assert.deepEqual(DB.prepare(stmt.sql).all(...stmt.params).map((r) => r.k), ['z'], `${p}: only the size row`);
    } else {
      const syms = u.searchParams.get('symbols').split(',');
      const ob = o.body;
      n.body.etfs.forEach((e, i) => {
        if (big.includes(e.ticker)) {
          assert.equal(e.too_large, true, `${p} ${e.ticker}`);
          assert.deepEqual([e.top10, e.countries, e.concentration], [[], [], null], `${p} ${e.ticker}`);
        } else {
          assert.equal(e.too_large, undefined, `${p} ${e.ticker}`);
          assert.deepEqual([e.top10, e.countries, e.concentration], [ob.etfs[i].top10, ob.etfs[i].countries, ob.etfs[i].concentration], `${p} ${e.ticker}: = 1d58e8f`);
        }
      });
      const keep = (s) => !big.includes(s.ticker_a) && !big.includes(s.ticker_b);
      assert.deepEqual(n.body.overlap_scores, ob.overlap_scores.filter(keep), `${p}: pairs within the limit = 1d58e8f; pairs with ${big} not scored`);
      assert.ok(syms.some((s) => big.includes(s)));
    }
  }
  assert.ok(over >= 8 && within >= 3, `${over} over, ${within} within`);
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
    const r = await call(worker, IN, p);
    const diffs = r.calls.filter((c) => DIFF_RE.test(c.sql));
    const k = funds(p);
    assert.equal(diffs.length, k ? k + (k * (k - 1)) / 2 : 1, `${p}: bounded statements`);
    if (k) assert.ok(diffs.every((c) => c.batch === diffs[0].batch && c.batch > 0), `${p}: one db.batch()`);
    const holdingsReads = r.calls.filter((c) => /fund_holdings_monthly/.test(c.sql) && !DIFF_RE.test(c.sql) && !/fund_snapshot_monthly s\b/.test(c.sql));
    assert.deepEqual(holdingsReads.map((c) => c.sql.slice(0, 80)), [], `${p}: no other statement reads holdings rows`);
    let pairStatements = 0;
    for (const d of diffs) {
      const plan = IN.prepare(`EXPLAIN QUERY PLAN ${d.sql}`).all(...d.params).map((x) => x.detail);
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
  const fdb = buildFixture(file, { scale: 0.035 });   // SWITCHON: every month within 700, so every call computes in full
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

test('guard: a month over 700 rows is not compared — existing fields, too_large + plain reason naming the limit; the read stops at 701', async () => {
  let r = await call(worker, DB, '/api/etf-changes?symbol=BIG');
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body).slice(0, 7), ['ticker', 'name', 'current_month', 'previous_month', 'new_positions', 'exited_positions', 'weight_changes']);
  assert.deepEqual([r.body.new_positions, r.body.exited_positions, r.body.weight_changes], [[], [], []]);
  assert.equal(r.body.too_large, true);
  assert.equal(r.body.limit, CAP);
  assert.equal(r.body.reason, "BIG has more than 700 holdings in a month. Funds with more than 700 holdings in a month can't be compared yet.");
  const stmt = r.calls.find((c) => DIFF_RE.test(c.sql));
  const z = DB.prepare(stmt.sql).all(...stmt.params).find((x) => x.k === 'z');
  assert.deepEqual([z.a, z.b], [CAP + 1, CAP + 1], 'each month CTE stopped at the limit + 1');

  r = await call(worker, DB, '/api/etf-overlap?a=AGG&b=BIG');
  assert.equal(r.status, 200);
  assert.equal(r.body.too_large, true);
  assert.equal(r.body.error, r.body.reason, 'ma-etf.js shows data.error');
  assert.match(r.body.reason, /^BIG has more than 700 holdings in a month\. Funds with more than 700 holdings/);
  assert.deepEqual([r.body.shared_holdings, r.body.country_overlap, r.body.shared_count, r.body.overlap_pct], [[], [], 0, 0]);
  assert.deepEqual([r.body.total_weight_a, r.body.total_weight_b], [0, 0]);

  r = await call(worker, DB, '/api/etf-compare?symbols=MBB,BIG,AGG');
  const [mbb, big, agg] = r.body.etfs;
  assert.equal(big.too_large, true);
  assert.deepEqual([big.top10, big.countries, big.concentration], [[], [], null]);
  assert.ok(mbb.top10.length === 10 && agg.top10.length === 10 && !mbb.too_large && !agg.too_large, 'the other funds are still answered');
  assert.deepEqual(r.body.overlap_scores.map((o) => `${o.ticker_a}-${o.ticker_b}`), ['MBB-AGG'], 'pairs with BIG are not compared');
  const ref = await call(worker, DB, '/api/etf-compare?symbols=MBB,AGG');
  assert.deepEqual(r.body.overlap_scores, ref.body.overlap_scores);
});

test('guard boundary: exactly 700 rows is compared; 701 is too_large', async () => {
  const db = buildFixture(':memory:', { only: ['EDGE'], extra: [{ ticker: 'EDGE', series: 'S000077777', size: CAP, unscaled: true }] });
  for (const m of ['2026-05', '2026-06']) {   // trim both months to exactly CAP rows
    db.prepare(`DELETE FROM fund_holdings_monthly WHERE id IN (SELECT id FROM fund_holdings_monthly WHERE series_id = 'S000077777' AND report_month = ? ORDER BY id DESC LIMIT
      (SELECT COUNT(*) - ${CAP} FROM fund_holdings_monthly WHERE series_id = 'S000077777' AND report_month = ?))`).run(m, m);
  }
  assert.deepEqual(monthCounts(db).map((r) => r.n), [CAP, CAP]);
  const r = await call(worker, db, '/api/etf-changes?symbol=EDGE');
  assert.equal(r.body.too_large, undefined);
  assert.ok(r.body.new_positions.length > 0 && r.body.weight_changes.length > 0);
  const o = await call(oldWorker, db, '/api/etf-changes?symbol=EDGE');
  assert.equal(r.text, o.text, 'at the limit: = 1d58e8f');
  db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, weight_pct, asset_cat, issuer_country, snapshot_status)
              VALUES ('S000077777', '2026-06', 'EDGE', 'ONE MORE', 'ONEMORE01', 0.01, 'DBT', 'US', 'complete')`).run();
  const r2 = await call(worker, db, '/api/etf-changes?symbol=EDGE');
  assert.equal(r2.body.too_large, true, '701 rows: too_large');
});
