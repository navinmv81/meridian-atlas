// MA-DEC-OPS.SECURE (C1b D2) — the one call entities-enrich makes for the dead-man check on the health-check sweep.
// deadmanPing(): one fire-and-forget POST to meridian-ops' sweep endpoint (X-Ops-Check: deadman), same emitter and key
// as the heartbeats, inert when the heartbeats are; it never throws, never awaits in the job's flow, reads no ops_* table.
// The end-to-end path (06:00 firing → real meridian-ops check, budget ≤ 6 fetches) is in exp-backfill-wiring.test.mjs.
// Run: node --test "App/Corporate Atlas/tests/ops-deadman-ping.test.mjs"

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC_PATH = process.env.ENRICH_SRC ? new URL(`file://${process.env.ENRICH_SRC}`) : new URL('../src/entities-enrich.js', import.meta.url);
const mod = await import(SRC_PATH.href);
const src = readFileSync(SRC_PATH, 'utf8');

const ON = { OPS_INGEST_URL: 'https://meridian-ops.test/api/ops/ingest/run-event', OPS_EMITTER: 'entities-enrich-cf', OPS_INGEST_KEY: 'k-1' };
const ctxOf = () => { const p = []; return { waitUntil: x => p.push(x), p }; };

test('sends exactly one POST to …/api/ops/ingest/sweep with X-Ops-Check: deadman, the emitter headers and a v1 body', async () => {
  assert.equal(typeof mod.deadmanPing, 'function', 'deadmanPing is exported');
  const calls = []; const ctx = ctxOf();
  const sent = mod.deadmanPing(ON, ctx, { fetchImpl: async (u, i) => { calls.push([u, i]); return new Response('{}', { status: 201 }); } });
  await Promise.all(ctx.p);
  assert.equal(sent, true);
  assert.equal(calls.length, 1);
  const [u, i] = calls[0];
  assert.equal(u, 'https://meridian-ops.test/api/ops/ingest/sweep');
  assert.equal(i.method, 'POST');
  assert.equal(i.headers['X-Ops-Check'], 'deadman');
  assert.equal(i.headers['X-Ops-Emitter'], 'entities-enrich-cf');
  assert.equal(i.headers['X-Ops-Ingest-Key'], 'k-1');
  const body = JSON.parse(i.body);
  assert.equal(body.v, 1); assert.match(body.run_id, /^[0-9a-f-]{36}$/);
  assert.ok(i.signal, '2 s timeout signal set');
  assert.equal(ctx.p.length, 1, 'handed to ctx.waitUntil (fire-and-forget)');
});

test('inert (0 subrequests) when the heartbeats are: missing URL / emitter / key, OPS_HEARTBEATS_ENABLED="false", or a URL not ending in /run-event', () => {
  for (const env of [{ ...ON, OPS_INGEST_URL: undefined }, { ...ON, OPS_EMITTER: undefined }, { ...ON, OPS_INGEST_KEY: undefined },
                     { ...ON, OPS_HEARTBEATS_ENABLED: 'false' }, { ...ON, OPS_INGEST_URL: 'https://meridian-ops.test/api/ops/ingest/other' }]) {
    let n = 0; const ctx = ctxOf();
    assert.equal(mod.deadmanPing(env, ctx, { fetchImpl: async () => { n++; return new Response('{}'); } }), false);
    assert.equal(n, 0); assert.equal(ctx.p.length, 0);
  }
});

test('a failing meridian-ops (rejects, 500, 401) never throws into the job', async () => {
  for (const f of [async () => { throw new TypeError('fetch failed'); }, async () => new Response('x', { status: 500 }), async () => new Response('x', { status: 401 })]) {
    const ctx = ctxOf();
    assert.doesNotThrow(() => mod.deadmanPing(ON, ctx, { fetchImpl: f }));
    const settled = await Promise.allSettled(ctx.p);
    assert.ok(settled.every(s => s.status === 'fulfilled'), 'the waitUntil promise always resolves');
  }
});

test('static: called once, in scheduled() under isPhase1, before the hold/budget exits; never in fetch() (/run); no ops_* SQL', () => {
  const sched = src.slice(src.indexOf('async scheduled('), src.indexOf('async fetch(request'));
  const fetchH = src.slice(src.indexOf('async fetch(request'));
  assert.equal((src.match(/deadmanPing\(env, ctx\)/g) || []).length, 1, 'one call site');
  assert.match(sched, /if \(isPhase1\) deadmanPing\(env, ctx\);/);
  assert.ok(sched.indexOf('deadmanPing(env, ctx)') < sched.indexOf('checkHold(env)'), 'before the hold check');
  assert.ok(!/deadmanPing/.test(fetchH.slice(0, fetchH.indexOf('\n};'))), 'not in fetch()');
  assert.ok(!/\b(FROM|INTO|UPDATE|JOIN)\s+ops_/i.test(src), 'entities-enrich has no SQL on any ops_* table');
});
