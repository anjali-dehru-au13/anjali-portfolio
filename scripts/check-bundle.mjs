import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
const visited = new Set();
function visit(key) {
  if (visited.has(key)) return;
  visited.add(key);
  for (const dependency of manifest[key].imports || []) visit(dependency);
}
for (const [key, entry] of Object.entries(manifest)) if (entry.isEntry) visit(key);
const bytes = [...visited].reduce(
  (sum, key) => sum + gzipSync(readFileSync('dist/' + manifest[key].file)).length,
  0,
);
const limit = 100 * 1024;
assert.ok(
  bytes <= limit,
  `Initial JavaScript exceeds ${limit / 1024} KiB gzip: ${(bytes / 1024).toFixed(1)} KiB`,
);
const lazyEntries = Object.values(manifest).filter((entry) => entry.isDynamicEntry).length;
assert.ok(lazyEntries >= 8, 'Expected feature modules to load on demand.');
console.log(
  `Initial JavaScript: ${(bytes / 1024).toFixed(1)} KiB gzip (budget: ${limit / 1024} KiB). ${lazyEntries} on-demand entries.`,
);
console.log(
  'This is a bundle-size check, not a Core Web Vitals or real-user performance measurement.',
);
