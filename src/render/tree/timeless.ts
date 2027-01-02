import { Graphics, type Container } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import type { TreeData } from '../../data/types';
import type { AppState } from '../../state/store';
import { visiblePreview, jewelChanges, type JewelPreview } from '../../jewels/view';
import { RADIUS } from '../../jewels/calculator';
import { familyFor } from '../../jewels/plan';
import { ringRadiusForWrap } from './nodes';
import { previewIcon } from './jewelIcons';
import type { JewelLayer } from './jewelSocket';
import type { WorldSize } from './types';

const colors = { ht: 0x73c5ff, uh: 0xa5d96a };

export function drawTimeless(layer: JewelLayer, data: TreeData, wraps: ReadonlyMap<string, Container>, s: AppState) {
  const plan = s.jewelPreview ?? s.jewel;
  if (!plan) return false;
  const socket = data.nodes[plan.socket];
  if (!socket || socket.x == null || socket.y == null) return false;
  const { x, y } = socket;
  const preview = visiblePreview(s.jewelPreview);
  const changes = jewelChanges(s, data);
  const graphic = new Graphics();
  const active = !!preview || s.allocation.shared.has(plan.socket);
  const family = familyFor(plan.leader);
  const color = active ? colors[family] : 0xbda070;
  const showRadius = !!preview || s.hovered?.nodeKey === plan.socket;
  layer.placeSocket(family, x, y, active, showRadius);
  layer.addChild(graphic);
  if (showRadius) {
    // Keep the exact cutoff readable at any zoom while the ring textures load.
    graphic.circle(x, y, RADIUS).stroke({ color, alpha: .72, width: 5 });
  }
  if (active) {
    // Positions are visible even before the first roll. Reserve gold for verified matches.
    const targets = new Set(preview?.pins);
    if (preview?.target) targets.add(preview.target);
    for (const key of targets) {
      if (preview?.highlights.includes(key)) continue;
      const n = data.nodes[key], wrap = wraps.get(key);
      if (wrap?.visible && n?.x != null && n.y != null) {
        graphic.circle(n.x, n.y, ringRadiusForWrap(wrap) + 26).stroke({ color: 0xffefca, width: 9 });
      }
    }
    for (const [key, bonus] of changes) {
      // Keep travel and small passive changes unobtrusive on busy paths.
      const n = data.nodes[key];
      if (!n?.isNotable && !n?.isKeystone && preview?.inspected !== key) continue;
      const wrap = wraps.get(key);
      if (!wrap?.visible || n?.x == null || n.y == null) continue;
      const highlight = preview?.highlights.includes(key);
      if (preview?.inspected === key) {
        graphic.circle(n.x, n.y, ringRadiusForWrap(wrap) + 42)
          .fill({ color: 0xffefca, alpha: .15 }).stroke({ color: 0xffefca, width: 10 });
      }
      const radius = ringRadiusForWrap(wrap) + 6;
      if (preview) previewIcon(layer, bonus, n.x, n.y, (radius - 10) * 2);
      graphic.circle(n.x, n.y, radius).stroke({
        color: highlight ? 0xffcf69 : color, width: highlight ? 16 : preview ? 9 : 5, alpha: preview ? 1 : .8,
      });
      if (highlight) graphic.circle(n.x, n.y, radius + 23).stroke({ color: 0xffcf69, width: 5 });
    }
  }
  return showRadius;
}

/** Fit the whole circle above the sheet or alongside the desktop panel. */
export function frameJewel(vp: Viewport, world: WorldSize, data: TreeData, view: JewelPreview, reduceMotion: boolean) {
  const n = data.nodes[view.socket];
  if (n?.x == null || n.y == null) return;
  const space = Math.min(vp.screenWidth - view.left, vp.screenHeight - view.bottom);
  const scale = Math.max(100, space) / (RADIUS * 2.35);
  vp.plugins.remove('animate');
  vp.animate({ scale, time: reduceMotion ? 0 : 320, ease: 'easeInOutCubic',
    position: { x: n.x - world.minX - view.left / (2 * scale), y: n.y - world.minY + view.bottom / (2 * scale) } });
}
