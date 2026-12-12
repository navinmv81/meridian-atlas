// MA-DEC-ETF.CHANGES — rows read per route call, old (1d58e8f) vs new (src/index.js), on the production-sized fixture.
//   node --no-warnings "App/ETF Refresh/tests/fixtures/etf-changes/measure.mjs" [outdir]
// Method (stated in the report): every statement a route call sends is re-run once in the sqlite3 shell with
// `.scanstats on`; for each plan loop SQLite reports rows= (SQLITE_SCANSTAT_NVISIT: rows the loop visited, summed over
// all its loops, counted before residual WHERE terms). "persistent" = loops on fund_holdings_monthly / etf_master /
// fund_snapshot_monthly btrees (what D1 bills as rows read); "temp" = loops over materialised CTEs, subqueries and
// automatic indexes (whether D1 bills these is not established — ETF.EXPOSURE.REVIEW). Result JSON old vs new is
// compared byte for byte. Wall and SQL time per call are node:sqlite in-process; JS time = wall − SQL time.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildFixture, monthCounts, call, ROUTE_CALLS } from './fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'etf-changes-'));
fs.mkdirSync(OUT, { recursive: true });
const DBFILE = path.join(OUT, 'fixture.db');
const oldW = (await import(pathToFileURL(path.join(HERE, 'index-1d58e8f.js')).href)).default;
const newW = (await import(pathToFileURL(process.env.PROXY_SRC || path.join(HERE, '../../../src/index.js')).href)).default;

const db = buildFixture(DBFILE);
const counts = monthCounts(db);
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `"'${String(v).replaceAll("'", "''")}'"`);
// ↑ the shell evaluates a .parameter value as SQL after its own unquoting: double-quote the literal, or '2026-06' becomes 2020.

function scan(sql, params) {
  const script = ['.scanstats on', '.headers off', ...params.map((v, i) => `.parameter set ?${i + 1} ${lit(v)}`), `${sql.trim()};`].join('\n');
  const out = execFileSync('sqlite3', [DBFILE], { input: script, maxBuffer: 1 << 28 }).toString();
  let persistent = 0, temp = 0; const lines = [];
  for (const l of out.split('\n')) {
    const m = l.match(/\(loops=(\d+) rows=(\d+)\)/);
    if (!m) continue;
    const rows = Number(m[2]); lines.push(l.trim());
    if (/USING (COVERING )?INDEX (idx_|sqlite_autoindex_)|USING (INTEGER )?PRIMARY KEY|^\W*SCAN (fund_holdings_monthly|etf_master|fund_snapshot_monthly)\b/.test(l.replace(/^[\s|`-]+/, ' '))
        && !/AUTOMATIC/.test(l)) persistent += rows; else temp += rows;
  }
  return { persistent, temp, lines };
}

const rowsOf = (t, m) => counts.find((c) => c.ticker === t && c.report_month === m)?.n || 0;
const months = (p) => {   // rows of the months the call touches (served months: both for changes, current for the others)
  const u = new URL(`https://x${p}`);
  if (u.pathname === '/api/etf-changes') { const t = u.searchParams.get('symbol'); return rowsOf(t, '2026-05') + rowsOf(t, '2026-06'); }
  const ts = u.pathname === '/api/etf-overlap' ? [u.searchParams.get('a'), u.searchParams.get('b')] : u.searchParams.get('symbols').split(',');
  return ts.reduce((s, t) => s + rowsOf(t, '2026-06'), 0);
};

const table = [];
for (const p of ROUTE_CALLS) {
  const row = { call: p, month_rows: months(p) };
  for (const [tag, w] of [['old', oldW], ['new', newW]]) {
    const r = await call(w, db, p);
    let persistent = 0, temp = 0; const plans = [];
    for (const c of r.calls) { const s = scan(c.sql, c.params); persistent += s.persistent; temp += s.temp; plans.push({ sql: c.sql.replace(/\s+/g, ' ').trim().slice(0, 160), params: c.params, ...s, ms: +c.ms.toFixed(2) }); }
    Object.assign(row, { [`${tag}_persistent`]: persistent, [`${tag}_temp`]: temp, [`${tag}_status`]: r.status, [`${tag}_ms`]: +r.ms.toFixed(1), [`${tag}_sql_ms`]: +r.sqlMs.toFixed(1), [`${tag}_statements`]: r.calls.length });
    row[`${tag}_text`] = r.text;
    fs.writeFileSync(path.join(OUT, `${tag}-${p.replace(/[^a-z0-9]+/gi, '_')}.plans.json`), JSON.stringify(plans, null, 1));
  }
  row.identical = row.old_text === row.new_text;
  if (row.new_persistent < row.month_rows) throw new Error(`${p}: counted ${row.new_persistent} < ${row.month_rows} month rows — counter broken`);
  row.target = 2 * row.month_rows + 100;
  delete row.old_text; delete row.new_text;
  table.push(row);
  console.log(JSON.stringify(row));
}
fs.writeFileSync(path.join(OUT, 'measure.json'), JSON.stringify({ counts, table }, null, 1));
console.log(`month rows: ${JSON.stringify(counts)}\nout: ${OUT}`);
