import { readFileSync } from 'node:fs';
import { beforeEach, expect, it } from 'vitest';
import { normalizeTreeData } from '../src/data/normalize';
import type { RawTreeData } from '../src/data/types';
import { proposeNodeEdit } from '../src/interaction/nodeActions';
import { edgeState } from '../src/render/tree/edgeState';
import { blockedForMode, buildAllocation, frontierForMode } from '../src/state/allocation';
import { allocationBudgetError, countBudgets } from '../src/state/budgets';
import { parseSnapshot } from '../src/state/buildStorage';
import { createGggBuild } from '../src/state/gggBuild';
import { readSnapshot, reconcileSnapshot } from '../src/state/persistence';
import { decodeShareHash, reconcileShareHash } from '../src/state/shareHash';
import { useStore } from '../src/state/store';
import { assignMastery } from '../src/state/weaponMasteries';

const version = '1.0.0';
const data = normalizeTreeData(JSON.parse(readFileSync('public/trees/1.0.0/data.json', 'utf8')) as RawTreeData, version);
const state = useStore.getState;
const allocate = (key: string) => state().requestNodeAllocation(key, data);
const assign = (mode: 'set1' | 'set2' | 'set3', key: string) =>
  state().commitAllocation(assignMastery(data, state().allocation, mode, key), data);

beforeEach(() => {
  useStore.setState(useStore.getInitialState(), true);
  useStore.setState({ activeVersion: version, className: 'Duelist', ascendancyId: 'Duelist1',
    status: { kind: 'ready', version, data, atlases: {} as never },
    defaultAttribute: 'strength', weaponSetsEnabled: true });
});

it('requires Manifold Master and prunes its branch with undo and redo', () => {
  state().setAllocationMode('set3');
  expect(state().allocationMode).toBe('shared');
  allocate('50042');
  allocate('59915');
  state().setAllocationMode('set3');
  const preview = proposeNodeEdit('7741', data, state());
  expect(preview).toMatchObject({ path: ['7741'], error: null });
  allocate('7741');
  const before = state().allocation;
  expect(before.set3).toEqual(new Set(['7741']));
  expect(state().attributeChoices['7741']).toBe('strength');
  state().setAscendancy('Duelist2');
  expect(state().ascendancyId).toBe('Duelist1');
  state().setAllocationMode('shared');
  state().requestRemoval('50042', data);
  expect(state().pendingRemoval?.proposal.removed).toContain('7741');
  state().confirmRemoval();
  expect(state().allocation.set3.size).toBe(0);
  expect(state().attributeChoices).toEqual({});
  state().undo();
  expect(state().allocation).toEqual(before);
  state().setAllocationMode('set3');
  state().redo();
  expect(state().allocationMode).toBe('shared');
  expect(state().allocation.set3.size).toBe(0);
});

it('discards locked third-set data on restore and rejects it on direct export', () => {
  allocate('59915');
  const snap = { ...readSnapshot(version)!, set3: ['7741'], masteries: { set3: '32805' } };
  const restored = reconcileSnapshot(snap, data);
  expect(restored?.shared).toEqual(['59915']);
  expect(restored?.set3).toBeUndefined();
  expect(restored?.masteries).toBeUndefined();
  expect(() => createGggBuild(snap, data, 'Locked', 'https://example.com')).toThrow('Manifold Master');
});

it('isolates three branches, their edge colours, and their shared dependency', () => {
  allocate('50042');
  allocate('59915');
  for (const [mode, key] of [['set1', '97'], ['set2', '2455'], ['set3', '7741']] as const) {
    state().setAllocationMode(mode);
    allocate(key);
    expect(state().allocation[mode]).toEqual(new Set([key]));
    expect(edgeState('59915', key, state().allocation, new Set(), null)).toBe(mode);
  }
  const before = state().allocation;
  expect(blockedForMode(before, 'set3')).toEqual(new Set(['97', '2455']));
  expect(frontierForMode(before, 'set3')).toEqual(new Set([...before.shared, '7741']));
  expect(edgeState('97', '7741', before, new Set(), null)).toBe('idle');
  state().setAllocationMode('shared');
  state().requestRemoval('59915', data, false);
  expect(state().allocation).toEqual(buildAllocation(['34463', '50042'], [], []));
  state().undo();
  expect(state().allocation).toEqual(before);
});

it('checks 30 specialized and 124 active points independently on Set 3', () => {
  const keys = Object.keys(data.nodes).filter((key) => {
    const n = data.nodes[key]!;
    return !n.ascendancyId && !n.classStartIndex && !n.isMastery && !n.isFree;
  });
  const branch = (shared: number, size: number) => buildAllocation(
    ['34463', '50042', ...keys.slice(40, 40 + shared)], [], [], keys.slice(0, size));
  expect(countBudgets(branch(94, 30), 'Duelist1', data).activeIn3).toBe(124);
  expect(allocationBudgetError(branch(94, 30), 'Duelist1', data)).toBeNull();
  expect(allocationBudgetError(branch(95, 30), 'Duelist1', data)?.tick).toBe('passiveRejectionTick');
  expect(allocationBudgetError(branch(0, 31), 'Duelist1', data)?.tick).toBe('weaponSet3RejectionTick');
  const endgame = (count: number) => ({ ...branch(95, count), endgame: 'both' as const });
  expect(allocationBudgetError(endgame(31), 'Duelist1', data)).toBeNull();
  expect(allocationBudgetError({ ...branch(0, 32), endgame: 'both' }, 'Duelist1', data)?.tick).toBe('weaponSet3RejectionTick');
  expect(allocationBudgetError({ ...branch(96, 31), endgame: 'both' }, 'Duelist1', data)?.tick).toBe('passiveRejectionTick');
});

it('retains mastery slots through swaps, history, local saves, share links and a documented two-set export', () => {
  allocate('50042');
  assign('set3', '32805');
  assign('set1', '8478');
  assign('set1', '32805');
  expect(state().allocation.masteries).toEqual({ set1: '32805', set3: '8478' });
  state().undo();
  expect(state().allocation.masteries).toEqual({ set1: '8478', set3: '32805' });
  state().redo();
  expect(countBudgets(state().allocation, 'Duelist1', data).ascendancy).toBe(2);
  state().setAllocationMode('set3');
  allocate('7741');
  const before = state().allocation;
  const snap = readSnapshot(version)!;
  const stored = parseSnapshot(JSON.parse(JSON.stringify(snap)))!;
  const exported = createGggBuild(snap, data, 'Third set', 'https://example.com');
  expect(exported.description).toContain('Set 3');
  expect(exported.passives).toContainEqual({ id: data.nodes['8478']!.id, additional_text: 'Weapon Mastery for Set 3' });
  expect(exported.passives.some((node) => (typeof node === 'string' ? node : node.id) === data.nodes['7741']!.id)).toBe(false);
  const link = decodeShareHash(new URL(exported.link).hash)!;
  expect(link.set3Keys).toContain('7741');
  for (const restored of [reconcileShareHash(link, data), reconcileSnapshot(stored, data)]) {
    state().resetAllocation();
    state().loadSnapshot(restored!);
    expect(state().allocation).toEqual(before);
    expect(state().weaponSetsEnabled).toBe(true);
    expect(state().attributeChoices['7741']).toBe('strength');
  }
  assign('set1', '');
  assign('set3', '');
  expect(readSnapshot(version)?.masteries).toBeUndefined();
  expect(state().allocation.shared.has('32805')).toBe(false);
});
