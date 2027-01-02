import { Container, EventBoundary, EventEmitter, Shader, Texture, Ticker, type Application } from 'pixi.js';
import { onTestFinished, vi } from 'vitest';
import type { TreeData } from '../../src/data/types';
import { buildAtlasBundle, type LoadedAtlas } from '../../src/render/atlas';
import { mount } from '../../src/render/tree/mount';
import { destroySearchMatchLayer } from '../../src/render/tree/searchHighlight';
import type { MountContext } from '../../src/render/tree/types';
import * as viewport from '../../src/render/tree/viewport';
import { useStore } from '../../src/state/store';

// Distinct texture identities let tests observe what the player would see without
// loading WebPs. Keep the real Pixi scene graph, viewport, meshes and store.
function atlas(name: string, keys: string[]): LoadedAtlas {
  const textures = new Map(keys.map(key => [key, new Texture({ source: Texture.WHITE.source, label: key })]));
  return { name, textures, imageUrl: '' };
}

export async function mountScene(data: TreeData, ascendancyId: string | null = null) {
  const atlases = buildAtlasBundle('test', [
    atlas('background', ['background:Background2']),
    atlas('background-witch', ['classWitch:Class0', 'classWitch:Class1']),
    atlas('group-background', ['startNode:MainCircleActive', 'startNode:MainCircle']),
    atlas('frame', ['frame:PSSkillFrame', 'frame:PSSkillFrameHighlighted', 'frame:PSSkillFrameActive',
      'frame:AscendancyStartNode', 'frame:JewelFrameUnallocated', 'frame:JewelFrameCanAllocate', 'frame:JewelFrameAllocated']),
    atlas('skills-disabled', ['normalInactive:passive', 'notableInactive:notable']),
    atlas('skills', ['normalActive:passive', 'normalActive:str', 'normalActive:dex', 'notableActive:notable']),
    atlas('mastery-effect-active', ['masteryEffectActive:cluster']),
    atlas('mastery-effect-disabled', ['masteryEffectInactive:cluster']),
  ]);
  useStore.setState(useStore.getInitialState(), true);
  useStore.setState({ activeVersion: 'test', className: 'Witch', ascendancyId,
    status: { kind: 'ready', data, atlases, version: 'test' } });

  const canvas = new EventTarget();
  const stage = new Container();
  const ticker = new Ticker();
  const renderer = Object.assign(new EventEmitter(), {
    width: 1000, height: 800, resolution: 1, resize: vi.fn(),
    events: { domElement: canvas, rootBoundary: new EventBoundary(stage) },
  });
  const host = { appendChild: vi.fn(), clientWidth: renderer.width, clientHeight: renderer.height };
  let notifyResize: () => void;
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { notifyResize = callback; }
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', new EventTarget());
  vi.stubGlobal('Image', class {});
  vi.spyOn(ticker, 'start').mockImplementation(() => {}); // Tests advance frames explicitly.
  vi.spyOn(Shader, 'from').mockImplementation(({ resources }) => ({ resources, destroy: vi.fn() }) as unknown as Shader);
  vi.spyOn(viewport, 'createPixiApp').mockResolvedValue({ canvas, stage, ticker, renderer } as unknown as Application);
  const ctx = {
    nodeWraps: new Map(), nodeStates: new Map(), constrainedWraps: new Set(), ascendancyNodeKeys: new Set(),
    swapGeneration: 0, lastGestureEndAt: -Infinity, reduceMotion: true, cancelled: false, gestureActive: false,
  } as MountContext;
  onTestFinished(() => {
    ctx.cancelled = true;
    ctx.unsubscribeStore?.();
    ctx.removeTouchTargets?.();
    ctx.removeCanvasInputGuard?.();
    ctx.removeTickerCallback?.();
    ctx.removeRenderLoop?.();
    ctx.observer?.disconnect();
    destroySearchMatchLayer(ctx.searchMatchLayer);
    stage.destroy({ children: true });
    ticker.destroy();
    for (const sheet of atlases.atlases.values()) for (const tex of sheet.textures.values()) tex.destroy(false);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    useStore.setState(useStore.getInitialState(), true);
  });
  const props = { current: { className: 'Witch', ascendancyId } };
  await mount(host as unknown as HTMLDivElement, data, atlases, props, ctx, null);
  let time = performance.now();
  return {
    ctx, viewport: ctx.viewport!, world: ctx.worldContainer!,
    node: (key: string) => ctx.nodeWraps.get(key)!,
    resize(width: number, height: number) {
      Object.assign(host, { clientWidth: width, clientHeight: height });
      notifyResize();
    },
    tick() { time += 50; ticker.update(time); },
    switchAscendancy(id: string | null) {
      useStore.getState().setAscendancy(id);
      ctx.swapContext!('Witch', useStore.getState().ascendancyId);
    },
  };
}
