import type { ReactElement, InputHTMLAttributes } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import SearchInput from '../src/ui/SearchInput';
import MobileSearchNav from '../src/ui/MobileSearchNav';
import { inspectMobileMatch } from '../src/ui/searchNavigation';
import { useStore } from '../src/state/store';
import { makeTree } from './fixtures/tree';
import { visibleSearchMatches } from '../src/interaction/search';

// Run the real input handlers and debounce effect with controlled hook state,
// as in canvas-errors.test.ts; no DOM or WebGL dependency is needed.
const hooks = vi.hoisted(() => ({ states: [] as unknown[], cursor: 0,
  effects: [] as Array<() => (() => void) | void> }));
vi.mock('react', async (original) => ({ ...await original<typeof import('react')>(),
  useMemo: (compute: () => unknown) => compute(),
  useRef: (value: unknown) => {
    const i = hooks.cursor++;
    hooks.states[i] ??= { current: value };
    return hooks.states[i];
  },
  useState: (initial: unknown) => {
    const i = hooks.cursor++;
    if (!(i in hooks.states)) hooks.states[i] = initial;
    return [hooks.states[i], (value: unknown) => { hooks.states[i] = value; }];
  },
  useEffect: (effect: () => (() => void) | void) => { hooks.effects.push(effect); },
}));
vi.mock('../src/state/store', async (original) => {
  const actual = await original<typeof import('../src/state/store')>();
  return { ...actual, useStore: Object.assign((select: (state: ReturnType<typeof actual.useStore.getState>) => unknown) =>
    select(actual.useStore.getState()), actual.useStore) };
});

const data = makeTree({ '2': { name: 'Life', x: 0, y: 0 }, '3': { name: 'Life', x: 10, y: 10 },
  '4': { name: 'Mana', x: 20, y: 20 }, '5': { name: 'Mana', x: 30, y: 30 } });
let cleanup: Array<() => void> = [];
function render(onMobileSubmit?: () => void) {
  cleanup.forEach((fn) => fn()); cleanup = [];
  hooks.cursor = 0; hooks.effects = [];
  const tree = SearchInput({ data, inputRef: { current: null }, onMobileSubmit });
  const input = (tree.props as { children: ReactElement[] }).children[0]! as ReactElement<InputHTMLAttributes<HTMLInputElement>>;
  hooks.effects.forEach((effect) => { const stop = effect(); if (stop) cleanup.push(stop); });
  return { ...input.props, markup: renderToStaticMarkup(tree) };
}
function type(query: string) {
  render().onChange!({ target: { value: query } } as never);
  return render();
}
function enter(shift = false) {
  render().onKeyDown!({ key: 'Enter', shiftKey: shift, preventDefault: vi.fn() } as never);
}
beforeEach(() => {
  vi.useFakeTimers(); hooks.states = [];
  useStore.setState(useStore.getInitialState(), true);
});
afterEach(() => { cleanup.forEach((fn) => fn()); cleanup = []; vi.useRealTimers(); });

it.each([false, true])('immediate Enter (shift=%s) uses the new draft and survives its pending debounce', (shift) => {
  type('life'); enter(shift);
  expect(useStore.getState().searchQuery).toBe('life');
  expect(useStore.getState().searchMatches).toEqual(['2', '3']);
  expect(useStore.getState().searchCursor).toBe(shift ? 1 : 0);
  render(); vi.advanceTimersByTime(200);
  expect(useStore.getState().searchCursor).toBe(shift ? 1 : 0);
});

it.each([false, true])('replacement Enter (shift=%s) never navigates stale results, including no matches', (shift) => {
  type('life'); vi.advanceTimersByTime(200); render(); enter();
  type('mana'); enter(shift);
  expect(useStore.getState().searchQuery).toBe('mana');
  expect(useStore.getState().searchMatches).toEqual(['4', '5']);
  expect(useStore.getState().searchCursor).toBe(shift ? 1 : 0);
  render(); vi.advanceTimersByTime(200); enter(shift);
  expect(useStore.getState().searchCursor).toBe(shift ? 0 : 1);
  type('zz-no-match'); enter(shift);
  expect(useStore.getState().searchQuery).toBe('zz-no-match');
  expect(useStore.getState().searchMatches).toEqual([]);
  expect(useStore.getState().searchCursor).toBe(-1);
  type(''); enter(shift);
  expect(useStore.getState().searchMatches).toEqual([]);
  expect(useStore.getState().searchCursor).toBe(-1);
});

it.each(['zz-no-match', ''])('immediate Enter on a fresh no-result query (%s) selects nothing', (query) => {
  type(query); enter();
  expect(useStore.getState().searchQuery).toBe(query);
  expect(useStore.getState().searchMatches).toEqual([]);
  expect(useStore.getState().searchCursor).toBe(-1);
});

it('shows the current count or empty result without flashing the previous search', () => {
  expect(type('life').markup).not.toContain('tree-search__count');
  vi.advanceTimersByTime(200);
  expect(render().markup).toContain('>2 matches</span>');
  enter();
  expect(render().markup).toContain('>1 / 2</span>');
  expect(type('missing').markup).not.toContain('tree-search__count');
  enter();
  expect(render().markup).toContain('>No matches</span>');
  type(' ');
  enter();
  expect(render().markup).not.toContain('tree-search__count');
});

it('keeps search announcements and shortcuts in sync with the visible result state', () => {
  expect(render().markup).toContain('role="status"></span>');
  type('life'); enter();
  expect(render().markup).toContain('role="status">Result 1 of 2: Life');
  expect(render().markup).toContain('<kbd>Shift+Enter</kbd> Previous');
  expect(type('missing').markup).toContain('role="status"></span>');
  vi.advanceTimersByTime(200);
  const empty = render().markup;
  expect(empty).toContain('role="status">No matches');
  expect(empty).toContain('<kbd>Esc</kbd> Clear');
  expect(empty).not.toContain('<kbd>Enter</kbd> Next');
  expect(type(' ').markup).not.toContain('No matches');
});

it('Escape cancels a pending draft instead of reviving it', () => {
  type('life');
  useStore.getState().setHovered({ nodeKey: '3', clientX: 10, clientY: 20 });
  render().onKeyDown!({ key: 'Escape', preventDefault: vi.fn() } as never);
  expect(useStore.getState().hovered).toBeNull();
  render(); vi.advanceTimersByTime(200);
  expect(useStore.getState().searchQuery).toBe('');
  expect(useStore.getState().searchMatches).toEqual([]);
});

it('keeps keyboard inspection and selected search highlighting without a visible inspection control', () => {
  useStore.setState({ className: 'Witch', status: { kind: 'ready', version: 'test', data, atlases: {} as never } });
  type('life'); enter(); enter();
  const input = render();
  expect(input.markup).not.toContain('ⓘ');
  expect(input.markup).not.toContain('Inspect selected node');
  expect(input.markup).toContain('aria-label="Clear search"');
  expect(input.markup).toContain('role="status">Result 2 of 2: Life');
  expect(input.markup).toContain('Alt+Enter: inspect and edit the selected node.');
  expect(input['aria-keyshortcuts']).toBe('Alt+Enter');
  expect(input['aria-describedby']).toBe('tree-search-help');
  render().onKeyDown!({ key: 'Enter', altKey: true, preventDefault: vi.fn() } as never);
  expect(useStore.getState().searchMatches).toEqual(['2', '3']);
  expect(useStore.getState().searchCursor).toBe(1);
  expect(useStore.getState().hovered).toEqual({ nodeKey: '3', clientX: 0, clientY: 0, inputType: 'keyboard' });
  expect(useStore.getState().previewPath).toEqual(['2', '3']);
  expect(useStore.getState().allocation.shared.size).toBe(0);
  expect(useStore.getState().past).toHaveLength(0);
});

it('Alt+Enter on an unselected draft selects and inspects its first match', () => {
  useStore.setState({ className: 'Witch', status: { kind: 'ready', version: 'test', data, atlases: {} as never } });
  type('life');
  render().onKeyDown!({ key: 'Enter', altKey: true, preventDefault: vi.fn() } as never);
  expect(useStore.getState().searchMatches).toEqual(['2', '3']);
  expect(useStore.getState().searchCursor).toBe(0);
  expect(useStore.getState().hovered?.nodeKey).toBe('2');
  expect(useStore.getState().allocation.shared.size).toBe(0);
});

it.each(['class', 'ascendancy', 'build', 'clear'].flatMap((context) => [false, true].map((committed) => ({ context, committed }))))('discards pending draft on $context reset (committed=$committed)', ({ context, committed }) => {
  useStore.setState({ className: 'Witch' });
  if (committed) {
    type('mana'); vi.advanceTimersByTime(200); render(); enter();
    useStore.getState().capturePreSearchCamera({ x: 10, y: 20, scale: 0.5 });
  }
  type('life');
  expect(useStore.getState().searchQuery).toBe(committed ? 'mana' : '');
  const state = useStore.getState();
  if (context === 'class') state.setClass('Ranger');
  if (context === 'ascendancy') state.setAscendancy('Witch1');
  if (context === 'build') state.loadSnapshot({ className: 'Witch', ascendancyId: null, shared: [], set1: [], set2: [] });
  if (context === 'clear') state.clearSearch();
  // A reset also invalidates work before React cleans up the previous effect.
  vi.advanceTimersByTime(200);
  expect(useStore.getState().searchQuery).toBe('');
  render(); render(); vi.advanceTimersByTime(200);
  expect(render().value).toBe('');
  expect(useStore.getState().searchQuery).toBe('');
  expect(useStore.getState().searchMatches).toEqual([]);
  expect(useStore.getState().searchCursor).toBe(-1);
  expect(useStore.getState().preSearchCamera).toBeNull();
});

it('keeps a relocked result focused across undo and redo while the search input is unmounted', () => {
  const gated = makeTree({ '4': { name: 'Hidden Forms', x: 1, y: 2, unlockConstraint: { nodes: [11] } } });
  useStore.setState({ className: 'Witch', ascendancyId: 'Witch1',
    status: { kind: 'ready', version: 'test', data: gated, atlases: {} as never } });
  const state = useStore.getState();
  state.requestNodeAllocation('11', gated);
  state.setSearch('Hidden Forms', ['4']);
  state.stepSearch(1);
  state.undo();
  expect(useStore.getState()).toMatchObject({ searchQuery: 'Hidden Forms', searchMatches: ['4'], searchCursor: 0 });
  state.redo();
  expect(useStore.getState().searchMatches).toEqual(['4']);
});

it('keeps the draft through no-op context selections and ordinary allocation changes', () => {
  useStore.setState({ className: 'Witch' });
  type('life');
  useStore.getState().setClass('Witch');
  useStore.getState().setAscendancy(null);
  useStore.getState().commitAllocation({ shared: new Set(['2']), set1: new Set(), set2: new Set(), set3: new Set() });
  render(); vi.advanceTimersByTime(200);
  expect(useStore.getState().searchQuery).toBe('life');
  expect(useStore.getState().searchMatches).toEqual(['2', '3']);
});

it('uses node flags for shortcuts and preserves literal, gated and ascendancy searches', () => {
  const tree = makeTree({
    '2': { name: 'Jewel Power', x: 1, y: 1, isNotable: true },
    '3': { name: 'Socket', x: 2, y: 1, isJewelSocket: true },
    '4': { name: 'Instil', x: 3, y: 1, isBlighted: true },
    '5': { name: 'Big', x: 4, y: 1, isKeystone: true },
    '6': { name: 'Locked', x: 5, y: 1, isNotable: true, unlockConstraint: { nodes: [2] } },
    '11': { name: 'Ascended', x: 6, y: 1, isNotable: true },
  });
  const find = (q: string) => visibleSearchMatches(q, tree, null, new Set());
  expect(find('  KEYSTONE ')).toEqual(['5']);
  expect(find('Notables')).toEqual(['2', '6']);
  expect(find('Jewel')).toEqual(['3']);
  expect(find('Jewel sockets')).toEqual(['3']);
  expect(find('"jewel"')).toEqual(['2']);
  expect(find('“jewel”')).toEqual(['2']);
  expect(find('jewel power')).toEqual(['2']);
  expect(find('anoint-only')).toEqual(['4']);
  expect(visibleSearchMatches('notable', tree, 'Witch1', new Set(['2']))).toEqual(['2', '6', '11']);
});

it('keeps allocated results live through edits, undo and redo without a mounted input', () => {
  useStore.setState({ className: 'Witch', status: { kind: 'ready', version: 'test', data, atlases: {} as never } });
  const state = useStore.getState();
  state.setSearch('allocated', []);
  state.requestNodeAllocation('3', data);
  expect(useStore.getState().searchMatches).toEqual(['2', '3']);
  state.undo();
  expect(useStore.getState().searchMatches).toEqual([]);
  state.redo();
  expect(useStore.getState().searchMatches).toEqual(['2', '3']);
});

it('submits the current mobile query immediately and navigates without arming an edit', () => {
  const close = vi.fn();
  const nav = () => renderToStaticMarkup(<MobileSearchNav data={data} buildButton={{ current: null }} />);
  const submit = () => render(close).onKeyDown!({ key: 'Enter', preventDefault: vi.fn() } as never);
  const state = useStore.getState();
  expect(nav()).toBe('');
  type('missing');
  submit();
  expect(close).not.toHaveBeenCalled();
  expect(nav()).toBe('');
  type('life');
  submit();
  expect(close).toHaveBeenCalledOnce();
  expect(nav()).toContain('Result 1 of 2, Life');
  expect(nav()).toContain('aria-label="Next match"');
  expect(useStore.getState().hovered).toMatchObject({ nodeKey: '2', inputType: 'search', clientY: 0 });
  inspectMobileMatch(-1);
  expect(useStore.getState().hovered?.nodeKey).toBe('3');
  expect(nav()).toContain('>2/2<');
  state.showSearchOverview();
  expect(nav()).toContain('All 2 results');
  expect(useStore.getState().hovered).toBeNull();
  inspectMobileMatch(1);
  state.clearSearch();
  expect(nav()).toBe('');
  expect(useStore.getState()).toMatchObject({ hovered: null, previewPath: null, past: [], future: [] });
  expect(useStore.getState().allocation).toBe(state.allocation);
});

it('omits arrows for a single mobile match and leaves Alt+Enter in the keyboard inspector', () => {
  const close = vi.fn();
  useStore.getState().setSearch('Life', ['2']);
  const markup = renderToStaticMarkup(<MobileSearchNav data={data} buildButton={{ current: null }} />);
  expect(markup).toContain('Inspect only match');
  expect(markup).not.toContain('Previous match');
  expect(markup).not.toContain('Next match');
  render(close).onKeyDown!({ key: 'Enter', altKey: true, preventDefault: vi.fn() } as never);
  expect(close).not.toHaveBeenCalled();
  expect(useStore.getState().hovered?.inputType).toBe('keyboard');
});
