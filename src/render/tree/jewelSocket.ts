import { Container, Sprite, Texture } from 'pixi.js';
import type { AtlasBundle } from '../atlas';
import type { Family } from '../../jewels/plan';
import { RADIUS } from '../../jewels/calculator';

// DDS padding is asymmetric. Anchor the visible stone in the gold frame's
// 92-unit opening, preserving the socket sprite's orientation and aspect.
const sockets = {
  ht: { name: 'heroic-tragedy', x: 77 / 160, y: 77 / 164, scale: 1 },
  uh: { name: 'undying-hate', x: 104 / 216, y: 104 / 216, scale: 92 / 128 },
};

// Align the outer stroke with the cutoff, accounting for texture padding.
const rings = {
  ht: { names: ['kalguur-ring-1', 'kalguur-ring-2'], anchor: 281.5 / 572, radius: 278 },
  uh: { names: ['abyss-ring', 'abyss-ring'], anchor: 345.5 / 692, radius: 345 },
};

export function createJewelLayer(atlases: Pick<AtlasBundle, 'atlases'>, requestRender: () => void) {
  const layer = new Container();
  layer.eventMode = 'none';
  const textures = new Map<string, Texture>();
  const pending = new Map<string, Sprite[]>();
  layer.once('destroyed', () => {
    pending.clear();
    for (const texture of textures.values()) texture.destroy(true);
    textures.clear();
  });

  // Share a single request across blend passes and socket changes.
  function addArt(parent: Container, name: string) {
    const ready = textures.get(name);
    const sprite = parent.addChild(new Sprite(ready));
    sprite.anchor.set(.5);
    if (ready) return sprite;
    const loading = pending.get(name);
    if (loading) {
      loading.push(sprite);
      return sprite;
    }
    pending.set(name, [sprite]);

    const image = new Image();
    image.onload = () => {
      const targets = pending.get(name);
      if (!targets) return;
      pending.delete(name);
      const texture = Texture.from(image, true);
      texture.source.autoGenerateMipmaps = true;
      textures.set(name, texture);
      const live = targets.filter(sprite => !sprite.destroyed);
      if (!live.length) return;
      for (const target of live) target.texture = texture;
      requestRender();
    };
    image.onerror = () => pending.delete(name);
    image.src = `${import.meta.env.BASE_URL}jewels/tree/${name}.webp`;
    return sprite;
  }

  return Object.assign(layer, {
    requestRender,
    placeSocket(family: Family, x: number, y: number, active: boolean, showRadius: boolean) {
      const placement = layer.addChild(new Container());
      placement.position.set(x, y);
      placement.alpha = active ? 1 : .45;
      const aura = placement.addChild(new Container());
      if (active && family === 'uh') {
        // A second green pass brightens the game's runes around the eye.
        for (const tint of [0xffffff, 0x48ffff]) {
          const halo = addArt(aura, 'abyss-halo');
          halo.scale.set(.62);
          halo.blendMode = 'add';
          halo.tint = tint;
        }
      }
      if (showRadius) {
        const { names, anchor, radius } = rings[family];
        for (const [index, name] of names.entries()) {
          const ring = addArt(aura, name);
          ring.anchor.set(anchor);
          ring.scale.set(RADIUS / radius);
          ring.blendMode = 'add';
          // Both Abyss slots use the same texture. Stagger the glyphs
          // around the circumference while keeping both strokes concentric.
          if (family === 'uh' && index === 1) {
            ring.angle = 90;
            ring.alpha = .65;
          }
        }
      }

      const frame = atlases.atlases.get('frame')?.textures.get('frame:JewelFrameAllocated');
      if (!frame) return;
      placement.addChild(new Sprite(frame)).anchor.set(.5);
      const stone = sockets[family];
      const jewel = addArt(placement, stone.name);
      jewel.anchor.set(stone.x, stone.y);
      jewel.scale.set(stone.scale);
    },
  });
}

export type JewelLayer = ReturnType<typeof createJewelLayer>;
