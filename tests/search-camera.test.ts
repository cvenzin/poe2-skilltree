import { readFileSync } from 'node:fs';
import { Container, Graphics } from 'pixi.js';
import { Viewport } from 'pixi-viewport';
import { resizeCamera, SearchClamp, treeFrame } from '../src/render/tree/viewport';
import { beforeEach, expect, it, vi } from 'vitest';
import { normalizeTreeData } from '../src/data/normalize';
import type { RawTreeData } from '../src/data/types';
import { buildSearchIndex, findMatches, filterConstraintHidden } from '../src/interaction/search';
import { handleSearchCameraTransition } from '../src/render/tree/searchCamera';
import { computeWorldBounds } from '../src/render/tree/geometry';
import { spritesForNode } from '../src/render/frameForNode';
import { useStore } from '../src/state/store';
import { readSearchCameraMode } from '../src/state/searchCameraMode';
import { closeInspection, inspectLinkedNode, inspectMobileMatch } from '../src/ui/searchNavigation';

beforeEach(() => useStore.setState(useStore.getInitialState(), true));

function tabletCamera() {
  const vp = new Viewport({ screenWidth: 768, screenHeight: 870, worldWidth: 10000, worldHeight: 10000,
    noTicker: true, events: { domElement: { addEventListener: vi.fn(), removeEventListener: vi.fn() } } as never });
  const world = { width: 10000, height: 10000, minX: 0, minY: 0 };
  const fit = 768 / 10000;
  vp.clampZoom({ minScale: fit, maxScale: 6 });
  vp.plugins.add('clamp', new SearchClamp(vp, { left: 0, right: world.width, top: 0, bottom: world.height }));
  vp.setZoom(0.1);
  vp.moveCenter(5000, 5000);
  const container = vp.addChild(new Container());
  const left = container.addChild(new Container());
  const right = container.addChild(new Container());
  left.position.set(500, 5000);
  right.position.set(9500, 5000);
  const wraps = new Map([['left', left], ['right', right]]);
  const act = (change: () => void, elapsed = 550) => {
    const prev = useStore.getState();
    change();
    handleSearchCameraTransition(vp, world, fit, wraps, container, false, prev, useStore.getState());
    vp.update(elapsed);
    vp.update(16);
  };
  useStore.setState({ searchPanelRight: 408 });
  return { vp, world, act, fit, left, right };
}

it('refits the visible tree as each axis becomes free of the world clamp', () => {
  const { vp, world, fit } = tabletCamera();
  const frame = treeFrame(world, { minX: 1300, minY: 1200, maxX: 9300, maxY: 9200 });
  const ctx = { fitScale: fit, treeFitScale: vp.findFit(frame.width, frame.height) };
  vp.setZoom(ctx.treeFitScale);
  vp.moveCenter(frame);
  resizeCamera(vp, 1280, 720, frame, ctx);
  expect(vp.center.x).toBeCloseTo(world.width / 2);
  expect(vp.center.y).toBeCloseTo(frame.y);
  resizeCamera(vp, 390, 844, frame, ctx);
  expect(vp.center.x).toBeCloseTo(frame.x);
  expect(vp.center.y).toBeCloseTo(world.height / 2);
  vp.moveCenter(4800, vp.center.y);
  resizeCamera(vp, 430, 890, frame, ctx);
  expect(vp.center.x).toBeCloseTo(4800);
  vp.destroy({ children: true });
});

it('keeps a panned branch at the same zoom and screen centre when resizing', () => {
  const { vp, world, fit } = tabletCamera();
  const frame = treeFrame(world, { minX: 1000, minY: 1000, maxX: 9000, maxY: 9000 });
  const ctx = { fitScale: fit, treeFitScale: vp.findFit(frame.width, frame.height) };
  vp.setZoom(0.4);
  vp.moveCenter(6100, 3300);
  for (const [width, height] of [[390, 844], [1280, 720], [768, 870]] as const) {
    resizeCamera(vp, width, height, frame, ctx);
    vp.update(16);
    expect(vp.scale.x).toBeCloseTo(0.4);
    expect(vp.toScreen(6100, 3300).x).toBeCloseTo(width / 2);
    expect(vp.toScreen(6100, 3300).y).toBeCloseTo(height / 2);
    expect(vp.plugins.get('clamp-zoom')?.options.minScale).toBe(Math.min(width, height) / 10000);
  }
  vp.destroy({ children: true });
});

it('keeps a whole-tree overview beside Build through viewport clamping and restores the original camera', () => {
  const { vp, act, fit, left, right } = tabletCamera();
  act(() => useStore.getState().setSearch('notable', ['left', 'right']));
  expect(left.getGlobalPosition().x).toBeGreaterThan(408);
  expect(right.getGlobalPosition().x).toBeLessThan(768);
  expect(vp.toScreen(5000, 5000).x).toBeCloseTo(588);
  act(() => useStore.getState().clearSearch());
  expect(vp.toScreen(5000, 5000).x).toBeCloseTo(384);
  expect(vp.scale.x).toBeCloseTo(0.1);
  expect(vp.plugins.get('clamp-zoom')?.options.minScale).toEqual(fit);
  vp.destroy({ children: true });
});

it.each(['manual', 'selection'] as const)('keeps the first pan smooth after clearing a broad overview in %s', (mode) => {
  const { vp, act, fit } = tabletCamera();
  const state = useStore.getState();
  if (mode === 'selection') act(() => state.setSearchCameraMode(mode));
  act(() => state.setSearch('notable', ['left', 'right']));
  if (mode === 'selection') act(state.showSearchOverview);
  const scale = vp.scale.x;
  const x = vp.x;
  expect(scale).toBeLessThan(fit);
  if (mode === 'manual') act(() => state.setSearchCameraMode(mode));
  act(state.clearSearch);
  expect(vp.x).toBeCloseTo(x);
  vp.moveCenter(vp.center.x + 1 / scale, vp.center.y);
  vp.update(16);
  expect(vp.scale.x).toBeCloseTo(scale);
  expect(vp.x).toBeCloseTo(x - 1);
  vp.setZoom(0.1);
  vp.moveCenter(5000, 5000);
  vp.update(16);
  expect(vp.plugins.get('clamp-zoom')?.options.minScale).toBe(fit);
  expect(vp.plugins.get('clamp')?.options.left).toBe(0);
  vp.destroy({ children: true });
});

it('restores a retained overview after another automatic search', () => {
  const { vp, act } = tabletCamera();
  const state = useStore.getState();
  act(() => state.setSearch('notable', ['left', 'right']));
  act(() => state.setSearchCameraMode('manual'));
  act(state.clearSearch);
  const scale = vp.scale.x;
  const x = vp.x;
  act(() => state.setSearchCameraMode('automatic'));
  act(() => state.setSearch('left', ['left']));
  expect(vp.scale.x).toBeGreaterThan(scale);
  act(state.clearSearch, 150);
  vp.update(250);
  expect(vp.scale.x).toBeCloseTo(scale);
  expect(vp.x).toBeCloseTo(x);
  vp.destroy({ children: true });
});

it('cancels a running camera animation when switching to manual', () => {
  const { vp, act } = tabletCamera();
  const state = useStore.getState();
  act(() => state.setSearch('notable', ['left', 'right']), 180);
  expect(vp.plugins.get('animate')).toBeTruthy();
  const pose = [vp.x, vp.y, vp.scale.x];
  act(() => state.setSearchCameraMode('manual'));
  expect(vp.plugins.get('animate')).toBeFalsy();
  act(state.clearSearch);
  expect([vp.x, vp.y, vp.scale.x]).toEqual(pose);
  vp.destroy({ children: true });
});

it.each(['automatic', 'selection', 'manual'] as const)('preserves the search while inspecting linked passives in %s mode', (mode) => {
  const animate = vi.fn();
  const vp = { screenWidth: 768, screenHeight: 870, center: { x: 10, y: 20 }, scale: { x: 1 }, animate } as unknown as Viewport;
  const world = { width: 20000, height: 20000, minX: 0, minY: 0 };
  const container = new Container();
  const wraps = new Map(['a', 'b', 'c', 'parent', 'other'].map((key, i) => {
    const wrap = container.addChild(new Container());
    wrap.position.set(5000 + i * 1000, 5000);
    return [key, wrap];
  }));
  const state = useStore.getState();
  const matches = ['a', 'b', 'c'];
  useStore.setState({ searchPanelRight: 408, searchCameraMode: mode });
  const off = useStore.subscribe((next, prev) =>
    handleSearchCameraTransition(vp, world, 0.01, wraps, container, true, prev, next));
  function checkTarget(x: number, inset = 408) {
    if (mode === 'manual') return expect(animate).not.toHaveBeenCalled();
    const camera = animate.mock.lastCall![0];
    const screenX = 384 + (x - camera.position.x) * camera.scale;
    expect(screenX).toBeCloseTo((768 + inset) / 2);
  }
  try {
    state.setSearch('mana stealth', matches);
    inspectMobileMatch(1);
    inspectMobileMatch(1);
    checkTarget(6000);
    const before = useStore.getState();
    inspectLinkedNode('parent', true);
    checkTarget(8000);
    inspectLinkedNode('other', true);
    checkTarget(9000);
    expect(useStore.getState().searchMatches).toBe(matches);
    expect(useStore.getState().preSearchCamera).toBe(before.preSearchCamera);
    expect(useStore.getState()).toMatchObject({ searchQuery: 'mana stealth', searchCursor: 1, previewPath: null });
    closeInspection();
    checkTarget(6000);
    expect(useStore.getState().hovered).toMatchObject({ nodeKey: 'b', inputType: 'search' });
    useStore.setState({ searchPanelRight: 0 });
    checkTarget(6000, 0);
    inspectLinkedNode('other', true);
    inspectMobileMatch(1);
    checkTarget(7000, 0);
    expect(useStore.getState().searchCursor).toBe(2);
    inspectLinkedNode('parent', false);
    closeInspection();
    checkTarget(7000, 0);
    expect(useStore.getState().hovered).toBeNull();
    expect(useStore.getState().allocation).toBe(before.allocation);
    expect(useStore.getState().past).toBe(before.past);
  } finally {
    off();
    container.destroy({ children: true });
  }
});

it('remembers the camera preference separately from builds and tolerates unavailable storage', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('window', { localStorage: { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage) } });
  try {
    expect(readSearchCameraMode()).toBe('automatic');
    useStore.getState().setSearchCameraMode('selection');
    expect(readSearchCameraMode()).toBe('selection');
    vi.stubGlobal('window', { get localStorage() { throw new Error('unavailable'); } });
    useStore.getState().setSearchCameraMode('manual');
    expect(useStore.getState().searchCameraMode).toBe('manual');
    expect(readSearchCameraMode()).toBe('automatic');
  } finally { vi.unstubAllGlobals(); }
});

it.each(['selection', 'manual'] as const)('limits camera movement in %s mode during an active search', (mode) => {
  const animate = vi.fn();
  const vp = { screenWidth: 390, screenHeight: 844, center: { x: 1, y: 2 }, scale: { x: 1 }, animate } as unknown as Viewport;
  const world = { width: 10000, height: 10000, minX: 0, minY: 0 };
  const container = new Container();
  const wraps = new Map([['a', container.addChild(new Container())], ['b', container.addChild(new Container())]]);
  const act = (change: () => void) => {
    const prev = useStore.getState();
    change();
    handleSearchCameraTransition(vp, world, 0.01, wraps, container, true, prev, useStore.getState());
  };
  const state = useStore.getState();
  act(() => state.setSearch('life', ['a']));
  expect(useStore.getState().preSearchCamera).not.toBeNull();
  animate.mockClear();
  act(() => state.setSearchCameraMode(mode));
  expect(useStore.getState().preSearchCamera).toBeNull();
  act(() => state.setSearch('allocated', ['a', 'b']));
  expect(animate).not.toHaveBeenCalled();
  act(() => state.stepSearch(-1));
  const count = mode === 'selection' ? 1 : 0;
  expect(animate).toHaveBeenCalledTimes(count);
  act(() => state.setSearch('allocated', ['a'])); // A refund clamps the cursor.
  expect(animate).toHaveBeenCalledTimes(count);
  act(() => state.stepSearch(1)); // A single result can be re-focused.
  act(() => state.showSearchOverview());
  act(() => state.clearSearch());
  expect(animate).toHaveBeenCalledTimes(count * 3);
  container.destroy({ children: true });
});

it.each([[1280, 720], [390, 844]])('frames a 0.5.5 Witch life result with surrounding context at %s × %s', (width, height) => {
  const data = normalizeTreeData(JSON.parse(readFileSync('public/trees/0.5.5/data.json', 'utf8')) as RawTreeData);
  const matches = filterConstraintHidden(findMatches('life', buildSearchIndex(data)), data, null, new Set());
  expect(matches.length).toBeGreaterThan(1);
  const node = data.nodes[matches[0]!]!;
  const atlas = JSON.parse(readFileSync('public/trees/0.5.5/assets/frame.json', 'utf8')) as {
    frames: Record<string, { frame: { w: number; h: number } }>;
    meta: { scale: number };
  };
  const frame = atlas.frames[spritesForNode(node).frame!.key]!.frame;
  const size = { w: frame.w / Number(atlas.meta.scale), h: frame.h / Number(atlas.meta.scale) };
  const container = new Container();
  const wrap = new Container();
  wrap.position.set(node.x, node.y);
  wrap.addChild(new Graphics().rect(-size.w / 2, -size.h / 2, size.w, size.h).fill(0xffffff));
  container.addChild(wrap);
  const world = computeWorldBounds(data);
  const fit = Math.min(width / world.width, height / world.height);
  const animate = vi.fn();
  const vp = { screenWidth: width, screenHeight: height, center: { x: 100, y: 200 }, scale: { x: fit }, animate } as unknown as Viewport;
  const initial = useStore.getState();
  initial.setSearch('life', matches);
  handleSearchCameraTransition(vp, world, fit, new Map([[matches[0]!, wrap]]), container, false, initial, useStore.getState());
  const beforeEnter = useStore.getState();
  beforeEnter.stepSearch(1);
  handleSearchCameraTransition(vp, world, fit, new Map([[matches[0]!, wrap]]), container, false, beforeEnter, useStore.getState());
  const camera = animate.mock.lastCall![0] as { scale: number; position: { x: number; y: number } };
  expect(Math.max(size.w, size.h) * camera.scale).toBeLessThanOrEqual(64);
  expect(Math.min(width, height) / camera.scale).toBeGreaterThanOrEqual(2400);
  expect(camera.scale).toBeGreaterThanOrEqual(fit);
  expect(camera.position).toEqual({ x: node.x! - world.minX, y: node.y! - world.minY });
  const beforeClear = useStore.getState();
  beforeClear.clearSearch();
  handleSearchCameraTransition(vp, world, fit, new Map(), container, true, beforeClear, useStore.getState());
  expect(animate.mock.lastCall![0]).toMatchObject({ scale: fit, position: { x: 100, y: 200 }, time: 0 });
  container.destroy({ children: true });
});
