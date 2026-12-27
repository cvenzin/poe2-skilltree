import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import type { Manifest } from 'vite';

const budgets = [
  { name: 'Planner', entry: 'index.html', limit: 340_000 },
  { name: 'Skills dialog', entry: 'src/ui/SkillsDialog.tsx', limit: 170_000 },
];

export function measureBundles(manifest: Manifest, gzipBytes: (file: string) => number) {
  // A user opening Skills already has the planner and its shared imports cached.
  const loaded = new Set<string>();
  function visit(key: string): number {
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Missing Vite manifest entry: ${key}`);
    if (loaded.has(chunk.file)) return 0;
    loaded.add(chunk.file);
    let bytes = gzipBytes(chunk.file);
    for (const dependency of chunk.imports ?? []) bytes += visit(dependency);
    return bytes;
  }

  return budgets.map(({ name, entry, limit }) => {
    const bytes = visit(entry);
    if (!bytes) throw new Error(`${name} is no longer a separate bundle. Review its budget.`);
    return { name, bytes, limit };
  });
}

if (import.meta.main) {
  const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8')) as Manifest;
  const results = measureBundles(manifest, file => gzipSync(readFileSync(`dist/${file}`)).byteLength);
  for (const { name, bytes, limit } of results) {
    console.log(`${name}: ${bytes} / ${limit} gzip bytes`);
    if (bytes > limit) {
      console.error(`${name} exceeds its JavaScript budget by ${bytes - limit} gzip bytes.`);
      process.exitCode = 1;
    }
  }
}
