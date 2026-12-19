// MA-DEC-DIFF.BUILD — loads a copy of the proxy (src/index.js by default) with chosen kill switches turned on.
// MA-DEC-DIFF.SWITCHON: the shipped source has Changes, Overlap and Compare on and Exposure off (the release default);
// the feature suites run every route on through this loader (`on`), and the kill-switch suite turns chosen switches off
// (`off`), so they test exactly the shipped code with constants flipped. A source that has no switches (a reference copy
// such as 1d58e8f or a4a9087 for a mutation check) is imported unchanged.
//   loadProxy(src, { on: ['CHANGES_ENABLED'], off: ['EXPOSURE_ENABLED'], expose: ['CHANGES_SQL'] }) → { worker, internals, flipped }
//   flipped lists every switch whose constant was changed (either way).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// MA-DEC-EXP.SWITCHON: EXPOSURE_COUNTRY_ENABLED added — Exposure's country search is on its own switch (shipped off,
// unmeasured), inside EXPOSURE_ENABLED (shipped on). The feature suites turn it on with the rest, as before.
export const SWITCHES = ['CHANGES_ENABLED', 'OVERLAP_ENABLED', 'COMPARE_ENABLED', 'EXPOSURE_ENABLED', 'EXPOSURE_COUNTRY_ENABLED'];
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ma-proxy-'));
let seq = 0;

export async function loadProxy(src, { on = SWITCHES, off = [], expose = [] } = {}) {
  const original = fs.readFileSync(src, 'utf8');
  let text = original;
  const flipped = [];
  for (const [list, from, to] of [[on, 'false', 'true'], [off, 'true', 'false']]) {
    for (const s of list) {
      const re = new RegExp(`^const ${s} = ${from};`, 'm');
      if (re.test(text)) { text = text.replace(re, `const ${s} = ${to};`); flipped.push(s); }
    }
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
