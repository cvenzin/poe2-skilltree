import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { Texture } from 'pixi.js';
import { iconFor, paintIcon } from '../src/jewels/icons';
import { families } from '../src/jewels/plan';
import { overrides } from '../src/jewels/overrideData';
import { smallTribute } from '../src/jewels/abyss';
import { previewIcon } from '../src/render/tree/jewelIcons';
import type { JewelLayer } from '../src/render/tree/jewelSocket';

vi.mock('pixi.js', () => ({
  Texture: { from: vi.fn(() => ({ destroy: vi.fn(), source: { update: vi.fn() } })) },
  Sprite: class {
    anchor = { set: vi.fn() };
    position = { set: vi.fn() };
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it('uses eight bundled keystone images and keeps all 66 notable silhouettes distinct', () => {
  const notables = Object.values(families).flatMap(f => f.notables.map(iconFor));
  const keystones = Object.values(families).flatMap(f => Object.values(f.keystones).map(iconFor));
  expect(new Set([...notables, ...keystones].map(icon => icon.shape))).toHaveLength(74);
  expect(new Set(notables.map(icon => icon.path))).toHaveLength(66);
  expect(notables.every(icon => icon.path && icon.shape !== 'star')).toBe(true);
  expect(keystones).toHaveLength(8);
  for (const { url } of keystones) {
    expect(url).toMatch(/^\/jewels\/effects\/\w+\.webp$/);
    expect(readFileSync('public' + url).toString('ascii', 8, 12)).toBe('WEBP');
  }
  expect(iconFor(families.ht.keystones.Medved).url).toContain('KalguuranDexKeystone');
  expect(iconFor(families.uh.keystones.Amanamu).url).toContain('AmanamusDefiance');
});

it('keeps separate planner markers for Tribute and desecrated effects', () => {
  expect(iconFor(overrides[0]!).shape).toBe('desecrated');
  expect(iconFor(smallTribute).shape).toBe('offering');
  expect(iconFor({ name: 'Unknown', stats: ['Mana'] }).shape).toBe('moon');
  expect(iconFor({ name: 'Unknown', stats: [] }).shape).toBe('star');
  const missing = { getContext: () => null } as unknown as HTMLCanvasElement;
  expect(() => paintIcon(missing, smallTribute)).not.toThrow();
});

it('shares one texture per game image, releases it on teardown and ignores later loads', () => {
  const images: { src: string; onload: () => void }[] = [];
  vi.stubGlobal('Image', class {
    src = '';
    onload = vi.fn();
    constructor() { images.push(this); }
  });
  const ctx = { beginPath: vi.fn(), arc: vi.fn(), clip: vi.fn(), drawImage: vi.fn() };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
  const once = vi.fn(), addChild = vi.fn(), requestRender = vi.fn();
  const scene = { once, addChild, requestRender, destroyed: false };
  const layer = scene as unknown as JewelLayer;
  for (const name of ['Black Scythe Training', 'Black Scythe Training', 'Circular Teachings', 'Sacrifice of Flesh']) {
    previewIcon(layer, { name, stats: [] }, 20, 10, 50);
  }
  expect(once).toHaveBeenCalledExactlyOnceWith('destroyed', expect.any(Function));
  expect(addChild).toHaveBeenCalledTimes(4);
  expect(addChild.mock.calls[0]![0]).toMatchObject({ width: 50, height: 50 });
  expect(images.map(img => img.src.split('/').pop())).toEqual([
    'KalguuranStrKeystone.webp', 'KalguuranDexKeystone.webp', 'AmanamusDefiance.webp',
  ]);
  expect(Texture.from).toHaveBeenCalledTimes(3);
  images[0]!.onload();
  expect(requestRender).toHaveBeenCalledOnce();
  scene.destroyed = true;
  once.mock.calls[0]![1]();
  images[1]!.onload();
  expect(ctx.drawImage).toHaveBeenCalledOnce();
  for (const result of vi.mocked(Texture.from).mock.results) {
    expect(result.value.destroy).toHaveBeenCalledExactlyOnceWith(true);
  }
});

it('caches painted motifs in their own scene and frees all textures on destruction', () => {
  const gradient = () => ({ addColorStop: vi.fn() });
  const ctx = {
    createLinearGradient: gradient, createRadialGradient: gradient, save: vi.fn(), restore: vi.fn(),
    clearRect: vi.fn(), translate: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(), scale: vi.fn(), stroke: vi.fn(),
  };
  vi.stubGlobal('Path2D', class {});
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
  const once = vi.fn(), addChild = vi.fn();
  const layer = { once, addChild } as unknown as JewelLayer;
  for (const name of ['Scorched Earth', 'Firedancer', 'Scorched Earth', 'Unfiltered Brutality']) {
    previewIcon(layer, { name, stats: [] }, 20, 10, 50);
  }
  expect(once).toHaveBeenCalledExactlyOnceWith('destroyed', expect.any(Function));
  expect(addChild).toHaveBeenCalledTimes(4);
  expect(addChild.mock.calls[0]![0]).toMatchObject({ width: 50, height: 50 });
  expect(ctx.restore).toHaveBeenCalledTimes(3);
  expect(Texture.from).toHaveBeenCalledTimes(3);
  once.mock.calls[0]![1]();
  for (const result of vi.mocked(Texture.from).mock.results) {
    expect(result.value.destroy).toHaveBeenCalledExactlyOnceWith(true);
  }
});
