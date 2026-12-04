// MA-DEC-ETF.EXPOSURE — regenerates golden-daae367.json: the daae367 /api/etf-exposure handler run over fixture.mjs.
//   git show daae367:"App/ETF Refresh/src/index.js" > /tmp/x/index-daae367.js
//   PROXY_SRC=/tmp/x/index-daae367.js node --no-warnings "App/ETF Refresh/tests/fixtures/etf-exposure/gen-golden.mjs" > golden-daae367.json
// Only meaningful against the daae367 source; the test compares the current handler to the file this writes.
import { pathToFileURL } from 'node:url';
import { makeDb, d1, stable, GOLDEN_QUERIES } from './fixture.mjs';

const SRC = process.env.PROXY_SRC;
if (!SRC) { console.error('set PROXY_SRC to the daae367 index.js'); process.exit(2); }
const worker = (await import(pathToFileURL(SRC).href)).default;
const db = makeDb();
const out = {};
for (const q of GOLDEN_QUERIES) {
  const res = await worker.fetch(new Request(`https://proxy.test${q}`), { DB: d1(db, []) }, { waitUntil() {} });
  out[q] = { status: res.status, body: stable(await res.json()) };
}
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
