// MA-DEC-FACTORY.FIX1 tests (Control items 1–5; review notes 1, 2, 5, 6 and the STOPPED AT GATE rule).
// Run: node --test tools/factory/test. Same harness as pilot.test.mjs: every test builds its own temp repo.
// Numbering continues month-label's: 57–63.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { makeRepo, envFor, runNode, status, DISPATCH, PROJECT } from './helpers.mjs';
import { writeStatus, writeStatusFresh, readStatus, statusPath, WRITERS, InvalidIdError, CLOSURE_ID_RE } from '../lib/state.mjs';
import { project, checkBoardPrefix } from '../project.mjs';
import { stoppedAtGate } from '../dispatch.mjs';
import { PACKET_PREFIXES } from '../lib/util.mjs';

const N = 'MA-NOV-TA';
const N2 = 'MA-NOV-TB';
const D = 'MA-DEC-TA';
const DEC = { board: { label: 'December 2026', prefix: 'MA-DEC-' } };
const P = (repo, ...p) => path.join(repo.root, ...p);
const report = (id) => `claude/packets/${id}_Report.md`;
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const boardOf = (repo) => fs.readFileSync(P(repo, 'claude', 'packets', 'STATUS_BOARD.md'), 'utf8');
const towerOf = (repo) => fs.readFileSync(P(repo, 'claude', 'factory', 'control-tower.html'), 'utf8');
const snapOf = (html) => JSON.parse(html.match(/<script type="application\/json" id="snapshot">([\s\S]*?)<\/script>/)[1]);

test('57. note 1: an MA-NOV-* live lease shows on a December board (Running, Other months) and Tower (badge, status, Start a run)', () => {
  const repo = makeRepo({ packets: [N, D], config: DEC });
  const b = runNode(DISPATCH, ['begin', N], envFor(repo));
  assert.equal(b.status, 0, b.stderr);
  const s = status(repo, N);
  const board = boardOf(repo);
  // Board rows stay December only; the November run is on the Running line and the Other months row.
  const rows = board.slice(board.indexOf('## December 2026 — admitted packets'));
  assert.ok(!rows.includes(N), 'board rows stay filtered to board.prefix');
  assert.match(board, new RegExp(`\\*\\*Running:\\*\\* ${N} \\(other month\\) — interactive, holder interactive, run \`${s.run.run_id}\``));
  assert.ok(board.includes(`**Other months:** ${N} — EXECUTING, lease live (interactive run ${s.run.run_id}, expires ${s.lease.expires})`));
  const html = towerOf(repo);
  assert.ok(html.includes('<b>dispatcher has an active lease</b>'), 'lease badge reflects the other-month lease');
  assert.ok(html.includes(`<b>Other months:</b> ${N} — EXECUTING, lease live`));
  assert.ok(html.includes(`<p class="now" id="start-now">Another run is in progress (${N}) — wait for it to end before starting one.</p>`));
  const snap = snapOf(html);
  assert.deepEqual(snap.other_months.map((x) => [x.id, x.lease_state, x.lease.run_id, x.lease.expires]), [[N, 'live', s.run.run_id, s.lease.expires]]);
  // Page status: the tick's lease list (same expression as the page script) includes the other-month lease → not idle.
  assert.ok(html.includes('snap.packets.concat(snap.other_months || []).filter(function (p) { return p.lease; })'));
  // dispatch check agrees: running() lists the November run.
  assert.deepEqual(JSON.parse(runNode(DISPATCH, ['check'], envFor(repo)).stdout).running.map((x) => x.id), [N]);
});

test('58. note 1: eligible and stale other-month packets appear in Other months; nothing extra without config.board', () => {
  const past = '2026-11-01T00:00:00Z';
  const repo = makeRepo({ packets: [N, D, { id: N2, state: 'EXECUTING',
    extra: { lease: { run_id: 'r-old', holder: 'interactive', mode: 'interactive', pid: 999999999, acquired: past, expires: past }, run: { run_id: 'r-old' } } }],
  config: DEC, git: false });
  const { board, html, snap } = project({ root: repo.root });
  assert.deepEqual(snap.other_months.map((x) => [x.id, x.state, x.eligible, x.lease_state]), [[N, 'READY', true, null], [N2, 'EXECUTING', false, 'stale']]);
  assert.ok(board.includes(`**Other months:** ${N} — READY, eligible; ${N2} — EXECUTING, lease stale (interactive run r-old, expires ${past})`));
  assert.ok(board.includes('**Running:** none (dispatcher idle)'), 'a stale lease is not a running run (as dispatch running())');
  assert.ok(html.includes(`More than one packet is eligible (${D}, ${N})`), 'Start a run counts eligibility across all months');
  assert.ok(snap.other_months[1].lease.expires === past, 'stale lease reaches the page status (STALE RUN)');
  // No config.board → every PACKET_PREFIXES month is on the board, so there is no Other months row (November output unchanged).
  const nov = makeRepo({ packets: [N, D], git: false });
  const r = project({ root: nov.root });
  assert.deepEqual(r.snap.other_months, []);
  assert.ok(!r.board.includes('Other months') && !r.html.includes('class="other"'));
});

test('59. note 2: config.board.prefix not in PACKET_PREFIXES → project.mjs exits non-zero, writes nothing; dispatch unaffected', () => {
  const repo = makeRepo({ packets: [D], config: { board: { label: 'October 2026', prefix: 'MA-OCT-' } } });
  const boardFile = P(repo, 'claude', 'packets', 'STATUS_BOARD.md');
  const htmlFile = P(repo, 'claude', 'factory', 'control-tower.html');
  for (const args of [[], ['--check']]) {
    const r = runNode(PROJECT, args, envFor(repo));
    assert.notEqual(r.status, 0, `exit non-zero ${args}`);
    assert.match(r.stderr, /config\.board\.prefix "MA-OCT-" is not in PACKET_PREFIXES \(MA-NOV-, MA-DEC-\) — board and Tower not written/);
    assert.ok(!fs.existsSync(boardFile) && !fs.existsSync(htmlFile), 'no board / Tower written');
  }
  assert.throws(() => project({ root: repo.root }), /not in PACKET_PREFIXES/);
  assert.throws(() => checkBoardPrefix({ board: { prefix: 'MA-JAN-' } }), /MA-JAN-/);
  for (const ok of [{}, { board: null }, { board: { label: 'x' } }, ...PACKET_PREFIXES.map((p) => ({ board: { prefix: p } }))]) checkBoardPrefix(ok);
  // dispatch never sees an unknown month: check and begin still work (project errors are logged, not fatal).
  const c = runNode(DISPATCH, ['check'], envFor(repo));
  assert.equal(c.status, 0, c.stderr);
  assert.deepEqual(JSON.parse(c.stdout).eligible, [D]);
  const b = runNode(DISPATCH, ['begin', D], envFor(repo));
  assert.equal(b.status, 0, b.stderr);
  assert.match(b.stdout, /project\.mjs: config\.board\.prefix "MA-OCT-" is not in PACKET_PREFIXES/);
  assert.ok(!fs.existsSync(boardFile) && !fs.existsSync(htmlFile));
});

test('60. note 6: a non-id refused by statusPath / readStatus / writeStatus for every writer, before any file access', () => {
  const repo = makeRepo({ packets: [D], git: false });
  const file = P(repo, 'claude', 'packets', `${D}_Status.json`);
  const before = fs.readFileSync(file);
  const bad = [`../packets/${D}`, `MA-DEC-X/../${D}`, `MA-DEC-..`, `MA-DEC-TA/x`, 'ma-dec-ta', '', null, undefined, 42];
  for (const id of bad) {
    assert.throws(() => statusPath(id, repo.root), InvalidIdError, String(id));
    assert.throws(() => readStatus(id, { root: repo.root }), InvalidIdError, String(id));
    for (const writer of [...WRITERS, 'worker']) {
      let called = false;
      assert.throws(() => writeStatus(id, (s) => { called = true; s.blocker = 'x'; }, { writer, expectRev: 1, root: repo.root }), InvalidIdError, `${id} ${writer}`);
      assert.throws(() => writeStatusFresh(id, (s) => { called = true; s.blocker = 'x'; }, { writer, root: repo.root }), InvalidIdError, `${id} ${writer} fresh`);
      assert.equal(called, false, 'mutate never called');
    }
  }
  assert.deepEqual(fs.readFileSync(file), before, 'the file a traversal resolves to is untouched');
  assert.ok(!fs.existsSync(P(repo, 'claude', 'factory', 'transitions.jsonl')), 'no transition logged');
  // Real ids still work, and the regex is the closure_by one.
  assert.equal(CLOSURE_ID_RE.source, '^MA-[A-Z0-9][A-Z0-9.-]*$');
  assert.equal(writeStatus(D, (s) => { s.blocker = 'x'; }, { writer: 'main-lane', expectRev: 1, root: repo.root }).rev, 2);
  assert.equal(statusPath('MA-DEC-SEC.FIX0.BUILD', repo.root), P(repo, 'claude', 'packets', 'MA-DEC-SEC.FIX0.BUILD_Status.json'));
});

test('61. note 5: begin of an unknown id is refused as "no such factory packet"', () => {
  const repo = makeRepo({ packets: [D] });
  const r = runNode(DISPATCH, ['begin', 'MA-DEC-NOPE'], envFor(repo));
  assert.equal(r.status, 2);
  assert.match(r.stderr, /refused: MA-DEC-NOPE is not eligible: no such factory packet/);
  assert.ok(!/November/.test(fs.readFileSync(DISPATCH, 'utf8').split('\n').slice(0, 9).join('\n')), 'usage comment says factory packet');
});

test('62. item 5: report starting "STOPPED AT GATE:" → end BLOCKED with reason and hash; a normal report → REVIEW_NEEDED', () => {
  const stopped = makeRepo({ packets: [D] });
  assert.equal(runNode(DISPATCH, ['begin', D], envFor(stopped)).status, 0);
  const f = P(stopped, report(D));
  fs.writeFileSync(f, '\n  \nSTOPPED AT GATE:   HEAD ≠ b3a9be8 (found 1234567)  \n\n# Report\nrest\n');
  const e = runNode(DISPATCH, ['end', D], envFor(stopped));
  assert.equal(e.status, 3, e.stderr + e.stdout);
  const s = status(stopped, D);
  assert.equal(s.state, 'BLOCKED');
  assert.equal(s.run.outcome, 'BLOCKED');
  assert.equal(s.run.blocked_reason, 'HEAD ≠ b3a9be8 (found 1234567)');
  assert.equal(s.run.report_sha256, sha(f));
  assert.equal(s.run.report_file, report(D));
  assert.match(e.stdout.trim(), new RegExp(`^END ${D} run r-\\S+: BLOCKED — HEAD ≠ b3a9be8 \\(found 1234567\\) · report ${sha(f)}$`));
  const run = JSON.parse(fs.readFileSync(P(stopped, 'claude', 'factory', 'runs', s.run.run_id, 'run.json'), 'utf8'));
  assert.equal(run.outcome, 'BLOCKED');
  assert.equal(run.report_sha256, sha(f));
  assert.ok(boardOf(stopped).includes('HEAD ≠ b3a9be8 (found 1234567)'), 'board Blocker column shows the gate reason');

  const normal = makeRepo({ packets: [D] });
  assert.equal(runNode(DISPATCH, ['begin', D], envFor(normal)).status, 0);
  fs.writeFileSync(P(normal, report(D)), '# Report\n\nSTOPPED AT GATE: only on the first non-empty line counts\n');
  const e2 = runNode(DISPATCH, ['end', D], envFor(normal));
  assert.equal(e2.status, 0, e2.stderr + e2.stdout);
  assert.equal(status(normal, D).state, 'REVIEW_NEEDED');
  assert.equal(status(normal, D).run.blocked_reason, undefined);

  // A gate report with a scope violation stays BLOCKED with the violation reason; the hash is still recorded.
  const both = makeRepo({ packets: [D] });
  assert.equal(runNode(DISPATCH, ['begin', D], envFor(both)).status, 0);
  fs.writeFileSync(P(both, report(D)), 'STOPPED AT GATE: lock\n');
  fs.writeFileSync(P(both, 'App', 'evil.js'), 'x\n');
  assert.equal(runNode(DISPATCH, ['end', D], envFor(both)).status, 3);
  assert.equal(status(both, D).run.blocked_reason, 'scope violation: App/evil.js');
  assert.equal(status(both, D).run.report_sha256, sha(P(both, report(D))));
});

test('63. item 5: headless equivalent, and stoppedAtGate parsing (trim, 300 chars, empty reason, not first line)', () => {
  const repo = makeRepo({ packets: [D] });
  const r = runNode(DISPATCH, ['run', D], envFor(repo, { FAKE_REPORT: report(D), FAKE_REPORT_TEXT: 'STOPPED AT GATE: pinned record differs\n' }));
  assert.equal(r.status, 3, r.stderr + r.stdout);
  const s = status(repo, D);
  assert.equal(s.state, 'BLOCKED');
  assert.equal(s.run.blocked_reason, 'pinned record differs');
  assert.equal(s.run.report_sha256, sha(P(repo, report(D))));
  const ok = makeRepo({ packets: [D] });
  assert.equal(runNode(DISPATCH, ['run', D], envFor(ok, { FAKE_REPORT: report(D) })).status, 0);
  assert.equal(status(ok, D).state, 'REVIEW_NEEDED');

  const t = makeRepo({ packets: [], git: false });
  const g = (text) => { const f = P(t, 'r.md'); fs.writeFileSync(f, text); return stoppedAtGate(f); };
  assert.equal(g('STOPPED AT GATE: x\n'), 'x');
  assert.equal(g('\r\n﻿\r\nSTOPPED AT GATE:\ty  \r\n'), 'y');
  assert.equal(g(`STOPPED AT GATE: ${'a'.repeat(400)}`), 'a'.repeat(300));
  assert.equal(g('STOPPED AT GATE:\n'), '(no reason given)');
  assert.equal(g('# Report\nSTOPPED AT GATE: no\n'), null);
  assert.equal(g('stopped at gate: lower\n'), null);
  assert.equal(g(''), null);
  assert.equal(stoppedAtGate(P(t, 'missing.md')), null);
});
