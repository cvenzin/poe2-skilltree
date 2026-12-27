import { expect, it } from 'vitest';
import { measureBundles } from '../scripts/check-bundles';

const manifest = {
  'index.html': { file: 'planner.js', imports: ['a', 'b'], dynamicImports: ['src/ui/SkillsDialog.tsx'] },
  a: { file: 'a.js', imports: ['b'] },
  b: { file: 'b.js', imports: ['a'] },
  'src/ui/SkillsDialog.tsx': { file: 'skills.js', imports: ['index.html', 'b', 'gems'] },
  gems: { file: 'gems.js' },
};

it('counts cyclic static imports once and charges only new files to Skills', () => {
  const results = measureBundles(manifest, () => 100);
  expect(results.map(result => result.bytes)).toEqual([300, 200]);
});

it('fails when an expected bundle disappears or becomes eager', () => {
  expect(() => measureBundles({}, () => 1)).toThrow('index.html');
  const eager = { ...manifest, 'index.html': { file: 'planner.js', imports: ['src/ui/SkillsDialog.tsx'] } };
  expect(() => measureBundles(eager, () => 1)).toThrow('no longer a separate bundle');
});
