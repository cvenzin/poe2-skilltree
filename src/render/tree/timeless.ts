import { Graphics, type Container } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import type { TreeData } from '../../data/types';
import type { AppState } from '../../state/store';
import { visiblePreview, jewelChanges, type JewelPreview } from '../../jewels/view';
import { RADIUS } from '../../jewels/calculator';
import { familyFor, type Family } from '../../jewels/plan';
import { ringRadiusForWrap } from './nodes';
import { previewIcon } from './jewelIcons';
import type { JewelLayer } from './jewelSocket';
import type { WorldSize } from './types';

const colors = { ht: 0x89e0e7, uh: 0xa5d96a };

/** Keep the bright line on the exact boundary. Eight small bronze fittings
 * echo the star or eye without putting a textured disc over the tree. */
function drawRadius(g: Graphics, x: number, y: number, family: Family, color: number) {
  g.circle(x, y, RADIUS).fill({ color, alpha: .04 }).stroke({ color, alpha: .82, width: 7 })
    .circle(x, y, RADIUS + 15).stroke({ color, alpha: .38, width: 3 });
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI * i / 4;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const point = (along: number, out: number) =>
      [x + cos * (RADIUS + out) - sin * along, y + sin * (RADIUS + out) + cos * along];
    const shape = (points: number[][]) => g.poly(points.flat());
    shape([point(-74, 7), point(-24, 19), point(0, 35), point(24, 19),
      point(74, 7), point(21, 0), point(0, -15), point(-21, 0)])
      .fill(0x292522).stroke({ color: 0xc39962, width: 3 });
    if (family === 'ht') {
      shape([point(-44, 8), point(-9, 15), point(0, 30), point(9, 15),
        point(44, 8), point(9, 3), point(0, -10), point(-9, 3)]).fill(color);
    } else {
      shape([point(-33, 8), point(0, 24), point(33, 8), point(0, -6)]).fill(color);
      shape([point(-7, 8), point(0, 26), point(7, 8), point(0, -8)]).fill(0x18201a);
    }
  }
}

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
  // Batch the socket with preview emblems, or with tree sprites when saved.
  // Keep the radius behind replacement emblems near the boundary.
  if (preview) layer.addChild(graphic);
  layer.placeSocket(family, x, y, active);
  if (!preview) layer.addChild(graphic);
  if (preview || s.hovered?.nodeKey === plan.socket) {
    drawRadius(graphic, x, y, family, color);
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
  return !!preview || s.hovered?.nodeKey === plan.socket;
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
