import { readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import { loadTreeData } from '../src/data/loader';
import { ascendancyStartKey, normalizeTreeData } from '../src/data/normalize';
import { classOverrides } from '../src/data/passiveDisplay';
import type { RawTreeData } from '../src/data/types';
import { DEFAULT_CLASS, DEFAULT_VERSION, getPatchUpdateVersion } from '../src/data/versions';
import { visibleSearchMatches } from '../src/interaction/search';
import { passiveTooltipNode } from '../src/interaction/passiveEffects';
import { computeEntwinedAllocatableKeys, passiveRadii } from '../src/interaction/pathing';
import { proposeNodeEdit } from '../src/interaction/nodeActions';
import { buildAllocation } from '../src/state/allocation';
import { countBudgets, effectiveBudgetCaps } from '../src/state/budgets';
import { createGggBuild } from '../src/state/gggBuild';
import { readSnapshot, reconcileSnapshot } from '../src/state/persistence';
import { decodeShareHash, reconcileShareHash } from '../src/state/shareHash';
import { useStore } from '../src/state/store';

const version = '1.0.0';
const raw = JSON.parse(readFileSync('public/trees/1.0.0/data.json', 'utf8')) as RawTreeData;
const data = normalizeTreeData(raw, version);
const state = useStore.getState;

beforeEach(() => {
  useStore.setState(useStore.getInitialState(), true);
  useStore.setState({ activeVersion: version, className: 'Duelist', ascendancyId: 'Duelist1',
    status: { kind: 'ready', version, data, atlases: {} as never } });
});

it('loads per-node connections once, preserving straight links, arcs and the upstream records', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => raw }));
  try {
    const loaded = await loadTreeData(version);
    expect(loaded.version).toBe(version);
    expect(loaded.edges).toHaveLength(6612);
    // 1,995 explicit centers plus 1,133 links on shared group orbits.
    expect(loaded.edges.filter((e) => e.orbitX !== undefined)).toHaveLength(3128);
    expect(loaded.edges).toContainEqual({ from: '4', to: '11578' });
    expect(loaded.edges).toContainEqual({ from: '16', to: '41619', orbit: 6, orbitX: 16147.8, orbitY: 6724.33 });
    expect(raw.nodes['16433']!.out).toEqual(['36676']);
    expect(raw.nodes['12795']).toBeUndefined();
  } finally { vi.unstubAllGlobals(); }
});

it('selects only named, populated ascendancies', () => {
  const names = data.playableClassIndices.map((i) => data.classes[i]!.name);
  expect(DEFAULT_VERSION).toBe(version);
  expect(names[0]).toBe(DEFAULT_CLASS);
  expect(names).toHaveLength(10);
  expect(data.playableAscendancyIds.size).toBe(26);
  for (const id of ['Duelist1', 'Duelist2', 'Shadow1', 'Shadow2']) {
    expect(data.playableAscendancyIds.has(id)).toBe(true);
    expect(ascendancyStartKey(data, id)).toBeTruthy();
  }
  for (const id of ['Duelist3', 'Shadow3', 'Witch3b']) expect(data.playableAscendancyIds.has(id)).toBe(false);
  for (const key of data.constrainedNodeKeys) {
    for (const skill of data.nodes[key]!.unlockConstraint!.nodes) expect(data.nodeBySkillId.has(skill)).toBe(true);
  }
});

it('offers 1.0.0 directly on every installed older tree', () => {
  for (const older of ['0.5.0', '0.5.1', '0.5.2', '0.5.5']) {
    expect(getPatchUpdateVersion(older)).toBe(version);
  }
  for (const current of [null, version, 'unknown', '1.1.0']) {
    expect(getPatchUpdateVersion(current)).toBeNull();
  }
});

it('switches the same starting passive between Witch and Sorceress without changing the base node', () => {
  const key = '3823';
  const base = data.nodes[key]!;
  for (const [cls, name, other] of [
    ['Witch', 'Power of the Dead', 'Elemental Force'],
    ['Sorceress', 'Elemental Force', 'Power of the Dead'],
  ] as const) {
    const node = classOverrides(data, cls)[key] ?? base;
    expect(node.name).toBe(name);
    expect(node.skill).toBe(base.skill);
    expect(visibleSearchMatches(name, data, null, new Set(), cls)).toContain(key);
    expect(visibleSearchMatches(other, data, null, new Set(), cls)).not.toContain(key);
  }
  expect(base.name).toBe('Elemental Force');
});

it('indexes the chosen class and finds variant names on their positioned parent', () => {
  expect(classOverrides(data, 'Duelist')['11037']?.name).toBe('Combatant');
  expect(visibleSearchMatches('Reaping', data, null, new Set(), 'Shadow')).toContain('7344');
  expect(visibleSearchMatches('Reaping', data, null, new Set(), 'Monk')).not.toContain('7344');
  expect(visibleSearchMatches('Veil of Night', data, 'Shadow1', new Set(), 'Shadow')).toContain('11312');
  expect(visibleSearchMatches('night stealth -poison', data, 'Shadow1', new Set(), 'Shadow')).toContain('11312');
  expect(visibleSearchMatches('Veil of Night', data, 'Shadow2', new Set(), 'Shadow')).not.toContain('11312');
});

it('finds mana and stealth on the same node even before its prerequisite is met', () => {
  expect(visibleSearchMatches('mana stealth', data, null, new Set()).sort())
    .toEqual(['10451', '25226', '40171']);
  expect(visibleSearchMatches('mana stealth', data, null, new Set(['20677'])).sort())
    .toEqual(['10451', '25226', '40171']);
});

it('allocates and round-trips every variant with one paid choice and its parent', () => {
  let total = 0;
  for (const [key, node] of Object.entries(data.nodes)) {
    if (!node.variantEffects) continue;
    const cls = data.classes.find((c) => c.ascendancies.some((asc) => asc.id === node.ascendancyId))!;
    for (const { effect } of node.variantEffects) {
      state().setClass(cls.name);
      state().setAscendancy(node.ascendancyId!);
      state().resetAllocation();
      const option = String(effect);
      state().requestNodeAllocation(option, data);
      const snapshot = readSnapshot(version)!;
      expect(snapshot.shared, option).toEqual(expect.arrayContaining([key, option]));
      expect(countBudgets(buildAllocation([key, option], [], []), node.ascendancyId!, data).ascendancy).toBe(1);
      expect(reconcileSnapshot(snapshot, data)?.shared).toEqual(snapshot.shared);
      const build = createGggBuild(snapshot, data, 'Variant', 'https://example.com/');
      expect(build.passives).toContainEqual({ id: node.id, additional_text: expect.stringMatching(/^Choose .+/) });
      if (effect === 53147) expect(build.passives).toContainEqual({ id: node.id, additional_text: 'Choose Leylines' });
      expect(build.passives).not.toContain(data.nodes[option]!.id);
      const decoded = decodeShareHash(new URL(build.link).hash)!;
      expect(decoded.version).toBe(version);
      expect(reconcileShareHash(decoded, data)?.shared).toContain(option);
      total++;
    }
  }
  expect(total).toBe(47);
});

it('reveals only the selected Warband and cascades its passives on replacement', () => {
  const matches = () => visibleSearchMatches('From the Ashes', data, 'Duelist1', state().allocation.shared);
  expect(matches()).not.toContain('29066');
  expect(typeof proposeNodeEdit('2714', data, state())).toBe('string');
  state().requestNodeAllocation('19007', data);
  expect(matches()).toContain('29066');
  state().requestNodeAllocation('29066', data);
  state().requestNodeAllocation('20051', data);
  expect(state().pendingRemoval?.proposal.removed).toEqual(expect.arrayContaining(['19007', '29066']));
  state().confirmRemoval();
  expect(matches()).not.toContain('29066');
  expect(state().allocation.shared.has('20051')).toBe(true);
  state().undo();
  expect(state().allocation.shared.has('29066')).toBe(true);
  state().redo();
  expect(state().allocation.shared.has('29066')).toBe(false);
});

it('counts Manifold Master bonuses and limits its seven free choices to three masteries', () => {
  for (const key of ['32805', '46444', '18262']) state().requestNodeAllocation(key, data);
  const before = state().allocation;
  expect(before.shared.size).toBe(5);
  expect(countBudgets(before, 'Duelist1', data).ascendancy).toBe(2);
  expect(effectiveBudgetCaps(before, 'Duelist1', data)).toEqual({ passive: 124, weaponSet: 30 });
  state().requestNodeAllocation('49122', data);
  expect(state().allocation).toBe(before);
  expect(state().validationMessage).toContain('three Weapon Masteries');
  state().requestRemoval('50042', data, false);
  expect([...state().allocation.shared]).toEqual(['34463']);
});

it('shrinks the Oracle radius and keeps fractional sword range visible under Hulking Form', () => {
  expect(passiveRadii(data)).toEqual({ small: 840, medium: 966, large: 1092 });
  const keys = computeEntwinedAllocatableKeys(data, new Set(['32905', '52']), 'Druid1', new Set());
  expect(keys.has('47252')).toBe(true);
  expect(keys.has('2672')).toBe(false);
  const titan = buildAllocation(['30115'], [], []);
  expect(passiveTooltipNode(data.nodes['9762']!, data, titan, 'Warrior1').stats?.[0]).toMatch(/^\+0\.1 metres/);
});
