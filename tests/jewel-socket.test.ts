import { readFileSync } from 'node:fs';
import { Rectangle, Sprite, Texture } from 'pixi.js';
import { afterEach, expect, it, vi } from 'vitest';
import type { AtlasJson } from '../src/render/atlas';
import { createJewelLayer } from '../src/render/tree/jewelSocket';
import { destroyChildren } from '../src/render/tree/nodes';
import { RADIUS } from '../src/jewels/calculator';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup() {
  const render = vi.fn();
  const images: { src: string; onload: () => void; onerror: () => void }[] = [];
  vi.stubGlobal('Image', class {
    src = '';
    onload = vi.fn();
    onerror = vi.fn();
    constructor() { images.push(this); }
  });
  const from = vi.spyOn(Texture, 'from').mockImplementation(image => new Texture({ label: (image as HTMLImageElement).src }));
  const { frames } = JSON.parse(readFileSync('public/trees/1.0.1/assets/frame.json', 'utf8')) as AtlasJson;
  const { w, h } = frames['frame:JewelFrameAllocated']!.frame;
  const frame = new Texture({ orig: new Rectangle(0, 0, w * 2, h * 2) });
  const textures = new Map([['frame:JewelFrameAllocated', frame]]);
  const atlases = new Map([['frame', { name: 'frame', imageUrl: '', textures }]]);
  const layer = createJewelLayer({ atlases }, render);
  return { frame, layer, render, images, from };
}

it.each([
  ['ht', 'heroic-tragedy', ['kalguur-ring-1', 'kalguur-ring-2'], 278],
  ['uh', 'undying-hate', ['abyss-ring'], 345],
] as const)('fits the %s socket sprite in its gold frame and aligns the original rings', (family, item, rings, radius) => {
  const { frame, layer, render, images, from } = setup();
  layer.placeSocket(family, 123, 456, true, true);
  const placement = layer.children[0]!;
  expect(placement.position).toMatchObject({ x: 123, y: 456 });
  expect((placement.children[1] as Sprite).texture).toBe(frame);
  expect(frame.width).toBe(152);
  const paths = [...(family === 'uh' ? ['abyss-halo'] : []), ...rings, item].map(name => '/jewels/tree/' + name + '.webp');
  expect(images.map(image => image.src)).toEqual(paths);
  for (const image of [...images].reverse()) {
    expect(readFileSync('public' + image.src).toString('ascii', 8, 12)).toBe('WEBP');
    image.onload();
  }
  expect(render).toHaveBeenCalledTimes(paths.length);
  const jewel = placement.children[2] as Sprite;
  expect(jewel.texture.label).toBe(paths.at(-1));
  expect(jewel.scale.x).toBe(jewel.scale.y);
  expect(jewel.angle).toBe(0);
  const aura = placement.children[0]!.children as Sprite[];
  expect([...new Set(aura.map(s => s.texture.label))]).toEqual(paths.slice(0, -1));
  expect(aura).toHaveLength(family === 'uh' ? 4 : 2);
  if (family === 'uh') {
    expect(aura[0]!.texture).toBe(aura[1]!.texture);
    expect(aura[2]!.texture).toBe(aura[3]!.texture);
    expect(aura[3]!.angle).toBeCloseTo(90);
  }
  for (const ring of aura.slice(-2)) {
    expect(ring.scale.x * radius).toBeCloseTo(RADIUS);
    expect(ring.blendMode).toBe('add');
  }
  const texture = jewel.texture;
  destroyChildren(layer);
  layer.placeSocket(family, 0, 0, true, false);
  const saved = layer.children[0]!;
  expect(saved.children[0]!.children).toHaveLength(family === 'uh' ? 2 : 0);
  expect((saved.children[2] as Sprite).texture).toBe(texture);
  expect(images).toHaveLength(paths.length);
  layer.destroy({ children: true });
  for (const result of from.mock.results) expect(result.value.destroyed).toBe(true);
  expect(frame.destroyed).toBe(false);
});

it('reuses an in-flight request when a dormant jewel moves and ignores late loads after teardown', () => {
  const { layer, render, images, from } = setup();
  layer.placeSocket('uh', 0, 0, false, false);
  expect(layer.children[0]!.alpha).toBeCloseTo(.45);
  expect(images).toHaveLength(1);
  destroyChildren(layer);
  layer.placeSocket('uh', 10, 10, true, true);
  expect(images).toHaveLength(3);
  images[0]!.onload();
  expect((layer.children[0]!.children[2] as Sprite).texture.label).toBe(images[0]!.src);
  destroyChildren(layer);
  images[1]!.onload();
  expect(render).toHaveBeenCalledOnce();
  layer.destroy({ children: true });
  images[2]!.onload();
  expect(from).toHaveBeenCalledTimes(2);
  expect(render).toHaveBeenCalledOnce();
});

it('keeps the gold frame on failure and retries on the next placement', () => {
  const { frame, layer, render, images } = setup();
  layer.placeSocket('ht', 0, 0, true, false);
  images[0]!.onerror();
  expect((layer.children[0]!.children[1] as Sprite).texture).toBe(frame);
  expect(render).not.toHaveBeenCalled();
  destroyChildren(layer);
  layer.placeSocket('ht', 0, 0, true, false);
  images[1]!.onload();
  expect(render).toHaveBeenCalledOnce();
  layer.destroy({ children: true });
});
