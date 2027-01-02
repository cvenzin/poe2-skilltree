import { afterEach, expect, it, vi } from 'vitest';
import { useStore } from '../src/state/store';
import { observeJewelPanel } from '../src/ui/jewels/observeJewelPanel';

afterEach(() => {
  vi.unstubAllGlobals();
  useStore.setState(useStore.getInitialState(), true);
});

it('frames before observation, skips duplicate notifications and cleans up on remount', () => {
  const phone = { matches: false };
  const viewport = Object.assign(new EventTarget(), { innerHeight: 800, matchMedia: () => phone });
  vi.stubGlobal('window', viewport);
  const disconnect = vi.fn();
  const observe = vi.fn(() => useStore.getState().jewelPreview);
  let notify!: () => void;
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { notify = callback; }
    observe = observe;
    disconnect = disconnect;
  });
  const bounds = { right: 408, top: 16 };
  const panel = { getBoundingClientRect: () => bounds } as HTMLElement;
  useStore.setState({ jewelPreview: {
    socket: '45196', seed: 955, leader: 'Medved', highlights: [], focus: 0, left: 0, bottom: 0,
  } });
  const current = () => useStore.getState().jewelPreview;
  const cleanup = observeJewelPanel(panel);
  const initial = current();
  expect(observe).toHaveReturnedWith(expect.objectContaining({ left: 408, bottom: 0 }));
  cleanup();
  const stop = observeJewelPanel(panel);
  notify();
  viewport.dispatchEvent(new Event('resize'));
  expect(current()).toBe(initial);

  phone.matches = true;
  bounds.top = 290;
  viewport.dispatchEvent(new Event('resize'));
  const rotated = current();
  expect(rotated).toMatchObject({ left: 0, bottom: 510, seed: 955 });
  notify();
  expect(current()).toBe(rotated);
  bounds.top = 750;
  notify();
  const folded = current();
  expect(folded).toMatchObject({ left: 0, bottom: 50 });
  stop();
  expect(disconnect).toHaveBeenCalledTimes(2);
  viewport.innerHeight = 900;
  viewport.dispatchEvent(new Event('resize'));
  expect(current()).toBe(folded);
});
