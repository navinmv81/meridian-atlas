#!/usr/bin/env node
// MA-DEC-OPS.SECURE (ASSESS.SEC F5) — meridian-proxy's anonymous GET /api/ops-health is retired: it answers 410,
// with no CORS allowance and no D1 query (the MA-DEC-SEC.FIX0 pattern). System Health now comes from meridian-ops
// behind Access (GET /api/ops/admin/jobs?view=health); its shape and query checks — formerly here (MA-OCT-MON26.ENG1,
// ML-1025-3: never scan entity_master, PK range not LIKE, ≤ 4 queries) — moved to App/Ops/tests/ops-secure.test.mjs.
// Runs the real src/index.js fetch handler against a recording D1 stub (no network, no D1).
// Usage: node "App/ETF Refresh/tests/ops-health.test.mjs"
//   PROXY_SRC=<path to another index.js> runs the same checks against that copy (mutation check).
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');
const { default: worker } = await import(pathToFileURL(SRC).href);

let pass = 0, fail = 0;
const check = (name, ok, got) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  → ' + String(JSON.stringify(got)).slice(0, 400)}`); };

const seen = [];
function stmt(sql, args = []) {
  return {
    bind: (...a) => stmt(sql, a),
    async all() { seen.push(sql); return { results: [], meta: { rows_read: 0 } }; },
    async first() { seen.push(sql); return null; },
    async run() { seen.push(sql); return { results: [], meta: { changes: 0 } }; },
  };
}
const env = { DB: { prepare: sql => stmt(sql), batch: async ss => Promise.all(ss.map(s => s.all())) } };
const call = (p, init) => worker.fetch(new Request(`https://meridian-proxy.test${p}`, init), env, { waitUntil() {} });

for (const method of ['GET', 'HEAD', 'POST']) {
  seen.length = 0;
  const resp = await call('/api/ops-health', { method });
  check(`${method} /api/ops-health → 410`, resp.status === 410, resp.status);
  check(`${method} /api/ops-health: no Access-Control-Allow-Origin`, resp.headers.get('access-control-allow-origin') === null, resp.headers.get('access-control-allow-origin'));
  check(`${method} /api/ops-health: no D1 query`, seen.length === 0, seen);
  check(`${method} /api/ops-health: Cache-Control no-store`, resp.headers.get('cache-control') === 'no-store', resp.headers.get('cache-control'));
}
seen.length = 0;
const body = await (await call('/api/ops-health')).json();
check('410 body says where it went, carries no health data', body.ok === false && /gone/.test(body.error) && !('pipeline' in body) && !('coverage' in body), body);
check('?query string does not bring the old route back', (await call('/api/ops-health?x=1')).status === 410, null);

// Other proxy routes are untouched: an unrelated route still reaches its handler (it issues its D1 query).
seen.length = 0;
const other = await call('/api/etf-list');
check('other routes unchanged: /api/etf-list still runs its query (not 410)', other.status !== 410 && seen.length > 0, { status: other.status, seen: seen.length });

console.log(`\nops-health retired (OPS.SECURE): ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
