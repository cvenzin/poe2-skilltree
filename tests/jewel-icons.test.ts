import { afterEach, expect, it, vi } from 'vitest';
import { Texture, type Container } from 'pixi.js';
import { iconFor, paintIcon } from '../src/jewels/icons';
import { families } from '../src/jewels/plan';
import { previewIcon } from '../src/render/tree/jewelIcons';

vi.mock('pixi.js', () => ({
  Texture: { from: vi.fn(() => ({ destroy: vi.fn() })) },
  Sprite: class {
    anchor = { set: vi.fn() };
    position = { set: vi.fn() };
  },
}));

afterEach(() => vi.unstubAllGlobals());

it('gives each 1.0.1 replacement a distinct silhouette and texture cache key', () => {
  const icons = Object.values(families)
    .flatMap(f => [...f.notables, ...Object.values(f.keystones)]).map(iconFor);
  expect(icons).toHaveLength(74);
  expect(new Set(icons.map(i => i.shape))).toHaveLength(74);
  expect(new Set(icons.map(i => i.path))).toHaveLength(74);
  expect(icons.some(i => i.shape === 'star')).toBe(false);
});

it('uses a named symbol before falling back to the stat or a general star', () => {
  expect(iconFor({ name: 'Scorched Earth', stats: ['Life'] }).shape).toBe('flame');
  expect(iconFor({ name: 'Unknown', stats: ['Mana'] }).shape).toBe('moon');
  expect(iconFor({ name: 'Unknown', stats: [] }).shape).toBe('star');
  const missing = { getContext: () => null } as unknown as HTMLCanvasElement;
  expect(() => paintIcon(missing, { name: 'Unknown', stats: [] })).not.toThrow();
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
  const layer = { once, addChild } as unknown as Container;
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
