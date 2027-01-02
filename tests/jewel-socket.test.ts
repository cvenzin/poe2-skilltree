import { Sprite, Texture } from 'pixi.js';
import { afterEach, expect, it, vi } from 'vitest';
import { createJewelLayer } from '../src/render/tree/jewelSocket';
import { destroyChildren } from '../src/render/tree/nodes';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup() {
  const images: { src: string; onload: () => void }[] = [];
  vi.stubGlobal('Image', class {
    src = '';
    onload = vi.fn();
    constructor() { images.push(this); }
  });
  const drawImage = vi.fn();
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ drawImage }) }) });
  vi.spyOn(Texture, 'from').mockImplementation(() => new Texture());
  const render = vi.fn();
  const layer = createJewelLayer(render);
  return { layer, render, images, drawImage };
}

it('keeps the compact marker until zoomed in, then reuses and frees the detailed art', () => {
  const { layer, render, images, drawImage } = setup();
  layer.placeSocket('ht', 123, 456, false);
  const compact = layer.children[0]!;
  layer.updateSocketZoom(.1);
  expect(images).toHaveLength(0);
  layer.updateSocketZoom(.3);
  expect(images[0]!.src).toMatch(/jewels\/heroic-tragedy.svg$/);
  expect(compact.visible).toBe(true);
  images[0]!.onload();
  expect(render).toHaveBeenCalledOnce();
  const detail = layer.children[0] as Sprite;
  expect(detail).toBeInstanceOf(Sprite);
  expect(detail.position.x).toBe(123);
  expect(detail.position.y).toBe(456);
  expect(detail.alpha).toBe(compact.alpha);
  expect(detail.alpha).toBeLessThan(1);
  expect(compact.visible).toBe(false);
  const texture = detail.texture;
  layer.updateSocketZoom(.1);
  expect(compact.visible).toBe(true);
  expect(detail.visible).toBe(false);
  layer.updateSocketZoom(.2);
  expect(detail.visible).toBe(true);
  destroyChildren(layer);
  layer.placeSocket('ht', 0, 0, true);
  expect((layer.children[0] as Sprite).texture).toBe(texture);
  expect(layer.children[0]!.alpha).toBe(1);
  expect(drawImage).toHaveBeenCalledOnce();
  expect(images).toHaveLength(1);
  layer.destroy({ children: true });
  expect(texture.destroyed).toBe(true);
});

it('ignores stale image completions after switching families or destroying the scene', () => {
  const { layer, images, render, drawImage } = setup();
  layer.updateSocketZoom(.3);
  layer.placeSocket('ht', 0, 0, true);
  destroyChildren(layer);
  layer.placeSocket('uh', 0, 0, true);
  expect(images[1]!.src).toMatch(/jewels\/undying-hate.svg$/);
  images[0]!.onload();
  expect(layer.children).toHaveLength(1);
  expect(layer.children[0]!.visible).toBe(true);
  layer.destroy({ children: true });
  images[1]!.onload();
  expect(render).not.toHaveBeenCalled();
  expect(drawImage).toHaveBeenCalledOnce();
});
