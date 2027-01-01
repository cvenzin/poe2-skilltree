import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_VERSION } from '../src/data/versions';
import { initializeBuildLibrary, useBuildLibrary } from '../src/state/buildLibrary';
import { deleteSavedBuild, newBuild, shareCurrentBuild, switchSavedBuild } from '../src/state/buildActions';
import { LIBRARY_KEY, parseLibrary, type BuildLibrary } from '../src/state/buildStorage';
import { applyBootSnapshot, bootClassNameWithoutData, handleSharedHashChange, resolveBootClassName } from '../src/state/buildRestore';
import { flushPersistence, loadPersistedSnapshot, readSnapshot, startPersistence } from '../src/state/persistence';
import { loadBootSnapshot, resolveBootVersion } from '../src/state/bootVersion';
import { useStore, type BuildSnapshot } from '../src/state/store';
import { buildAllocation } from '../src/state/allocation';
import { makeTree } from './fixtures/tree';

const original: BuildSnapshot = { version: '0.5.5', className: 'Witch', ascendancyId: null,
  shared: ['2'], set1: ['3'], set2: ['6'] };
const storage = new Map<string, string>();
let full = false;
let stop: (() => void) | undefined;

function loadVersion(version: string) {
  const data = makeTree();
  useStore.getState().setActiveVersion(version);
  useStore.setState({ status: { kind: 'ready', version, data, atlases: null! } });
  applyBootSnapshot(version, data, useStore.getState().loadSnapshot);
  stop = startPersistence(version);
}

function reload() {
  stop?.(); stop = undefined;
  useStore.setState(useStore.getInitialState(), true);
  useBuildLibrary.setState(useBuildLibrary.getInitialState(), true);
  initializeBuildLibrary();
  loadVersion(resolveBootVersion(location.hash));
}

beforeEach(() => {
  vi.useFakeTimers(); full = false; storage.clear();
  useStore.setState(useStore.getInitialState(), true);
  useBuildLibrary.setState(useBuildLibrary.getInitialState(), true);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => { if (full) throw new Error('quota'); storage.set(key, value); },
  });
  vi.stubGlobal('location', new URL('https://planner.example/?view=tree'));
  vi.stubGlobal('history', {
    replaceState: (_state: unknown, _title: string, url: string) => { location.href = new URL(url, location.href).href; },
  });
  const library: BuildLibrary = { schema: 1, activeId: 'original', draft: null,
    builds: [{ id: 'original', name: 'Original', updatedAt: 1, snapshot: original }] };
  storage.set(LIBRARY_KEY, JSON.stringify(library));
  initializeBuildLibrary();
  loadVersion(original.version);
});

afterEach(() => {
  stop?.(); stop = undefined;
  useBuildLibrary.setState(useBuildLibrary.getInitialState(), true);
  vi.useRealTimers(); vi.unstubAllGlobals();
});

describe('returning visitors', () => {
  const empty: BuildSnapshot = { version: '0.5.5', className: 'Witch', ascendancyId: 'Witch1',
    shared: [], set1: [], set2: [] };

  function setDraft(draft: BuildSnapshot) {
    const library = parseLibrary(storage.get(LIBRARY_KEY)!);
    storage.set(LIBRARY_KEY, JSON.stringify({ ...library, activeId: null, draft }));
  }

  it('upgrades an empty draft in place after loading and keeps the character and named builds', () => {
    setDraft(empty);
    reload();
    const updated = { ...empty, version: DEFAULT_VERSION };
    expect(useStore.getState().activeVersion).toBe(DEFAULT_VERSION);
    expect(readSnapshot(DEFAULT_VERSION)).toEqual(updated);
    const library = parseLibrary(storage.get(LIBRARY_KEY)!);
    expect(library.activeId).toBeNull();
    expect(library.draft).toEqual(updated);
    expect(library.builds.map((b) => b.snapshot)).toEqual([original]);
    reload();
    expect(loadPersistedSnapshot()).toEqual(updated);
  });

  it('keeps endgame preferences when upgrading an otherwise empty draft', () => {
    setDraft({ ...empty, version: '1.0.0', endgame: 'martyr' });
    reload();
    expect(useStore.getState().activeVersion).toBe(DEFAULT_VERSION);
    expect(readSnapshot(DEFAULT_VERSION)?.endgame).toBe('martyr');
  });

  it('preloads the draft class and preferences without writing before a successful load', () => {
    const draft: BuildSnapshot = { ...empty, className: 'Ranger', ascendancyId: null, defaultAttribute: 'strength' };
    setDraft(draft);
    useBuildLibrary.setState(useBuildLibrary.getInitialState(), true);
    expect(resolveBootVersion('')).toBe(DEFAULT_VERSION);
    expect(loadBootSnapshot(DEFAULT_VERSION)).toEqual({ ...draft, version: DEFAULT_VERSION });
    expect(loadPersistedSnapshot()).toEqual(draft);
  });

  it.each(['shared', 'set1', 'set2', 'set3'])('keeps a draft with %s allocations pinned', (bucket) => {
    setDraft({ ...empty, [bucket]: ['2'] });
    useBuildLibrary.setState(useBuildLibrary.getInitialState(), true);
    initializeBuildLibrary();
    expect(resolveBootVersion('')).toBe(empty.version);
  });

  it('keeps a gem-only draft on its original version through reload', () => {
    const draft: BuildSnapshot = { ...empty, gems: { tier: 3, rows: [['Flame_Wall', 'Efficiency_I']] } };
    setDraft(draft);
    reload();
    expect(useStore.getState().activeVersion).toBe(draft.version);
    expect(readSnapshot(draft.version)).toEqual(draft);
  });

  it('keeps an empty named build on its original version', () => {
    const library = parseLibrary(storage.get(LIBRARY_KEY)!);
    library.builds[0]!.snapshot = empty;
    storage.set(LIBRARY_KEY, JSON.stringify(library));
    reload();
    expect(useStore.getState().activeVersion).toBe(empty.version);
    expect(useBuildLibrary.getState().library.activeId).toBe('original');
    expect(loadPersistedSnapshot()).toEqual(empty);
  });

  it('respects an explicit empty share link until the visitor returns without the link', () => {
    setDraft(empty);
    location.hash = '#v=0.5.2&c=Witch';
    reload();
    expect(useStore.getState().activeVersion).toBe('0.5.2');
    expect(loadPersistedSnapshot()?.version).toBe('0.5.2');
    location.hash = '';
    reload();
    expect(useStore.getState().activeVersion).toBe(DEFAULT_VERSION);
  });
});

describe('unusable links and saved builds', () => {
  it('falls back from an unknown class in a startup link to the saved class and its weapon sets', () => {
    location.hash = '#v=0.5.5&c=Unknown&n=Ag';
    const data = makeTree();
    expect(bootClassNameWithoutData(original.version)).toBe('Unknown');
    expect(resolveBootClassName(original.version, data)).toBe('Witch');
    reload();
    expect(readSnapshot(original.version)).toEqual(original);
    expect(useBuildLibrary.getState().library.activeId).toBe('original');
  });

  it('rejects an invalid same-version link during editing without losing undo or the pending save', () => {
    const s = useStore.getState();
    s.commitAllocation(buildAllocation(['2', '3', '4'], [], ['6']));
    const edited = readSnapshot(original.version);
    location.hash = '#v=0.5.5&c=Unknown&n=Ag';
    handleSharedHashChange();
    expect(location.href).toBe('https://planner.example/?view=tree');
    expect(useStore.getState().validationMessage).toContain('Cannot load this build');
    expect(useBuildLibrary.getState().library.activeId).toBe('original');
    expect(readSnapshot(original.version)).toEqual(edited);
    vi.advanceTimersByTime(501);
    expect(parseLibrary(storage.get(LIBRARY_KEY)!).builds[0]!.snapshot).toEqual(edited);
    s.undo();
    expect(readSnapshot(original.version)).toEqual(original);
  });

  it('preserves an invalid named build for recovery and autosaves new edits only into the fallback draft', () => {
    const library = parseLibrary(storage.get(LIBRARY_KEY)!);
    const invalid = { ...original, className: 'Unknown' };
    library.builds[0]!.snapshot = invalid;
    storage.set(LIBRARY_KEY, JSON.stringify(library));
    reload();
    expect(useBuildLibrary.getState().library.activeId).toBeNull();
    expect(useStore.getState().allocation.shared.size).toBe(0);
    useStore.getState().commitAllocation(buildAllocation(['6'], [], []));
    flushPersistence();
    expect(switchSavedBuild('original')).toBe(false);
    expect(useStore.getState().validationMessage).toContain('could not be loaded');
    const saved = parseLibrary(storage.get(LIBRARY_KEY)!);
    expect(saved.builds[0]!.snapshot).toEqual(invalid);
    expect(saved.draft?.shared).toEqual(['6']);
    reload();
    expect(readSnapshot(original.version)).toEqual(saved.draft);
  });

  it('keeps the active build when the only replacement fails validation during deletion', () => {
    const library = parseLibrary(storage.get(LIBRARY_KEY)!);
    library.builds.push({ id: 'broken', name: 'Broken', updatedAt: 2, snapshot: { ...original, className: 'Unknown' } });
    storage.set(LIBRARY_KEY, JSON.stringify(library));
    reload();
    expect(deleteSavedBuild('original')).toBe(false);
    expect(parseLibrary(storage.get(LIBRARY_KEY)!)).toEqual(library);
    expect(readSnapshot(original.version)).toEqual(original);
  });
});

describe('refresh after sharing', () => {
  it('saves edits after Share before an immediate reload and still opens the copied snapshot', () => {
    expect(newBuild()).toBe(true);
    const sharedUrl = shareCurrentBuild()!;
    expect(location.href).toBe(sharedUrl);
    expect(location.hash).toBe('#v=0.5.5&c=Witch');

    useStore.getState().commitAllocation(buildAllocation(['2', '3'], [], []));
    expect(location.href).toBe('https://planner.example/?view=tree');
    reload();
    expect(readSnapshot(original.version)?.shared).toEqual(['2', '3']);

    location.href = sharedUrl;
    reload();
    expect(readSnapshot(original.version)?.shared).toEqual([]);
    expect(useBuildLibrary.getState().library.builds[0]!.snapshot).toEqual(original);
  });

  it('keeps an opened share URL through a failed edit save and clears it when saving recovers', () => {
    const incoming = '#v=0.5.2&c=Witch&n=Ag';
    location.hash = incoming;
    handleSharedHashChange();
    reload();
    expect(readSnapshot('0.5.2')?.shared).toEqual(['2']);
    expect(location.hash).toBe(incoming);

    full = true;
    useStore.getState().commitAllocation(buildAllocation(['2', '3'], [], []));
    expect(location.hash).toBe(incoming);
    expect(useBuildLibrary.getState().saveStatus).toBe('error');

    full = false;
    flushPersistence();
    expect(location.hash).toBe('');
    reload();
    expect(readSnapshot('0.5.2')?.shared).toEqual(['2', '3']);
  });

  it('keeps an incoming share URL when navigation revisits it with a pending autosave', () => {
    const sharedUrl = shareCurrentBuild()!;
    location.hash = '#other';
    handleSharedHashChange();
    useStore.getState().commitAllocation(buildAllocation(['2', '3'], [], []));

    location.href = sharedUrl;
    handleSharedHashChange();
    expect(location.href).toBe(sharedUrl);
    expect(readSnapshot(original.version)).toEqual(original);
    expect(useBuildLibrary.getState().library.builds[0]!.snapshot.shared).toEqual(['2', '3']);
  });
});

describe('build restore save failures', () => {
  it('blocks a cross-version share link until pending edits save, then opens an independent draft', () => {
    useStore.getState().commitAllocation(buildAllocation(['2', '3'], [], ['6']));
    const edited = readSnapshot(original.version);
    const past = useStore.getState().past;
    const saved = storage.get(LIBRARY_KEY);
    full = true;
    location.hash = '#v=0.5.2&c=Witch&n=Ag';
    handleSharedHashChange();
    expect(useStore.getState().activeVersion).toBe(original.version);
    expect(useBuildLibrary.getState().library.activeId).toBe('original');
    expect(useBuildLibrary.getState().saveStatus).toBe('error');
    expect(readSnapshot(original.version)).toEqual(edited);
    expect(useStore.getState().past).toBe(past);
    expect(storage.get(LIBRARY_KEY)).toBe(saved);

    full = false;
    expect(location.hash).toBe('');
    location.hash = '#v=0.5.2&c=Witch&n=Ag';
    handleSharedHashChange();
    expect(useStore.getState().activeVersion).toBe('0.5.2');
    stop?.();
    loadVersion('0.5.2');
    expect(useBuildLibrary.getState().library.activeId).toBeNull();
    expect(readSnapshot('0.5.2')!.shared).toEqual(['2']);
    expect(useStore.getState().past).toEqual([]);
    expect(parseLibrary(storage.get(LIBRARY_KEY)!).builds[0]!.snapshot).toEqual(edited);
  });

  it.each(['0.5.5', '0.5.2'])('reloads the recovered draft after refusing a %s share link', (version) => {
    expect(newBuild()).toBe(true);
    const state = useStore.getState();
    state.commitAllocation(buildAllocation(['2', '3'], [], []));
    full = true;
    location.hash = '#v=' + version + '&c=Witch&n=Ag';
    handleSharedHashChange();
    expect(useBuildLibrary.getState().saveStatus).toBe('error');
    expect(location.hash).toBe('');
    full = false;
    state.commitAllocation(buildAllocation(['2', '3', '6'], [], []));
    vi.advanceTimersByTime(500);
    expect(useBuildLibrary.getState().saveStatus).toBe('saved');
    reload();
    expect(useStore.getState().activeVersion).toBe('0.5.5');
    expect(readSnapshot('0.5.5')?.shared).toEqual(['2', '3', '6']);
  });

  it.each(['shared URL', 'blank fallback'])('keeps the source intact when a %s cannot be saved after switching versions', (mode) => {
    const saved = storage.get(LIBRARY_KEY);
    location.hash = mode === 'shared URL' ? '#v=0.5.2&c=Witch&n=Ag' : '#v=0.5.2&c=Invalid&n=Ag';
    handleSharedHashChange();
    stop?.();
    full = true;
    loadVersion('0.5.2');
    expect(useBuildLibrary.getState().saveStatus).toBe('error');
    expect(useBuildLibrary.getState().library.activeId).toBeNull();
    expect(useBuildLibrary.getState().library.builds[0]!.snapshot).toEqual(original);
    expect(storage.get(LIBRARY_KEY)).toBe(saved);
    expect(readSnapshot('0.5.2')!.shared).toEqual(mode === 'shared URL' ? ['2'] : []);

    full = false;
    flushPersistence();
    const library = parseLibrary(storage.get(LIBRARY_KEY)!);
    expect(library.builds[0]!.snapshot).toEqual(original);
    expect(library.draft).toEqual(readSnapshot('0.5.2'));
    expect(useBuildLibrary.getState().saveStatus).toBe('saved');
    // A base-URL reload selects the recovered draft, keeping the source available.
    location.hash = '';
    reload();
    const expectedVersion = mode === 'blank fallback' ? DEFAULT_VERSION : '0.5.2';
    expect(useStore.getState().activeVersion).toBe(expectedVersion);
    expect(loadPersistedSnapshot()).toEqual({ ...library.draft, version: expectedVersion });
    expect(useBuildLibrary.getState().library.builds[0]!.snapshot).toEqual(original);
  });

  it('opens a startup shared link in memory when storage is already full', () => {
    full = true;
    location.hash = '#v=0.5.2&c=Witch&n=Ag';
    reload();
    expect(useBuildLibrary.getState().library.activeId).toBeNull();
    expect(useBuildLibrary.getState().library.builds[0]!.snapshot).toEqual(original);
    expect(readSnapshot('0.5.2')!.shared).toEqual(['2']);
    expect(useBuildLibrary.getState().saveStatus).toBe('error');
  });
});
