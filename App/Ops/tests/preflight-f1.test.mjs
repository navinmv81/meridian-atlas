// MA-DEC-PREFLIGHT F1 — node --test --no-warnings App/Ops/tests/preflight-f1.test.mjs
// A holdings run whose heartbeat detail.tier is non-empty and items_progressed > 0 is progress, not frozen, in all three
// frozen checks: lateness.js jobState(), sweep-ext.js frozenBranches() and etf-cycle.js cycleFrom(). Pure functions only.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = process.env.OPS_SRC || path.join(path.dirname(fileURLToPath(import.meta.url)), '../src');
const L = await import(pathToFileURL(path.join(SRC, 'lateness.js')).href);
const X = await import(pathToFileURL(path.join(SRC, 'sweep-ext.js')).href);
const E = await import(pathToFileURL(path.join(SRC, 'etf-cycle.js')).href);

// One holdings end row as ops_job_run stores it (cursor did not move: the tier took the run).
const row = (d, { cur = '71', att = 12, prog = 10, detail }) => ({ run_id: `h-${d}`, phase: 'end', event_type: 'partial', job_id: 'cf.meridian-holdings',
  emitter_id: 'holdings-cf', trigger: 'cron:0 4 * * sun,wed,fri', started_at: `2026-12-${d}T04:00:00Z`, ended_at: `2026-12-${d}T04:02:00Z`,
  cursor_before: cur, cursor_after: cur, items_attempted: att, items_progressed: prog, detail: JSON.stringify(detail), end_only: 1 });
const TIER = ['VOO', 'IVV', 'VTI', 'QQQ', 'VUG', 'VEA', 'IEFA', 'VTV', 'BND', 'AGG'];
const tierDetail = (tier = TIER) => ({ per_etf: tier.map(t => ({ t, w: 4000 })), ...(tier ? { tier } : {}) });
const three = (opts) => ['11', '13', '16'].map(d => row(d, opts));
const verdicts = (rows) => ({
  lateness: L.jobState(L.groupRuns(rows)) === 'frozen',
  sweep: (({ cursor, f4 }) => cursor || f4)(X.frozenBranches(rows)),
  cycle: E.cycleFrom(rows, Date.parse('2026-12-16T06:00:00Z')).metrics.frozen,
});
const all = (v) => ({ lateness: v, sweep: v, cycle: v });

test('F1 (1) three tier runs, same cursor, funds finished → not frozen in lateness, sweep and etf-cycle', () => {
  assert.deepEqual(verdicts(three({ detail: tierDetail() })), all(false));
});

test('F1 (2) one tier run with progress is enough for the latest-run checks (F4 / etf-cycle)', () => {
  assert.deepEqual(verdicts([row('16', { detail: tierDetail(['VOO']), prog: 1 })]), all(false));
});

test('F1 (3) a tier run that finished nothing is still frozen', () => {
  assert.deepEqual(verdicts(three({ detail: tierDetail(), prog: 0 })), all(true));
});

test('F1 (4) no tier, or an empty tier, with the cursor stuck → frozen as before', () => {
  assert.deepEqual(verdicts(three({ detail: { per_etf: [{ t: 'BND', w: 30000 }] }, prog: 5 })), all(true));
  assert.deepEqual(verdicts(three({ detail: { per_etf: [{ t: 'BND', w: 30000 }], tier: [] }, prog: 5 })), all(true));
});

test('F1 (5) tierProgress: tier must be a non-empty array and items_progressed > 0', () => {
  assert.equal(L.tierProgress({ tier: ['VOO'] }, 1), true);
  assert.equal(L.tierProgress({ tier: ['VOO'] }, '2'), true);
  for (const [d, p] of [[{ tier: ['VOO'] }, 0], [{ tier: ['VOO'] }, null], [{ tier: [] }, 3], [{ tier: 'VOO' }, 3], [{}, 3], [null, 3], [undefined, 3]])
    assert.equal(L.tierProgress(d, p), false, JSON.stringify([d, p]));
});

test('F1 (6) the three sites share the one rule (sweep-ext and etf-cycle import lateness.js tierProgress; Ops files only)', async () => {
  const fs = await import('node:fs');
  for (const f of ['sweep-ext.js', 'etf-cycle.js']) {
    const s = fs.readFileSync(path.join(SRC, f), 'utf8');
    assert.match(s, /^import \{ tierProgress, staleDeleteProgress \} from '\.\/lateness\.js';/m, f);   // + MA-DEC-PREFLIGHT2 N4
    assert.deepEqual([...s.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map(m => m[1]), ['./lateness.js'], `${f}: no other import`);
  }
  assert.equal([...fs.readFileSync(path.join(SRC, 'lateness.js'), 'utf8').matchAll(/^\s*import\s/gm)].length, 0, 'lateness.js imports nothing');
});
