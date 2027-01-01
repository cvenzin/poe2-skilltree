import type { TreeData } from '../../data/types';
import type { AtlasBundle } from '../atlas';
import type { MountContext } from './types';
import { createPixiApp, createViewport, configureViewport, treeFrame, attachResizeObserver } from './viewport';
import { computeWorldBounds, computeMainTreeBounds } from './geometry';
import { Container, Graphics } from 'pixi.js';
import { attachTouchTargets } from './touchTargets';
import { attachCanvasInputGuard } from './canvasInputGuard';
import { drawRemovalPreview, removalPreviewKeys } from './removalPreview';
import { drawCampaignRewards } from './campaign';
import { drawBackground } from './decorations';
import { drawMasteries } from '../drawMasteries';
import { drawEdges } from './edges';
import { drawNodes, applyNodeStates, applyHoverScale } from './nodes';
import { refreshSearchRingUniforms, applySearchHighlight, createSearchMatchLayer, updateSearchHighlightPulse } from './searchHighlight';
import { allAllocated } from '../../state/allocation';
import type { Allocation } from '../../state/allocation';
import { refreshConstraintState, applyConstraintVisibility, applyConstraintContrast } from './constraintState';
import { oracleFilter } from '../../interaction/passiveVisibility';
import { createVariantPreviewCamera } from './variantPreviewCamera';
import { applyJewelOverlay } from './radiusOverlays';
import { swapContext } from './classContext';
import { useStore } from '../../state/store';
import { handleSearchCameraTransition, linkedTarget } from './searchCamera';
import { attachGestureSuppression } from './nodeInteraction';
import { subscribeSceneState } from './storeSubscription';
import { startRenderLoop } from './renderLoop';
import { frameJewel } from './timeless';

export async function mount(
  host: HTMLDivElement,
  data: TreeData,
  atlases: AtlasBundle,
  propsRef: { readonly current: { className: string; ascendancyId: string | null } },
  ctx: MountContext,
  savedCamera: { x: number; y: number; scale: number } | null,
): Promise<void> {
  const app = await createPixiApp(host);
  if (ctx.cancelled) { app.destroy(true, { children: true }); return; }
  ctx.app = app;
  host.appendChild(app.canvas);
  ctx.removeCanvasInputGuard = attachCanvasInputGuard(app.canvas, app.renderer.events.rootBoundary);

  const world = computeWorldBounds(data);

  const viewport = createViewport(app, world);
  ctx.viewport = viewport;

  // pixi-viewport expects world coords starting at (0, 0). The export's
  // coordinate space is centred on the tree (min ≈ -22k, max ≈ +22k), so we
  // wrap everything in a Container offset by (-minX, -minY) and render in
  // the original world coordinates.
  const worldContainer = new Container();
  worldContainer.position.set(-world.minX, -world.minY);
  viewport.addChild(worldContainer);

  // Z-order (back → front):
  //   tile background  →  ascendancy backdrop disc  →  masteries  →
  //   main-tree edges  →  main-tree nodes  →  main circle frame  →
  //   ascendancy edges + nodes (overlay)  →  jewel overlay  →  search rings
  // The class/ascendancy-dependent layers (backdrop, main circle, ascendancy
  // overlay) live in dedicated empty containers so swapContext can clear and
  // re-populate them without rebuilding the rest of the scene.
  drawBackground(worldContainer, atlases, world);

  const backdropLayer = new Container();
  worldContainer.addChild(backdropLayer);
  ctx.backdropLayer = backdropLayer;

  ctx.redrawMasteries = drawMasteries(worldContainer, atlases, data);
  ctx.redrawMainEdges = drawEdges(worldContainer, data, ctx);
  const drawn = drawNodes(worldContainer, atlases, data, ctx);

  const mainCircleLayer = new Container();
  worldContainer.addChild(mainCircleLayer);
  ctx.mainCircleLayer = mainCircleLayer;

  const ascendancyLayer = new Container();
  worldContainer.addChild(ascendancyLayer);
  ctx.ascendancyLayer = ascendancyLayer;

  const updateRewards = drawCampaignRewards(worldContainer, data, atlases, ctx);
  updateRewards(useStore.getState().campaign);

  // Jewel-radius overlay sits below the search-match layer but above nodes.
  // Redrawn whenever the hovered node changes (transient; cleared on hover-out).
  const jewelOverlay = new Container();
  jewelOverlay.eventMode = 'none'; // pure decoration
  worldContainer.addChild(jewelOverlay);
  ctx.jewelOverlay = jewelOverlay;

  // Search-match overlay sits on top of everything: cyan rings around matched
  // nodes, pulsed via the ticker. Built per match-set change in
  // {@link applySearchHighlight}.
  const searchMatchLayer = createSearchMatchLayer();
  worldContainer.addChild(searchMatchLayer);
  ctx.searchMatchLayer = searchMatchLayer;
  ctx.worldContainer = worldContainer;
  const removalLayer = new Graphics();
  removalLayer.eventMode = 'none';
  worldContainer.addChild(removalLayer);
  ctx.fitScale = viewport.findFit(world.width, world.height);

  let searchPulsing = false;
  let lastRingScale = viewport.scale.x;
  let lastRemovalScale = viewport.scale.x;
  let removalKeys: readonly string[] = [];
  const tickerCb = () => {
    searchPulsing = updateSearchHighlightPulse(searchMatchLayer, ctx.reduceMotion);
    const scale = viewport.scale.x;
    if (scale !== lastRemovalScale) {
      lastRemovalScale = scale;
      if (removalKeys.length) drawRemovalPreview(removalLayer, removalKeys, ctx, worldContainer);
    }
    if (!searchMatchLayer.children[0]?.visible) return;
    // Keep the ring stroke a constant *screen* width across zoom. Doing this
    // in the ticker covers every path that can change scale (wheel/pinch,
    // search framing animation, initial fit, resize) without per-event hooks.
    if (scale !== lastRingScale) {
      refreshSearchRingUniforms(searchMatchLayer, scale);
      lastRingScale = scale;
    }
  };
  app.ticker.add(tickerCb);
  ctx.removeTickerCallback = () => { app.ticker.remove(tickerCb); };

  // Repaint nodes (texture swap) and edges (five state-coloured stroke layers)
  // whenever allocation or preview changes. Subscribe AFTER the draws so
  // every wrap and edge layer is registered. The subscription unsubs in the
  // useEffect cleanup via `ctx.unsubscribeStore`.
  let pathingAllocation: Allocation | null = null;
  const applyAll = (allocation: Allocation, previewPath: readonly string[] | null) => {
    // Pathing and constraint sets depend on allocation, not on which node is
    // currently previewed. Keep preview-only paints from rebuilding them.
    if (pathingAllocation !== allocation) {
      refreshConstraintState(ctx, data, allocation);
      pathingAllocation = allocation;
    }
    // Both weapon-set trees are always shown: every allocated node paints as
    // allocated, and the edges carry the set colour (gold/green/red).
    const all = ctx.pathing?.allAllocated ?? allAllocated(allocation);
    const state = useStore.getState();
    applyNodeStates(data, atlases, ctx.nodeWraps, ctx.nodeStates, all, previewPath, state.attributeChoices, state.defaultAttribute, state.className);
    applyConstraintVisibility(ctx, data);
    ctx.redrawMainEdges?.(allocation, previewPath);
    ctx.redrawOverlayEdges?.(allocation, previewPath);
    ctx.redrawMasteries?.(all, ctx.nodeWraps);
  };
  ctx.applyAll = applyAll;
  ctx.swapContext = (nextClassName, nextAscendancyId) => {
    swapContext(ctx, data, atlases, nextClassName, nextAscendancyId);
  };

  // Initial paint: derive pathing + populate class/ascendancy-dependent
  // layers via the same path that future swaps will take. Read the latest
  // props from the ref — they may have changed while createPixiApp was in
  // flight (the second effect skipped any swaps because swapContext was
  // still null at that point).
  ctx.swapContext(propsRef.current.className, propsRef.current.ascendancyId);

  // Initial search highlight + camera framing (handles restoring an in-flight
  // search state on remount — e.g. localStorage carried a search query forward).
  applySearchHighlight(
    useStore.getState().searchMatches,
    useStore.getState().searchCursor,
    ctx.nodeWraps,
    searchMatchLayer,
    worldContainer,
    viewport.scale.x,
  );

  applyConstraintContrast(ctx);
  // Initial jewel overlay (nothing hovered yet — clears the layer).
  applyJewelOverlay(useStore.getState().hovered, data, ctx.nodeWraps, jewelOverlay, worldContainer, ctx.pathing);

  const previewVariant = createVariantPreviewCamera(viewport, ctx, data);
  ctx.unsubscribeStore = subscribeSceneState((s, prev) => {
    if (s.pendingRemoval !== prev.pendingRemoval || s.attributeRemovalPreview !== prev.attributeRemovalPreview ||
      s.allocation !== prev.allocation || s.allocationMode !== prev.allocationMode ||
      s.hovered?.nodeKey !== prev.hovered?.nodeKey || s.hovered?.inputType !== prev.hovered?.inputType) {
      removalKeys = removalPreviewKeys(s, data);
      drawRemovalPreview(removalLayer, removalKeys, ctx, worldContainer);
    }
    if (s.campaign !== prev.campaign) {
      updateRewards(s.campaign);
      ctx.requestRender?.();
    }
    const allocationChanged = s.allocation !== prev.allocation;
    const modeChanged = s.allocationMode !== prev.allocationMode;
    if (allocationChanged || modeChanged || s.previewPath === null) ctx.activationPreview = null;
    if (allocationChanged || modeChanged) ctx.hoverPreviewDependencies = null;
    if (allocationChanged && pathingAllocation !== s.allocation) {
      refreshConstraintState(ctx, data, s.allocation);
      pathingAllocation = s.allocation;
    }

    const previewChanged = s.variantPreview !== prev.variantPreview;
    const visibilityChanged = previewChanged || s.hideOracle !== prev.hideOracle ||
      (s.hideOracle && oracleFilter(s.searchQuery) !== oracleFilter(prev.searchQuery));
    if (allocationChanged || visibilityChanged || s.previewPath !== prev.previewPath ||
      s.attributeChoices !== prev.attributeChoices || s.defaultAttribute !== prev.defaultAttribute) {
      applyAll(s.allocation, s.previewPath);
    }
    const target = linkedTarget(s);
    const searchChanged = s.searchMatches !== prev.searchMatches || s.searchCursor !== prev.searchCursor ||
      target !== linkedTarget(prev);
    if (searchChanged || previewChanged) {
      applySearchHighlight(target ? [target] : s.searchMatches, target ? 0 : s.searchCursor,
        ctx.nodeWraps, searchMatchLayer, worldContainer, viewport.scale.x, previewChanged);
    }
    if (searchChanged || previewChanged || s.hovered?.nodeKey !== prev.hovered?.nodeKey) {
      applyConstraintContrast(ctx);
    }
    // Redraw the radius overlay when either the hovered node OR the Entwined-
    // active flag flips. The pathing context is already refreshed by applyAll
    // above, so `ctx.pathing.entwinedActive` is current.
    const jewelChanged = s.jewelPreview !== prev.jewelPreview || s.jewel !== prev.jewel;
    if (s.hovered?.nodeKey !== prev.hovered?.nodeKey || allocationChanged || jewelChanged) {
      applyJewelOverlay(s.hovered, data, ctx.nodeWraps, jewelOverlay, worldContainer, ctx.pathing);
    }
    if (s.hovered?.nodeKey !== prev.hovered?.nodeKey) {
      ctx.hoverScaledWrap = applyHoverScale(ctx.nodeWraps, ctx.hoverScaledWrap, s.hovered?.nodeKey ?? null);
    }
    if (previewChanged) previewVariant(s.variantPreview);
    const view = s.jewelPreview;
    const old = prev.jewelPreview;
    if (view && (view.socket !== old?.socket || view.focus !== old.focus || view.bottom !== old.bottom || view.left !== old.left)) {
      frameJewel(viewport, world, data, view, ctx.reduceMotion);
    } else if (!view) handleSearchCameraTransition(viewport, world, ctx.fitScale, ctx.nodeWraps, worldContainer, ctx.reduceMotion, prev, s);
    // Tooltip coordinates and unrelated toolbar state do not change the canvas.
    if (allocationChanged || visibilityChanged || modeChanged || s.previewPath !== prev.previewPath ||
      s.attributeChoices !== prev.attributeChoices || s.defaultAttribute !== prev.defaultAttribute ||
      s.pendingRemoval !== prev.pendingRemoval || s.attributeRemovalPreview !== prev.attributeRemovalPreview ||
      s.hovered?.nodeKey !== prev.hovered?.nodeKey || s.hovered?.inputType !== prev.hovered?.inputType ||
      jewelChanged || s.searchCameraMode !== prev.searchCameraMode || s.searchStep !== prev.searchStep ||
      s.searchQuery !== prev.searchQuery || searchChanged || s.searchPanelRight !== prev.searchPanelRight) {
      ctx.requestRender?.();
    }
  });
  console.log(`[TreeCanvas] drew ${drawn} main-tree nodes, ${data.edges.length} edges; initial ascendancy=${propsRef.current.ascendancyId ?? '(none)'}`);

  configureViewport(viewport, world, ctx.fitScale, ctx.reduceMotion);
  attachGestureSuppression(viewport, ctx);
  ctx.removeTouchTargets = attachTouchTargets(app.canvas, ctx);
  const frame = treeFrame(world, computeMainTreeBounds(data));
  ctx.treeFitScale = viewport.findFit(frame.width, frame.height);
  viewport.setZoom(savedCamera?.scale ?? ctx.treeFitScale);
  viewport.moveCenter(savedCamera ?? frame);
  const initial = useStore.getState();
  if (initial.searchMatches.length) {
    handleSearchCameraTransition(viewport, world, ctx.fitScale, ctx.nodeWraps, worldContainer, ctx.reduceMotion,
      { ...initial, searchQuery: '', searchMatches: [] }, initial, true);
  }
  const preview = initial.jewelPreview;
  if (preview) frameJewel(viewport, world, data, preview, ctx.reduceMotion);
  ctx.observer = attachResizeObserver(host, app, viewport, frame, ctx, reframe => {
    const state = useStore.getState();
    if (state.preSearchCamera) {
      const preSearchCamera = reframe(state.preSearchCamera);
      if (preSearchCamera !== state.preSearchCamera) useStore.setState({ preSearchCamera });
    }
    if (state.jewelPreview) frameJewel(viewport, world, data, state.jewelPreview, ctx.reduceMotion);
    else if (state.variantPreview) previewVariant(state.variantPreview, reframe);
    else handleSearchCameraTransition(viewport, world, ctx.fitScale,
      ctx.nodeWraps, worldContainer, ctx.reduceMotion, state, state, true);
  });
  const loop = startRenderLoop(app, viewport, () => searchPulsing);
  ctx.requestRender = loop.requestRender;
  ctx.removeRenderLoop = loop.destroy;
}
