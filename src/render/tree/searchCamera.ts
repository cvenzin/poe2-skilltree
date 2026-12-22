import { Viewport } from 'pixi-viewport';
import type { WorldSize } from './types';
import { Container } from 'pixi.js';
import { useStore, type AppState } from '../../state/store';
import { SearchClamp } from './viewport';

type SearchView = Pick<AppState, 'searchQuery' | 'searchMatches' | 'searchCursor' | 'hovered' | 'searchPanelRight' |
  'preSearchCamera' | 'searchCameraMode' | 'searchStep'>;

export function linkedTarget(view: SearchView) {
  return view.hovered?.linked ? view.hovered.nodeKey : undefined;
}

/** Keep neighboring paths and clusters visible, even for a single result.
 *  Scale this world-space context to the shorter screen dimension so narrow
 *  screens retain the same neighborhood rather than cropping to one node. */
const SEARCH_MIN_WORLD_SPAN = 2800;

const SEARCH_PADDING_FRACTION = 0.15;

/**
 * Automatic camera transitions. Manual leaves the viewport alone, and
 * selection only frames explicit navigation, never background match updates.
 *   1. Search just became non-empty (`prev.searchQuery === '' && next != ''`):
 *      capture the camera into `preSearchCamera` so Esc can restore it.
 *   2. Matches or cursor changed (with matches > 0): frame the bbox of the
 *      relevant subset (cursor-focused = single node, else all matches),
 *      with a minimum surrounding world area, floored at fit-to-screen.
 *   3. Search just cleared (`prev.searchQuery !== '' && next === ''`) AND a
 *      `preSearchCamera` snapshot exists: animate back to it.
 */
export function handleSearchCameraTransition(
  vp: Viewport,
  world: WorldSize,
  fitScale: number,
  wraps: ReadonlyMap<string, Container>,
  worldContainer: Container,
  reduceMotion: boolean,
  prev: SearchView,
  next: SearchView,
  resized = false,
): void {
  const target = linkedTarget(next);
  const stepped = prev.searchStep !== next.searchStep || (target && target !== linkedTarget(prev));
  const becameCleared = prev.searchQuery !== '' && next.searchQuery === '';
  const stopFollowing = next.searchCameraMode !== 'automatic' && next.searchCameraMode !== prev.searchCameraMode;
  const lostMatches = !target && !next.searchMatches.length && (linkedTarget(prev) || prev.searchMatches.length);
  const editingSelection = next.searchCameraMode === 'selection' && !stepped && prev.searchQuery !== next.searchQuery;
  if (stopFollowing || lostMatches || editingSelection || becameCleared) {
    vp.plugins?.remove('animate');
    const clamp = vp.plugins?.get('clamp');
    if (clamp instanceof SearchClamp) clamp.release(fitScale, becameCleared ? prev.preSearchCamera : null);
  }
  if (next.searchCameraMode === 'manual') return;
  const layoutChanged = resized || next.searchPanelRight !== prev.searchPanelRight;
  if (next.searchCameraMode === 'selection' && !stepped && !(layoutChanged && (target || next.searchCursor >= 0))) return;
  const becameActive = next.searchCameraMode === 'automatic' && next.searchQuery !== '' &&
    (prev.searchQuery === '' || prev.searchCameraMode !== next.searchCameraMode);
  const subsetChanged =
    next.searchQuery !== '' &&
    (prev.searchMatches !== next.searchMatches || prev.searchCursor !== next.searchCursor);

  if (becameActive) {
    // Capture current camera once, on the rising edge. The store ignores
    // re-captures while a snapshot is already set, so repeated calls are safe.
    useStore.getState().capturePreSearchCamera({
      x: vp.center.x,
      y: vp.center.y,
      scale: vp.scale.x,
    });
  }

  if (becameCleared && prev.preSearchCamera) {
    vp.animate({
      position: { x: prev.preSearchCamera.x, y: prev.preSearchCamera.y },
      scale: prev.preSearchCamera.scale,
      time: reduceMotion ? 0 : 350,
      ease: 'easeInOutCubic',
    });
    return;
  }

  if ((becameActive || subsetChanged || stepped || layoutChanged) && (target || next.searchMatches.length)) {
    frameCameraOnMatches(vp, world, fitScale, wraps, worldContainer, reduceMotion,
      target ? [target] : next.searchMatches, target ? 0 : next.searchCursor, next.searchPanelRight);
  }
}

function frameCameraOnMatches(
  vp: Viewport,
  world: WorldSize,
  fitScale: number,
  wraps: ReadonlyMap<string, Container>,
  worldContainer: Container,
  reduceMotion: boolean,
  matches: readonly string[],
  cursor: number,
  panelRight: number,
): void {
  const keys = cursor >= 0
    ? (matches[cursor] !== undefined ? [matches[cursor] as string] : [])
    : matches;
  const points: { x: number; y: number }[] = [];
  for (const key of keys) {
    const wrap = wraps.get(key);
    if (!wrap) continue;
    const p = worldContainer.toLocal(wrap.getGlobalPosition());
    points.push({ x: p.x, y: p.y });
  }
  if (points.length === 0) return;

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const w = Math.max(maxX - minX, 1);
  const h = Math.max(maxY - minY, 1);
  const padX = w * SEARCH_PADDING_FRACTION;
  const padY = h * SEARCH_PADDING_FRACTION;
  const boxH = Math.max(h + 2 * padY, SEARCH_MIN_WORLD_SPAN);
  // Fit the bounds into the visible strip, keeping the usual zoom for a
  // single result. Pixi's camera still points at the full screen's midpoint.
  const inset = panelRight < vp.screenWidth ? panelRight : 0;
  let scale = Math.min((vp.screenWidth - inset) / (w + 2 * padX),
    vp.screenWidth / SEARCH_MIN_WORLD_SPAN, vp.screenHeight / boxH);
  const clamp = vp.plugins?.get('clamp');
  scale = Math.max(scale, clamp instanceof SearchClamp ? clamp.frame(fitScale, inset) : fitScale);

  // worldContainer is at position (-world.minX, -world.minY) inside the
  // viewport, so a worldContainer-local point (cx, cy) lives at viewport
  // coord (cx - world.minX, cy - world.minY). vp.animate's `position` is in
  // viewport coords.
  const centerX = (minX + maxX) / 2 - world.minX - inset / (2 * scale);
  const centerY = (minY + maxY) / 2 - world.minY;
  vp.animate({
    position: { x: centerX, y: centerY },
    scale,
    time: reduceMotion ? 0 : 500,
    ease: 'easeInOutCubic',
  });
}
