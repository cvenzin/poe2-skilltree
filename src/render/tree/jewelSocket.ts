import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { jewelArtUrl, type Family } from '../../jewels/plan';

const SIZE = 164;
const DETAIL_PX = 26;

/** A bold silhouette for the overview, phone framing and the first frame
 * while the detailed SVG is loading. Keep the size fixed in tree units. */
function compactSocket(family: Family) {
  const g = new Graphics();
  if (family === 'ht') {
    g.poly([-80,-51, 0,-18, 80,-51, 58,22, 0,79, -58,22]).fill(0xd9a45f)
      .circle(0, 0, 60).fill(0x154a9b).stroke({ color: 0xffdf94, width: 8 })
      .poly([0,-70, 17,-17, 66,0, 17,17, 0,70, -17,17, -66,0, -17,-17]).fill(0xe7ffff);
  } else {
    g.poly([-79,-65, 0,-29, 79,-65, 66,23, 0,75, -66,23]).fill(0x795c44)
      .poly([-78,-19, 0,-51, 78,-19, 51,26, 0,56, -51,26]).fill(0x152321)
      .poly([-68,-11, 0,-40, 68,-11, 0,45]).fill(0xb6f665)
      .poly([0,-46, 18,0, 0,49, -18,0]).fill(0x130d1d);
  }
  return g;
}

/** One pair of lazily rasterized panel illustrations per scene. Zoom changes
 * swap the visible marker only at the detail threshold, without rebuilding rings. */
export function createJewelLayer(requestRender: () => void) {
  const layer = new Container();
  layer.eventMode = 'none';
  const textures = new Map<Family, Texture | null>();
  let current: { family: Family; compact: Graphics; detail?: Sprite } | undefined;
  let large = false;
  layer.once('destroyed', () => {
    for (const texture of textures.values()) texture?.destroy(true);
    textures.clear();
    current = undefined;
  });

  function refresh() {
    if (!current || current.compact.destroyed) return;
    const { compact, family } = current;
    if (large) load(family);
    const texture = textures.get(family);
    if (large && texture && !current.detail) {
      const sprite = new Sprite(texture);
      sprite.anchor.set(.5);
      sprite.position.copyFrom(compact.position);
      sprite.width = sprite.height = SIZE;
      sprite.alpha = compact.alpha;
      current.detail = layer.addChildAt(sprite, layer.getChildIndex(compact));
    }
    if (current.detail) current.detail.visible = large;
    compact.visible = !large || !current.detail;
  }

  function load(family: Family) {
    if (textures.has(family) || typeof Image === 'undefined') return;
    textures.set(family, null);
    const image = new Image();
    image.onload = () => {
      if (layer.destroyed) return;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(image, 0, 0, 256, 256);
      // Preserve the fine metalwork when a 256px image is drawn at 26–50px.
      const texture = Texture.from(canvas, true);
      texture.source.autoGenerateMipmaps = true;
      textures.set(family, texture);
      if (current?.family === family && !current.compact.destroyed && large) {
        refresh();
        requestRender();
      }
    };
    image.src = jewelArtUrl(family);
  }

  return Object.assign(layer, {
    placeSocket(family: Family, x: number, y: number, active: boolean) {
      const compact = layer.addChild(compactSocket(family));
      compact.position.set(x, y);
      compact.alpha = active ? 1 : .45;
      current = { family, compact };
      refresh();
    },
    updateSocketZoom(scale: number) {
      const detail = scale * SIZE >= DETAIL_PX;
      if (large === detail) return;
      large = detail;
      refresh();
    },
  });
}

export type JewelLayer = ReturnType<typeof createJewelLayer>;
