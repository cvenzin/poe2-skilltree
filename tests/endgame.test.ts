import { beforeEach, expect, it } from 'vitest';
import { buildAllocation } from '../src/state/allocation';
import { allocationBudgetError, effectiveBudgetCaps } from '../src/state/budgets';
import { parseSnapshot } from '../src/state/buildStorage';
import { newBuildPoints, toggleEndgame } from '../src/state/endgame';
import { createGggBuild } from '../src/state/gggBuild';
import { readSnapshot, reconcileSnapshot } from '../src/state/persistence';
import { decodeShareHash, reconcileShareHash } from '../src/state/shareHash';
import { useStore } from '../src/state/store';
import { keys, makeTree } from './fixtures/tree';

const version = '1.0.1';
const nodes = keys(100, 152);
const data = makeTree(Object.fromEntries(nodes.map(id => [id, { id, in: ['1'] }])));
data.nodes['1']!.out.push(...nodes);
const state = useStore.getState;
const both = buildAllocation(nodes.slice(0, 100), nodes.slice(100, 125), nodes.slice(125, 150), [], undefined, 'both');

beforeEach(() => {
  useStore.setState(useStore.getInitialState(), true);
  useStore.setState({ activeVersion: version, className: 'Witch',
    status: { kind: 'ready', version, data, atlases: {} as never } });
});

it.each([
  [undefined, 123, 24], ['martyr', 124, 24], ['olroth', 124, 25], ['both', 125, 25],
] as const)('applies %s once per active tree', (endgame, passive, weaponSet) => {
  expect(effectiveBudgetCaps({ ...both, endgame }, null, data)).toEqual({ passive, weaponSet });
  for (const key of ['martyr', 'olroth'] as const) {
    expect(toggleEndgame(toggleEndgame(endgame, key), key)).toBe(endgame);
  }
});

it('does not give older links or arbitrary input the current league default', () => {
  expect(newBuildPoints(version)).toBe('martyr');
  expect(newBuildPoints('0.5.5')).toBeUndefined();
  for (const suffix of ['', '&ep=unlimited', '&ep=3', '&p=125']) {
    expect(decodeShareHash('#v=1.0.1&c=Witch' + suffix)?.endgame).toBeUndefined();
  }
  expect(parseSnapshot({ version, className: 'Witch', shared: [], endgame: 2 })?.endgame).toBeUndefined();
});

it('rejects removing spent points without changing the allocation or undo history', () => {
  expect(state().tryAllocate(both, data)).toBe(true);
  const history = state().past;
  state().commitAllocation({ ...both, endgame: 'olroth' }, data);
  expect(state().validationMessage).toContain('passive point limit (124)');
  expect(state().allocation).toBe(both);
  expect(state().past).toBe(history);
  const specialized = { ...both, shared: new Set<string>(), set1: new Set<string>() };
  state().commitAllocation(specialized, data);
  state().commitAllocation({ ...specialized, endgame: 'martyr' }, data);
  expect(state().validationMessage).toContain('Weapon Set 2 would exceed the weapon set point limit (24)');
  expect(state().allocation).toBe(specialized);
  expect(allocationBudgetError({ ...both, shared: new Set([...both.shared, '251']) }, null, data)?.tick)
    .toBe('passiveRejectionTick');
});

it('validates both caps on load and exports real nodes only, with the endgame selection in the link', () => {
  state().commitAllocation(both, data);
  const snapshot = readSnapshot(version)!;
  const stored = parseSnapshot(JSON.parse(JSON.stringify(snapshot)))!;
  expect(reconcileSnapshot(stored, data)).toMatchObject({ endgame: 'both' });
  expect(reconcileSnapshot({ ...stored, endgame: 'martyr' }, data)).toBeNull();
  const file = createGggBuild(snapshot, data, 'Both points', 'https://example.org');
  expect(file.passives).toHaveLength(150);
  const decoded = decodeShareHash(new URL(file.link).hash)!;
  expect(decoded.endgame).toBe('both');
  const restored = reconcileShareHash(decoded, data)!;
  state().loadSnapshot(restored);
  expect(state().allocation).toEqual(both);
  state().resetAllocation();
  expect(state().allocation.endgame).toBe('both');
  state().undo();
  expect(state().allocation).toEqual(both);
  state().setClass('Duelist');
  expect(state().allocation.endgame).toBe('both');
});
