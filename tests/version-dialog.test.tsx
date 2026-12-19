import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import VersionDialog from '../src/ui/VersionDialog';
import type { BuildVersionChange } from '../src/state/buildVersionChange';
import { makeTree } from './fixtures/tree';

it('reviews patch losses without hiding cleared choices or overflowing the node list', () => {
  const change: BuildVersionChange = {
    source: { version: 'old', request: 1, buildId: null, fingerprint: '' },
    targetVersion: 'new',
    snapshot: { className: 'Witch', ascendancyId: null, shared: [], set1: [], set2: [] },
    droppedKeys: ['2', '3', '4', '5', '6', '7'],
    ascendancyCleared: true, droppedAttributeChoices: 1, defaultAttributeCleared: true,
  };
  const html = renderToStaticMarkup(<VersionDialog data={makeTree({ '2': { name: 'Lost passive' } })}
    change={change} onClose={() => {}} />);
  expect(html).toContain('Copy to tree new?');
  expect(html).toContain('Lost passive');
  expect(html).toContain('6 allocated nodes');
  expect(html).toContain('And 1 more');
  expect(html).toContain('ascendancy will be cleared');
  expect(html).toContain('1 attribute choice will be cleared');
  expect(html).toContain('default attribute choice will be cleared');
  expect(html).toMatch(/Cancel<\/button>.*Update a copy<\/button>/);
});
