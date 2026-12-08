// Tras `vite build`: rellena la lista de archivos del service worker.
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const dist = process.argv[2] || 'dist';
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  if (statSync(p).isDirectory()) walk(p);
  else files.push(p);
});
walk(dist);
const list = files.map((f) => './' + relative(dist, f).split('\\').join('/')).filter((f) => f !== './sw.js');
const hash = createHash('sha256');
files.filter((f) => !f.endsWith('sw.js')).forEach((f) => hash.update(readFileSync(f)));
const swPath = join(dist, 'sw.js');
const sw = readFileSync(swPath, 'utf8')
  .replace('const PRECACHE = __PRECACHE__', 'const PRECACHE = ' + JSON.stringify(['./', ...list], null, 2))
  .replace('__VERSION__', hash.digest('hex').slice(0, 12));
writeFileSync(swPath, sw);
console.log(`sw.js: ${list.length + 1} archivos en precaché`);
