// MA-DEC-PREFLIGHT F3 + N1 — node --test --no-warnings "App/Corporate Atlas/tests/preflight-enrich.test.mjs"
// F3: analyticsWritesToday() reads meridian-ops d1-today through the service binding OPS when bound (URL only when not),
//     redirect: 'manual' on both paths, and any 3xx/4xx/5xx or bad body reads as "no data" (null).
// N1: deadmanPing() never throws: a synchronous throw inside it returns false.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.ENRICH_SRC || path.join(HERE, '../src/entities-enrich.js');
const M = await import(pathToFileURL(SRC).href);
const TOML = fs.readFileSync(path.join(HERE, '../wrangler-entities-enrich.toml'), 'utf8');
const URL_ = 'https://meridian-ops.example.workers.dev/api/ops/cf/d1-today';
const ok = (n) => new Response(JSON.stringify({ ok: true, rowsWritten: n }), { status: 200 });
const recorder = (answer) => { const calls = []; return { calls, fetch: async (u, init = {}) => { calls.push({ u: String(u), init }); return typeof answer === 'function' ? answer() : answer; } }; };

test('F3 (1) bound: one call through env.OPS to https://ops/api/ops/cf/d1-today with redirect manual; the URL is not fetched', async () => {
  const ops = recorder(ok(4321)), url = recorder(ok(1));
  assert.equal(await M.analyticsWritesToday({ OPS: ops, OPS_D1_TODAY_URL: URL_ }, url.fetch), 4321);
  assert.equal(ops.calls.length, 1); assert.equal(url.calls.length, 0);
  assert.equal(ops.calls[0].u, 'https://ops/api/ops/cf/d1-today');
  assert.equal(ops.calls[0].init.redirect, 'manual');
  assert.ok(ops.calls[0].init.signal, 'timeout kept');
});

test('F3 (2) not bound: the URL is the fallback, also with redirect manual', async () => {
  const url = recorder(() => ok(77));
  assert.equal(await M.analyticsWritesToday({ OPS_D1_TODAY_URL: URL_ }, url.fetch), 77);
  assert.equal(url.calls.length, 1); assert.equal(url.calls[0].u, URL_); assert.equal(url.calls[0].init.redirect, 'manual');
  assert.equal(await M.analyticsWritesToday({}, url.fetch), null, 'neither bound nor configured → null, no call');
  assert.equal(url.calls.length, 1);
  assert.equal(await M.analyticsWritesToday({ OPS: {}, OPS_D1_TODAY_URL: URL_ }, url.fetch), 77, 'an OPS without fetch() is not a binding');
});

test('F3 (3) 3xx/4xx/5xx, a bad body, or a throw read as "no data" on both paths (fail closed)', async () => {
  const answers = [
    () => new Response('', { status: 302, headers: { location: 'https://team.cloudflareaccess.com/cdn-cgi/access/login' } }),
    () => new Response('', { status: 301 }), () => new Response('{}', { status: 401 }), () => new Response('{}', { status: 403 }),
    () => new Response('{}', { status: 500 }), () => new Response('<html>', { status: 200 }),
    () => new Response(JSON.stringify({ ok: false, rowsWritten: 5 }), { status: 200 }),
    () => new Response(JSON.stringify({ ok: true, rowsWritten: '5' }), { status: 200 }),
    () => new Response(JSON.stringify({ ok: true, rowsWritten: 5.5 }), { status: 200 }),
    () => { throw new TypeError('network'); },
  ];
  for (const a of answers) {
    assert.equal(await M.analyticsWritesToday({ OPS: recorder(a) }), null, `binding: ${a}`);
    assert.equal(await M.analyticsWritesToday({ OPS_D1_TODAY_URL: URL_ }, recorder(a).fetch), null, `url: ${a}`);
  }
  // A binding failure is not retried over the URL (one fetch at most: Phase 1 has room for one).
  const url = recorder(ok(1));
  assert.equal(await M.analyticsWritesToday({ OPS: recorder(answers[0]), OPS_D1_TODAY_URL: URL_ }, url.fetch), null);
  assert.equal(url.calls.length, 0);
});

test('F3 (4) wrangler-entities-enrich.toml binds OPS → meridian-ops; the URL var is kept; nothing else added', () => {
  assert.match(TOML, /^\[\[services\]\]\nbinding = "OPS"\nservice = "meridian-ops"\n/m);
  assert.equal((TOML.match(/^\[\[services\]\]/gm) || []).length, 1);
  assert.match(TOML, /^OPS_D1_TODAY_URL = "https:\/\/meridian-ops\.navinmv1981\.workers\.dev\/api\/ops\/cf\/d1-today"$/m);
  assert.match(TOML, /^crons = \["0 6 \* \* \*", "50 6 \* \* \*"\]$/m, 'cron unchanged');
});

const ON = { OPS_INGEST_URL: 'https://meridian-ops.example/api/ops/ingest/run-event', OPS_EMITTER: 'entities-enrich-cf', OPS_INGEST_KEY: 'k' };
test('N1 (1) a synchronous throw from fetchImpl returns false and does not throw', () => {
  const logs = [], orig = console.log; console.log = (...a) => logs.push(a.join(' '));
  try {
    const ctx = { p: [], waitUntil(x) { this.p.push(x); } };
    let r;
    assert.doesNotThrow(() => { r = M.deadmanPing(ON, ctx, { fetchImpl: () => { throw new TypeError('sync'); } }); });
    assert.equal(r, false);
    assert.equal(ctx.p.length, 0);
    assert.ok(logs.some(l => /dead-man check not sent: TypeError/.test(l)));
  } finally { console.log = orig; }
});

test('N1 (2) a throw from now(), or from ctx.waitUntil, also returns false', () => {
  const orig = console.log; console.log = () => {};
  try {
    const ctx = { waitUntil() {} };
    assert.equal(M.deadmanPing(ON, ctx, { fetchImpl: async () => new Response('{}'), now: () => { throw new RangeError('clock'); } }), false);
    assert.equal(M.deadmanPing(ON, { waitUntil() { throw new Error('ctx'); } }, { fetchImpl: async () => new Response('{}') }), false);
    assert.equal(M.deadmanPing(ON, ctx, { fetchImpl: async () => new Response('{}') }), true, 'the normal path still sends');
  } finally { console.log = orig; }
});

// MA-DEC-PREFLIGHT2 N3 (PREFLIGHT.REVIEW §4): a 3xx whose body is valid-looking JSON. Here r.json() succeeds and the
// body passes the ok/rowsWritten checks, so only the !r.ok check makes it null: the test pins that check itself.
test('F3 (5) a 3xx with a valid-looking JSON body still reads as "no data" on the binding and URL paths', async () => {
  const body = JSON.stringify({ ok: true, rowsWritten: 1234 });
  for (const status of [301, 302, 303, 307, 308]) {
    const a = () => new Response(body, { status, headers: { 'content-type': 'application/json', location: 'https://team.cloudflareaccess.com/cdn-cgi/access/login' } });
    assert.equal(await a().json().then(d => d.rowsWritten), 1234, 'the body itself parses and would pass the body checks');
    assert.equal(await M.analyticsWritesToday({ OPS: recorder(a) }), null, `binding: ${status}`);
    assert.equal(await M.analyticsWritesToday({ OPS_D1_TODAY_URL: URL_ }, recorder(a).fetch), null, `url: ${status}`);
  }
});
