import { Sprite, Texture, type Container } from 'pixi.js';
import { iconFor, paintIcon } from '../../jewels/icons';
import type { Bonus } from '../../jewels/kalguur';

const textures = new WeakMap<Container, Map<string, Texture>>();

export function previewIcon(layer: Container, bonus: Bonus, x: number, y: number, size: number) {
  let cache = textures.get(layer);
  if (!cache) {
    const owned = new Map<string, Texture>();
    layer.once('destroyed', () => {
      for (const texture of owned.values()) texture.destroy(true);
      owned.clear();
    });
    textures.set(layer, owned);
    cache = owned;
  }
  const key = iconFor(bonus).shape;
  let texture = cache.get(key);
  if (!texture) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    paintIcon(canvas, bonus);
    texture = Texture.from(canvas, true);
    cache.set(key, texture);
  }
  const icon = new Sprite(texture);
  icon.anchor.set(.5);
  icon.position.set(x, y);
  icon.width = icon.height = size;
  layer.addChild(icon);
}
