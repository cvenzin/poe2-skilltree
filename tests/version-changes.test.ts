import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadTreeData } from '../src/data/loader';
import { normalizeTreeData } from '../src/data/normalize';
import type { RawTreeData } from '../src/data/types';
import {
  changeBuildVersion, commitBuildVersionChange, prepareBuildVersionChange, type BuildVersionChange,
} from '../src/state/buildVersionChange';
import { changedPassives } from '../src/state/passiveChanges';
import { useBuildLibrary } from '../src/state/buildLibrary';
import { createGggBuild } from '../src/state/gggBuild';
import { useStore } from '../src/state/store';
import { makeTree } from './fixtures/tree';

vi.mock('../src/data/loader', () => ({ loadTreeData: vi.fn() }));

function deferred() {
  let resolve!: (data: ReturnType<typeof makeTree>) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<ReturnType<typeof makeTree>>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

beforeEach(() => {
  useStore.setState(useStore.getInitialState(), true);
  useBuildLibrary.setState(useBuildLibrary.getInitialState(), true);
  vi.mocked(loadTreeData).mockReset();
  vi.stubGlobal('localStorage', { setItem: vi.fn(), getItem: () => null });
  vi.stubGlobal('history', { replaceState: vi.fn() });
  vi.stubGlobal('location', { pathname: '/', search: '' });
  vi.stubGlobal('confirm', vi.fn(() => true));
  useStore.setState({ activeVersion: '0.5.5', className: 'Witch',
    status: { kind: 'ready', version: '0.5.5', data: makeTree(), atlases: {} as never } });
  useStore.getState().loadSnapshot({ className: 'Witch', ascendancyId: null, shared: ['2'], set1: [], set2: [] });
});
afterEach(() => vi.unstubAllGlobals());

describe('latest tree-version selection', () => {
  it('waits for confirmation on a lossless update and preserves the original draft', async () => {
    vi.mocked(loadTreeData).mockResolvedValue(makeTree());
    const change = await prepareBuildVersionChange('1.0.1');
    expect(change).toMatchObject({ droppedKeys: [], bonusChanges: [] });
    expect(useStore.getState().activeVersion).toBe('0.5.5');
    expect(useBuildLibrary.getState().library.builds).toHaveLength(0);
    expect(localStorage.setItem).not.toHaveBeenCalled();
    expect(commitBuildVersionChange(change!)).toBe('saved');
    expect(commitBuildVersionChange(change!)).toBe('superseded');
    expect(useBuildLibrary.getState().library.builds.map(b => [b.name, b.snapshot.version, b.snapshot.shared]))
      .toEqual([['My build', '0.5.5', ['2']], ['My build (1.0.1)', '1.0.1', ['2']]]);
  });

  it('keeps the original tree open if saving an update fails', async () => {
    vi.mocked(loadTreeData).mockResolvedValue(makeTree());
    const change = await prepareBuildVersionChange('1.0.1');
    useBuildLibrary.setState({ storageBlocked: true });
    expect(commitBuildVersionChange(change!)).toBe('save-failed');
    expect(useStore.getState().activeVersion).toBe('0.5.5');
    expect(useBuildLibrary.getState().library.builds).toHaveLength(0);
  });

  it('reviews the removed Shaper of Winter before copying a Stormweaver to 1.0.1', async () => {
    const tree = (version: string) => normalizeTreeData(JSON.parse(readFileSync(`public/trees/${version}/data.json`, 'utf8')) as RawTreeData, version);
    useStore.setState({ activeVersion: '1.0.0', status: { kind: 'ready', version: '1.0.0', data: tree('1.0.0'), atlases: {} as never } });
    const shared = ['13673', '61985', '29398', '18849'];
    useStore.getState().loadSnapshot({ className: 'Sorceress', ascendancyId: 'Sorceress1', shared, set1: [], set2: [] });
    vi.mocked(loadTreeData).mockResolvedValue(tree('1.0.1'));
    const reviewLosses = vi.fn<(change: BuildVersionChange) => void>();
    await changeBuildVersion('1.0.1', { reviewLosses });
    expect(reviewLosses).toHaveBeenCalledOnce();
    const change = reviewLosses.mock.calls[0]![0];
    expect(change.droppedKeys).toEqual(['18849']);
    expect(commitBuildVersionChange(change)).toBe('saved');
    expect(useBuildLibrary.getState().library.builds.map(b => b.snapshot.shared)).toEqual([shared, shared.slice(0, 3)]);
  });

  it('reviews retained Witch bonuses before copying, rejects stale edits and preserves the source', async () => {
    const tree = (version: string) => normalizeTreeData(JSON.parse(readFileSync(`public/trees/${version}/data.json`, 'utf8')) as RawTreeData, version);
    const source = { className: 'Witch', ascendancyId: null, shared: ['4739'], set1: [], set2: [] };
    useStore.getState().setStatus({ kind: 'ready', version: '0.5.5', data: tree('0.5.5'), atlases: {} as never });
    useStore.getState().loadSnapshot(source);
    const target = tree('1.0.0');
    vi.mocked(loadTreeData).mockResolvedValue(target);
    const reviewLosses = vi.fn<(change: BuildVersionChange) => void>();
    await changeBuildVersion('1.0.0', { reviewLosses });
    const change = reviewLosses.mock.calls[0]![0];
    expect(change.droppedKeys).toEqual([]);
    expect(change.bonusChanges).toHaveLength(1);
    expect(change.bonusChanges[0]?.after.stats).toContain('Minions deal 10% increased Damage');
    expect(useBuildLibrary.getState().library.builds).toHaveLength(0);
    expect(useStore.getState().activeVersion).toBe('0.5.5');
    useStore.getState().loadSnapshot({ ...source, shared: ['4739', '18845'] });
    expect(commitBuildVersionChange(change)).toBe('edited');
    await changeBuildVersion('1.0.0', { reviewLosses });
    expect(commitBuildVersionChange(reviewLosses.mock.calls[1]![0])).toBe('saved');
    expect(useBuildLibrary.getState().library.builds.map((b) => b.snapshot.version)).toEqual(['0.5.5', '1.0.0']);
  });

  it('copies the six-point Druid route without a warning for reordered bonuses', async () => {
    const tree = (version: string) => normalizeTreeData(JSON.parse(readFileSync(`public/trees/${version}/data.json`, 'utf8')) as RawTreeData, version);
    const source = { className: 'Druid', ascendancyId: null, shared: ['13855', '54708', '3918', '59695', '28950', '41838'], set1: [], set2: [] };
    useStore.getState().setStatus({ kind: 'ready', version: '0.5.5', data: tree('0.5.5'), atlases: {} as never });
    useStore.getState().loadSnapshot(source);
    vi.mocked(loadTreeData).mockResolvedValue(tree('1.0.0'));
    const reviewLosses = vi.fn();
    await changeBuildVersion('1.0.0', { reviewLosses });
    expect(reviewLosses).not.toHaveBeenCalled();
    expect(useStore.getState().activeVersion).toBe('1.0.0');
    expect(useBuildLibrary.getState().library.builds.map((b) => b.snapshot.shared)).toEqual([source.shared, source.shared]);
  });

  it('compares duplicate counts and retains the original order for real changes', () => {
    const tree = (stats: string[]) => makeTree({ '2': { stats } });
    const build = { className: 'Witch', ascendancyId: null, shared: ['2'], set1: [], set2: [] };
    const previous = tree(['+5 [Life]', '+2 Mana', '+5 Life']);
    expect(changedPassives(previous, build, tree(['+5 Life', '+5 Life', '+2 Mana']), build)).toEqual([]);
    const changes = changedPassives(previous, build, tree(['+2 Mana', '+5 Life', '+2 Mana']), build);
    expect(changes[0]?.before.stats).toEqual(['+5 Life', '+2 Mana', '+5 Life']);
    expect(changes[0]?.after.stats).toEqual(['+2 Mana', '+5 Life', '+2 Mana']);
  });

  it('copies immediately when only markup changed', async () => {
    useStore.getState().setStatus({ kind: 'ready', version: '0.5.5',
      data: makeTree({ '2': { stats: ['5% increased [Spell] Damage'] } }), atlases: {} as never });
    vi.mocked(loadTreeData).mockResolvedValue(makeTree({ '2': { stats: ['5% increased <underline>{Spell} Damage'] } }));
    const reviewLosses = vi.fn();
    await changeBuildVersion('0.5.2', { reviewLosses });
    expect(reviewLosses).not.toHaveBeenCalled();
    expect(useStore.getState().activeVersion).toBe('0.5.2');
  });

  it('compares only chosen attributes and allocated options across all sets', () => {
    const tree = (n: number) => {
      const data = makeTree({
        '2': { isGenericAttribute: true },
        '3': { stats: ['unchanged'] },
        '4': { stats: ['set 1 ' + n] },
        '5': { stats: ['set 2 ' + n] },
        '6': { stats: ['set 3 ' + n] },
        '11': { variantEffects: [{ effect: 12, stats: [] }, { effect: 13, stats: [] }] },
        '12': { variantParent: '11', stats: ['chosen ' + n] },
        '13': { variantParent: '11', stats: ['unused ' + n] },
      });
      data.skillOverrides = { 99: { id: 'generic_attribute_strength', name: 'Strength', icon: '', stats: ['+' + n + ' to Strength'] } };
      return data;
    };
    const build = { className: 'Witch', ascendancyId: 'Witch1', shared: ['2', '3', '11', '12'],
      set1: ['4'], set2: ['5'], set3: ['6'], attributeChoices: { '2': 'strength' as const } };
    const changes = changedPassives(tree(5), build, tree(6), build);
    expect(changes.map((c) => c.key)).toEqual(['2', '12', '4', '5', '6']);
    expect(changes[0]!.after.stats).toEqual(['+6 to Strength']);
  });

  it('warns and removes the unavailable Chayula nodes from an exportable 0.5.0 copy', async () => {
    const readTree = (version: string) => normalizeTreeData(JSON.parse(readFileSync(`public/trees/${version}/data.json`, 'utf8')) as RawTreeData);
    const oldTree = readTree('0.5.0');
    useStore.getState().setStatus({ kind: 'ready', version: '0.5.5', data: readTree('0.5.5'), atlases: {} as never });
    const source = { className: 'Monk', ascendancyId: 'Monk3', shared: ['24475', '59759', '60251', '34567'], set1: [], set2: [] };
    useStore.getState().loadSnapshot(source);
    vi.mocked(loadTreeData).mockResolvedValue(oldTree);

    await changeBuildVersion('0.5.0');

    expect(globalThis.confirm).toHaveBeenCalledOnce();
    const [original, copy] = useBuildLibrary.getState().library.builds;
    expect(original?.snapshot).toEqual({ ...source, version: '0.5.5' });
    expect(copy?.snapshot).toEqual({ ...source, version: '0.5.0', shared: ['24475', '59759'] });
    expect(createGggBuild(copy!.snapshot, oldTree, 'Chayula', 'https://planner.example/').passives).toHaveLength(2);
  });

  it.each(['first', 'last'])('keeps the last selection when the %s request resolves first', async (order) => {
    const first = deferred(), last = deferred();
    vi.mocked(loadTreeData).mockReturnValueOnce(first.promise).mockReturnValueOnce(last.promise);
    const a = changeBuildVersion('0.5.2');
    const b = changeBuildVersion('0.5.1');
    if (order === 'first') {
      first.resolve(makeTree()); await a;
      expect(useStore.getState().activeVersion).toBe('0.5.5');
      expect(useBuildLibrary.getState().library.builds).toHaveLength(0);
      last.resolve(makeTree()); await b;
    } else {
      last.resolve(makeTree()); await b;
      first.resolve(makeTree()); await a;
    }
    expect(useStore.getState().activeVersion).toBe('0.5.1');
    expect(useStore.getState().pendingVersionMigration?.version).toBe('0.5.1');
    const builds = useBuildLibrary.getState().library.builds;
    expect(builds.map((build) => build.snapshot.version)).toEqual(['0.5.5', '0.5.1']);
  });

  it('cancels pending changes when the current version is selected again', async () => {
    const first = deferred();
    vi.mocked(loadTreeData).mockReturnValue(first.promise);
    const a = changeBuildVersion('0.5.2');
    await changeBuildVersion('0.5.5');
    first.resolve(makeTree()); await a;
    expect(useStore.getState().activeVersion).toBe('0.5.5');
    expect(useBuildLibrary.getState().library.builds).toHaveLength(0);
  });

  it.each(['selector', 'notice'] as const)('lets the %s supersede the other version control', async (latest) => {
    useStore.setState({ activeVersion: '0.5.2', status: { kind: 'ready', version: '0.5.2', data: makeTree(), atlases: {} as never } });
    const first = deferred(), last = deferred();
    vi.mocked(loadTreeData).mockReturnValueOnce(first.promise).mockReturnValueOnce(last.promise);
    const selectVersion = () => changeBuildVersion('0.5.1');
    const updatePatch = () => changeBuildVersion('0.5.5', { reviewLosses: vi.fn() });

    const earlier = latest === 'selector' ? updatePatch() : selectVersion();
    const later = latest === 'selector' ? selectVersion() : updatePatch();
    first.resolve(makeTree());
    await earlier;
    expect(useStore.getState().activeVersion).toBe('0.5.2');
    expect(useBuildLibrary.getState().library.builds).toHaveLength(0);

    last.resolve(makeTree());
    await later;
    const target = latest === 'selector' ? '0.5.1' : '0.5.5';
    expect(useStore.getState().activeVersion).toBe(target);
    expect(useBuildLibrary.getState().library.builds.map((build) => build.snapshot.version)).toEqual(['0.5.2', target]);
  });

  it('rejects a patch confirmation after the selector supersedes it', async () => {
    const reviewLosses = vi.fn<(change: BuildVersionChange) => void>();
    vi.mocked(loadTreeData).mockResolvedValue(makeTree({ '2': { isBlighted: true } }));
    await changeBuildVersion('0.5.2', { reviewLosses });
    expect(reviewLosses).toHaveBeenCalledWith(expect.objectContaining({ droppedKeys: ['2'] }));

    await changeBuildVersion('0.5.5');
    expect(commitBuildVersionChange(reviewLosses.mock.calls[0]![0])).toBe('superseded');
    expect(useStore.getState().activeVersion).toBe('0.5.5');
    expect(useBuildLibrary.getState().library.builds).toHaveLength(0);
  });

  it('ignores stale failures and never confirms a stale lossy migration', async () => {
    const first = deferred(), last = deferred();
    vi.mocked(loadTreeData).mockReturnValueOnce(first.promise).mockReturnValueOnce(last.promise);
    const a = changeBuildVersion('0.5.2');
    const b = changeBuildVersion('0.5.1');
    last.resolve(makeTree()); await b;
    first.reject(new Error('old failure')); await a;
    expect(useStore.getState().validationMessage).toBeNull();
    expect(globalThis.confirm).not.toHaveBeenCalled();
    expect(useStore.getState().activeVersion).toBe('0.5.1');
  });

  it('reports a failure of the latest selection while keeping the source', async () => {
    vi.mocked(loadTreeData).mockRejectedValue(new Error('offline'));
    await changeBuildVersion('0.5.2');
    expect(useStore.getState().activeVersion).toBe('0.5.5');
    expect(useStore.getState().validationMessage).toContain('Could not load');
    expect(useBuildLibrary.getState().library.builds).toHaveLength(0);
  });

  it('keeps edits made while a version load is pending', async () => {
    const first = deferred();
    vi.mocked(loadTreeData).mockReturnValue(first.promise);
    const a = changeBuildVersion('0.5.2');
    useStore.getState().setClass('Ranger');
    first.resolve(makeTree()); await a;
    expect(useStore.getState().activeVersion).toBe('0.5.5');
    expect(useStore.getState().className).toBe('Ranger');
    expect(useBuildLibrary.getState().library.builds).toHaveLength(0);
  });
});
