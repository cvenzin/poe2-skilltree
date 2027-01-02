import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import type { Container } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import { normalizeTreeData } from '../src/data/normalize';
import type { RawTreeData } from '../src/data/types';
import { RADIUS } from '../src/jewels/calculator';
import { previewIcon } from '../src/render/tree/jewelIcons';
import type { JewelLayer } from '../src/render/tree/jewelSocket';
import { drawTimeless, frameJewel } from '../src/render/tree/timeless';
import { buildAllocation } from '../src/state/allocation';
import { useStore } from '../src/state/store';

vi.mock('pixi.js', () => ({
  Graphics: class {
    circle = vi.fn().mockReturnThis();
    poly = vi.fn().mockReturnThis();
    fill = vi.fn().mockReturnThis();
    stroke = vi.fn().mockReturnThis();
  },
}));
vi.mock('../src/render/tree/nodes', () => ({ ringRadiusForWrap: () => 60 }));
vi.mock('../src/render/tree/jewelIcons', () => ({ previewIcon: vi.fn() }));
const data = normalizeTreeData(JSON.parse(readFileSync('public/trees/1.0.1/data.json', 'utf8')) as RawTreeData, '1.0.1');
const state = useStore.getInitialState();
const jewel = { socket: '45196', seed: 955, leader: 'Medved' } as const;
const preview = { ...jewel, highlights: ['26479'], inspected: '26479', left: 408, bottom: 0, focus: 0 };
const wraps = new Map(['26479', '45751', '10500'].map(k => [k, { visible: k !== '10500' } as Container]));
const socket = data.nodes[jewel.socket]!;

it('omits absent plans and shows just a marker for an unallocated plan until hovered', () => {
  const addChild = vi.fn();
  const layer = { addChild, placeSocket: vi.fn() } as unknown as JewelLayer;
  expect(drawTimeless(layer, data, wraps, state)).toBe(false);
  expect(drawTimeless(layer, data, wraps, { ...state, jewel: { ...jewel, socket: 'missing' } })).toBe(false);
  expect(addChild).not.toHaveBeenCalled();
  expect(drawTimeless(layer, data, wraps, { ...state, jewel })).toBe(false);
  expect(layer.placeSocket).toHaveBeenCalledWith('ht', socket.x, socket.y, false, false);
  expect(addChild.mock.calls[0]![0].circle).not.toHaveBeenCalled();
  const hovered = { nodeKey: jewel.socket, clientX: 0, clientY: 0 };
  expect(drawTimeless(layer, data, wraps, { ...state, jewel, hovered })).toBe(true);
  expect(addChild.mock.calls[1]![0].circle).toHaveBeenCalledWith(socket.x, socket.y, RADIUS);
});

it('shows only visible changes and reserves double rings and inspection for the preview', () => {
  const addChild = vi.fn();
  const layer = { addChild, placeSocket: vi.fn() } as unknown as JewelLayer;
  const allocation = buildAllocation([jewel.socket], [], []);
  expect(drawTimeless(layer, data, wraps, { ...state, jewel, allocation })).toBe(false);
  expect(addChild.mock.calls[0]![0].circle).toHaveBeenCalledTimes(2);
  expect(previewIcon).not.toHaveBeenCalled();
  expect(drawTimeless(layer, data, wraps, { ...state, jewelPreview: preview })).toBe(true);
  const { circle } = addChild.mock.calls[1]![0];
  expect(circle).toHaveBeenCalledTimes(5);
  expect(layer.placeSocket).toHaveBeenLastCalledWith('ht', socket.x, socket.y, true, true);
  expect(previewIcon).toHaveBeenCalledTimes(2);
  const node = data.nodes['26479']!;
  for (const r of [66, 89, 102]) expect(circle).toHaveBeenCalledWith(node.x, node.y, r);
});

it('locates targets before the user enters a seed', () => {
  const addChild = vi.fn();
  const jewelPreview = { ...preview, seed: undefined, target: '26479', pins: ['45751'], highlights: [] };
  const layer = { addChild, placeSocket: vi.fn() } as unknown as JewelLayer;
  drawTimeless(layer, data, wraps, { ...state, jewelPreview });
  expect(addChild.mock.calls[0]![0].circle).toHaveBeenCalledTimes(3);
});

it('centres the radius in the remaining space on desktop and mobile, respecting reduced motion', () => {
  const animate = vi.fn(), remove = vi.fn();
  const vp = { screenWidth: 1280, screenHeight: 800, animate, plugins: { remove } } as unknown as Viewport;
  const world = { minX: -10000, minY: -10000, width: 20000, height: 20000 };
  frameJewel(vp, world, data, { ...preview, socket: 'missing' }, false);
  expect(animate).not.toHaveBeenCalled();
  for (const mobile of [true, false]) {
    const left = mobile ? 0 : 408, bottom = mobile ? 500 : 0;
    frameJewel(vp, world, data, { ...preview, left, bottom }, mobile);
    const { scale, position, time } = animate.mock.lastCall![0];
    expect(remove).toHaveBeenCalledWith('animate');
    expect(time).toBe(mobile ? 0 : 320);
    expect(2 * RADIUS * scale).toBeLessThan(800 - bottom);
    expect((socket.x! - world.minX - position.x) * scale).toBeCloseTo(left / 2);
    expect((socket.y! - world.minY - position.y) * scale).toBeCloseTo(-bottom / 2);
  }
});
