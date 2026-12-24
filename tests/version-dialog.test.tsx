import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import VersionDialog from '../src/ui/VersionDialog';
import type { BuildVersionChange } from '../src/state/buildVersionChange';
import { makeTree } from './fixtures/tree';

it.each([null, 'saved'])('explains the original and confirms a lossless update for build %s', buildId => {
  const change: BuildVersionChange = {
    source: { version: '1.0.0', request: 1, buildId, fingerprint: '' },
    targetVersion: '1.0.1',
    snapshot: { className: 'Witch', ascendancyId: null, shared: ['2'], set1: [], set2: [] },
    droppedKeys: [], bonusChanges: [], ascendancyCleared: false, droppedAttributeChoices: 0, defaultAttributeCleared: false,
  };
  const html = renderToStaticMarkup(<VersionDialog data={makeTree()} change={change} onClose={() => {}} onUpdated={() => {}} />);
  expect(html).toContain('Update to 1.0.1?');
  expect(html).toContain(buildId ? '1.0.0 build will stay in My builds' : '1.0.0 draft will be saved as “My build”');
  expect(html).toContain('All allocations preserved');
  expect(html).toMatch(/Cancel<\/button>.*Update build<\/button>/);
});

it('reviews patch losses without hiding cleared choices or overflowing the node list', () => {
  const change: BuildVersionChange = {
    source: { version: 'old', request: 1, buildId: null, fingerprint: '' },
    targetVersion: 'new',
    snapshot: { className: 'Witch', ascendancyId: null, shared: [], set1: [], set2: [] },
    droppedKeys: ['2', '3', '4', '5', '6', '7'],
    bonusChanges: [{ key: '8', before: { name: 'Power', stats: ['+4'] }, after: { name: 'Force', stats: ['+8'] } }],
    ascendancyCleared: true, droppedAttributeChoices: 1, defaultAttributeCleared: true,
  };
  const html = renderToStaticMarkup(<VersionDialog data={makeTree({ '2': { name: 'Lost passive' } })}
    change={change} onClose={() => {}} />);
  expect(html).toContain('Copy to tree new?');
  expect(html).toContain('Lost passive');
  expect(html).not.toContain('All allocations preserved');
  expect(html).toContain('6 allocated nodes');
  expect(html).toContain('And 1 more');
  expect(html).toContain('ascendancy will be cleared');
  expect(html).toContain('1 attribute choice will be cleared');
  expect(html).toContain('default attribute choice will be cleared');
  expect(html).toContain('1 allocated passive has changed bonuses');
  expect(html).toContain('Power → Force');
  expect(html).toContain('<dt>old</dt><dd>+4</dd><dt>new</dt><dd>+8</dd>');
  expect(html).toMatch(/Cancel<\/button>.*Update a copy<\/button>/);
});

it('counts every passive but shows identical changes only once', () => {
  const before = { name: 'Spell Damage', stats: ['10%'] };
  const after = { ...before, stats: ['12%'] };
  const change: BuildVersionChange = {
    source: { version: 'old', request: 1, buildId: null, fingerprint: '' },
    targetVersion: 'new',
    snapshot: { className: 'Witch', ascendancyId: null, shared: ['2', '3', '4'], set1: [], set2: [] },
    droppedKeys: [], ascendancyCleared: false, droppedAttributeChoices: 0, defaultAttributeCleared: false,
    bonusChanges: [
      { key: '2', before, after },
      { key: '3', before, after: { ...after, stats: ['15%'] } },
      { key: '4', before, after },
    ],
  };
  const html = renderToStaticMarkup(<VersionDialog data={makeTree({})} change={change} onClose={() => {}} />);
  expect(html).toContain('3 allocated passives have changed bonuses');
  expect(html).toContain('Spell Damage (×2)');
  expect(html.match(/<dd>12%<\/dd>/g)).toHaveLength(1);
  expect(html).toContain('<dd>15%</dd>');
});
