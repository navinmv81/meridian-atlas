#!/usr/bin/env node
// MA-DEC-D1TOOL test double for `npx`: the tool spawns it in place of npx ONLY when NODE_ENV=test and D1M_TEST_WRANGLER
// points here. It makes no network call. It appends its argv to FAKE_D1_LOG and answers with the next canned response
// from FAKE_D1_SCENARIO ({ responses: [ { json } | { raw, exit, stderr } ] }), keeping its position in FAKE_D1_STATE.
import fs from 'node:fs';
const { FAKE_D1_SCENARIO: scen, FAKE_D1_STATE: state, FAKE_D1_LOG: log } = process.env;
fs.appendFileSync(log, `${JSON.stringify(process.argv.slice(2))}\n`);
const n = fs.existsSync(state) ? Number(fs.readFileSync(state, 'utf8')) : 0;
fs.writeFileSync(state, String(n + 1));
const r = JSON.parse(fs.readFileSync(scen, 'utf8')).responses[n];
if (!r) { process.stderr.write('fake wrangler: no canned response left\n'); process.exit(9); }
if (r.stderr) process.stderr.write(r.stderr);
process.stdout.write(r.json !== undefined ? JSON.stringify(r.json) : (r.raw ?? ''));
process.exit(r.exit ?? 0);
