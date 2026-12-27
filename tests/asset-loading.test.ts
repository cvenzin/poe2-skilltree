import { Assets, Texture } from 'pixi.js';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadTreeData } from '../src/data/loader';
import { DEFAULT_VERSION } from '../src/data/versions';
import { buildAtlasBundle } from '../src/render/atlas';

const tree = `/preview/trees/${DEFAULT_VERSION}`;

beforeEach(() => {
  vi.stubEnv('BASE_URL', '/preview/');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('requests tree data below the configured deployment path', async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 404 }));
  vi.stubGlobal('fetch', request);
  await expect(loadTreeData(DEFAULT_VERSION)).rejects.toThrow('404');
  expect(request.mock.calls.map(([url]) => url)).toEqual([tree + '/data.json']);
});

it('shares a pending background load and releases it if the tree changes mid-load', async () => {
  const directory = tree + '/assets/';
  const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ frames: {}, meta: { image: 'art.webp' } }));
  vi.stubGlobal('fetch', request);
  const load = vi.spyOn(Assets, 'load').mockResolvedValue({ source: Texture.EMPTY.source });
  const unload = vi.spyOn(Assets, 'unload').mockResolvedValue(undefined);
  const bundle = buildAtlasBundle(DEFAULT_VERSION, []);
  const first = bundle.ensure('background-witch');
  const second = bundle.ensure('background-witch');
  bundle.destroy();
  expect(await Promise.all([first, second])).toEqual([false, false]);
  expect(request.mock.calls.map(([url]) => url)).toEqual([directory + 'background-witch.json']);
  expect(load).toHaveBeenCalledExactlyOnceWith(directory + 'art.webp');
  expect(unload).toHaveBeenCalledExactlyOnceWith(directory + 'art.webp');
  expect(bundle.atlases.size).toBe(0);
});
