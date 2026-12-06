// MA-NOV-UIT.BUILD tests — node --test --no-warnings "App/ETF Refresh/uit/tests/"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as L from '../uit-nport-load.mjs';
import { seedDb, parseSqlFile, runBatches, dump } from '../lib/dryrun-lib.mjs';
import { dryRun } from '../uit-dryrun.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UIT = path.join(HERE, '..');
const seed = JSON.parse(fs.readFileSync(path.join(UIT, 'seed', 'd1-before.json'), 'utf8'));
const applyText = fs.readFileSync(path.join(UIT, 'apply', 'uit-apply-run1.sql'), 'utf8');
const rollbackText = fs.readFileSync(path.join(UIT, 'apply', 'uit-rollback-run1.sql'), 'utf8');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const PIPELINE_HEAD_SHA = '5558bec047c33677f7e9ebf6f12d6eb8e831012139082f574ebc935e25872943'; // git HEAD c5581cf blob, before the edit
// MA-DEC-SEC.FIX0 (Control v2 change 1): holdings-pipeline.js may be in exactly one of two states.
// UIT_PIPELINE_SHA = the file as built and applied by MA-NOV-UIT (= uit-summary.json pipeline_sha256).
// FIX0_PIPELINE_SHA = that file minus the anonymous GET /status branch and pipelineStatus() — nothing else.
const UIT_PIPELINE_SHA = '7f51ab7ab510521f8a504aa52d815673c34899bc14abaea5967275b567ee9c47';
const FIX0_PIPELINE_SHA = '43d163658cf3099319cccab453e2cb110ed5d97dcf08118a971eecf1ee97d5a5';
// MA-DEC-HLD.CURSOR: a third accepted state — the FIX0 file plus the cursor fix (cursor by series, hold on
// partial, stall breaker, no-filing advance, REPORT_MONTH_LOOKBACK 1). It cannot be rebuilt into the UIT file,
// so instead its storeHoldings() (the only function the UIT apply SQL depends on) must be byte-identical to
// the UIT/FIX0 one: STORE_HOLDINGS_SLICE_SHA pins that slice in all three states.
const CURSOR_PIPELINE_SHA = 'b504fb9f56f6a3feaf07fab87b30a28e87b55b621e2fceef22014e5ed0c30839';
// MA-DEC-HLD.COST.BUILD (review §8 item 16, N5): a fourth accepted state — the cursor file plus header-gated
// completion (rows inserted 'complete', header deleted first / written last, legacy sweep, M3 resume check).
// Its storeHoldings() is deliberately NOT the UIT slice any more, so the UIT loader (uit-nport-load.mjs) is
// bound to the pre-CR writer: replayed against this file its recording rules no longer match and it throws
// (fails closed). Provenance is kept through PRE_CR_WRITER, a byte copy of the f099080 file (= CURSOR_PIPELINE_SHA),
// which is what the deterministic rebuild below now replays. Any other edit to holdings-pipeline.js still fails.
const COST_PIPELINE_SHA = 'dbc7444d510d67c2d211f89cb1fc0a28a3e53431a37636499ab77208a85c39cf';
// MA-DEC-HLD.UIT (Control v1 item 6): a fifth accepted state — the COST file plus the CIK path for surrogate-key
// trusts in processEtfHoldings() (surrogateCik / nportHitsFromSubmissions / surrogateXmlMatches). Its storeHoldings()
// must stay byte-identical to the COST writer's (COST_STORE_HOLDINGS_SLICE_SHA): the CIK path adds no write statement.
const UITCIK_PIPELINE_SHA = '757ccc493e483ef63431a172d49e9781338f6e8ca55e14c346e4e846a48e4da1';
const COST_STORE_HOLDINGS_SLICE_SHA = '6e74ab158f279d9b96ba7fe3163f4688118ad5e4f009f6ceefb45fee78e9ee8d';
// MA-DEC-HLD.DAYS (Control v1 items 2, 5, 6): a sixth accepted state — the UIT-CIK file plus per-weekday write limits,
// tiering and MAX_BATCHES_PER_RUN 88. Its storeHoldings() differs from the COST writer's ONLY by the budget threading:
// an 8th parameter `budget = { limit, day }`, `const DAILY_WRITE_LIMIT = budget.limit`, `budget.day` passed to the
// counter helpers, and one comment line — same write statements, same order (DAYS_STORE_HOLDINGS_SLICE_SHA; the
// test below checks the slice equals the COST slice after undoing exactly those edits).
const DAYS_PIPELINE_SHA = 'b7fe190b1df65d0eaa4a3e645c781325828bdbc09b7c3eb191cceb9533f469c9';
const DAYS_STORE_HOLDINGS_SLICE_SHA = 'd451ed33494e773357cc66cbbc0c2d088c222a932f7ca77bd0588fd1a7ba59f0';
// MA-DEC-PREFLIGHT (Control v1 fixes 1–2, DAYS.REVIEW R1/R2): a seventh accepted state — the DAYS file plus
// DAILY_WRITE_LIMITS 15,000 on Mon/Tue/Thu/Sat (R2), the budgetStopped path in processEtfHoldings()/visit() (R1), and in
// storeHoldings() ONLY the first-visit delete block replaced by the counted, per-chunk budget-checked, chunked delete
// (PREFLIGHT_R1_BLOCK_SHA). Swapping that block back for DAYS_R1_BLOCK yields the DAYS slice byte for byte.
const PREFLIGHT_PIPELINE_SHA = '8b0f35696c86caddbda2adf1f29a2384b833fa9bb52e8179797ffce338b12689';
const PREFLIGHT_STORE_HOLDINGS_SLICE_SHA = '58f90a56fc2a2a69489a4c9fd4f4a04fbdf6e14522e0ca0ce5206e2970493c1b';
const PREFLIGHT_R1_BLOCK_SHA = '1ebd282b969dc2a8f404fad262ff9a16889ca61c26aed00a0121eec0a5798fa1';
const PREFLIGHT_R1_START = '  // MA-DEC-PREFLIGHT R1 (DAYS.REVIEW Q8)';
const R1_BLOCK_END = '  // Insert holdings[insertOffset..]';
const DAYS_R1_BLOCK = "  if (insertOffset === 0) {\n    const headerDel = await db.prepare(`\n      DELETE FROM fund_snapshot_monthly WHERE series_id = ? AND report_month = ?\n    `).bind(series_id, reportMonth).run();\n\n    const rowsDel = await db.prepare(`\n      DELETE FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ?\n    `).bind(series_id, reportMonth).run();\n    await incrementWriteCount(db, (headerDel?.meta?.rows_written || 0) + (rowsDel?.meta?.rows_written || 0), budget.day);\n  }\n\n";
const preflightR1Block = (slice) => { const a = slice.indexOf(PREFLIGHT_R1_START), b = slice.indexOf(R1_BLOCK_END); return a < 0 || b < a ? null : slice.slice(a, b); };
const undoPreflightR1 = (slice) => slice.slice(0, slice.indexOf(PREFLIGHT_R1_START)) + DAYS_R1_BLOCK + slice.slice(slice.indexOf(R1_BLOCK_END));
// MA-DEC-PREFLIGHT2 (Control v1 items 1 and 5, PREFLIGHT.REVIEW C3/N4): an eighth accepted state — the PREFLIGHT file plus
// staleDeleted / stale_rows_deleted reporting in processEtfHoldings()/visit()/the run summary/holdingsEvent() (N4), and
// in storeHoldings() ONLY (a) the R1 block replaced by the re-count-terminated one (PREFLIGHT2_R1_BLOCK_SHA) and (b)
// `staleDeleted` added to the two later returns. Same write statements, same order. Undoing exactly those edits — the
// R1 block swapped back for the PREFLIGHT block (fixture tests/fixtures/preflight-r1-block.txt, itself pinned by
// PREFLIGHT_R1_BLOCK_SHA) and the two return fields dropped — yields the PREFLIGHT slice byte for byte.
const PREFLIGHT2_PIPELINE_SHA = 'a66883a41e5e515ca5df99a637aaa5605933cfb991f32e2a058cff28f211ca24';
const PREFLIGHT2_STORE_HOLDINGS_SLICE_SHA = '18738f60fffde63c4ef48bcf8a91307751e83feb381e1bed89b1fe3daff954a4';
const PREFLIGHT2_R1_BLOCK_SHA = '7a78dc49bb59a4657efa38f74aa7e1d4082283dcb3d58aa5cfd1cc907e57dc65';
const PREFLIGHT_R1_BLOCK_FIXTURE = path.join(UIT, '..', 'tests', 'fixtures', 'preflight-r1-block.txt');
const undoPreflight2 = (slice, prevBlock) => (slice.slice(0, slice.indexOf(PREFLIGHT_R1_START)) + prevBlock + slice.slice(slice.indexOf(R1_BLOCK_END)))
  .replace('      return { done: false, nextOffset: rowCursor, staleDeleted };\n', '      return { done: false, nextOffset: rowCursor };\n')
  .replace('  return { done, nextOffset: rowCursor, staleDeleted };\n', '  return { done, nextOffset: rowCursor };\n');
const HEADER_GATED_SHAS = [COST_PIPELINE_SHA, UITCIK_PIPELINE_SHA, DAYS_PIPELINE_SHA, PREFLIGHT_PIPELINE_SHA, PREFLIGHT2_PIPELINE_SHA];   // states whose storeHoldings() is the header-gated one
const ACCEPTED_PIPELINE_SHAS = [UIT_PIPELINE_SHA, FIX0_PIPELINE_SHA, CURSOR_PIPELINE_SHA, COST_PIPELINE_SHA, UITCIK_PIPELINE_SHA, DAYS_PIPELINE_SHA, PREFLIGHT_PIPELINE_SHA, PREFLIGHT2_PIPELINE_SHA];
// The MA-DEC-HLD.DAYS budget threading, undone: the DAYS storeHoldings() slice → the COST slice.
const undoDaysBudget = (slice) => slice
  .replace('export async function storeHoldings(db, series_id, ticker, reportMonth, fileDate, xml, insertOffset = 0, budget = budgetFor()) {\n  const DAILY_WRITE_LIMIT = budget.limit;\n',
           'export async function storeHoldings(db, series_id, ticker, reportMonth, fileDate, xml, insertOffset = 0) {\n')
  .replaceAll(', budget.day)', ')')
  .replace('  // Stop after MAX_BATCHES_PER_RUN batch calls: one fund\'s share of a run (MA-DEC-HLD.DAYS item 6; see the header).\n',
           '  // Stop after MAX_BATCHES_PER_RUN batch calls to stay within free-tier subrequest limit.\n');
const STORE_HOLDINGS_SLICE_SHA = '433d13c411abd5d618d715ea40b7cc988e8fb1052f3aa0b71904a9f2484e665b';
const PRE_CR_WRITER = path.join(UIT, '..', 'tests', 'fixtures', 'uit-writer-f099080', 'holdings-pipeline.js');
const storeHoldingsSlice = (src) => src.slice(src.indexOf('export async function storeHoldings('), src.indexOf('// ── Phase readiness cache'));
// The exact text MA-DEC-SEC.FIX0 removed, used to rebuild the UIT file from the FIX0 file.
const FIX0_REMOVED_STATUS_BRANCH = "    if (url.pathname === '/status') {\n      return pipelineStatus(env);\n    }\n";
const FIX0_REMOVED_PIPELINE_STATUS = [
  '// ── Pipeline status ───────────────────────────────────────────────────────────',
  '',
  'async function pipelineStatus(env) {',
  '  const { results } = await env.DB.prepare(',
  '    `SELECT key, value FROM holdings_pipeline_state`',
  '  ).all();',
  '  const state = Object.fromEntries(results.map(r => [r.key, r.value]));',
  '',
  '  const counts = await env.DB.prepare(`',
  '    SELECT',
  '      (SELECT COUNT(DISTINCT series_id) FROM fund_snapshot_monthly) as snapshots,',
  '      (SELECT COUNT(*) FROM fund_holdings_monthly) as total_holdings,',
  '      (SELECT COUNT(DISTINCT series_id) FROM fund_holdings_monthly) as etfs_with_holdings',
  '  `).first();',
  '',
  '  return new Response(JSON.stringify({ ...state, ...counts }), {',
  "    headers: { 'Content-Type': 'application/json' }",
  '  });',
  '}',
  '',
  '',
].join('\n');
function uitPipelineSource(src) {
  if (sha(src) === UIT_PIPELINE_SHA) return src;
  assert.equal(sha(src), FIX0_PIPELINE_SHA, 'holdings-pipeline.js is neither the UIT build nor the approved MA-DEC-SEC.FIX0 change');
  const a = "    return new Response('Holdings Pipeline Worker', { status: 200 });\n";
  const b = '// MA-OCT-002b B2/B3: the run summary';
  assert.equal(src.split(a).length, 2); assert.equal(src.split(b).length, 2);
  return src.replace(a, FIX0_REMOVED_STATUS_BRANCH + a).replace(b, FIX0_REMOVED_PIPELINE_STATUS + b);
}

// Independent, non-recording D1 adapter over node:sqlite (the "direct run").
function directD1(db) {
  const mk = (sql, p = []) => ({
    bind: (...q) => mk(sql, q),
    run: async () => { const r = db.prepare(sql).run(...p.map((v) => v ?? null)); return { meta: { changes: Number(r.changes), rows_written: Number(r.changes) } }; },
    first: async () => db.prepare(sql).get(...p.map((v) => v ?? null)) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...p.map((v) => v ?? null)) }),
    _sql: sql, _p: p,
  });
  return { prepare: (s) => mk(s), batch: async (st) => Promise.all(st.map((s) => s.run())) };
}

// MA-DEC-SEC.FIX0: the file is the UIT build or the UIT build minus /status + pipelineStatus (nothing
// else); and the UIT build's only change from c5581cf is still `export` on storeHoldings.
// MA-DEC-HLD.CURSOR: or the approved cursor-fix file, whose storeHoldings() is unchanged from FIX0/UIT.
test('holdings-pipeline.js: UIT build (only `export` on storeHoldings), plus the MA-DEC-SEC.FIX0 /status removal, plus the MA-DEC-HLD.CURSOR cursor fix', () => {
  const cur = fs.readFileSync(L.PATHS.pipeline, 'utf8');
  assert.ok(ACCEPTED_PIPELINE_SHAS.includes(sha(cur)), `unexpected holdings-pipeline.js sha ${sha(cur)}`);
  // MA-DEC-HLD.COST: the pre-CR writer the UIT apply was built from is kept, byte-pinned, as the fixture.
  const pre = fs.readFileSync(PRE_CR_WRITER, 'utf8');
  assert.equal(sha(pre), CURSOR_PIPELINE_SHA, 'pre-CR writer fixture = the f099080 cursor file');
  assert.equal(sha(storeHoldingsSlice(pre)), STORE_HOLDINGS_SLICE_SHA, 'pre-CR writer fixture carries the UIT storeHoldings()');
  if (HEADER_GATED_SHAS.includes(sha(cur))) {
    assert.notEqual(sha(storeHoldingsSlice(cur)), STORE_HOLDINGS_SLICE_SHA, 'COST writer: storeHoldings() is the header-gated one');
    if (sha(cur) === PREFLIGHT2_PIPELINE_SHA) {
      const slice = storeHoldingsSlice(cur);
      const prevBlock = fs.readFileSync(PREFLIGHT_R1_BLOCK_FIXTURE, 'utf8');
      assert.equal(sha(prevBlock), PREFLIGHT_R1_BLOCK_SHA, 'fixture = the PREFLIGHT R1 block as pinned');
      assert.equal(sha(slice), PREFLIGHT2_STORE_HOLDINGS_SLICE_SHA, 'storeHoldings() as pinned by MA-DEC-PREFLIGHT2');
      assert.equal(sha(preflightR1Block(slice) ?? ''), PREFLIGHT2_R1_BLOCK_SHA, 'the re-count R1 block as pinned');
      assert.equal(sha(undoPreflight2(slice, prevBlock)), PREFLIGHT_STORE_HOLDINGS_SLICE_SHA, 'PREFLIGHT2 changed only the R1 block and the two return fields');
      assert.equal(sha(undoDaysBudget(undoPreflightR1(undoPreflight2(slice, prevBlock)))), COST_STORE_HOLDINGS_SLICE_SHA, 'and earlier states as before');
      return;
    }
    if (sha(cur) === PREFLIGHT_PIPELINE_SHA) {
      const slice = storeHoldingsSlice(cur);
      assert.equal(sha(slice), PREFLIGHT_STORE_HOLDINGS_SLICE_SHA, 'storeHoldings() as pinned by MA-DEC-PREFLIGHT');
      assert.equal(sha(preflightR1Block(slice) ?? ''), PREFLIGHT_R1_BLOCK_SHA, 'the R1 delete block as pinned');
      assert.equal(sha(undoPreflightR1(slice)), DAYS_STORE_HOLDINGS_SLICE_SHA, 'PREFLIGHT changed only the first-visit delete block');
      assert.equal(sha(undoDaysBudget(undoPreflightR1(slice))), COST_STORE_HOLDINGS_SLICE_SHA, 'and DAYS only the budget threading');
      return;
    }
    if (sha(cur) === DAYS_PIPELINE_SHA) {
      assert.equal(sha(storeHoldingsSlice(cur)), DAYS_STORE_HOLDINGS_SLICE_SHA, 'storeHoldings() as pinned by MA-DEC-HLD.DAYS');
      assert.equal(sha(undoDaysBudget(storeHoldingsSlice(cur))), COST_STORE_HOLDINGS_SLICE_SHA, 'DAYS changed only the budget threading');
      return;
    }
    assert.equal(sha(storeHoldingsSlice(cur)), COST_STORE_HOLDINGS_SLICE_SHA, 'header-gated storeHoldings() unchanged since MA-DEC-HLD.COST');
    return;
  }
  assert.equal(sha(storeHoldingsSlice(cur)), STORE_HOLDINGS_SLICE_SHA, 'storeHoldings() changed');
  if (sha(cur) === CURSOR_PIPELINE_SHA) return;   // not rebuildable into the UIT file; storeHoldings pinned above
  const src = uitPipelineSource(cur);
  assert.equal(sha(src), UIT_PIPELINE_SHA);
  assert.equal((src.match(/^export async function storeHoldings\(/gm) || []).length, 1);
  assert.equal(sha(src.replace(/^export async function storeHoldings\(/m, 'async function storeHoldings(')), PIPELINE_HEAD_SHA);
});

test('holdings-pipeline.js: GET /status no longer reaches D1 (MA-DEC-SEC.FIX0)', async () => {
  const cur = fs.readFileSync(L.PATHS.pipeline, 'utf8');
  assert.ok(!/['"]\/status['"]/.test(cur), 'no /status route literal');
  assert.ok(!/pipelineStatus/.test(cur), 'pipelineStatus removed');
  const { default: worker } = await import(pathToFileURL(L.PATHS.pipeline).href);
  let d1 = 0;
  const DB = new Proxy({}, { get() { d1++; throw new Error('D1 touched'); } });
  const res = await worker.fetch(new Request('https://h.test/status'), { DB }, { waitUntil() {} });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'Holdings Pipeline Worker');
  assert.equal(d1, 0);
});

test('keys: SPY/DIA/MDY surrogate C+CIK, QQQ real series id from its header', () => {
  const keys = Object.fromEntries(L.FUNDS.map((f) => [f.ticker, L.keyFor(f, L.parseHeader(L.readXml(f)))]));
  assert.deepEqual(keys.SPY, { key: 'C0000884394', keyType: 'surrogate' });
  assert.deepEqual(keys.DIA, { key: 'C0001041130', keyType: 'surrogate' });
  assert.deepEqual(keys.MDY, { key: 'C0000936958', keyType: 'surrogate' });
  assert.deepEqual(keys.QQQ, { key: 'S000101292', keyType: 'series' });
  assert.throws(() => L.keyFor({ cik: '884394' }, {}), /bad cik/);
  assert.deepEqual(L.keyFor({ cik: '0000000001' }, { seriesId: 'N/A' }), { key: 'C0000000001', keyType: 'surrogate' });
  for (const f of L.FUNDS) {
    const h = L.parseHeader(L.readXml(f));
    assert.equal(parseInt(h.regCik, 10), parseInt(f.cik, 10), `${f.ticker} regCik`);
    assert.equal(h.repPdDate, f.period, `${f.ticker} period`);
  }
});

test('cache files match manifest sha256', () => {
  const m = JSON.parse(fs.readFileSync(path.join(UIT, 'cache', 'manifest.json'), 'utf8'));
  for (const f of L.FUNDS) assert.equal(sha(fs.readFileSync(path.join(UIT, 'cache', m[f.ticker].file))), m[f.ticker].sha256_gz);
});

test('shim fidelity: apply SQL produces exactly the rows a direct storeHoldings run writes', async () => {
  const { storeHoldings } = await import(pathToFileURL(L.PATHS.pipeline).href);
  const direct = seedDb(seed);
  const d1 = directD1(direct);
  for (const f of L.FUNDS) {
    const xml = L.readXml(f);
    const { key } = L.keyFor(f, L.parseHeader(xml));
    await storeHoldings(d1, key, f.ticker, f.period.slice(0, 7), f.fileDate, xml, 0);
  }
  const applied = seedDb(seed);
  runBatches(applied, parseSqlFile(applyText));
  const keys = "('C0000884394','S000101292','C0001041130','C0000936958')";
  const cols = 'series_id, report_month, ticker, security_name, cusip, isin, security_ticker, position_value, weight_pct, shares, asset_cat, issuer_country, is_restricted, snapshot_status';
  const h = (db) => db.prepare(`SELECT ${cols} FROM fund_holdings_monthly WHERE series_id IN ${keys} ORDER BY id`).all();
  const s = (db) => db.prepare(`SELECT * FROM fund_snapshot_monthly WHERE series_id IN ${keys} ORDER BY series_id`).all().map(({ created_at, ...r }) => r);
  assert.equal(h(direct).length, 1039);
  assert.deepEqual(h(applied), h(direct));
  assert.deepEqual(s(applied), s(direct));
  // Untouched controls identical.
  assert.equal(dump(applied).fund_holdings_monthly.rows, 1026 + 1039);
});

test('apply file: batches ≤ 100, no holdings_pipeline_state, no DELETE, deterministic rebuild', async () => {
  const batches = parseSqlFile(applyText);
  assert.ok(batches.every((b) => b.stmts.length <= 100));
  assert.ok(!/holdings_pipeline_state/.test(applyText.split('\n').filter((l) => !l.startsWith('--')).join('\n')));
  assert.ok(!/^DELETE/m.test(applyText));
  const b = await L.buildAll({ pipelineSrc: PRE_CR_WRITER });   // MA-DEC-HLD.COST: the loader is bound to the pre-CR writer
  const again = L.renderFile(applyText.split('\n').slice(0, 4).map((l) => l.slice(3)), b.applyLines, b.applyBatches);
  assert.equal(again, applyText);
  assert.ok(!/holdings_pipeline_state/.test(rollbackText));
});

test('dry run: apply ok, re-apply 0, rollback identical to seed, rollback twice 0', () => {
  const r = dryRun({ seed, applyText, rollbackText });
  assert.ok(r.apply.every((b) => b.ok));
  assert.equal(r.reapply_total, 0);
  assert.ok(r.reapply_identical);
  assert.ok(r.rollback.every((b) => b.ok));
  assert.equal(r.rollback_again_total, 0);
  assert.ok(r.rollback_identical_to_seed);
  const spy = r.etf_master_after.find((x) => x.ticker === 'SPY');
  assert.deepEqual([spy.series_id, spy.has_nport, spy.coverage_status, spy.coverage_depth], ['C0000884394', 1, 'deep', 1]);
});

test('guard: etf_master row that moved is not touched (and the vector catches it)', () => {
  const db = seedDb(seed);
  db.prepare(`UPDATE etf_master SET notes = 'changed by someone' WHERE ticker = 'DIA'`).run();
  const before = db.prepare(`SELECT * FROM etf_master WHERE ticker = 'DIA'`).get();
  assert.throws(() => runBatches(db, parseSqlFile(applyText)), /batch 9 changes/);
  assert.deepEqual(db.prepare(`SELECT * FROM etf_master WHERE ticker = 'DIA'`).get(), before);
});

test('guard: inserts are skipped if the fund-month snapshot already exists', () => {
  const db = seedDb(seed);
  db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker) VALUES ('C0000884394', '2026-09', 'SPY')`).run();
  const res = runBatches(db, parseSqlFile(applyText).slice(0, 6), { strict: false });
  // Every insert, the mark-complete and the snapshot insert change nothing; only the (still-guarded) etf_master update applies.
  assert.deepEqual(res.flatMap((b) => b.got), [...Array(504 + 2).fill(0), 1]);
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM fund_holdings_monthly WHERE series_id = 'C0000884394'`).get().n, 0);
});

test('guard: partial apply then full re-run inserts no duplicates', () => {
  const db = seedDb(seed);
  const batches = parseSqlFile(applyText);
  runBatches(db, batches.slice(0, 3));
  const res = runBatches(db, batches, { strict: false });
  assert.deepEqual(res.slice(0, 3).map((b) => b.total), [0, 0, 0]);
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM fund_holdings_monthly WHERE series_id = 'C0000884394'`).get().n, 504);
});

test('classify refuses unknown statements and a coverage downgrade', async () => {
  assert.throws(() => L.classify([{ sql: 'DROP TABLE etf_master', params: [] }]), /unrecognised/);
  const tiny = `<edgarSubmission><genInfo><regCik>0000000001</regCik><seriesName>N/A</seriesName><repPdDate>2026-09-30</repPdDate></genInfo><fundInfo><netAssets>1000000</netAssets></fundInfo><invstOrSecs><invstOrSec><name>X</name><cusip>123456789</cusip><valUSD>5</valUSD><pctVal>100</pctVal><balance>1</balance><invCountry>US</invCountry></invstOrSec></invstOrSecs></edgarSubmission>`;
  const s2 = structuredClone(seed);
  s2.etf_master.push({ ...seed.etf_master[0], ticker: 'TNY', cik: '0000000001' });
  const f = { ticker: 'TNY', cik: '0000000001', etfMasterCik: '0000000001', accession: 'x', fileDate: '2026-11-01', period: '2026-09-30' };
  const r = await L.recordFund(f, tiny, s2, PRE_CR_WRITER);   // MA-DEC-HLD.COST: loader bound to the pre-CR writer
  assert.throws(() => L.planFund(r, 0, s2), /coverage downgrade/);
});

// MA-DEC-SEC.FIX0: pipeline_sha256 is provenance of the applied UIT build, so it is pinned to
// UIT_PIPELINE_SHA (not the live file, which may carry the approved FIX0 or MA-DEC-HLD.CURSOR change).
test('summary matches files on disk (pipeline_sha256 = UIT build, MA-DEC-SEC.FIX0, MA-DEC-HLD.CURSOR)', () => {
  const s = JSON.parse(fs.readFileSync(path.join(UIT, 'apply', 'uit-summary.json'), 'utf8'));
  assert.equal(s.files['uit-apply-run1.sql'].sha256, sha(applyText));
  assert.equal(s.files['uit-rollback-run1.sql'].sha256, sha(rollbackText));
  assert.equal(s.totals.fund_holdings_monthly, 1039);
  assert.equal(s.pipeline_sha256, UIT_PIPELINE_SHA);
  const cur = fs.readFileSync(L.PATHS.pipeline, 'utf8');
  assert.ok(ACCEPTED_PIPELINE_SHAS.includes(sha(cur)), `unexpected holdings-pipeline.js sha ${sha(cur)}`);
  if (HEADER_GATED_SHAS.includes(sha(cur))) assert.equal(sha(storeHoldingsSlice(fs.readFileSync(PRE_CR_WRITER, 'utf8'))), STORE_HOLDINGS_SLICE_SHA);
  else if (sha(cur) !== CURSOR_PIPELINE_SHA) assert.equal(sha(uitPipelineSource(cur)), UIT_PIPELINE_SHA);
  else assert.equal(sha(storeHoldingsSlice(cur)), STORE_HOLDINGS_SLICE_SHA);
});

// MA-DEC-HLD.COST.BUILD (review N5, item 16): uit-nport-load.mjs is bound to the pre-CR writer. Replayed against the
// header-gated writer its recording rules (R3–R6) no longer match, so it refuses instead of building wrong SQL.
test('UIT loader fails closed on the header-gated writer (bound to the pre-CR storeHoldings slice)', async () => {
  const cur = fs.readFileSync(L.PATHS.pipeline, 'utf8');
  if (!HEADER_GATED_SHAS.includes(sha(cur))) return;
  const f = L.FUNDS[0];
  const r = await L.recordFund(f, L.readXml(f), seed);
  assert.throws(() => L.classify(r.log), /unrecognised statement from storeHoldings/);
  await assert.rejects(() => L.buildAll(), /unrecognised statement from storeHoldings/);
  const pre = await L.recordFund(f, L.readXml(f), seed, PRE_CR_WRITER);
  assert.ok(L.classify(pre.log).complete, 'the pre-CR writer still records the UIT statement set');
});
