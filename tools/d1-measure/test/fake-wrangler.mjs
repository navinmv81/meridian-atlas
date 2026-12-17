#!/usr/bin/env node
// MA-DEC-D1TOOL test double for `npx`: the tool spawns it in place of npx ONLY when NODE_ENV=test and D1M_TEST_WRANGLER
// points here. It makes no network call. It appends its argv to FAKE_D1_LOG and answers with the next canned response
// from FAKE_D1_SCENARIO ({ responses: [ { json } | { raw, exit, stderr } ] }), keeping its position in FAKE_D1_STATE.
import fs from 'node:fs';
const { FAKE_D1_SCENARIO: scen, FAKE_D1_STATE: state, FAKE_D1_LOG: log, FAKE_D1_VERSION_LOG: vlog } = process.env;
// MA-DEC-D1TOOL.FIX D-8: `npx --no -- wrangler --version` (once per run) is answered here and logged apart, so it neither
// counts as a D1 call nor uses up a canned response. FAKE_WRANGLER_VERSION=fail makes it fail.
// MA-DEC-D1TOOL.DAY2 N-1 (FIX.REVIEW F-9): real npx reads `--version` itself when `--no` comes before the package name
// and prints npm's version, so the fake refuses that old argv (exit 1) instead of answering it as wrangler.
if (process.argv.slice(2).join(' ') === '--no wrangler --version') {
  if (vlog) fs.appendFileSync(vlog, `${JSON.stringify({ argv: process.argv.slice(2), offline: process.env.npm_config_offline ?? null, refused: true })}\n`);
  process.stderr.write('fake npx: `npx --no wrangler --version` prints npm\'s version (real npx parses --version itself) — use `--no -- wrangler --version`\n');
  process.exit(1);
}
if (process.argv.slice(2).join(' ') === '--no -- wrangler --version') {
  if (vlog) fs.appendFileSync(vlog, `${JSON.stringify({ argv: process.argv.slice(2), offline: process.env.npm_config_offline ?? null })}\n`);
  if (process.env.FAKE_WRANGLER_VERSION === 'fail') { process.stderr.write('npx canceled due to missing packages\n'); process.exit(1); }
  process.stdout.write(' ⛅️ wrangler 9.99.0-test\n');
  process.exit(0);
}
fs.appendFileSync(log, `${JSON.stringify(process.argv.slice(2))}\n`);
const n = fs.existsSync(state) ? Number(fs.readFileSync(state, 'utf8')) : 0;
fs.writeFileSync(state, String(n + 1));
const r = JSON.parse(fs.readFileSync(scen, 'utf8')).responses[n];
if (!r) { process.stderr.write('fake wrangler: no canned response left\n'); process.exit(9); }
if (r.stderr) process.stderr.write(r.stderr);
process.stdout.write(r.json !== undefined ? JSON.stringify(r.json) : (r.raw ?? ''));
process.exit(r.exit ?? 0);
