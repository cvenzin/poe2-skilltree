import { Sprite, Texture, type Container } from 'pixi.js';
import { iconFor, paintIcon } from '../../jewels/icons';
import type { Bonus } from '../../jewels/kalguur';
import type { JewelLayer } from './jewelSocket';

const textures = new WeakMap<Container, Map<string, Texture>>();

export function previewIcon(layer: JewelLayer, bonus: Bonus, x: number, y: number, size: number) {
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
  const { shape: key, url } = iconFor(bonus);
  let texture = cache.get(key);
  if (!texture) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    if (!url) paintIcon(canvas, bonus);
    texture = Texture.from(canvas, true);
    texture.source.autoGenerateMipmaps = true;
    cache.set(key, texture);
    if (url) loadEffect(layer, texture, canvas, url);
  }
  const icon = new Sprite(texture);
  icon.anchor.set(.5);
  icon.position.set(x, y);
  icon.width = icon.height = size;
  layer.addChild(icon);
}

// One circular crop per game image, shared by every matching node in this scene.
function loadEffect(layer: JewelLayer, texture: Texture, canvas: HTMLCanvasElement, url: string) {
  const image = new Image();
  image.onload = () => {
    if (layer.destroyed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const r = canvas.width / 2;
    ctx.beginPath();
    ctx.arc(r, r, r, 0, 2 * Math.PI);
    ctx.clip();
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    texture.source.update();
    layer.requestRender();
  };
  image.src = url;
}
