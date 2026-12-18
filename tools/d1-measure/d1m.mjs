#!/usr/bin/env node
// MA-DEC-D1TOOL — d1m: the one committed tool for every live D1 measurement call (DML-1216-3/-4).
//
//   node tools/d1-measure/d1m.mjs dry-run <plan.json> [--show-sql] [--ledger <dir>]
//                                                                       renders every step and lists its gates; no D1, no HTTP;
//                                                                       with --ledger (read only): step-id collisions,
//                                                                       after_stop and projections against that ledger
//   node tools/d1-measure/d1m.mjs run <plan.json> --ledger <dir>        runs the plan, read-only, one statement per call
//
// The only command it can run is   npx wrangler d1 execute meridian-etf --remote --json --command <sql>
// (never the import-API transport: MEASURE v2 report §1, GOLIVE.PLAN.REVIEW M1). Every rule below is enforced in code and
// tested in tools/d1-measure/test/d1m.test.mjs. On any stop it writes the ledger + summary and exits non-zero at once;
// it never asks a question and never waits.
//
// Test-only hooks (refused unless NODE_ENV=test): D1M_TEST_WRANGLER (executable used in place of npx),
// D1M_TEST_D1_TODAY (JSON file used in place of the d1-today GET), D1M_TEST_NOW (ISO time used as the clock; `<ISO>@<ms>`
// makes the clock move on by <ms> at every read — MA-DEC-D1TOOL.DAY2 N-5's test).
// `run` takes all three or none (MA-DEC-D1TOOL.FIX D-1), and records which were set, and NODE_ENV, in every ledger line
// and the summary.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { render, checkReadOnlySingle, sha256 } from './render.mjs';
import { planNodes, treeText, treeSha, compareBaseline, mS1 } from './tree.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '../..');
const WRANGLER_CWD = path.join(REPO, 'App/ETF Refresh');          // the folder the MEASURE v2 calls ran from
export const DATABASE = 'meridian-etf';
export const D1_TODAY_URL = 'https://meridian-ops.navinmv1981.workers.dev/api/ops/cf/d1-today';   // anonymous, 0 D1
const RATIO_RISE_MAX = 1.5, OVER_BUDGET_MAX = 2, ROWS_IN_STEP_MAX = 10;
// MA-DEC-D1TOOL.DAY2C: a step may declare its own ratio tolerance (max_ratio_rise), from RATIO_RISE_MAX up to this; it
// replaces RATIO_RISE_MAX for that step's ratio stop only. Every other stop is unchanged.
export const RATIO_RISE_LIMIT = 3.0;
export const ratioRiseOf = (step) => step.max_ratio_rise ?? RATIO_RISE_MAX;
export const WRANGLER_TIMEOUT_MS = 180000;   // one call can block this long; the window gate looks this far ahead (D-6)
export const TEST_HOOKS = ['D1M_TEST_WRANGLER', 'D1M_TEST_D1_TODAY', 'D1M_TEST_NOW'];
// MA-DEC-D1TOOL.FIX D-3: the ONE ledger every runnable plan writes to (Main Lane decision; absolute, outside the repo,
// durable). Day 1, day 2 and the Exposure day share it, so the re-run guard, the day cap and every projection see all runs.
export const LEDGER_DIR = '/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger';

// The single wrangler command line for a measurement (argv after the executable).
export const wranglerArgv = (sql) => ['wrangler', 'd1', 'execute', DATABASE, '--remote', '--json', '--command', sql];
// D-8: the one other argv — `wrangler --version`, once per run, local only: `--no` stops npx installing (no registry
// fetch) and npm_config_offline keeps npm off the network; any failure records "unknown". MA-DEC-D1TOOL.DAY2 N-1
// (FIX.REVIEW F-9): the `--` is needed — `npx --no wrangler --version` is read by npx itself and prints npm's version
// (11.11.0 on this Mac), not wrangler's (4.96.0); after `--` the flag goes to wrangler.
export const VERSION_ARGV = ['--no', '--', 'wrangler', '--version'];

export class Stop extends Error {}
const stop = (msg) => { throw new Stop(msg); };

// ---------- clock and window ----------
let clockReads = 0;
export function now() {
  const t = process.env.D1M_TEST_NOW;
  if (!t) return new Date();
  const m = t.match(/^(.*)@(\d+)$/);
  if (!m) return new Date(t);
  return new Date(new Date(m[1]).getTime() + Number(m[2]) * clockReads++);
}
// Blocked windows (UTC): Sunday all day; 04:00–05:00 (holdings / entities-seed crons); 05:50–07:10 (enrich);
// 11:40–12:10, 17:40–18:10, 23:50–00:10 (freezes). Start inclusive, end exclusive. Returns the reason or null.
export function blockedWindow(d) {
  if (Number.isNaN(d.getTime())) return 'clock is not a valid time';
  if (d.getUTCDay() === 0) return 'Sunday (UTC)';
  const m = d.getUTCHours() * 60 + d.getUTCMinutes();
  const W = [[4 * 60, 5 * 60, '04:00–05:00Z'], [5 * 60 + 50, 7 * 60 + 10, '05:50–07:10Z'], [11 * 60 + 40, 12 * 60 + 10, '11:40–12:10Z'],
    [17 * 60 + 40, 18 * 60 + 10, '17:40–18:10Z'], [23 * 60 + 50, 24 * 60, '23:50–00:10Z'], [0, 10, '23:50–00:10Z']];
  for (const [a, b, label] of W) if (m >= a && m < b) return `inside ${label}`;
  return null;
}
// D-6 (review F-8): a call may block for up to WRANGLER_TIMEOUT_MS, so it may not start within that time of a blocked
// window. Every window starts on a whole minute and lasts ≥ 10 minutes, so checking the start, each minute after it and
// the end of the span finds any window the call could run into.
export function blockedWindowAhead(d, ms = WRANGLER_TIMEOUT_MS) {
  const here = blockedWindow(d);
  if (here) return here;
  for (let k = 60000; ; k += 60000) {
    const at = Math.min(k, ms);
    const w = blockedWindow(new Date(d.getTime() + at));
    if (w) return `${Math.round(at / 1000)} s before a blocked window (${w.replace('inside ', '')}); a call can take ${ms / 1000} s`;
    if (at === ms) return null;
  }
}

// ---------- plan loading (strict: any field it does not understand → refuse) ----------
const TOP = new Set(['plan', 'description', 'note', 'kit', 'ledger', 'runnable', 'inputs', 'day_cap_rows', 'd1_today_max_rows_read', 'after_stop_max_factor', 'm_s1', 'steps']);
const MS1 = new Set(['forbid', 'inner_scan_allow', 'correlated_allow']);
const STEP = new Set(['id', 'kind', 'statement', 'params', 'budget', 'rows_in', 'largest', 'stop_at_rows_read', 'pick', 'months_as',
  'expect_months', 'baseline_tree', 'baseline_tree_sha256', 'd1_today_max_rows_read', 'after_stop', 'clear_floor', 'max_ratio_rise',
  'project_from', 'require_rows', 'note']);
const AFTER_STOP = new Set(['step', 'reason']);
// MA-DEC-D1TOOL.E1C (DML-1218-14): project_from — a two-part projection (per-row part + fixed part) from steps of this run
const PROJECT_FROM = new Set(['steps', 'per_row', 'plus']);
const REQUIRE_ROW = new Set(['k', 'min']);
// The one-series Exposure statement: its rows_read with zero hits is the pure hit scan (lm + the series' newest month),
// so its ratio is the floor for a project_from step's per_row (E1C item 1).
export const ONE_SERIES_STATEMENT = 'exposure-one-series';
// MA-DEC-D1TOOL.DAY2B H-2 (DAY2.REVIEW B3): an after_stop rung's rows_in may be at most the stopped rung's rows_in × this
// factor; a plan may declare its own (after_stop_max_factor)
export const AFTER_STOP_FACTOR_DEFAULT = 1.25;
const PICK = new Set(['name', 'window', 'target_rows_in', 'max_rows_in']);
const INPUT = new Set(['value', 'description', 'from']);
const isInt = (v) => Number.isSafeInteger(v) && v >= 0;
const isRef = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function unknownKeys(obj, allowed, where) {
  for (const k of Object.keys(obj)) if (!allowed.has(k)) throw new Error(`plan: unknown field "${k}" in ${where}`);
}
function checkRef(v, names, where) {
  unknownKeys(v, new Set(['$']), `${where} (a reference is {"$": "<name>.<path>"})`);
  if (typeof v.$ !== 'string' || !/^[A-Za-z0-9_-]+(\.[A-Za-z0-9_]+)*$/.test(v.$)) throw new Error(`plan: bad reference in ${where}`);
  const head = v.$.split('.')[0];
  if (!names.has(head)) throw new Error(`plan: ${where} refers to "${head}", which no earlier step or input defines`);
}

export function loadPlan(file) {
  const plan = JSON.parse(fs.readFileSync(file, 'utf8'));
  validatePlan(plan);
  return plan;
}

export function validatePlan(plan) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) throw new Error('plan: not an object');
  unknownKeys(plan, TOP, 'the plan');
  for (const k of ['plan', 'kit']) if (typeof plan[k] !== 'string' || !plan[k]) throw new Error(`plan: "${k}" is required`);
  if (typeof plan.runnable !== 'boolean') throw new Error('plan: "runnable" (true/false) is required');
  for (const k of ['day_cap_rows', 'd1_today_max_rows_read']) if (!isInt(plan[k]) || plan[k] === 0) throw new Error(`plan: "${k}" must be a positive integer`);
  if (plan.after_stop_max_factor !== undefined && !(typeof plan.after_stop_max_factor === 'number' && Number.isFinite(plan.after_stop_max_factor) && plan.after_stop_max_factor > 0)) throw new Error('plan: "after_stop_max_factor" must be a positive number');
  const kit = path.resolve(REPO, plan.kit);
  if (path.isAbsolute(plan.kit) || !kit.startsWith(REPO + path.sep)) throw new Error('plan: "kit" must be a path inside the repo, relative to its root');
  // D-3: the plan names its ledger — absolute and outside the repo; `run` refuses any other --ledger
  if (typeof plan.ledger !== 'string' || !path.isAbsolute(plan.ledger)) throw new Error('plan: "ledger" (an absolute directory outside the repo) is required');
  if (insideRepo(plan.ledger)) throw new Error(`plan: "ledger" ${plan.ledger} is inside the repo`);
  if (!plan.m_s1 || typeof plan.m_s1 !== 'object') throw new Error('plan: "m_s1" is required');
  unknownKeys(plan.m_s1, MS1, 'm_s1');
  for (const k of MS1) if (plan.m_s1[k] !== undefined && (!Array.isArray(plan.m_s1[k]) || plan.m_s1[k].some((x) => typeof x !== 'string'))) throw new Error(`plan: m_s1.${k} must be a list of strings`);
  const names = new Set(['input']);
  const inputs = plan.inputs ?? {};
  if (typeof inputs !== 'object' || Array.isArray(inputs)) throw new Error('plan: "inputs" must be an object');
  for (const [k, v] of Object.entries(inputs)) {
    if (!v || typeof v !== 'object') throw new Error(`plan: input ${k} must be an object`);
    unknownKeys(v, INPUT, `input ${k}`);
    if (!('value' in v)) throw new Error(`plan: input ${k} needs "value" (null until filled)`);
  }
  if (!Array.isArray(plan.steps) || plan.steps.length === 0) throw new Error('plan: "steps" must be a non-empty list');
  const ids = new Set();
  const rungsOf = new Map();   // statement → query steps that are ladder rungs (not a pick or a month look-up)
  for (const s of plan.steps) {
    const where = `step ${s?.id ?? '(no id)'}`;
    if (!s || typeof s !== 'object') throw new Error(`plan: ${where} is not an object`);
    unknownKeys(s, STEP, where);
    if (typeof s.id !== 'string' || !/^[A-Za-z0-9._-]+$/.test(s.id)) throw new Error(`plan: ${where} needs an id of letters, digits, . _ -`);
    // F-10: out/<id>.json lives on a case-insensitive disk, so ids must differ in more than case
    if (ids.has(s.id.toLowerCase())) throw new Error(`plan: step id ${s.id} appears twice (ids are compared ignoring case)`);
    ids.add(s.id.toLowerCase());
    if (!['explain', 'query'].includes(s.kind)) throw new Error(`plan: ${where} kind must be "explain" or "query"`);
    if (typeof s.statement !== 'string' || !/^[a-z0-9-]+$/.test(s.statement)) throw new Error(`plan: ${where} needs a statement name`);
    if (!fs.existsSync(path.join(kit, 'statements', `${s.statement}.sql`))) throw new Error(`plan: ${where}: statements/${s.statement}.sql not found in the kit`);
    if (!Array.isArray(s.params)) throw new Error(`plan: ${where} params must be a list`);
    s.params.forEach((p, i) => { if (isRef(p)) checkRef(p, names, `${where} params[${i}]`); else if (typeof p !== 'string' && !(typeof p === 'number' && Number.isFinite(p))) throw new Error(`plan: ${where} params[${i}] must be a string, a number or a reference`); });
    if (isRef(s.budget)) { checkRef(s.budget, names, `${where} budget`); if (!s.budget.$.startsWith('input.')) throw new Error(`plan: ${where} budget may only refer to an input`); }
    else if (!isInt(s.budget)) throw new Error(`plan: ${where} budget must be a whole number ≥ 0 or an input reference`);
    if (s.rows_in !== undefined) { if (isRef(s.rows_in)) checkRef(s.rows_in, names, `${where} rows_in`); else if (!isInt(s.rows_in) || s.rows_in === 0) throw new Error(`plan: ${where} rows_in must be a positive integer or a reference`); }
    if (s.kind === 'explain' && (s.rows_in !== undefined || s.pick || s.months_as || s.largest)) throw new Error(`plan: ${where}: an explain step takes no rows_in, pick, months_as or largest`);
    if (s.kind === 'query' && (s.baseline_tree !== undefined || s.baseline_tree_sha256 !== undefined)) throw new Error(`plan: ${where}: baselines apply to explain steps only`);
    if (s.largest !== undefined && typeof s.largest !== 'boolean') throw new Error(`plan: ${where} largest must be true/false`);
    if (s.largest && s.rows_in === undefined) throw new Error(`plan: ${where}: a largest rung needs rows_in`);
    if (s.stop_at_rows_read !== undefined && !isInt(s.stop_at_rows_read)) throw new Error(`plan: ${where} stop_at_rows_read must be a whole number`);
    if (s.d1_today_max_rows_read !== undefined && (!isInt(s.d1_today_max_rows_read) || s.d1_today_max_rows_read > plan.d1_today_max_rows_read)) throw new Error(`plan: ${where} d1_today_max_rows_read must be a whole number ≤ the plan's`);
    if (s.baseline_tree !== undefined && typeof s.baseline_tree !== 'string') throw new Error(`plan: ${where} baseline_tree must be text`);
    if (s.baseline_tree_sha256 !== undefined && !/^[0-9a-f]{64}$/.test(s.baseline_tree_sha256)) throw new Error(`plan: ${where} baseline_tree_sha256 must be 64 hex characters`);
    if (s.note !== undefined && typeof s.note !== 'string') throw new Error(`plan: ${where} note must be text`);
    // MA-DEC-D1TOOL.DAY2 item 2: after_stop — the one way to run a later rung of a statement whose previous rung stopped
    if (s.after_stop !== undefined) {
      if (!s.after_stop || typeof s.after_stop !== 'object' || Array.isArray(s.after_stop)) throw new Error(`plan: ${where} after_stop must be { "step": "<stopped step id>", "reason": "<text>" }`);
      unknownKeys(s.after_stop, AFTER_STOP, `${where} after_stop`);
      if (typeof s.after_stop.step !== 'string' || !/^[A-Za-z0-9._-]+$/.test(s.after_stop.step)) throw new Error(`plan: ${where} after_stop.step must be a step id`);
      if (typeof s.after_stop.reason !== 'string' || s.after_stop.reason.trim().length < 10) throw new Error(`plan: ${where} after_stop.reason must say why (text)`);
      if (s.kind !== 'query' || s.rows_in === undefined || s.pick !== undefined || s.months_as !== undefined) throw new Error(`plan: ${where}: after_stop applies to a ladder rung (a query step with rows_in)`);
    }
    // MA-DEC-D1TOOL.DAY2B H-4: clear_floor — the one way to drop a stopped rung's ratio as the floor of this step's projection
    if (s.clear_floor !== undefined) {
      if (!s.clear_floor || typeof s.clear_floor !== 'object' || Array.isArray(s.clear_floor)) throw new Error(`plan: ${where} clear_floor must be { "step": "<stopped step id>", "reason": "<text>" }`);
      unknownKeys(s.clear_floor, AFTER_STOP, `${where} clear_floor`);
      if (typeof s.clear_floor.step !== 'string' || !/^[A-Za-z0-9._-]+$/.test(s.clear_floor.step)) throw new Error(`plan: ${where} clear_floor.step must be a step id`);
      if (typeof s.clear_floor.reason !== 'string' || s.clear_floor.reason.trim().length < 10) throw new Error(`plan: ${where} clear_floor.reason must say why (text)`);
      if (s.kind !== 'query' || s.rows_in === undefined || s.pick !== undefined || s.months_as !== undefined) throw new Error(`plan: ${where}: clear_floor applies to a ladder rung (a query step with rows_in)`);
    }
    // MA-DEC-D1TOOL.DAY2C: max_ratio_rise — a plan-declared ratio tolerance for this rung, 1.5 to 3.0 (default 1.5). Only on
    // a ladder rung (the ratio rule needs rows_in), and not on a "largest" rung (its gate keeps the 1.5× history check).
    if (s.max_ratio_rise !== undefined) {
      if (typeof s.max_ratio_rise !== 'number' || !Number.isFinite(s.max_ratio_rise) || s.max_ratio_rise < RATIO_RISE_MAX || s.max_ratio_rise > RATIO_RISE_LIMIT) throw new Error(`plan: ${where} max_ratio_rise must be a number from ${RATIO_RISE_MAX} to ${RATIO_RISE_LIMIT}`);
      if (s.kind !== 'query' || s.rows_in === undefined || s.pick !== undefined || s.months_as !== undefined) throw new Error(`plan: ${where}: max_ratio_rise applies to a ladder rung (a query step with rows_in)`);
      if (s.largest) throw new Error(`plan: ${where}: max_ratio_rise may not be set on a largest rung`);
    }
    // MA-DEC-D1TOOL.E1C item 1: project_from — projection = per_row × rows_in + max(rows_read of the named steps) + plus.
    // The named steps must be earlier query steps of this plan (at run time: run earlier in this same run, in the ledger).
    if (s.project_from !== undefined) {
      const pf = s.project_from;
      if (!pf || typeof pf !== 'object' || Array.isArray(pf)) throw new Error(`plan: ${where} project_from must be { "steps": [...], "per_row": <number ≥ 1>, "plus": <int ≥ 0> }`);
      unknownKeys(pf, PROJECT_FROM, `${where} project_from`);
      if (!Array.isArray(pf.steps) || pf.steps.length === 0 || pf.steps.some((x) => typeof x !== 'string')) throw new Error(`plan: ${where} project_from.steps must be a non-empty list of step ids`);
      if (new Set(pf.steps).size !== pf.steps.length) throw new Error(`plan: ${where} project_from.steps names a step twice`);
      const earlier = plan.steps.slice(0, plan.steps.indexOf(s));
      for (const id of pf.steps) {
        const e = earlier.find((x) => x.id === id);
        if (!e) throw new Error(`plan: ${where} project_from names ${id}, which is not an earlier step of this plan`);
        if (e.kind !== 'query') throw new Error(`plan: ${where} project_from names ${id}, which is not a query step`);
      }
      if (typeof pf.per_row !== 'number' || !Number.isFinite(pf.per_row) || pf.per_row < 1) throw new Error(`plan: ${where} project_from.per_row must be a number ≥ 1`);
      if (!isInt(pf.plus)) throw new Error(`plan: ${where} project_from.plus must be a whole number ≥ 0`);
      if (s.kind !== 'query' || s.rows_in === undefined || s.pick !== undefined || s.months_as !== undefined) throw new Error(`plan: ${where}: project_from applies to a query step with rows_in (not a pick or a month look-up)`);
    }
    // MA-DEC-D1TOOL.E1C item 2: require_rows — after the call, the result must hold at least min rows of each kind (column k)
    if (s.require_rows !== undefined) {
      if (!Array.isArray(s.require_rows) || s.require_rows.length === 0) throw new Error(`plan: ${where} require_rows must be a non-empty list of { "k": "<row kind>", "min": n }`);
      const ks = new Set();
      for (const [i, q] of s.require_rows.entries()) {
        if (!q || typeof q !== 'object' || Array.isArray(q)) throw new Error(`plan: ${where} require_rows[${i}] must be { "k": "<row kind>", "min": n }`);
        unknownKeys(q, REQUIRE_ROW, `${where} require_rows[${i}]`);
        if (typeof q.k !== 'string' || !/^[A-Za-z0-9_]+$/.test(q.k)) throw new Error(`plan: ${where} require_rows[${i}].k must be a row kind (letters, digits, _)`);
        if (!isInt(q.min) || q.min === 0) throw new Error(`plan: ${where} require_rows[${i}].min must be a positive integer`);
        if (ks.has(q.k)) throw new Error(`plan: ${where} require_rows names kind "${q.k}" twice`);
        ks.add(q.k);
      }
      if (s.kind !== 'query') throw new Error(`plan: ${where}: require_rows applies to a query step`);
    }
    if (s.pick !== undefined) {
      if (!s.pick || typeof s.pick !== 'object') throw new Error(`plan: ${where} pick must be an object`);
      unknownKeys(s.pick, PICK, `${where} pick`);
      const p = s.pick;
      if (typeof p.name !== 'string' || !/^[A-Za-z0-9_-]+$/.test(p.name) || names.has(p.name)) throw new Error(`plan: ${where} pick.name must be a new name`);
      if (!Array.isArray(p.window) || p.window.length !== 2 || !p.window.every(isInt) || p.window[0] > p.window[1]) throw new Error(`plan: ${where} pick.window must be [low, high]`);
      if (!isInt(p.target_rows_in)) throw new Error(`plan: ${where} pick.target_rows_in must be a whole number`);
      if (p.max_rows_in !== undefined && !isInt(p.max_rows_in)) throw new Error(`plan: ${where} pick.max_rows_in must be a whole number`);
      names.add(p.name);
    }
    if (s.expect_months !== undefined) {
      if (isRef(s.expect_months)) checkRef(s.expect_months, names, `${where} expect_months`);
      else if (!Array.isArray(s.expect_months) || s.expect_months.some((x) => typeof x !== 'string')) throw new Error(`plan: ${where} expect_months must be a list of months or a reference`);
      if (s.months_as === undefined) throw new Error(`plan: ${where} expect_months needs months_as`);
    }
    if (s.months_as !== undefined) {
      if (typeof s.months_as !== 'string' || !/^[A-Za-z0-9_-]+$/.test(s.months_as) || s.months_as === 'input') throw new Error(`plan: ${where} months_as must be a name`);
      names.add(s.months_as);
    }
    if (s.kind === 'query' && s.pick === undefined && s.months_as === undefined) {
      if (!rungsOf.has(s.statement)) rungsOf.set(s.statement, []);
      rungsOf.get(s.statement).push(s);
    }
  }
  // D-6 (review F-6): a rung with no rows_in gets no projection and no ratio check, so when a statement has more than one
  // rung in the plan, every one of them must say its rows_in
  for (const [st, list] of rungsOf) {
    if (list.length < 2) continue;
    const bare = list.filter((s) => s.rows_in === undefined).map((s) => s.id);
    if (bare.length) throw new Error(`plan: statement ${st} has ${list.length} rungs; ${bare.join(', ')} ha${bare.length === 1 ? 's' : 've'} no rows_in`);
  }
  return plan;
}

export const missingInputs = (plan) => Object.entries(plan.inputs ?? {}).filter(([, v]) => v.value === null).map(([k]) => k);

// Resolve a reference against the value store ({input: {...}, <pick or months name>: {...}}).
export function resolveRef(ref, values) {
  const parts = ref.$.split('.');
  let v = values;
  for (const p of parts) {
    if (v === null || v === undefined || typeof v !== 'object' || !(p in v)) return undefined;
    v = v[p];
  }
  return v;
}
const resolveVal = (v, values) => (isRef(v) ? resolveRef(v, values) : v);

// ---------- statements ----------
function statementText(plan, name) {
  const file = path.join(REPO, plan.kit, 'statements', `${name}.sql`);
  const text = fs.readFileSync(file, 'utf8');
  return { file: path.relative(REPO, file), text, sha256: sha256(text) };
}
function renderStep(plan, step, values) {
  const st = statementText(plan, step.statement);
  const params = step.params.map((p) => resolveVal(p, values));
  const missing = params.findIndex((p) => p === undefined || p === null);
  if (missing >= 0) return { st, params, deferred: `params[${missing}] = ${JSON.stringify(step.params[missing])} is not known yet` };
  const body = render(st.text, params);
  const sql = step.kind === 'explain' ? `EXPLAIN QUERY PLAN ${body}` : body;
  checkReadOnlySingle(sql, step.kind);
  return { st, params, sql, sha256: sha256(sql) };
}

// ---------- ledger ----------
export function insideRepo(dir) {
  // resolve the nearest existing ancestor through symlinks, then compare with the repo's real path. D-2 (review F-2):
  // realpathSync.native returns the on-disk case on a case-insensitive disk (macOS), so `…/meridian atlas clean (v11)/x`
  // is seen as inside the repo; the JS realpathSync keeps the case it was given.
  let p = path.resolve(dir); const rest = [];
  while (!fs.existsSync(p)) { rest.unshift(path.basename(p)); p = path.dirname(p); }
  const real = path.join(fs.realpathSync.native(p), ...rest);
  const repo = fs.realpathSync.native(REPO);
  if (real === repo || real.startsWith(repo + path.sep)) return true;
  // MA-DEC-D1TOOL.DAY2 N-4 (FIX.REVIEW R-4): a path can name the repo folder without its spelling — the macOS firmlink
  // /System/Volumes/Data/Users/…, which realpathSync.native keeps. So compare the folder itself: if the repo's
  // (dev, ino) is the nearest existing ancestor or any folder above it, the path is inside the repo.
  const id = fs.statSync(repo);
  for (let q = p; ; q = path.dirname(q)) {
    const st = fs.statSync(q);
    if (st.dev === id.dev && st.ino === id.ino) return true;
    if (path.dirname(q) === q) return false;
  }
}
const readJsonl = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

// ---------- after a stop (MA-DEC-D1TOOL.DAY2 item 2) ----------
// The latest rung of the step's statement in the ledger (a query record with rows_in, whatever its outcome). If it
// stopped, the step runs only with after_stop naming exactly that rung, and only if that rung has a ratio (the projection
// uses it; a rung that stopped on an error has none); a step with after_stop that does not follow a stopped rung is
// refused too. Returns the problem as text, or null.
// MA-DEC-D1TOOL.DAY2B H-1 (DAY2.REVIEW B2): the rule applies to EVERY query step of the statement, with or without
// rows_in — a step with no rows_in cannot carry after_stop (validatePlan), so after a stop it is refused.
// H-2 (B3): with maxRowsIn (the step's rows_in, or the most a pick can give it) the after_stop rung may be at most the
// stopped rung's rows_in × factor (the plan's after_stop_max_factor, default 1.25).
export function afterStopProblem(records, step, { maxRowsIn = null, factor = AFTER_STOP_FACTOR_DEFAULT } = {}) {
  if (step.kind !== 'query') return null;
  const last = records.filter((r) => r.kind === 'query' && r.statement === step.statement && isInt(r.rows_in)).at(-1) ?? null;
  const stopped = last && last.stop ? last : null;
  if (stopped && step.after_stop && step.after_stop.step === stopped.step && typeof stopped.ratio !== 'number') return `${step.id}: ${stopped.step} stopped without a ratio (${String(stopped.error ?? stopped.stop).slice(0, 120)}) — nothing to project from`;
  if (stopped && !step.after_stop) return `${step.id}: the previous rung of ${step.statement}, ${stopped.step}, stopped ("${String(stopped.stop).slice(0, 120)}") — a later rung needs "after_stop": { "step": "${stopped.step}", "reason": "…" } in the plan`;
  if (!step.after_stop) return null;
  if (!stopped) return `${step.id}: after_stop names ${step.after_stop.step}, but the latest ${step.statement} rung in the ledger (${last ? last.step : 'none'}) did not stop`;
  if (step.after_stop.step !== stopped.step) return `${step.id}: after_stop names ${step.after_stop.step}, but the ${step.statement} rung that stopped is ${stopped.step}`;
  if (maxRowsIn === null || maxRowsIn === undefined) return `${step.id}: after_stop rung's rows_in is not bounded (a number, or a pick's window) — its size cannot be checked against ${stopped.step}`;
  if (maxRowsIn > stopped.rows_in * factor) return `${step.id}: after_stop rung rows_in ${maxRowsIn} > ${factor} × the stopped rung ${stopped.step}'s rows_in ${stopped.rows_in} (${Math.floor(stopped.rows_in * factor)}) — an after_stop rung may not be larger`;
  return null;
}

// The most rows_in a step can have before the run: its number, or for {"$": "<pick>.rows_in"} the pick's bound
// (2 × window high, or max_rows_in if lower). null if unknown.
export function maxRowsInOf(plan, s) {
  if (s.rows_in === undefined) return null;
  if (isInt(s.rows_in)) return s.rows_in;
  if (isRef(s.rows_in)) {
    const pk = plan.steps.find((x) => x.pick && s.rows_in.$ === `${x.pick.name}.rows_in`);
    if (pk) return Math.min(2 * pk.pick.window[1], pk.pick.max_rows_in ?? Infinity);
  }
  return null;
}
const factorOf = (plan) => plan.after_stop_max_factor ?? AFTER_STOP_FACTOR_DEFAULT;

// MA-DEC-D1TOOL.DAY2B H-4 (DAY2.REVIEW B7): after a stop, the stopped rung's ratio is a floor for every later rung of the
// statement — the projection uses max(previous rung's ratio, floor) — until a step's clear_floor names that stopped rung.
// The floor is the highest ratio among the statement's stopped rungs in the ledger that the step does not clear.
export function floorOf(records, step) {
  if (step.kind !== 'query' || step.rows_in === undefined) return null;
  let best = null;
  for (const r of records) {
    if (r.kind !== 'query' || r.statement !== step.statement || !isInt(r.rows_in) || !r.stop || typeof r.ratio !== 'number') continue;
    if (step.clear_floor && step.clear_floor.step === r.step) continue;
    if (!best || r.ratio > best.ratio) best = r;
  }
  return best;
}
// clear_floor must name a stopped rung of the statement in the ledger (with a ratio); returns the problem or null
export function clearFloorProblem(records, step) {
  if (!step.clear_floor) return null;
  const hit = records.find((r) => r.kind === 'query' && r.statement === step.statement && r.step === step.clear_floor.step && r.stop && typeof r.ratio === 'number');
  return hit ? null : `${step.id}: clear_floor names ${step.clear_floor.step}, which is not a stopped ${step.statement} rung with a ratio in the ledger`;
}

// ---------- project_from (MA-DEC-D1TOOL.E1C item 1) ----------
// Row kinds of a result whose rows carry a text column k (the Exposure statements' 'r' / 'a' / 't'); null otherwise.
export function rowKinds(results) {
  if (!Array.isArray(results) || results.length === 0 || !results.every((r) => r && typeof r.k === 'string')) return null;
  const c = {};
  for (const r of results) c[r.k] = (c[r.k] ?? 0) + 1;
  return c;
}
// The measured hit-scan ratio of every zero-hit one-series step in the ledger. A one-series result always has one 'a'
// row; 'r' rows are the hits and 't' rows need hits, so zero hits = no 'r' row (row_kinds), or for a line written before
// row_kinds was recorded, a result of exactly one row. Its rows_in is the line's rows_in, or else the newest served month's
// holdings of the series (params[5]) from the latest earlier pick output for that series (resolve-size uses lm's
// served-month rule). Returns [{ step, rows_read, rows_in, ratio, from }]; rows_in null if it cannot be found.
export function hitScanRatios(records) {
  const out = [];
  records.forEach((r, i) => {
    if (r.kind !== 'query' || r.statement !== ONE_SERIES_STATEMENT || r.error || !isInt(r.rows_read)) return;
    const zero = r.row_kinds ? (r.row_kinds.r ?? 0) === 0 : r.n_results === 1;
    if (!zero) return;
    let rowsIn = isInt(r.rows_in) && r.rows_in > 0 ? r.rows_in : null, from = rowsIn ? 'its rows_in' : null;
    if (!rowsIn) {
      const series = Array.isArray(r.params) ? r.params[5] : undefined;
      for (const q of records.slice(0, i).reverse()) {
        const o = q.outputs && Object.values(q.outputs).find((v) => v && v.series_id === series && Array.isArray(v.holdings) && isInt(v.holdings[0]) && v.holdings[0] > 0);
        if (o) { rowsIn = o.holdings[0]; from = `${q.step} (${series} ${o.months?.[0] ?? '?'})`; break; }
      }
    }
    out.push({ step: r.step, rows_read: r.rows_read, rows_in: rowsIn, ratio: rowsIn ? r.rows_read / rowsIn : null, from });
  });
  return out;
}
// per_row must be ≥ every zero-hit one-series ratio in the ledger (refused if one cannot be computed). Problem or null.
export function perRowProblem(records, step) {
  if (!step.project_from) return null;
  for (const h of hitScanRatios(records)) {
    if (h.ratio === null) return `${step.id}: zero-hit one-series step ${h.step} (rows_read ${h.rows_read}) has no rows_in and no pick output for its series — its hit-scan ratio cannot be checked against per_row`;
    if (step.project_from.per_row < h.ratio) return `${step.id}: project_from.per_row ${step.project_from.per_row} < the measured hit-scan ratio of ${h.step} (${h.rows_read} / ${h.rows_in} = ${h.ratio.toFixed(4)})`;
  }
  return null;
}
// The projection from the named steps' ledger lines of THIS run: per_row × rows_in + max(rows_read) + plus.
// Returns { projection, basis, detail } or { problem }.
export function projectFrom(records, step, rowsIn, runId) {
  const pf = step.project_from;
  const got = {};
  for (const id of pf.steps) {
    const r = records.find((x) => x.step === id && x.run_id === runId);
    if (!r) return { problem: `${step.id}: project_from names ${id}, which has not run earlier in this run (no ledger line of run ${runId})` };
    if (r.error || r.stop || !isInt(r.rows_read)) return { problem: `${step.id}: project_from names ${id}, whose ledger line has no clean rows_read` };
    got[id] = r.rows_read;
  }
  const fixed = Math.max(...Object.values(got));
  const perRow = Math.ceil(pf.per_row * rowsIn);
  const projection = perRow + fixed + pf.plus;
  const basis = `project_from: per_row ${pf.per_row} × rows_in ${rowsIn} = ${perRow} + max(rows_read of ${pf.steps.join(', ')}) ${fixed} + plus ${pf.plus} (10× rows_in gate exempt)`;
  return { projection, basis, detail: { steps: pf.steps, per_row: pf.per_row, plus: pf.plus, rows_read: got, fixed, per_row_part: perRow } };
}

// ---------- d1-today ----------
async function d1Today() {
  if (process.env.D1M_TEST_D1_TODAY) return JSON.parse(fs.readFileSync(process.env.D1M_TEST_D1_TODAY, 'utf8'));
  const r = await fetch(D1_TODAY_URL, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`d1-today HTTP ${r.status}`);
  return r.json();
}

// ---------- the call ----------
// The one spawn site. argv is either wranglerArgv(sql) or VERSION_ARGV — nothing else.
function spawnWrangler(argv, { env = process.env, timeout = WRANGLER_TIMEOUT_MS } = {}) {
  const exe = process.env.D1M_TEST_WRANGLER || 'npx';
  const r = spawnSync(exe, argv, { cwd: WRANGLER_CWD, env, encoding: 'utf8', maxBuffer: 1 << 28, timeout });
  return { status: r.status, signal: r.signal, error: r.error ? String(r.error.message || r.error) : null, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}
const callWrangler = (sql) => spawnWrangler(wranglerArgv(sql));
// D-8 / F-9: the wrangler version, once per run; "unknown" if it cannot be read locally
function wranglerVersion() {
  const out = spawnWrangler(VERSION_ARGV, { env: { ...process.env, npm_config_offline: 'true', WRANGLER_SEND_METRICS: 'false' }, timeout: 30000 });
  const m = out.status === 0 && !out.error ? out.stdout.match(/\b\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?\b/) : null;
  return m ? m[0] : 'unknown';
}
function parseResult(out) {
  if (out.error) return { error: `wrangler could not run: ${out.error}` };
  if (out.status !== 0) return { error: `wrangler exited ${out.status ?? out.signal}: ${(out.stderr || out.stdout).slice(0, 500)}` };
  let j; try { j = JSON.parse(out.stdout); } catch { return { error: 'wrangler output is not JSON' }; }
  if (!Array.isArray(j) || j.length !== 1) return { error: 'wrangler output is not exactly one result' };
  const r = j[0];
  if (!r || r.success !== true) return { error: `D1 error: ${JSON.stringify(r?.error ?? r).slice(0, 500)}` };
  const m = r.meta;
  if (!m || !isInt(m.rows_read) || !isInt(m.rows_written) || !Array.isArray(r.results)) return { error: 'D1 result has no meta.rows_read / rows_written or results' };
  return { results: r.results, meta: m };
}

// ---------- pick (R0-style) ----------
// D-4 (review F-4): R0 returns every header; a series is a candidate only if its two newest months OVERALL are both in
// the window (filtering to the window first would pick older months than the route serves, and R-c2 would then stop).
export function pickSeries(rows, p) {
  const inWin = (n) => n >= p.window[0] && n <= p.window[1];
  const by = new Map();
  for (const r of rows) {
    if (typeof r?.series_id !== 'string' || typeof r?.report_month !== 'string' || !isInt(r?.holdings_count)) throw new Error('pick: R0 rows need series_id, report_month and holdings_count');
    if (!by.has(r.series_id)) by.set(r.series_id, []);
    by.get(r.series_id).push(r);
  }
  const cands = [];
  for (const [series, list] of by) {
    if (list.length < 2) continue;
    const [a, b] = [...list].sort((x, y) => (x.report_month < y.report_month ? 1 : -1));
    if (a.report_month === b.report_month) continue;
    if (!inWin(a.holdings_count) || !inWin(b.holdings_count)) continue;
    const rowsIn = a.holdings_count + b.holdings_count;
    if (p.max_rows_in !== undefined && rowsIn > p.max_rows_in) continue;
    cands.push({ series_id: series, months: [a.report_month, b.report_month], holdings: [a.holdings_count, b.holdings_count], rows_in: rowsIn });
  }
  cands.sort((x, y) => Math.abs(x.rows_in - p.target_rows_in) - Math.abs(y.rows_in - p.target_rows_in) || (x.series_id < y.series_id ? -1 : 1));
  return cands[0] ?? null;
}

// ---------- ratio history ----------
function rungs(records, statement) {
  return records.filter((r) => r.kind === 'query' && r.statement === statement && !r.error && isInt(r.rows_in) && typeof r.ratio === 'number');
}

// ---------- run ----------
// D-1 (review F-1): the test hooks come all together or not at all — a fake clock or a fake d1-today reading must never
// gate a real wrangler call. Returns the names set (for the ledger); throws if only some are.
export function testHooks(env = process.env) {
  const set = TEST_HOOKS.filter((k) => env[k] !== undefined);
  if (set.length && env.NODE_ENV !== 'test') throw new Error(`test-only hook(s) ${set.join(', ')} set without NODE_ENV=test — refused`);
  if (set.length && set.length !== TEST_HOOKS.length) throw new Error(`test-only hooks must be all set or none: ${set.join(', ')} set, ${TEST_HOOKS.filter((k) => !set.includes(k)).join(', ')} not — refused`);
  if (set.some((k) => env[k] === '')) throw new Error('test-only hooks must not be empty — refused');
  return set;
}

export async function run(planFile, ledgerDir) {
  const hooks = testHooks();
  const nodeEnv = process.env.NODE_ENV ?? null;
  const plan = loadPlan(planFile);
  if (!plan.runnable) throw new Error(`plan ${plan.plan} is marked not runnable (draft)`);
  const miss = missingInputs(plan);
  if (miss.length) throw new Error(`plan ${plan.plan} has unfilled inputs: ${miss.join(', ')}`);
  if (!ledgerDir) throw new Error('run needs --ledger <dir>');
  if (insideRepo(ledgerDir)) throw new Error(`ledger directory ${ledgerDir} is inside the repo — refused (use a scratch folder outside it)`);
  if (path.resolve(ledgerDir) !== path.resolve(plan.ledger)) throw new Error(`--ledger ${ledgerDir} differs from the plan's ledger ${plan.ledger} — refused (one ledger for every run)`);
  // pre-check every statement that does not depend on a result (fails before any call)
  const values = { input: Object.fromEntries(Object.entries(plan.inputs ?? {}).map(([k, v]) => [k, v.value])) };
  for (const s of plan.steps) renderStep(plan, s, values);
  // after_stop (MA-DEC-D1TOOL.DAY2 item 2), before any call: the first rung of each statement in this plan is checked
  // against the ledger; a later rung of the same statement follows a rung of this run, which did not stop (a stop ends
  // the run), so it may not carry after_stop
  const startRecs = readJsonl(path.join(ledgerDir, 'ledger.jsonl'));
  const problems = startProblems(plan, startRecs);
  if (problems.length) throw new Error(`refused before any call — ${problems.join(' | ')}`);

  fs.mkdirSync(path.join(ledgerDir, 'out'), { recursive: true });
  const LEDGER = path.join(ledgerDir, 'ledger.jsonl'), ATTEMPTS = path.join(ledgerDir, 'attempts.jsonl');
  const runId = `d1m-${now().toISOString().replace(/[-:.]/g, '').slice(0, 15)}Z-${crypto.randomBytes(2).toString('hex')}`;
  const summaryFile = path.join(ledgerDir, `summary-${runId}.json`);
  const wv = wranglerVersion();
  const summary = { run_id: runId, plan: plan.plan, plan_sha256: sha256(fs.readFileSync(planFile)), ledger: plan.ledger, test_hooks: hooks, node_env: nodeEnv,
    wrangler_version: wv, started: now().toISOString(), status: 'running', stop_reason: null, steps: [], values };
  const writeSummary = () => {
    const recs = readJsonl(LEDGER);
    summary.ledger_records = recs.length;
    summary.ratios = {};
    for (const st of [...new Set(recs.filter((r) => r.kind === 'query').map((r) => r.statement))]) summary.ratios[st] = rungs(recs, st).map((r) => ({ step: r.step, rows_in: r.rows_in, rows_read: r.rows_read, ratio: r.ratio }));
    fs.writeFileSync(summaryFile, `${JSON.stringify(summary, null, 2)}\n`);
  };
  const say = (s) => process.stdout.write(`${s}\n`);
  say(`d1m ${runId}: plan ${plan.plan}, ledger ${ledgerDir}, wrangler ${wv}${hooks.length ? `, TEST HOOKS ${hooks.join(' ')}` : ''}`);
  try {
    for (const step of plan.steps) {
      // ---- render (dependent parameters come from earlier results) ----
      const rs = renderStep(plan, step, values);
      if (rs.deferred) stop(`${step.id}: ${rs.deferred}`);
      const budget = resolveVal(step.budget, values);
      if (!isInt(budget)) stop(`${step.id}: budget ${JSON.stringify(step.budget)} is not known`);
      const rowsIn = step.rows_in === undefined ? null : resolveVal(step.rows_in, values);
      if (step.rows_in !== undefined && (!isInt(rowsIn) || rowsIn === 0)) stop(`${step.id}: rows_in ${JSON.stringify(step.rows_in)} is not known`);
      // ---- gates before the call ----
      const t = now();
      if (!/^[0-9a-f]{32}$/.test(process.env.CLOUDFLARE_ACCOUNT_ID || '')) stop(`${step.id}: CLOUDFLARE_ACCOUNT_ID is not set`);
      const w = blockedWindowAhead(t);
      if (w) stop(`${step.id}: window — ${t.toISOString()} is ${w}`);
      const prior = [...readJsonl(LEDGER), ...readJsonl(ATTEMPTS)];
      // H-3 (DAY2.REVIEW B5): compared ignoring case, as validatePlan and the dry-run do (out/<id>.json is on a case-insensitive disk)
      const dup = prior.find((r) => String(r.step).toLowerCase() === step.id.toLowerCase());
      if (dup) stop(`${step.id}: step id is already in the ledger${dup.step === step.id ? '' : ` as ${dup.step} (ids are compared ignoring case)`} — never re-run a step`);
      const today = t.toISOString().slice(0, 10);
      const ledger = readJsonl(LEDGER);
      const spent = ledger.filter((r) => (r.t_start || '').slice(0, 10) === today).reduce((a, r) => a + (r.rows_read || 0), 0);
      if (spent + budget > plan.day_cap_rows) stop(`${step.id}: spent ${spent} + budget ${budget} > day cap ${plan.day_cap_rows}`);
      const limit = step.d1_today_max_rows_read ?? plan.d1_today_max_rows_read;
      let dt;
      try { dt = await d1Today(); } catch (e) { stop(`${step.id}: d1-today unreadable: ${e.message}`); }
      if (dt?.ok !== true || !isInt(dt?.rowsRead)) stop(`${step.id}: d1-today reading is not usable: ${JSON.stringify(dt).slice(0, 200)}`);
      if (dt.date !== today) stop(`${step.id}: d1-today is for ${dt.date}, not ${today}`);
      if (dt.rowsRead >= limit) stop(`${step.id}: d1-today rowsRead ${dt.rowsRead} ≥ ${limit}`);
      const asp = afterStopProblem(ledger, step, { maxRowsIn: rowsIn, factor: factorOf(plan) }) ?? clearFloorProblem(ledger, step) ?? perRowProblem(ledger, step);
      if (asp) stop(asp);
      let projection = budget, basis = 'budget (no previous rung)', pfDetail = null;
      const hist = rows_inHistory(ledger, step);
      if (step.project_from) {
        // E1C item 1: the two-part projection replaces the ratio projection; this step only is exempt from the 10× gate
        const pf = projectFrom(ledger, step, rowsIn, runId);
        if (pf.problem) stop(pf.problem);
        ({ projection, basis } = pf);
        pfDetail = pf.detail;
      } else if (hist.prev) {
        // after_stop: hist.prev IS the stopped rung (afterStopProblem checked it), so the projection uses the stopped
        // rung's ratio — never an earlier, lower one. H-4: any later rung uses at least the stopped rung's ratio (floor).
        const fl = floorOf(ledger, step);
        const useFloor = fl && fl.ratio > hist.prev.ratio;
        const ratio = useFloor ? fl.ratio : hist.prev.ratio;
        projection = Math.ceil(ratio * rowsIn);
        basis = useFloor
          ? `floor: ${fl.step} ratio ${fl.ratio.toFixed(4)} (stopped rung; previous rung ${hist.prev.step} ${hist.prev.ratio.toFixed(4)} is lower) × rows_in ${rowsIn}`
          : `${hist.prev.step} ratio ${hist.prev.ratio.toFixed(4)}${step.after_stop ? ' (the stopped rung; after_stop)' : ''} × rows_in ${rowsIn}`;
        if (rowsIn > ROWS_IN_STEP_MAX * hist.prev.rows_in) stop(`${step.id}: rows_in ${rowsIn} > ${ROWS_IN_STEP_MAX} × previous rung ${hist.prev.step} (${hist.prev.rows_in})`);
      }
      if (projection > budget) stop(`${step.id}: projection ${projection} (${basis}) > budget ${budget}`);
      if (step.largest) {
        const h = hist.all;
        const held = (k) => k >= 1 && h[k].ratio <= RATIO_RISE_MAX * h[k - 1].ratio;
        if (!(h.length >= 3 && held(h.length - 1) && held(h.length - 2))) stop(`${step.id}: largest rung — the ratio has not held on two rungs in a row (${h.length} rung(s) measured)`);
      }
      // N-5 (FIX.REVIEW R-5): the d1-today read can take up to 15 s, so the window is checked again right before the call
      const tc = now();
      const w2 = blockedWindowAhead(tc);
      if (w2) stop(`${step.id}: window (re-checked right before the call) — ${tc.toISOString()} is ${w2}`);
      // ---- the call ----
      const t0 = now().toISOString();
      fs.appendFileSync(ATTEMPTS, `${JSON.stringify({ run_id: runId, step: step.id, t: t0, sha256: rs.sha256 })}\n`);
      say(`→ ${step.id}  ${step.kind} ${step.statement}  sha256 ${rs.sha256.slice(0, 16)}…  projection ${projection} (${basis})  budget ${budget}`);
      const out = callWrangler(rs.sql);
      const t1 = now().toISOString();
      fs.writeFileSync(path.join(ledgerDir, 'out', `${step.id}.json`), out.stdout);
      const res = parseResult(out);
      const m = res.meta || {};
      const rec = { run_id: runId, plan: plan.plan, test_hooks: hooks, node_env: nodeEnv, wrangler_version: wv, step: step.id, kind: step.kind, statement: step.statement, file: rs.st.file, statement_sha256: rs.st.sha256,
        params: rs.params, sha256: rs.sha256, t_start: t0, t_end: t1, budget, rows_in: rowsIn, projection, projection_basis: basis, after_stop: step.after_stop ?? null,
        ...(pfDetail ? { project_from: pfDetail } : {}),
        max_ratio_rise: ratioRiseOf(step),
        rows_read: m.rows_read ?? null, rows_written: m.rows_written ?? null, duration_ms: m.duration ?? null, served_by: m.served_by_region ?? null,
        n_results: res.results?.length ?? null, d1_today_rows_read: dt.rowsRead, error: res.error ?? null };
      rec.running_total = spent + (rec.rows_read || 0);
      if (rowsIn && isInt(rec.rows_read)) rec.ratio = rec.rows_read / rowsIn;
      // E1C item 2: the row kinds of the result (Exposure's k column), recorded whenever the rows carry one
      const kinds = step.kind === 'query' && res.results ? rowKinds(res.results) : null;
      if (kinds || step.require_rows) rec.row_kinds = kinds ?? {};
      // ---- stops after the call (record first, then decide) ----
      const stops = [];
      if (res.error) stops.push(res.error);
      else {
        if (m.rows_written > 0 || (m.changes ?? 0) > 0 || m.changed_db === true) stops.push(`rows_written ${m.rows_written} (changes ${m.changes}, changed_db ${m.changed_db}) — a measurement must write nothing`);
        if (m.rows_read > OVER_BUDGET_MAX * budget) stops.push(`rows_read ${m.rows_read} > ${OVER_BUDGET_MAX} × budget ${budget}`);
        const rise = ratioRiseOf(step);   // DAY2C: the step's max_ratio_rise, or 1.5
        if (hist.prev && rec.ratio > rise * hist.prev.ratio) stops.push(`ratio ${rec.ratio.toFixed(4)} rose > ${rise}× from ${hist.prev.step} (${hist.prev.ratio.toFixed(4)})${step.max_ratio_rise !== undefined ? ' (max_ratio_rise declared by the plan)' : ''}`);
        if (step.stop_at_rows_read !== undefined && m.rows_read >= step.stop_at_rows_read) stops.push(`rows_read ${m.rows_read} ≥ stop_at_rows_read ${step.stop_at_rows_read}`);
        if (step.kind === 'explain') {
          try {
            const nodes = planNodes(res.results);
            rec.tree_sha256 = treeSha(nodes);
            fs.writeFileSync(path.join(ledgerDir, 'out', `${step.id}.tree.txt`), treeText(nodes));
            const hits = mS1(nodes, plan.m_s1, rs.sql);
            rec.m_s1 = hits;
            if (hits.length) stops.push(`M-S1: ${hits.join('; ')}`);
            // D-8: compare the text first, so a sha stop can say whether the change was Bloom notes only
            let d = null;
            if (step.baseline_tree !== undefined) {
              d = compareBaseline(nodes, step.baseline_tree);
              rec.baseline_diffs = d.length;
            }
            if (step.baseline_tree_sha256 && rec.tree_sha256 !== step.baseline_tree_sha256) {
              rec.bloom_only = d === null ? null : d.length === 0;
              stops.push(`plan tree ${rec.tree_sha256.slice(0, 16)}… ≠ baseline ${step.baseline_tree_sha256.slice(0, 16)}…${d === null ? '' : d.length === 0 ? ' (Bloom-only: the tree text equals the baseline with BLOOM FILTER notes ignored)' : ' (not Bloom-only: see the baseline-tree difference)'}`);
            }
            if (d && d.length) stops.push(`plan differs from the baseline tree (Bloom notes ignored) at line ${d[0].line}: D1 "${d[0].d1}" vs "${d[0].baseline}"`);
          } catch (e) { stops.push(e.message); }
        } else {
          try {
            if (step.pick) {
              const p = pickSeries(res.results, step.pick);
              if (!p) stops.push(`pick ${step.pick.name}: no series in [${step.pick.window}] with two months${step.pick.max_rows_in ? ` and rows_in ≤ ${step.pick.max_rows_in}` : ''}`);
              else { values[step.pick.name] = p; rec.outputs = { [step.pick.name]: p }; }
            }
            if (step.require_rows) {
              for (const q of step.require_rows) {
                const n = rec.row_kinds[q.k] ?? 0;
                if (n < q.min) stops.push(`require_rows: ${n} row(s) of kind "${q.k}" < ${q.min}`);
              }
            }
            if (step.months_as) {
              const months = res.results.map((r) => r?.report_month);
              if (months.some((x) => typeof x !== 'string')) stops.push('month look-up: results without report_month');
              else {
                const want = step.expect_months === undefined ? undefined : resolveVal(step.expect_months, values);
                values[step.months_as] = { ...(values[step.months_as] || {}), months };
                rec.outputs = { ...(rec.outputs || {}), [step.months_as]: { months } };
                if (step.expect_months !== undefined) {
                  if (JSON.stringify(want) !== JSON.stringify(months)) stops.push(`served months for ${step.months_as} are ${JSON.stringify(months)}, expected ${JSON.stringify(want)} — rows_in no longer known`);
                }
              }
            }
          } catch (e) { stops.push(e.message); }
        }
      }
      rec.stop = stops.length ? stops.join(' | ') : null;
      fs.appendFileSync(LEDGER, `${JSON.stringify(rec)}\n`);
      summary.steps.push({ step: step.id, rows_read: rec.rows_read, rows_written: rec.rows_written, projection, ratio: rec.ratio ?? null, max_ratio_rise: rec.max_ratio_rise, running_total: rec.running_total, outputs: rec.outputs ?? null, stop: rec.stop });
      writeSummary();
      say(`  ${step.id}: rows_read ${rec.rows_read} rows_written ${rec.rows_written} duration ${rec.duration_ms} ms running total ${rec.running_total}${rec.ratio !== undefined ? ` ratio ${rec.ratio.toFixed(4)}` : ''}`);
      if (rec.stop) stop(`${step.id}: ${rec.stop}`);
    }
    summary.status = 'complete';
  } catch (e) {
    summary.status = 'stopped';
    summary.stop_reason = e.message;
    summary.ended = now().toISOString();
    writeSummary();
    throw e instanceof Stop ? e : new Stop(e.message);
  }
  summary.ended = now().toISOString();
  writeSummary();
  say(`d1m ${runId}: complete. Summary ${summaryFile}`);
  return summary;
}

// The checks made before any call, from the ledger as it stands (run and dry-run share them): after_stop (H-1: every query
// step; H-2: the rung's size bound), clear_floor. The first rung of each statement in the plan is checked against the
// ledger; a later rung of the same statement follows a rung of this run, which did not stop (a stop ends the run), so it
// may not carry after_stop.
export function startProblems(plan, recs) {
  const out = [];
  const seen = new Set();
  for (const s of plan.steps) {
    if (s.kind !== 'query') continue;
    const pr = seen.has(s.statement)
      ? (s.after_stop ? `${s.id}: after_stop on a rung that follows an earlier ${s.statement} rung of this plan` : null)
      : afterStopProblem(recs, s, { maxRowsIn: maxRowsInOf(plan, s), factor: factorOf(plan) });
    if (s.rows_in !== undefined || s.after_stop) seen.add(s.statement);
    if (pr) out.push(pr);
    const cf = clearFloorProblem(recs, s);
    if (cf) out.push(cf);
    const pr2 = perRowProblem(recs, s);   // E1C: per_row below a measured zero-hit hit-scan ratio → the plan is refused
    if (pr2) out.push(pr2);
  }
  return out;
}

function rows_inHistory(ledger, step) {
  if (step.kind !== 'query' || step.rows_in === undefined) return { prev: null, all: [] };
  const all = rungs(ledger, step.statement);
  return { prev: all.at(-1) ?? null, all };
}

// ---------- dry-run ----------
export function dryRun(planFile, opts = {}) {
  return dryRunReport(planFile, opts).text;
}
// MA-DEC-D1TOOL.DAY2 item 4: with ledgerDir, the dry-run reads that ledger (read only; e.g. a fixture copy of the day-1
// lines) and reports step-id collisions, after_stop problems and each rung's projection as `run` would compute it
// before its call. Returns { text, problems }; the CLI exits 2 when problems is not empty.
export function dryRunReport(planFile, { showSql = false, ledgerDir = null } = {}) {
  const plan = loadPlan(planFile);
  const L = [];
  const problems = [];
  let recs = null;
  if (ledgerDir) {
    recs = readJsonl(path.join(ledgerDir, 'ledger.jsonl'));
    const attempts = readJsonl(path.join(ledgerDir, 'attempts.jsonl'));
    const known = new Set([...recs, ...attempts].map((r) => String(r.step).toLowerCase()));
    const hit = plan.steps.filter((s) => known.has(s.id.toLowerCase())).map((s) => s.id);
    if (hit.length) problems.push(`step id(s) already in the ledger: ${hit.join(', ')}`);
    problems.push(...startProblems(plan, recs));
  }
  const miss = missingInputs(plan);
  L.push(`d1m dry-run — plan ${plan.plan} (sha256 ${sha256(fs.readFileSync(planFile))})`);
  L.push(`ledger ${plan.ledger} (run refuses any other --ledger)`);
  L.push(`kit ${plan.kit} · day cap ${plan.day_cap_rows.toLocaleString('en-US')} rows · d1-today must be < ${plan.d1_today_max_rows_read.toLocaleString('en-US')} · runnable: ${plan.runnable && !miss.length ? 'yes' : `NO${plan.runnable ? '' : ' (draft)'}${miss.length ? `; unfilled inputs: ${miss.join(', ')}` : ''}`}`);
  L.push(`command per call: npx ${wranglerArgv('<sql>').join(' ')}`);
  L.push('gates before every call: CLOUDFLARE_ACCOUNT_ID set · window (not Sunday; not 04:00–05:00, 05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z; not within 180 s before one) · step id not in the ledger · d1-today below the threshold · spent today + budget ≤ day cap · projection ≤ budget · rows_in ≤ 10 × previous rung (not on a project_from step) · largest rung only after two held rungs · project_from: per_row × rows_in + max(rows_read of the named steps of this run) + plus ≤ budget, per_row ≥ every zero-hit one-series hit-scan ratio in the ledger');
  L.push(`once per run: wrangler --version (npx ${VERSION_ARGV.join(' ')}, local; "unknown" if it cannot be read) · test hooks all or none, recorded with NODE_ENV in every ledger line`);
  if (recs) L.push(`ledger check (read only): ${ledgerDir} — ${recs.length} record(s); step-id collisions: ${problems.some((p) => p.startsWith('step id')) ? 'YES' : 'none'}; after_stop: ${problems.some((p) => !p.startsWith('step id')) ? 'PROBLEM' : 'ok'}`);
  L.push(`stops after every call: wrangler/D1 error · rows_written > 0 · rows_read > 2 × budget · ratio > 1.5 × previous rung (or the step's max_ratio_rise, 1.5–3.0) · require_rows short · M-S1 hit (explain; forbid ${JSON.stringify(plan.m_s1.forbid || [])}, aliases resolved from the statement; inner-SCAN allow ${JSON.stringify(plan.m_s1.inner_scan_allow || [])}${plan.m_s1.correlated_allow ? `; CORRELATED allowed over ${JSON.stringify(plan.m_s1.correlated_allow)}` : ''}; Bloom notes ignored) · baseline tree differs · step stop rules`);
  L.push('');
  const values = { input: Object.fromEntries(Object.entries(plan.inputs ?? {}).map(([k, v]) => [k, v.value])) };
  const kitRendered = path.join(REPO, plan.kit, 'rendered');
  const inPlan = new Map();   // statement → rungs of this plan seen so far
  let max = 0;
  const unknownBudgets = [];
  for (const s of plan.steps) {
    const rs = renderStep(plan, s, values);
    const b = resolveVal(s.budget, values);
    if (isInt(b)) max += b; else unknownBudgets.push(s.id);
    const params = s.params.map((p) => (isRef(p) ? `{${p.$}}` : JSON.stringify(p))).join(', ');
    const preview = s.params.some((p) => isRef(p) && !p.$.startsWith('input.')) && !rs.deferred ? ' — PREVIEW with the expected months; rendered again from the look-up result at run time' : '';
    L.push(`${s.id}  [${s.kind}] ${s.statement}.sql (sha256 ${rs.st.sha256.slice(0, 16)}…)  params (${params})${preview}`);
    if (rs.deferred) L.push(`    rendered: DEFERRED — ${rs.deferred}; rendered and checked at run time`);
    else {
      // cross-check with the kit's committed rendered file, when one exists for the same text
      const match = fs.existsSync(kitRendered) ? fs.readdirSync(kitRendered).filter((f) => fs.readFileSync(path.join(kitRendered, f), 'utf8') === `${rs.sql};\n`) : [];
      L.push(`    rendered: sha256 ${rs.sha256} · ${Buffer.byteLength(rs.sql)} bytes · no placeholder left · read-only, one statement${match.length ? ` · = kit rendered/${match.join(', rendered/')} (+ ";\\n")` : ''}`);
      if (showSql) L.push(rs.sql.split('\n').map((x) => `      | ${x}`).join('\n'));
    }
    // preview: a month look-up with literal expected months feeds later rungs with those months (the run stops if they moved)
    if (s.months_as && Array.isArray(s.expect_months)) values[s.months_as] = { months: s.expect_months };
    const rowsIn = s.rows_in === undefined ? '—' : isRef(s.rows_in) ? `{${s.rows_in.$}}` : s.rows_in;
    const g = [`budget ${isInt(b) ? b.toLocaleString('en-US') : `{${s.budget.$}} (unfilled)`}`, `rows_in ${rowsIn}`];
    if (s.kind === 'query' && s.rows_in !== undefined && !s.project_from) g.push('projection = previous rung ratio × rows_in (first rung: budget)');
    if (s.after_stop) g.push(`after_stop ${s.after_stop.step} ("${s.after_stop.reason}")`);
    if (s.max_ratio_rise !== undefined) g.push(`max_ratio_rise ${s.max_ratio_rise} (ratio stop at > ${s.max_ratio_rise}× the previous rung, not 1.5×)`);
    if (s.largest) g.push('LARGEST: only after the ratio held on two rungs in a row');
    if (s.project_from) g.push(`project_from ${s.project_from.steps.join(', ')}: projection = ${s.project_from.per_row} × rows_in + max(their rows_read) + ${s.project_from.plus}; 10× rows_in gate exempt`);
    if (s.require_rows) g.push(`require_rows ${s.require_rows.map((q) => `${q.k} ≥ ${q.min}`).join(', ')} (stop after the call if short)`);
    if (s.d1_today_max_rows_read !== undefined) g.push(`d1-today < ${s.d1_today_max_rows_read.toLocaleString('en-US')}`);
    if (s.stop_at_rows_read !== undefined) g.push(`stop if rows_read ≥ ${s.stop_at_rows_read}`);
    if (s.baseline_tree_sha256) g.push(`plan tree must equal ${s.baseline_tree_sha256.slice(0, 16)}…`);
    if (s.baseline_tree !== undefined) g.push('plan tree compared with baseline text (Bloom ignored)');
    if (s.pick) g.push(`pick ${s.pick.name}: series whose two newest months are both in [${s.pick.window}]${s.pick.max_rows_in ? `, rows_in ≤ ${s.pick.max_rows_in}` : ''}, rows_in nearest ${s.pick.target_rows_in}`);
    if (s.months_as) g.push(`months → ${s.months_as}${s.expect_months ? ` (must equal ${isRef(s.expect_months) ? `{${s.expect_months.$}}` : JSON.stringify(s.expect_months)})` : ''}`);
    L.push(`    gates: ${g.join(' · ')}`);
    if (recs && s.kind === 'query' && s.rows_in !== undefined) L.push(`    projection: ${projectionPreview(plan, s, recs, inPlan, values)}`);
    if (s.kind === 'query' && s.rows_in !== undefined) { if (!inPlan.has(s.statement)) inPlan.set(s.statement, []); inPlan.get(s.statement).push(s.id); }
  }
  L.push('');
  L.push(`planned maximum (every step at budget): ${max.toLocaleString('en-US')} rows ${max <= plan.day_cap_rows ? '≤' : '>'} day cap ${plan.day_cap_rows.toLocaleString('en-US')}${unknownBudgets.length ? ` — plus unfilled budgets of ${unknownBudgets.join(', ')}` : ''}`);
  if (problems.length) L.push('', `LEDGER PROBLEMS (run would refuse): ${problems.join(' | ')}`);
  return { text: L.join('\n'), problems };
}

// The projection `run` will compute before the step's call, from this ledger: the previous rung is the latest ledger rung
// of the statement, unless this plan has an earlier rung of it (then its ratio is only known at run time; the preview
// also shows the projection if that ratio equals the latest one measured — MA-DEC-D1TOOL.DAY2B). H-4: the projection
// ratio is at least the floor (a stopped rung's ratio not cleared). rows_in from a pick is shown as the range the pick
// allows (each month in the window → rows_in in [2 × low, 2 × high]). H-2: an after_stop rung shows its size bound.
function projectionPreview(plan, s, recs, inPlan, values) {
  const b = resolveVal(s.budget, values);
  const B = isInt(b) ? b.toLocaleString('en-US') : '?';
  if (s.project_from) {
    // E1C: per_row × rows_in + max(rows_read of the named steps, measured earlier in this run) + plus
    const pf = s.project_from;
    const ri = isRef(s.rows_in) ? resolveRef(s.rows_in, values) : s.rows_in;
    const hs = hitScanRatios(recs);
    const floorTxt = hs.length ? hs.map((h) => (h.ratio === null ? `${h.step}: ratio unknown — NO` : `${h.step} ${h.rows_read} / ${h.rows_in} = ${h.ratio.toFixed(4)} ${pf.per_row >= h.ratio ? 'ok' : 'NO'}`)).join('; ') : 'no zero-hit one-series step in the ledger';
    if (!isInt(ri) || !isInt(b)) return `project_from: ${pf.per_row} × rows_in (known at run time) + max(rows_read of ${pf.steps.join(', ')}) + ${pf.plus}; budget ${B}; per_row floor: ${floorTxt}`;
    const per = Math.ceil(pf.per_row * ri);
    const room = b - per - pf.plus;
    return `project_from: ${pf.per_row} × rows_in ${ri.toLocaleString('en-US')} = ${per.toLocaleString('en-US')} + max(rows_read of ${pf.steps.join(', ')}) (measured earlier in this run — known at run time) + plus ${pf.plus.toLocaleString('en-US')}; ≤ budget ${B} iff that max ≤ ${room.toLocaleString('en-US')} → ${room >= 0 ? 'runs if so' : 'STOPS before the call'}; per_row ${pf.per_row} ≥ hit-scan ratio: ${floorTxt}; 10× rows_in gate exempt`;
  }
  let lo, hi;
  const ri = isRef(s.rows_in) ? resolveRef(s.rows_in, values) : s.rows_in;
  if (isInt(ri)) lo = hi = ri;
  else if (isRef(s.rows_in)) {
    const pk = plan.steps.find((x) => x.pick && x.pick.name === s.rows_in.$.split('.')[0]);
    if (pk && s.rows_in.$ === `${pk.pick.name}.rows_in`) { lo = 2 * pk.pick.window[0]; hi = Math.min(2 * pk.pick.window[1], pk.pick.max_rows_in ?? Infinity); }
  }
  const all = rungs(recs, s.statement);
  const prev = all.at(-1) ?? null;
  const fl = floorOf(recs, s);
  if (inPlan.has(s.statement)) {
    // assume the earlier rung of this plan measures the latest ratio in the ledger (or the floor, if higher)
    const base = prev && fl && fl.ratio > prev.ratio ? fl : prev;
    const head = `ratio of ${inPlan.get(s.statement).at(-1)} (measured earlier in this run) × rows_in — known at run time`;
    if (!base || lo === undefined) return `${head}; budget ${B}`;
    const ph = Math.ceil(base.ratio * hi);
    return `${head}; if it equals ${base.step}'s ${base.ratio.toFixed(4)}${base === fl && fl !== prev ? ' (floor)' : ''}: × rows_in ${lo === hi ? lo : `${lo}…${hi}`} = ${lo === hi ? '' : `${Math.ceil(base.ratio * lo).toLocaleString('en-US')}…`}${ph.toLocaleString('en-US')} ${isInt(b) ? (ph <= b ? '≤' : '>') : ''} budget ${B} → ${isInt(b) && ph <= b ? 'runs' : 'STOPS before the call'}`;
  }
  if (!prev) return `budget ${B} (no previous rung in the ledger)`;
  const useFloor = fl && fl.ratio > prev.ratio;
  const r = useFloor ? fl : prev;
  const tag = useFloor ? `floor: ${fl.step} ratio ${fl.ratio.toFixed(4)} (stopped rung; previous rung ${prev.step} ${prev.ratio.toFixed(4)} is lower)` : `${prev.step} ratio ${prev.ratio.toFixed(4)}${prev.stop ? ' (stopped rung)' : ''}`;
  if (lo === undefined) return `${tag} × rows_in (known at run time); budget ${B}`;
  const [pl, ph] = [Math.ceil(r.ratio * lo), Math.ceil(r.ratio * hi)];
  const range = lo === hi ? `${tag} × rows_in ${lo} = ${pl.toLocaleString('en-US')}` : `${tag} × rows_in ${lo}…${hi} = ${pl.toLocaleString('en-US')}…${ph.toLocaleString('en-US')}`;
  const tenOk = hi <= ROWS_IN_STEP_MAX * prev.rows_in;
  let sizeTxt = '', sizeOk = true;
  if (s.after_stop && prev.stop) {
    const f = factorOf(plan);
    sizeOk = hi <= prev.rows_in * f;
    sizeTxt = `; after_stop size: rows_in ≤ ${f} × ${prev.rows_in} = ${Math.floor(prev.rows_in * f)} ${sizeOk ? 'ok' : 'NO'}`;
  }
  const ok = isInt(b) && ph <= b && tenOk && sizeOk;
  return `${range} ${isInt(b) ? (ph <= b ? '≤' : '>') : ''} budget ${B}; rows_in ≤ 10 × ${prev.rows_in} ${tenOk ? 'ok' : 'NO'}${sizeTxt} → ${ok ? 'runs' : 'STOPS before the call'}`;
}

// ---------- CLI ----------
export async function main(argv) {
  const hooks = TEST_HOOKS.filter((k) => process.env[k] !== undefined);
  if (hooks.length && process.env.NODE_ENV !== 'test') {
    process.stderr.write(`d1m: refused — test-only hook(s) ${hooks.join(', ')} set without NODE_ENV=test\n`);
    return 2;
  }
  // (run() also refuses a partial set of hooks — D-1)
  const [cmd, planFile, ...rest] = argv;
  try {
    if (cmd === 'dry-run' && planFile) {
      let ledgerDir = null;
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '--show-sql') continue;
        if (rest[i] === '--ledger' && rest[i + 1]) { ledgerDir = rest[++i]; continue; }
        throw new Error(`unknown option ${rest[i]}`);
      }
      const rep = dryRunReport(planFile, { showSql: rest.includes('--show-sql'), ledgerDir });
      process.stdout.write(`${rep.text}\n`);
      if (rep.problems.length) throw new Error(`dry-run against ${ledgerDir}: ${rep.problems.join(' | ')}`);
      return 0;
    }
    if (cmd === 'run' && planFile) {
      if (rest.length !== 2 || rest[0] !== '--ledger') throw new Error('usage: run <plan.json> --ledger <dir>');
      await run(planFile, rest[1]);
      return 0;
    }
    process.stderr.write('usage: d1m.mjs dry-run <plan.json> [--show-sql] [--ledger <dir>] | d1m.mjs run <plan.json> --ledger <dir>\n');
    return 2;
  } catch (e) {
    process.stderr.write(`${e instanceof Stop ? 'STOP' : 'REFUSED'}: ${e.message}\n`);
    return e instanceof Stop ? 3 : 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  process.exitCode = await main(process.argv.slice(2));
}
