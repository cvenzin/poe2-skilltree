import { Container, Graphics } from 'pixi.js';
import { drawTimeless } from './timeless';
import type { JewelLayer } from './jewelSocket';
import { useStore } from '../../state/store';
import type { TreeData } from '../../data/types';
import type { PathingContext } from '../../interaction/pathingContext';
import { entwinedRadius, passiveRadii } from '../../interaction/pathing';
import { destroyChildren, ringRadiusForWrap } from './nodes';

/** PoE 2 jewel radii multiplied by the 1.2 passive-tree distance multiplier.
 *  The export doesn't identify the equipped jewel, so show all three tiers.
 *  Each tier gets its own colour so the player can read which radius covers
 *  which nearby nodes. */
const JEWEL_RING_SMALL_COLOR = 0x80ffc0;

const JEWEL_RING_MEDIUM_COLOR = 0xa0e0ff;

const JEWEL_RING_LARGE_COLOR = 0xff90b0;

const KEYSTONE_RING_COLOR = 0xffd66a;

const ENTWINED_RING_COLOR = 0xc060ff;

/** Ordinary passive hovers don't affect the radius of a saved jewel. */
export function hoverRadiusKey(key: string | undefined, data: TreeData, pathing: PathingContext | null) {
  const node = key ? data.nodes[key] : undefined;
  if (!node || node.isBlighted) return;
  return node.isJewelSocket || (node.isKeystone && pathing?.entwinedActive) ? key : undefined;
}

function addRadiusRing(
  layer: Container,
  centre: { x: number; y: number },
  radius: number,
  color: number,
): void {
  const ring = new Graphics()
    .circle(centre.x, centre.y, radius)
    .stroke({ color, width: 4, alpha: 0.6 });
  ring.eventMode = 'none';
  layer.addChild(ring);
}

/**
 * Draw the radius preview around a hovered jewel socket. When the socket has
 * `keystonesInRadius`, also draw a small ring around each affected keystone
 * so the player sees what would be triggered by socketing a jewel here.
 *
 * Position via `worldContainer.toLocal(wrap.getGlobalPosition())` so the
 * overlay works uniformly for main-tree and ascendancy-overlay nodes.
 * Cleared whenever a non-socket node is hovered (or hover ends).
 */
export function applyJewelOverlay(
  hovered: { nodeKey: string } | null,
  data: TreeData,
  wraps: ReadonlyMap<string, Container>,
  layer: JewelLayer,
  worldContainer: Container,
  pathing: PathingContext | null,
): void {
  destroyChildren(layer);
  if (drawTimeless(layer, data, wraps, useStore.getState()) || !hovered) return;
  const node = data.nodes[hovered.nodeKey];
  if (!node || node.isBlighted) return;
  const wrap = wraps.get(hovered.nodeKey);
  if (!wrap) return;
  // Hovering any keystone previews the range for disconnected allocation.
  if (node.isKeystone && pathing?.entwinedActive) {
    const pos = worldContainer.toLocal(wrap.getGlobalPosition());
    const ring = new Graphics()
      .circle(pos.x, pos.y, entwinedRadius(data))
      .stroke({ color: ENTWINED_RING_COLOR, width: 4, alpha: 0.55 });
    ring.eventMode = 'none';
    layer.addChild(ring);
    return;
  }

  if (!node.isJewelSocket) return;

  const radii = passiveRadii(data);
  const pos = worldContainer.toLocal(wrap.getGlobalPosition());

  // Draw Large first so the inner rings paint on top — useful when one
  // tier's stroke happens to overlap a notable/keystone the player is reading.
  addRadiusRing(layer, pos, radii.large, JEWEL_RING_LARGE_COLOR);
  addRadiusRing(layer, pos, radii.medium, JEWEL_RING_MEDIUM_COLOR);
  addRadiusRing(layer, pos, radii.small, JEWEL_RING_SMALL_COLOR);

  if (!node.keystonesInRadius) return;
  for (const skillId of node.keystonesInRadius) {
    const key = data.nodeBySkillId.get(skillId);
    if (!key) continue;
    const kWrap = wraps.get(key);
    if (!kWrap) continue;
    if (!kWrap.visible) continue; // skip constraint-hidden keystones

    const kPos = worldContainer.toLocal(kWrap.getGlobalPosition());
    const highlight = new Graphics()
      .circle(kPos.x, kPos.y, ringRadiusForWrap(kWrap))
      .stroke({ color: KEYSTONE_RING_COLOR, width: 6, alpha: 0.95 });
    highlight.eventMode = 'none';
    layer.addChild(highlight);
  }
}
