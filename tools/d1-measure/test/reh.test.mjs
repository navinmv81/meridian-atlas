// MA-DEC-D1TOOL.REH — tests for plans/reh.json and its statement kit (kits/reh). No D1, no wrangler, no HTTP: runs use
// test/fake-wrangler.mjs through the test-only hooks (NODE_ENV=test), as d1m.test.mjs does.
//   node --test --no-warnings tools/d1-measure/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { render, checkReadOnlySingle, sha256 } from '../render.mjs';
import { validatePlan, LEDGER_DIR, REPO } from '../d1m.mjs';
import { build, statements, m6List, d1qText, d1qStatements as m6Split, accList, RELEASE, RUNBOOK_V4, M3_PAIR, M6_FILES } from '../kits/reh/build-kit.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TOOL = path.resolve(HERE, '..');
const D1M = path.join(TOOL, 'd1m.mjs');
const FAKE = path.join(HERE, 'fake-wrangler.mjs');
const KITDIR = path.join(TOOL, 'kits/reh');
const PLAN = path.join(TOOL, 'plans/reh.json');
const REH_LEDGER = path.join(HERE, 'fixtures/reh-ledger');   // the real ledger after MEASURE.CTRY2, byte for byte (66 lines)
const ACCOUNT = '0123456789abcdef0123456789abcdef';
const WED = '2026-12-23T09:00:00Z';
const WED_TODAY = { ok: true, date: '2026-12-23', rowsRead: 60000 };
const git = (args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26 });

// ---- canned D1 answers ----
const d1 = (rows, rowsRead) => ({ json: [{ results: rows, success: true, meta: { served_by_region: 'TEST', duration: 1.5, changes: 0, changed_db: false, rows_read: rowsRead, rows_written: 0 } }] });
const tree = (...details) => ({ json: [{ results: details.map((detail, i) => ({ id: i + 2, parent: 0, notused: 0, detail })), success: true, meta: { rows_read: 0, rows_written: 0 } }] });
const SEEK = tree('SEARCH t USING INDEX sqlite_autoindex_t_1 (k=?)');

function sandbox({ responses = [], d1today = WED_TODAY, now = WED } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd1m-reh-'));
  fs.writeFileSync(path.join(dir, 'scenario.json'), JSON.stringify({ responses }));
  fs.writeFileSync(path.join(dir, 'd1today.json'), JSON.stringify(d1today));
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'test', CLOUDFLARE_ACCOUNT_ID: ACCOUNT, D1M_TEST_WRANGLER: FAKE,
    D1M_TEST_D1_TODAY: path.join(dir, 'd1today.json'), D1M_TEST_NOW: now,
    FAKE_D1_SCENARIO: path.join(dir, 'scenario.json'), FAKE_D1_STATE: path.join(dir, 'state'), FAKE_D1_LOG: path.join(dir, 'argv.log'), FAKE_D1_VERSION_LOG: path.join(dir, 'version.log') };
  const ledger = path.join(dir, 'ledger');
  fs.mkdirSync(ledger, { recursive: true });
  for (const f of ['ledger.jsonl', 'attempts.jsonl']) fs.copyFileSync(path.join(REH_LEDGER, f), path.join(ledger, f));
  return {
    ledger,
    run(plan) {
      const f = path.join(dir, 'plan.json');
      fs.writeFileSync(f, JSON.stringify({ ...plan, ledger }));
      const r = spawnSync(process.execPath, [D1M, 'run', f, '--ledger', ledger], { env, encoding: 'utf8' });
      return { code: r.status, out: r.stdout, err: r.stderr };
    },
    calls() { const f = path.join(dir, 'argv.log'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; },
    recs() { return fs.readFileSync(path.join(ledger, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).slice(66); },
  };
}
const plan = () => JSON.parse(fs.readFileSync(PLAN, 'utf8'));
// a clean canned answer for every step: explains are index seeks (0 rows), reads return their expected-size figure
const cleanResponses = (p, over = {}) => p.steps.map((s) => over[s.id] ?? (s.kind === 'explain' ? SEEK
  : d1(s.months_as ? [{ report_month: '2026-05' }] : [{ n: 1 }], Math.min(s.budget, Math.max(1, Math.floor(s.budget / 2))))));

// =====================================================================================================================
// The kit: every statement is the go-live's text
// =====================================================================================================================
test('kit: the committed statements/, rendered/ and manifest.json equal a fresh build from the release commit and the runbook lines', () => {
  const files = build();
  for (const [f, t] of files) assert.equal(fs.readFileSync(path.join(KITDIR, f), 'utf8'), t, f);
  for (const d of ['statements', 'rendered']) for (const f of fs.readdirSync(path.join(KITDIR, d))) assert.ok(files.has(`${d}/${f}`), `${d}/${f} is not built`);
  const S = statements();
  assert.deepEqual(S.filter((s) => s.group !== 'M-6').map((s) => s.name), ['m1-g2', 'm2-days-postcheck', 'm2-jobs-precheck-2', 'm2-jobs-precheck-1', 'm2-jobs-postcheck', 'm3-pair-read', 'm3-cost-3b',
    'm4-ptotal-pre-120', 'm4-ptotal-pre-121', 'm4-ptotal-post', 'm5-uit-p1', 'm5-uit-p2', 'm5-uit-p3', 'm5-uit-p4', 'm5-uit-p5', 'm5-uit-g3', 'm5-uit-q1', 'm5-uit-q2', 'm5-uit-q3', 'm5-uit-q4']);
  assert.deepEqual(S.filter((s) => s.form === 'helper').map((s) => s.name), ['m3-pair-read'], 'one statement only is not a go-live statement');
  for (const s of S.filter((x) => !x.explain_only)) checkReadOnlySingle(render(s.text, /\?/.test(s.text) ? M3_PAIR : []), 'query');
  // M-6 (v2): 88 explain-only statements, in M6_FILES order; each passes the explain check and has no read rendering
  const m6 = S.filter((s) => s.group === 'M-6');
  assert.equal(m6.length, 88);
  assert.ok(m6.every((s) => s.explain_only && s.form === 'D1Q'));
  assert.deepEqual(m6.map((s) => s.name), M6_FILES.flatMap((f) => Array.from({ length: f.n }, (_, i) => `m6-${f.short}-${String(i + 1).padStart(String(f.n).length, '0')}`)));
  for (const s of m6) {
    checkReadOnlySingle(`EXPLAIN QUERY PLAN ${render(s.text, [])}`, 'explain');
    assert.ok(!files.has(`rendered/${s.name}.sql`), `${s.name} has no read rendering`);
    assert.match(s.text, /^(INSERT|UPDATE|DELETE)\b/, s.name);
  }
  assert.equal(S.filter((s) => s.explain_only).length, 88);
});

test('kit: the G2 line it takes from runbook v5.1 (79bf174) is unchanged in the working-tree runbook (v5.2)', () => {
  const g2 = fs.readFileSync(path.join(KITDIR, 'statements/m1-g2.sql'), 'utf8').trimEnd();
  const rb = fs.readFileSync(path.join(REPO, 'claude/packets/MA-DEC-GOLIVE_Runbook.md'), 'utf8');
  assert.equal(rb.split(`D1R "${g2}"`).length - 1, 1);
  assert.match(rb, /^VERSION:\s+v5\.2\b/m);
});

test('kit: the D1Q sources at the release commit equal the working tree, and the kit\'s D1Q rendering equals `grep -v \'^[[:space:]]*--\'` inside $(…)', () => {
  const files = ['App/Ops/migrations/registry-2026-12-holdings-days-postcheck.sql', 'App/Ops/migrations/registry-2026-12-jobs-precheck.sql', 'App/Ops/migrations/registry-2026-12-jobs-postcheck.sql',
    'App/Corporate Atlas/migrations/ma-dec-hld-uit-link-1-precheck.sql', 'App/Corporate Atlas/migrations/ma-dec-hld-uit-link-3-postcheck.sql', 'App/Corporate Atlas/bonds/apply/ptotal-rows.tsv',
    ...M6_FILES.map((f) => f.file)];
  for (const f of files) {
    const rel = git(['show', `${RELEASE}:${f}`]);
    assert.equal(fs.readFileSync(path.join(REPO, f), 'utf8'), rel, `${f} differs from ${RELEASE}`);
    if (!f.endsWith('.sql')) continue;
    const sh = spawnSync('bash', ['-c', 'out="$(grep -v \'^[[:space:]]*--\' "$1")"; printf %s "$out"', '_', f], { cwd: REPO, encoding: 'utf8' });
    assert.equal(sh.status, 0);
    assert.equal(d1qText(rel), sh.stdout, f);
  }
});

test('kit: $ACC equals the v4 S6b.2 shell line run as written; the 1.2.0 statement holds all 171 accessions, once each', () => {
  const v4 = git(['show', `${RUNBOOK_V4}:claude/packets/MA-DEC-GOLIVE_Runbook.md`]);
  const line = v4.match(/^\s*(ACC=\$\(tail -n \+2 "App\/Corporate Atlas\/bonds\/apply\/ptotal-rows\.tsv" .*\))$/m)[1];
  const sh = spawnSync('bash', ['-c', `${line}; printf %s "$ACC"`], { cwd: REPO, encoding: 'utf8' });
  assert.equal(sh.status, 0, sh.stderr);
  const acc = accList(fs.readFileSync(path.join(REPO, 'App/Corporate Atlas/bonds/apply/ptotal-rows.tsv'), 'utf8'));
  assert.equal(acc, sh.stdout);
  const t = fs.readFileSync(path.join(KITDIR, 'statements/m4-ptotal-pre-120.sql'), 'utf8');
  assert.ok(t.includes(`IN (${sh.stdout})`));
  const ids = sh.stdout.split(',');
  assert.equal(ids.length, 171);
  assert.equal(new Set(ids).size, 171);
});

test('kit: 3b is v4 S4.3\'s D1R with $PAIRS = one tuple as its jq renders it; the pair read is a PK point read of that pair', () => {
  const t = fs.readFileSync(path.join(KITDIR, 'rendered/m3-cost-3b.sql'), 'utf8');
  // jq: map("(\($q)\(.series_id)\($q), \($q)\(.report_month)\($q))") | join(", ") with one 1a row
  const pairs = `('${M3_PAIR[0]}', '${M3_PAIR[1]}')`;
  assert.equal(t, `SELECT COUNT(*) AS n FROM fund_snapshot_monthly WHERE (series_id, report_month) IN (VALUES ${pairs});\n`);
  assert.equal(fs.readFileSync(path.join(KITDIR, 'rendered/m3-pair-read.sql'), 'utf8'), `SELECT report_month FROM fund_snapshot_monthly WHERE series_id = '${M3_PAIR[0]}' AND report_month = '${M3_PAIR[1]}';\n`);
});

test('kit: the vendored splitter is the release build\'s copy (body sha dae7a5ff…) and each function is wrangler 4.96.0\'s own', () => {
  const v = fs.readFileSync(path.join(KITDIR, 'wrangler-splitter-4.96.0.mjs'), 'utf8');
  const body = v.split('\n').slice(5).join('\n');
  assert.equal(sha256(body), 'dae7a5ff141956fb30acc5e7a796a75e0e10ab1e19a174c413e4e31c86b777cf');
  const cli = path.join(REPO, 'App/Corporate Atlas/node_modules/wrangler/wrangler-dist/cli.js');
  if (!fs.existsSync(cli)) return;   // node_modules is not committed; checked where it is installed
  const src = fs.readFileSync(cli, 'utf8');
  const fns = body.split(/\n(?=function )/).filter((x) => x.startsWith('function ')).map((x) => x.replace(/\nexport \{[^}]*\};?\s*$/, '').trimEnd());
  assert.ok(fns.length >= 10);
  for (const f of fns) assert.ok(src.includes(f), `not in cli.js: ${f.slice(0, 40)}`);
});

test('M-6 (v2): the tool accepts EXPLAIN QUERY PLAN of all 88 reproducible apply/rollback statements; each is explained once in the plan, budget 0; E4 and R3 stay on the day', () => {
  const L = m6List();
  assert.equal(L.filter((x) => x.reproducible).length, 88);
  assert.deepEqual(Object.entries(L.reduce((a, x) => ({ ...a, [x.step]: (a[x.step] ?? 0) + 1 }), {})), [
    ['S8.3 registry apply', 10], ['S8.3 registry apply-manual', 26], ['S8 rollback (registry)', 36], ['S8.4 DAYS F2 apply', 2], ['S8 / §6.2 #5 DAYS F2 rollback', 2],
    ['S6b.3 ptotal apply', 5], ['S6b / §6.2 #7b ptotal rollback', 5], ['S7.3 UIT apply', 1], ['S7 UIT rollback', 1], ['S4.2 COST delete (E4)', 1], ['S4 rollback R3 (optional)', 1]]);
  for (const x of L.filter((y) => y.reproducible)) assert.equal(x.tool_refusal, null, `${x.step} ${x.statement}`);
  // the day-rendered two are not in the plan: E4 (WITH … DELETE) is still refused by the narrow feature; R3 is rendered on the day
  const day = L.filter((y) => !y.reproducible);
  assert.deepEqual(day.map((y) => [y.step, y.kit_statement]), [['S4.2 COST delete (E4)', null], ['S4 rollback R3 (optional)', null]]);
  assert.match(day[0].tool_refusal, /DELETE is not allowed/);
  const manifest = JSON.parse(fs.readFileSync(path.join(KITDIR, 'manifest.json'), 'utf8'));
  assert.deepEqual(manifest.m6, L);
  const p = plan();
  const m6steps = p.steps.filter((s) => group(s) === 'M6');
  assert.deepEqual(m6steps.map((s) => s.statement), L.filter((y) => y.reproducible).map((y) => y.kit_statement));
  for (const s of m6steps) assert.deepEqual([s.kind, s.budget, s.params, s.id], ['explain', 0, [], `REH-${s.statement.replace(/^m6/, 'M6')}-plan`]);
  // no query step ever names an apply/rollback statement; the kit text explained is the release text
  for (const s of p.steps.filter((x) => x.kind === 'query')) assert.ok(!/^m6-/.test(s.statement) && !/apply|rollback|delete/i.test(s.statement), s.id);
  for (const y of L.filter((z) => z.reproducible)) assert.equal(fs.readFileSync(path.join(KITDIR, 'statements', `${y.kit_statement}.sql`), 'utf8'), `${d1qStatementsAt(y.file)[Number(y.statement.split(' ')[0]) - 1].trim()}\n`);
});
const d1qStatementsAt = (() => { const c = new Map(); return (f) => { if (!c.has(f)) c.set(f, m6Split(git(['show', `${RELEASE}:${f}`]))); return c.get(f); }; })();

// =====================================================================================================================
// The plan
// =====================================================================================================================
const LIMITS = { M1: { set: 20 }, M2: { set: 250, single: 100 }, M3: { set: 2 * 1 + 10 }, M4: { set: 34000 }, M5: { set: 1100 }, M6: { set: 0 } };
const group = (s) => s.id.split('-')[1];

test('reh.json: §7.1 order, explain before every read, budgets whose sum is each set limit, the tool\'s stop at the budget, gates and worst case ≤ 100,000', () => {
  const p = plan();
  validatePlan(structuredClone(p));
  assert.deepEqual([p.plan, p.runnable, p.ledger, p.kit, p.day_cap_rows, p.d1_today_max_rows_read, p.inputs], ['reh', true, LEDGER_DIR, 'tools/d1-measure/kits/reh', 100000, 2000000, {}]);
  // v2 (DML-1221-9 decision 1): SCAN bond_offering_fact allowed plan-wide — the tool cannot scope M-S1 to a step
  assert.deepEqual(p.m_s1, { forbid: ['SCAN fund_holdings_monthly', 'SCAN ops_case_event', 'SCAN fund_snapshot_monthly', 'ANY('], inner_scan_allow: [] });
  // groups in the §7.1 order, each statement explained right before its read
  const order = [...new Set(p.steps.map(group))];
  assert.deepEqual(order, ['M1', 'M2', 'M3', 'M4', 'M5', 'M6']);
  p.steps.forEach((s, i) => {
    assert.match(s.id, /^REH-M[1-6]-/);
    if (group(s) === 'M6') assert.equal(s.kind, 'explain', `${s.id}: M-6 is explain only`);
    if (s.kind === 'query') assert.deepEqual([p.steps[i - 1].kind, p.steps[i - 1].statement, p.steps[i - 1].params], ['explain', s.statement, s.params], s.id);
    if (s.kind === 'explain') assert.equal(s.budget, 0, s.id);
    if (s.kind === 'query') assert.equal(s.stop_at_rows_read, s.budget + 1, `${s.id}: stops when rows_read > budget`);
    for (const k of ['rows_in', 'project_from', 'after_stop', 'clear_floor', 'max_ratio_rise', 'largest', 'pick', 'require_rows']) assert.ok(!(k in s), `${s.id} ${k}`);
  });
  // every query step reads one statement once; M-3's 3b is explain only, fed by the pair read
  const q = p.steps.filter((s) => s.kind === 'query');
  assert.equal(new Set(q.map((s) => s.statement)).size, q.length);
  assert.deepEqual(p.steps.filter((s) => s.statement === 'm3-cost-3b').map((s) => [s.kind, s.params]), [['explain', [M3_PAIR[0], { $: 'm3pair.months.0' }]]]);
  const pr = p.steps.find((s) => s.id === 'REH-M3-pair');
  assert.deepEqual([pr.params, pr.months_as, pr.expect_months], [M3_PAIR, 'm3pair', [M3_PAIR[1]]]);
  // the first query step carries d1-today < 2,000,000 (the plan's threshold is the same)
  assert.equal(q[0].id, 'REH-M1-g2');
  assert.equal(q[0].d1_today_max_rows_read, 2000000);
  // set limits: per-statement budgets whose sum equals the §7.1 limit; M-2 single ≤ 100
  const sum = {};
  for (const s of p.steps) sum[group(s)] = (sum[group(s)] ?? 0) + s.budget;
  assert.deepEqual(sum, { M1: 20, M2: 250, M3: 10, M4: 34000, M5: 1100, M6: 0 });
  assert.deepEqual(['REH-M4-pre-120', 'REH-M4-pre-121', 'REH-M4-post'].map((id) => p.steps.find((s) => s.id === id).budget), [4000, 15000, 15000]);
  for (const [g, l] of Object.entries(LIMITS)) assert.ok(sum[g] <= l.set, g);
  assert.ok(p.steps.filter((s) => group(s) === 'M2').every((s) => s.budget <= LIMITS.M2.single));
  // worst case at the tool's 2 × budget stop, computed: 2 × (20 + 250 + 10 + 34,000 + 1,100) = 70,760 ≤ 100,000
  const worst = p.steps.reduce((a, s) => a + 2 * s.budget, 0);
  assert.equal(worst, 70760);
  assert.ok(worst <= 100000 && worst <= p.day_cap_rows);
  assert.equal(p.steps.length, 127);
  // ids are new: not in the ledger fixture nor in any other plan
  const used = new Set();
  for (const f of ['ledger.jsonl', 'attempts.jsonl']) for (const l of fs.readFileSync(path.join(REH_LEDGER, f), 'utf8').trim().split('\n')) used.add(JSON.parse(l).step.toLowerCase());
  for (const f of fs.readdirSync(path.join(TOOL, 'plans')).filter((f) => f.endsWith('.json') && f !== 'reh.json')) for (const x of JSON.parse(fs.readFileSync(path.join(TOOL, 'plans', f), 'utf8')).steps) used.add(x.id.toLowerCase());
  assert.ok(p.steps.every((s) => !used.has(s.id.toLowerCase())));
  // the day is not a tool gate: it is written in the plan note
  assert.match(p.note, /run only on Wed 23 Dec 2026, after 08:15Z and before 11:37Z/);
});

test('reh.json: dry-run against the fixture copy of the real ledger (c2688df4…, 66 lines) prints every rendered statement — no collision, nothing deferred, each = the kit\'s rendered file', () => {
  assert.equal(sha256(fs.readFileSync(path.join(REH_LEDGER, 'ledger.jsonl'), 'utf8')), 'c2688df4380b61b6e9cf0d501e63c73b547647a817c892106bba7729013e1a7c');
  assert.equal(sha256(fs.readFileSync(path.join(REH_LEDGER, 'attempts.jsonl'), 'utf8')), '7d82bb9058cde3377398eb859fe90ef0127e152632b10127667ce69c52c300c8');
  const r = spawnSync(process.execPath, [D1M, 'dry-run', PLAN, '--show-sql', '--ledger', REH_LEDGER], { env: { PATH: process.env.PATH }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout;
  assert.match(out, /runnable: yes/);
  assert.match(out, /reh-ledger — 66 record\(s\); step-id collisions: none; after_stop: ok/);
  assert.ok(!/DEFERRED|STOPS before the call|LEDGER PROBLEMS/.test(out));
  const p = plan();
  for (const s of p.steps) {
    const block = out.split('\n').findIndex((l) => l.startsWith(`${s.id}  [${s.kind}]`));
    assert.ok(block >= 0, s.id);
    assert.match(out.split('\n')[block + 1], /= kit rendered\//, `${s.id} equals a kit rendered file`);
    assert.match(out.split('\n')[block + 2], group(s) === 'M6' ? /^      \| EXPLAIN QUERY PLAN (INSERT|UPDATE|DELETE)\b/ : /^      \| (EXPLAIN QUERY PLAN )?(SELECT|WITH)\b/, `${s.id} prints its SQL`);
  }
  assert.equal((out.match(/^      \| EXPLAIN QUERY PLAN /gm) ?? []).length, p.steps.filter((s) => s.kind === 'explain').length);
  assert.match(out, /planned maximum \(every step at budget\): 35,380 rows ≤ day cap 100,000/);
});

test('reh.json: canned Wednesday run over the real ledger — 127 calls (88 of them M-6 explains of write statements), the exact kit statements are sent, 3b is rendered from the pair read', () => {
  const p = plan();
  const s = sandbox({ responses: cleanResponses(p) });
  const r = s.run(p);
  assert.equal(r.code, 0, r.err + r.out);
  const calls = s.calls();
  assert.equal(calls.length, 127);
  assert.equal(calls.filter((c) => /^EXPLAIN QUERY PLAN (INSERT|UPDATE|DELETE)\b/.test(c.at(-1))).length, 88);
  p.steps.forEach((st, i) => {
    const f = st.kind === 'explain' ? `${st.statement}.explain.sql` : `${st.statement}.sql`;
    assert.equal(`${calls[i].at(-1)};\n`, fs.readFileSync(path.join(KITDIR, 'rendered', f), 'utf8'), st.id);
  });
  const recs = s.recs();
  assert.deepEqual(recs.map((x) => x.step), p.steps.map((x) => x.id));
  assert.ok(recs.every((x) => x.stop === null));
  assert.deepEqual(recs.find((x) => x.step === 'REH-M3-pair').outputs, { m3pair: { months: ['2026-05'] } });
});

test('reh.json: stops — over a statement\'s budget (the set limit holds), the pair gone, an M-S1 scan, d1-today, the window', () => {
  const p = plan();
  const idx = (id) => p.steps.findIndex((s) => s.id === id);
  // M-2: the registry pre-check reads 101 > 100 → stop after the call, nothing later runs
  const a = sandbox({ responses: cleanResponses(p, { 'REH-M2-jobs-pre-1': d1([{ n: 1 }], 101) }) });
  const ra = a.run(p);
  assert.equal(ra.code, 3);
  assert.match(ra.err, /REH-M2-jobs-pre-1: rows_read 101 ≥ stop_at_rows_read 101/);
  assert.equal(a.calls().length, idx('REH-M2-jobs-pre-1') + 1);
  // M-4 (v2): the 1.2.0 precondition at the LOCAL estimate 1,990 runs on; above 4,000 it stops before M-5
  const b0 = sandbox({ responses: cleanResponses(p, { 'REH-M4-pre-120': d1([{ n: 171 }], 1990) }) });
  assert.equal(b0.run(p).code, 0);
  const b = sandbox({ responses: cleanResponses(p, { 'REH-M4-pre-120': d1([{ n: 171 }], 4001) }) });
  const rb = b.run(p);
  assert.equal(rb.code, 3);
  assert.match(rb.err, /REH-M4-pre-120: rows_read 4001 ≥ stop_at_rows_read 4001/);
  assert.ok(!b.recs().some((x) => /^REH-M5/.test(x.step)));
  // 1.2.1 and the post-check: SCAN bond_offering_fact is allowed now (v2); each read of 11,576 runs on, 15,001 stops
  const c = sandbox({ responses: cleanResponses(p, { 'REH-M4-pre-121-plan': tree('SCAN bond_offering_fact'), 'REH-M4-pre-121': d1([{ n: 0 }], 11576),
    'REH-M4-post-plan': tree('SCAN bond_offering_fact'), 'REH-M4-post': d1([{ n: 0, before_exp: null }], 11576) }) });
  const rc = c.run(p);
  assert.equal(rc.code, 0, rc.err);
  assert.equal(c.calls().length, p.steps.length);
  for (const id of ['REH-M4-pre-121', 'REH-M4-post']) {
    const c2 = sandbox({ responses: cleanResponses(p, { [id]: d1([{ n: 0 }], 15001) }) });
    const rc2 = c2.run(p);
    assert.equal(rc2.code, 3);
    assert.match(rc2.err, new RegExp(`${id}: rows_read 15001 ≥ stop_at_rows_read 15001`));
    assert.equal(c2.calls().length, idx(id) + 1);
  }
  // M-6: an explain of a write statement that reads or writes a row stops; an M-S1 scan in its tree stops; the run never sends a bare write
  for (const [over, re] of [[{ json: [{ ...SEEK.json[0], meta: { rows_read: 0, rows_written: 1 } }] }, /rows_written 1/], [{ json: [{ ...SEEK.json[0], meta: { rows_read: 3, rows_written: 0 } }] }, /rows_read 3 > 2 × budget 0/],
    [tree('SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?)', 'SCAN ops_case_event'), /M-S1: forbidden "SCAN ops_case_event"/]]) {
    const id = 'REH-M6-jobs-rollback-02-plan';
    const m = sandbox({ responses: cleanResponses(p, { [id]: over }) });
    const rm = m.run(p);
    assert.equal(rm.code, 3);
    assert.match(rm.err, new RegExp(`${id}: .*${re.source}`));
    assert.equal(m.calls().length, idx(id) + 1);
    assert.ok(m.calls().every((x) => /^(EXPLAIN QUERY PLAN |SELECT|WITH)/.test(x.at(-1))));
  }
  // a skip-scan reads the table without the word SCAN
  const k = sandbox({ responses: cleanResponses(p, { 'REH-M4-pre-121-plan': tree('SEARCH bond_offering_fact USING PRIMARY KEY (ANY(accession_number) AND ANY(tranche_seq) AND field=?)') }) });
  assert.match(k.run(p).err, /REH-M4-pre-121-plan: M-S1: forbidden "ANY\("/);
  // the pair's header is gone → stop at the pair read, before 3b's plan
  const d = sandbox({ responses: cleanResponses(p, { 'REH-M3-pair': d1([], 1) }) });
  const rd = d.run(p);
  assert.equal(rd.code, 3);
  assert.match(rd.err, /REH-M3-pair: served months for m3pair are \[\], expected \["2026-05"\]/);
  // an explain that reads a row stops (budget 0)
  const e = sandbox({ responses: cleanResponses(p, { 'REH-M1-g2-plan': { json: [{ ...SEEK.json[0], meta: { rows_read: 1, rows_written: 0 } }] } }) });
  assert.match(e.run(p).err, /REH-M1-g2-plan: rows_read 1 > 2 × budget 0/);
  // d1-today at 2,000,000 refuses the first call; Sunday and the 11:40 window refuse too (0 calls)
  for (const [opt, re] of [[{ d1today: { ...WED_TODAY, rowsRead: 2000000 } }, /d1-today rowsRead 2000000 ≥ 2000000/],
    [{ now: '2026-12-27T09:00:00Z', d1today: { ...WED_TODAY, date: '2026-12-27' } }, /Sunday/], [{ now: '2026-12-23T11:45:00Z' }, /11:40–12:10Z/]]) {
    const x = sandbox({ responses: cleanResponses(p), ...opt });
    const rx = x.run(p);
    assert.equal(rx.code, 3);
    assert.match(rx.err, re);
    assert.equal(x.calls().length, 0);
  }
  // the day cap: a Wednesday that already spent 99,950 in the tool refuses the first read over 50 (100,000)
  const f = sandbox({ responses: cleanResponses(p) });
  fs.appendFileSync(path.join(f.ledger, 'ledger.jsonl'), `${JSON.stringify({ step: 'X-earlier', kind: 'query', statement: 'x', t_start: '2026-12-23T08:30:00.000Z', rows_read: 99950 })}\n`);
  const rf = f.run(p);
  assert.equal(rf.code, 3);
  assert.match(rf.err, /spent 999\d\d \+ budget \d+ > day cap 100000/);
});
