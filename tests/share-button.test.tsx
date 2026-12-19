import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import ShareButton from '../src/ui/ShareButton';

vi.mock('../src/state/store', () => ({ useStore: () => 'Ranger' }));
vi.mock('../src/state/buildActions', () => ({ shareCurrentBuild: () => 'https://example.test/#build' }));

// Exercise the clipboard handler with a controlled effect lifecycle and no system clipboard.
let notice: unknown = null;
let cleanup: (() => void) | undefined;
vi.mock('react', async (original) => ({
  ...await original<typeof import('react')>(),
  useState: () => [notice, (next: unknown) => { notice = next; }],
  useEffect: (effect: () => (() => void) | undefined) => {
    cleanup?.();
    cleanup = effect();
  },
}));

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  notice = null;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('restarts the share notice on repeat and reports a blocked clipboard separately', async () => {
  vi.useFakeTimers();
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const tree = ShareButton() as ReactElement<{ children: ReactElement<{ onClick: () => void }>[] }>;
  const click = async () => {
    tree.props.children[0]!.props.onClick();
    await Promise.resolve();
    return renderToStaticMarkup(ShareButton());
  };

  expect(await click()).toContain('Link copied');
  expect(writeText).toHaveBeenCalledWith('https://example.test/#build');
  vi.advanceTimersByTime(1000);
  expect(await click()).toContain('Link copied');
  vi.advanceTimersByTime(600);
  expect(notice).toEqual({ copied: true });
  vi.advanceTimersByTime(900);
  expect(notice).toBeNull();

  writeText.mockRejectedValueOnce(new Error('Blocked'));
  expect(await click()).toContain('Clipboard blocked');
  cleanup?.();
  expect(vi.getTimerCount()).toBe(0);
});
