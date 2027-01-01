import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import WeaponSetControls from '../src/ui/WeaponSetControls';
import { useStore } from '../src/state/store';
import { buildAllocation } from '../src/state/allocation';
import { makeTree } from './fixtures/tree';

vi.mock('../src/state/store', async (original) => {
  const actual = await original<typeof import('../src/state/store')>();
  return { ...actual, useStore: Object.assign((select: (state: ReturnType<typeof actual.useStore.getState>) => unknown) =>
    select(actual.useStore.getState()), actual.useStore) };
});
const data = makeTree();
const closed = { budgetOpen: false, setBudgetOpen: vi.fn() };
const markup = () => renderToStaticMarkup(<WeaponSetControls data={data} {...closed} />);
beforeEach(() => useStore.setState(useStore.getInitialState(), true));

it('keeps unequal active totals and retained allocations visible when editing controls are hidden', () => {
  const allocation = buildAllocation(['2', '3'], ['4', '5'], ['6']);
  useStore.setState({ allocation, weaponSetsEnabled: true, allocationMode: 'set1' });
  useStore.getState().setWeaponSetsEnabled(false);
  expect(useStore.getState().allocation).toBe(allocation);
  expect(useStore.getState().allocationMode).toBe('shared');
  const html = markup();
  expect(html).toContain('Set 1 passives');
  expect(html).toContain('119 remaining'); // shared 2 + set 1's 2
  expect(html).toContain('120 remaining'); // shared 2 + set 2's 1
  expect(html).toContain('Set allocations retained');
  expect(html).not.toContain('<fieldset');
  useStore.getState().setWeaponSetsEnabled(true);
  expect(markup()).toContain('<fieldset');
  expect(useStore.getState().allocation).toBe(allocation);
});

it('uses the single passive counter for shared-only builds', () => {
  useStore.setState({ allocation: buildAllocation(['2', '3'], [], []) });
  expect(markup()).toContain('Passives');
  expect(markup()).toContain('121 remaining');
  expect(markup()).not.toContain('Set 1 passives');
});

it('marks only the edited set and keeps active and specialization budgets together', () => {
  useStore.setState({ allocation: buildAllocation(['2', '3'], ['4'], ['5', '6']),
    weaponSetsEnabled: true, allocationMode: 'set2' });
  const html = markup();
  expect(html.match(/data-editing="true"/g)).toHaveLength(1);
  expect(html).toContain('data-mode="set2" aria-pressed="true"');
  const row = html.split('<tr data-mode="set2" data-editing="true">')[1]?.split('</tr>')[0];
  expect(row).toContain('119 remaining');
  expect(row).toContain('Set 2 specialization');
  expect(row).toContain(' / 24');
});

it('preserves third-set totals, bonus caps and mastery selectors with editing off', () => {
  const third = makeTree({
    '50042': { id: 'AscendancyDuelist1ThreeWeaponSetsNode_', ascendancyId: 'Duelist1',
      grantedPassivePoints: 1, weaponPassivePointsGranted: 6 },
  });
  useStore.setState({ allocation: buildAllocation(['2', '50042'], [], [], ['3']),
    ascendancyId: 'Duelist1', weaponSetsEnabled: false, weaponSet3RejectionTick: 1 });
  const html = renderToStaticMarkup(<WeaponSetControls data={third} {...closed} />);
  expect(html).not.toContain('aria-pressed');
  expect(html).toContain('Set 3 passives');
  expect(html).toContain('122 remaining');
  expect(html).toContain(' / 124');
  expect(html).toContain(' / 30');
  expect(html).toContain(' / 8');
  expect(html).toMatch(/data-kind="weaponSet3"[^>]+data-rejected="true"/);
  expect(html.match(/aria-label="Set [123] mastery"/g)).toHaveLength(3);
});
