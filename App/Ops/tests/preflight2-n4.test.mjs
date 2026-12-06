// MA-DEC-PREFLIGHT2 N4 — node --test --no-warnings App/Ops/tests/preflight2-n4.test.mjs
// A holdings run that only deleted stale rows (the R1 first-visit delete budget-stopped: items_attempted > 0,
// items_progressed 0, cursor unchanged, no tier entry) reports detail.stale_rows_deleted > 0. That is progress, not
// frozen, in all three frozen checks: lateness.js jobState(), sweep-ext.js frozenBranches(), etf-cycle.js cycleFrom().
// A run that deleted nothing is still frozen. Pure functions only; no import from the ETF domain.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = process.env.OPS_SRC || path.join(path.dirname(fileURLToPath(import.meta.url)), '../src');
const L = await import(pathToFileURL(path.join(SRC, 'lateness.js')).href);
const X = await import(pathToFileURL(path.join(SRC, 'sweep-ext.js')).href);
const E = await import(pathToFileURL(path.join(SRC, 'etf-cycle.js')).href);

// One holdings end row as ops_job_run stores it: the run stopped in the stale-row delete of its first fund.
const row = (d, { cur = '71', att = 20, prog = 0, detail }) => ({ run_id: `h-${d}`, phase: 'end', event_type: 'partial', job_id: 'cf.meridian-holdings',
  emitter_id: 'holdings-cf', trigger: 'cron:0 4 * * sun,wed,fri', started_at: `2026-12-${d}T04:00:00Z`, ended_at: `2026-12-${d}T04:02:00Z`,
  cursor_before: cur, cursor_after: cur, items_attempted: att, items_progressed: prog, detail: JSON.stringify(detail), end_only: 1 });
const delDetail = (n) => ({ per_etf: [{ t: 'AGG', w: 70000 }], ...(n !== undefined ? { stale_rows_deleted: n } : {}) });
const three = (opts) => ['11', '13', '16'].map(d => row(d, opts));
const verdicts = (rows) => ({
  lateness: L.jobState(L.groupRuns(rows)) === 'frozen',
  sweep: (({ cursor, f4 }) => cursor || f4)(X.frozenBranches(rows)),
  cycle: E.cycleFrom(rows, Date.parse('2026-12-16T06:00:00Z')).metrics.frozen,
});
const all = (v) => ({ lateness: v, sweep: v, cycle: v });

test('N4 (1) one delete-only run (stale_rows_deleted > 0, progressed 0) → not frozen in lateness, sweep and etf-cycle', () => {
  assert.deepEqual(verdicts([row('16', { detail: delDetail(7000) })]), all(false));
});

test('N4 (2) three delete-only runs on the same cursor → not frozen (cursor branch exempt too)', () => {
  assert.deepEqual(verdicts(three({ detail: delDetail(7000) })), all(false));
});

test('N4 (3) the same runs without the field, or with 0 deleted, are still frozen', () => {
  assert.deepEqual(verdicts([row('16', { detail: delDetail() })]), all(true));
  assert.deepEqual(verdicts([row('16', { detail: delDetail(0) })]), all(true));
  assert.deepEqual(verdicts(three({ detail: delDetail(0) })), all(true));
});

test('N4 (4) staleDeleteProgress: detail.stale_rows_deleted must be a number > 0', () => {
  assert.equal(L.staleDeleteProgress({ stale_rows_deleted: 1 }), true);
  assert.equal(L.staleDeleteProgress({ stale_rows_deleted: '3' }), true);
  for (const d of [{ stale_rows_deleted: 0 }, { stale_rows_deleted: -5 }, { stale_rows_deleted: 'x' }, { stale_rows_deleted: null }, {}, null, undefined])
    assert.equal(L.staleDeleteProgress(d), false, JSON.stringify(d));
});

test('N4 (5) sweep-ext and etf-cycle use the shared lateness.js rule; lateness.js imports nothing (no cross-domain import)', () => {
  for (const f of ['sweep-ext.js', 'etf-cycle.js']) {
    const s = fs.readFileSync(path.join(SRC, f), 'utf8');
    assert.match(s, /staleDeleteProgress\(/, `${f} calls staleDeleteProgress`);
    assert.deepEqual([...s.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map(m => m[1]), ['./lateness.js'], `${f}: no other import`);
  }
  assert.equal([...fs.readFileSync(path.join(SRC, 'lateness.js'), 'utf8').matchAll(/^\s*import\s/gm)].length, 0);
});
