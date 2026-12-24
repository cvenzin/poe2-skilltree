import { readFileSync } from 'node:fs';
import { Container } from 'pixi.js';
import { beforeEach, describe, expect, it } from 'vitest';
import { frontierKeysFor, normalizeTreeData, pruneConstraintLocked, startNodeKeyForClass } from '../src/data/normalize';
import type { RawTreeData } from '../src/data/types';
import { VERSIONS } from '../src/data/versions';
import { passiveVisibility, prerequisites, unlocks } from '../src/interaction/passiveVisibility';
import { visibleSearchMatches } from '../src/interaction/search';
import { buildPathingContext } from '../src/interaction/pathingContext';
import { applyConstraintVisibility } from '../src/render/tree/constraintState';
import type { MountContext } from '../src/render/tree/types';
import { ALLOCATION_MODES, EMPTY_ALLOCATION } from '../src/state/allocation';
import { useStore } from '../src/state/store';

beforeEach(() => useStore.setState(useStore.getInitialState(), true));

describe.each(VERSIONS)('passive previews in %s', (version) => {
  const data = normalizeTreeData(JSON.parse(readFileSync(`public/trees/${version}/data.json`, 'utf8')) as RawTreeData, version);
  const empty = new Set<string>();
  const view = { allocated: empty, ascendancyId: 'Druid1' };

  it('keeps ordinary passives searchable while blocked for every editing mode', () => {
    const keys = visibleSearchMatches('hidden', data, null, empty);
    expect(keys).toHaveLength(version.startsWith('1.0.') ? 15 : 2);
    if (version.startsWith('1.0.')) expect(keys.filter((key) => data.nodes[key]?.isNotable)).toHaveLength(9);
    const pathing = buildPathingContext(data, startNodeKeyForClass('Witch', data), null,
      frontierKeysFor(data, 'Witch', null), EMPTY_ALLOCATION);
    for (const key of keys) {
      expect(passiveVisibility(data, key, view)).toBe('locked');
      for (const mode of ALLOCATION_MODES) expect(pathing.blockedByMode[mode].has(key)).toBe(true);
    }
    expect(pruneConstraintLocked(new Set(keys), null, data).size).toBe(0);
  });

  it('scopes Sacred Unity and requires all three prerequisites even when visible', () => {
    const key = '28254';
    const required = prerequisites(data, data.nodes[key]!);
    expect(required).toHaveLength(3);
    expect(passiveVisibility(data, key, view)).toBe('hidden');
    expect(visibleSearchMatches('Sacred Unity', data, 'Huntress2', empty)).toContain(key);
    for (let i = 0; i <= 3; i++) {
      expect(passiveVisibility(data, key, { ascendancyId: 'Huntress2', allocated: new Set(required.slice(0, i)) }))
        .toBe(i === 3 ? 'available' : 'locked');
    }
  });

  it('reveals Oracle matches only for Oracle, excluding mastery placeholders', () => {
    const extras = unlocks(data, '5571');
    expect(extras).toHaveLength(176);
    expect(visibleSearchMatches('oracle', data, null, empty, 'Druid')).toEqual([]);
    expect(visibleSearchMatches('oracle', data, 'Druid2', empty, 'Druid')).toEqual([]);
    expect(visibleSearchMatches('oracle', data, 'Druid1', empty, 'Druid', true)).toEqual(extras);
    const notables = visibleSearchMatches('ORACLE notable', data, 'Druid1', empty, 'Druid', true);
    expect(notables).toHaveLength(42);
    const hidden = { ...view, hideOracle: true };
    for (const key of extras) {
      expect(passiveVisibility(data, key, view)).toBe('locked');
      expect(passiveVisibility(data, key, hidden)).toBe('hidden');
      expect(passiveVisibility(data, key, { ...hidden, query: 'oracle notable' }))
        .toBe(notables.includes(key) ? 'locked' : 'hidden');
      expect(passiveVisibility(data, key, { ...hidden, allocated: new Set(['5571', key]) })).toBe('available');
    }
  });
});

describe('1.0.0 unlock chains', () => {
  const version = '1.0.0';
  const data = normalizeTreeData(JSON.parse(readFileSync('public/trees/1.0.0/data.json', 'utf8')) as RawTreeData, version);
  it('keeps the second Brotherhood tier locked until Teachings and prunes both tiers on refund', () => {
    expect(unlocks(data, '20677')).toContain('10451');
    expect(unlocks(data, '10451')).toContain('49819');
    const view = { ascendancyId: null, allocated: new Set(['20677']) };
    expect(passiveVisibility(data, '10451', view)).toBe('available');
    expect(passiveVisibility(data, '49819', view)).toBe('locked');
    expect(pruneConstraintLocked(new Set(['10451', '49819']), null, data).size).toBe(0);
  });

  it('restores contrast on hover, disables hidden hit targets and updates a live search', () => {
    const key = visibleSearchMatches('Hidden Forms', data, 'Druid1', new Set())[0]!;
    const wrap = new Container();
    const ctx = { nodeWraps: new Map([[key, wrap]]), constrainedWraps: new Set([key]),
      pathing: buildPathingContext(data, startNodeKeyForClass('Druid', data), 'Druid1',
        frontierKeysFor(data, 'Druid', 'Druid1'), EMPTY_ALLOCATION) } as unknown as MountContext;
    useStore.setState({ status: { kind: 'ready', version, data, atlases: {} as never },
      className: 'Druid', ascendancyId: 'Druid1', searchQuery: 'Hidden Forms', searchMatches: [key] });
    applyConstraintVisibility(ctx, data);
    expect(wrap.alpha).toBeLessThan(1);
    useStore.getState().setHovered({ nodeKey: key, inputType: 'touch', clientX: 0, clientY: 0 });
    applyConstraintVisibility(ctx, data);
    expect(wrap.alpha).toBe(1);
    useStore.setState({ hideOracle: true });
    applyConstraintVisibility(ctx, data);
    expect(wrap.visible).toBe(false);
    expect(wrap.eventMode).toBe('none');
    expect(useStore.getState()).toMatchObject({ searchMatches: [], hovered: null });
    useStore.setState({ hideOracle: false });
    expect(useStore.getState().searchMatches).toContain(key);
    wrap.destroy();
  });

  it('previews one Warband at a time and leaves the selected branch and history intact', () => {
    useStore.setState({ status: { kind: 'ready', version, data, atlases: {} as never },
      className: 'Duelist', ascendancyId: 'Duelist1' });
    useStore.getState().requestNodeAllocation('19007', data);
    const { allocation, past } = useStore.getState();
    const options = ['19007', '19993', '20051'];
    const children = options.flatMap((key) => unlocks(data, key));
    expect(children).toHaveLength(12);
    const visible = () => children.filter((key) => passiveVisibility(data, key, {
      ascendancyId: 'Duelist1', allocated: allocation.shared, variantPreview: useStore.getState().variantPreview,
    }) !== 'hidden');
    for (const key of options) {
      useStore.setState({ hovered: { nodeKey: '635', inputType: 'keyboard', clientX: 0, clientY: 0 }, variantPreview: key });
      expect(visible()).toEqual(unlocks(data, key));
      expect(visible()).toHaveLength(4);
      useStore.getState().dismissInspection();
      expect(visible()).toEqual(unlocks(data, '19007'));
      expect(useStore.getState().allocation).toBe(allocation);
      expect(useStore.getState().past).toBe(past);
    }
  });
});
