import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useKeyboardShortcuts } from '../src/ui/useKeyboardShortcuts';
import { useStore } from '../src/state/store';
import { buildAllocation } from '../src/state/allocation';
import { makeTree } from './fixtures/tree';

// Mount just the global listener. Key events go through the real store actions.
let unmount: () => void;
vi.mock('react', async original => ({
  ...await original<typeof import('react')>(),
  useEffect: (mount: () => () => void) => { unmount = mount(); },
}));

class FocusTarget {
  readonly tagName: string;
  readonly isContentEditable: boolean;
  constructor(tagName: string, isContentEditable = false) {
    this.tagName = tagName;
    this.isContentEditable = isContentEditable;
  }
}

function press(key: string, modifiers: KeyboardEventInit = {}, target = new FocusTarget('CANVAS')) {
  const event = Object.assign(new Event('keydown', { cancelable: true }), { key, ...modifiers });
  Object.defineProperty(event, 'target', { value: target });
  window.dispatchEvent(event);
  return event;
}

const data = makeTree({ '6': { isJewelSocket: true } });
const path = buildAllocation(['2', '3'], [], []);
beforeEach(() => {
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('HTMLElement', FocusTarget);
  useStore.setState(useStore.getInitialState(), true);
  useStore.setState({ className: 'Witch', activeVersion: 'test',
    status: { kind: 'ready', version: 'test', data, atlases: null! } });
  useStore.getState().commitAllocation(path);
  useKeyboardShortcuts();
});

afterEach(() => {
  unmount();
  vi.unstubAllGlobals();
});

it('resets a small path in one undoable edit and leaves browser reload alone', () => {
  expect(press('r', { ctrlKey: true }).defaultPrevented).toBe(false);
  expect(useStore.getState().allocation).toEqual(path);
  expect(press('r').defaultPrevented).toBe(true);
  expect(useStore.getState().allocation.shared.size).toBe(0);
  expect(press('z', { ctrlKey: true }).defaultPrevented).toBe(true);
  expect(useStore.getState().allocation).toEqual(path);
  press('y', { ctrlKey: true });
  expect(useStore.getState().allocation.shared.size).toBe(0);
  press('z', { metaKey: true });
  expect(useStore.getState().allocation).toEqual(path);
  press('Z', { metaKey: true, shiftKey: true });
  expect(useStore.getState().allocation.shared.size).toBe(0);
});

it.each(['INPUT', 'TEXTAREA', 'SELECT', 'contenteditable'])('leaves typing and undo in %s to the browser', tag => {
  const field = tag === 'contenteditable' ? new FocusTarget('DIV', true) : new FocusTarget(tag);
  expect(press('r', {}, field).defaultPrevented).toBe(false);
  expect(press('z', { ctrlKey: true }, field).defaultPrevented).toBe(false);
  expect(useStore.getState().allocation).toEqual(path);
  expect(useStore.getState().past).toHaveLength(1);
});

it('routes Find to planner search even while typing', () => {
  const dispatch = vi.fn();
  vi.stubGlobal('dispatchEvent', dispatch);
  expect(press('f', { metaKey: true }, new FocusTarget('INPUT')).defaultPrevented).toBe(true);
  expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'poe2:focus-search' }));
});

it('cancels a cascade review before clearing search and leaves the build intact', () => {
  const s = useStore.getState();
  s.setSearch('allocated', ['2', '3']);
  s.requestRemoval('2', data);
  expect(useStore.getState().pendingRemoval?.proposal.removed).toHaveLength(2);
  press('Escape');
  expect(useStore.getState().pendingRemoval).toBeNull();
  expect(useStore.getState().searchQuery).toBe('allocated');
  press('Escape');
  expect(useStore.getState().searchQuery).toBe('');
  expect(useStore.getState().allocation).toEqual(path);
});

it('keeps the build read-only in a jewel preview and dismisses touch inspection before the picker', () => {
  const modal = vi.fn().mockReturnValue(null);
  vi.stubGlobal('document', { querySelector: modal });
  const preview = { socket: '6', seed: 955, leader: 'Medved', target: '3', inspected: '3',
    highlights: ['3'], focus: 0, left: 0, bottom: 200 } as const;
  useStore.setState({ jewelPreview: preview, hovered: { nodeKey: '3', inputType: 'touch', clientX: 1, clientY: 1 } });
  press('r');
  expect(useStore.getState().allocation).toEqual(path);
  press('z', { ctrlKey: true });
  expect(useStore.getState().past).toHaveLength(1);
  expect(useStore.getState().allocation).toEqual(path);
  modal.mockReturnValueOnce({});
  press('Escape');
  expect(useStore.getState().hovered?.nodeKey).toBe('3');
  press('Escape');
  expect(useStore.getState().hovered).toBeNull();
  expect(useStore.getState().jewelPreview).toEqual(preview);
  press('Escape');
  expect(useStore.getState().jewelPreview).toEqual({ ...preview, target: undefined, inspected: undefined });
  press('Escape');
  expect(useStore.getState().jewelPreview).toBeNull();
  expect(useStore.getState().allocation).toEqual(path);
});
