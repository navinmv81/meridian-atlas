// MA-DEC-DIFF.BUILD — loads a copy of the proxy (src/index.js by default) with chosen kill switches turned on.
// The shipped source keeps all four switches false (the release default); the feature suites run the routes with them
// on, through this loader, so they test exactly the shipped code with one constant flipped. A source that has no
// switches (a reference copy such as 1d58e8f or a4a9087 for a mutation check) is imported unchanged.
//   loadProxy(src, { on: ['CHANGES_ENABLED'], expose: ['CHANGES_SQL'] }) → { worker, internals, flipped }
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const SWITCHES = ['CHANGES_ENABLED', 'OVERLAP_ENABLED', 'COMPARE_ENABLED', 'EXPOSURE_ENABLED'];
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ma-proxy-'));
let seq = 0;

export async function loadProxy(src, { on = SWITCHES, expose = [] } = {}) {
  const original = fs.readFileSync(src, 'utf8');
  let text = original;
  const flipped = [];
  for (const s of on) {
    const re = new RegExp(`^const ${s} = false;`, 'm');
    if (re.test(text)) { text = text.replace(re, `const ${s} = true;`); flipped.push(s); }
  }
  const names = expose.filter((n) => new RegExp(`^(const|let|function|async function) ${n}\\b`, 'm').test(text));
  if (names.length) text += `\nexport const __internals = { ${names.join(', ')} };\n`;
  if (text === original) {
    const mod = await import(pathToFileURL(src).href);
    return { worker: mod.default, internals: {}, flipped };
  }
  const file = path.join(TMP, `index-${process.pid}-${seq++}.mjs`);
  fs.writeFileSync(file, text);
  const mod = await import(pathToFileURL(file).href);
  return { worker: mod.default, internals: mod.__internals || {}, flipped };
}
