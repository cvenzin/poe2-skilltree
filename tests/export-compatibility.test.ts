import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { RawTreeData } from '../src/data/types';
import { normalizeTreeData, startNodeKeyForClass } from '../src/data/normalize';
import { DEFAULT_VERSION, VERSIONS } from '../src/data/versions';
import { classOverrides } from '../src/data/passiveDisplay';
import { applyPathAllocation, bfsShortestPath, buildBlockedKeys, resolveCascade } from '../src/interaction/pathing';
import { spritesForNode } from '../src/render/frameForNode';
import { resolveDrawableEdge } from '../src/render/tree/edgeGeometry';
import { EMPTY_ALLOCATION, buildAllocation, pruneAllocation, removeKey } from '../src/state/allocation';
import { decodeShareHash, encodeShareHash, reconcileShareHash } from '../src/state/shareHash';

interface Atlas {
  frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
  meta: { image: string; scale: string; size: { w: number; h: number } };
}

it('exercises every shipped tree in newest-first order with the latest as default', () => {
  const installed = readdirSync('public/trees')
    .filter(version => existsSync(resolve('public/trees', version, 'data.json')))
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  expect(VERSIONS).toEqual(installed);
  expect(DEFAULT_VERSION).toBe(installed[0]);
});

describe.each(VERSIONS)('bundled export %s', (version) => {
  const folder = resolve('public', 'trees', version);
  const data = normalizeTreeData(JSON.parse(readFileSync(resolve(folder, 'data.json'), 'utf8')) as RawTreeData, version);

  it('has valid graph endpoints and starts for every playable class', () => {
    expect(data.playableClassIndices.length).toBeGreaterThan(0);
    for (const index of data.playableClassIndices) {
      expect(data.startNodeByClassIndex.has(index)).toBe(true);
    }
    const missing = data.edges.filter((edge) => !data.nodes[edge.from] || !data.nodes[edge.to]);
    expect(missing).toEqual([]);
  });

  it('excludes inactive Voices sockets', () => {
    expect(Object.values(data.nodes).filter(node => node.id?.startsWith('voices_jewel_slot'))).toEqual([]);
  });

  it('draws connections only between visible endpoints', () => {
    const visible = new Set<string>();
    for (const [key, node] of Object.entries(data.nodes)) {
      const { icon, frame } = spritesForNode(node);
      if ((icon || frame) && node.x !== undefined && node.y !== undefined && !node.hideConnection) visible.add(key);
    }
    const mismatches = data.edges.filter(({ from, to }) => {
      const drawable = resolveDrawableEdge(data.nodes[from], data.nodes[to]);
      return Boolean(drawable) !== (visible.has(from) && visible.has(to));
    });
    expect(mismatches).toEqual([]);
  });

  it('provides images and in-bounds atlas frames for all rendered node states', () => {
    const assets = resolve(folder, 'assets');
    const atlases = new Map<string, Atlas>();
    for (const filename of readdirSync(assets).filter((name) => name.endsWith('.json'))) {
      const atlas = JSON.parse(readFileSync(resolve(assets, filename), 'utf8')) as Atlas;
      expect(existsSync(resolve(assets, atlas.meta.image)), filename).toBe(true);
      expect(Number(atlas.meta.scale), filename).toBeGreaterThan(0);
      const invalid = Object.entries(atlas.frames).filter(([, { frame: f }]) =>
        f.x < 0 || f.y < 0 || f.w <= 0 || f.h <= 0 ||
        f.x + f.w > atlas.meta.size.w || f.y + f.h > atlas.meta.size.h);
      expect(invalid, filename).toEqual([]);
      atlases.set(filename.slice(0, -5), atlas);
    }
    const rendered = Object.entries(data.nodes);
    for (const index of data.playableClassIndices) {
      const cls = data.classes[index]!;
      const background = atlases.get(`background-${cls.name.toLowerCase()}`);
      expect(background?.frames[`class${cls.name}:Class0`]).toBeDefined();
      cls.ascendancies.forEach((asc, i) => {
        if (data.playableAscendancyIds.has(asc.id)) {
          expect(background?.frames[`class${cls.name}:Class${i + 1}`], asc.id).toBeDefined();
        }
      });
      rendered.push(...Object.entries(classOverrides(data, cls.name)));
    }
    const missing: string[] = [];
    const frames = new Set(Object.keys(atlases.get('frame')!.frames));
    for (const [key, node] of rendered) {
      if (node.ascendancyId && !data.playableAscendancyIds.has(node.ascendancyId)) continue;
      for (const state of ['idle', 'preview', 'allocated'] as const) {
        const sprites = spritesForNode(node, state, frames);
        for (const sprite of [sprites.icon, sprites.frame]) {
          if (sprite && !atlases.get(sprite.atlas)?.frames[sprite.key]) missing.push(`${key}/${state}/${sprite.key}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('previews, commits, cascades and shares an actual weapon-set branch', () => {
    const start = startNodeKeyForClass('Witch', data)!;
    const blocked = buildBlockedKeys(data, start, null, new Set());
    const candidates = Object.keys(data.nodes).filter((key) => {
      const node = data.nodes[key]!;
      return /^\d+$/.test(key) && !blocked.has(key) && !node.ascendancyId && !node.isMastery && !node.classStartIndex;
    });
    // Stop at the first usable branch instead of running BFS for every node.
    let path: string[] | undefined;
    for (const key of candidates) {
      const result = bfsShortestPath(data, new Set(), start, key, blocked);
      if (result && result.length >= 4 && result.length <= 8) {
        path = result;
        break;
      }
    }
    expect(path).toBeDefined();
    if (!path) throw new Error('No usable weapon-set branch');
    let allocation = applyPathAllocation(data, EMPTY_ALLOCATION, path.slice(0, 2), [], 'shared');
    allocation = applyPathAllocation(data, allocation, path.slice(2), [], 'set1');
    expect(resolveCascade(data, allocation, new Set([start]))).toBe(allocation);
    expect(resolveCascade(data, removeKey(allocation, path[0]!), new Set([start])))
      .toEqual(buildAllocation([], [], []));
    const decoded = decodeShareHash(encodeShareHash({ version, className: 'Witch', ascendancyId: null,
      gems: { tier: 3, rows: [['Flame_Wall', 'Efficiency_I']] },
      sharedKeys: [...allocation.shared], set1Keys: [...allocation.set1], set2Keys: [] }))!;
    const restored = reconcileShareHash(decoded, data)!;
    expect(restored.gems).toEqual({ tier: 3, rows: [['Flame_Wall', 'Efficiency_I']] });
    expect(new Set(restored.shared)).toEqual(allocation.shared);
    expect(new Set(restored.set1)).toEqual(allocation.set1);
    const locked = buildAllocation(data.constrainedNodeKeys, [], []);
    expect(pruneAllocation(locked, null, data).shared.size).toBe(0);
  });
});
