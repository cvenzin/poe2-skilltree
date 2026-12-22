import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { normalizeTreeData } from '../src/data/normalize';
import { normalizeEdges } from '../src/data/treeGraph';
import type { RawTreeData } from '../src/data/types';
import { VERSIONS } from '../src/data/versions';
import { identityTransform, resolveDrawableEdge } from '../src/render/tree/edgeGeometry';
import { buildEdgeStrokePath } from '../src/render/tree/edgeStrokeGeometry';
import { makeTree } from './fixtures/tree';

describe.each(VERSIONS)('orbit paths in %s', (version) => {
  const raw = JSON.parse(readFileSync(`public/trees/${version}/data.json`, 'utf8')) as RawTreeData;
  const { nodes, groups, edges } = normalizeTreeData(raw, version);

  function path(from: string, to: string) {
    const edge = edges.find((e) => e.from === from && e.to === to)!;
    const pair = resolveDrawableEdge(nodes[from], nodes[to])!;
    return buildEdgeStrokePath(pair, edge, identityTransform).positions;
  }

  it('draws both Hallowed rings as minor arcs and keeps the two spokes straight', () => {
    const center = groups[nodes['34531']!.group]!;
    const rings = [
      { radius: 250, degrees: 120, links: [['25363', '44098'], ['25363', '34531'], ['44098', '34531']] },
      { radius: 488, degrees: 60, links: [['7424', '36994'], ['7424', '1823'], ['36994', '27491'],
        ['29432', '4061'], ['4061', '27491']] },
    ] as const;
    for (const { radius, degrees, links } of rings) {
      for (const [from, to] of links) {
        const points = path(from, to);
        expect(points.length).toBeGreaterThan(4);
        let length = 0;
        for (let i = 0; i < points.length; i += 2) {
          const x = points[i]!, y = points[i + 1]!;
          expect(Math.hypot(x - center.x, y - center.y)).toBeCloseTo(radius, 1);
          if (i) length += Math.hypot(x - points[i - 2]!, y - points[i - 1]!);
        }
        expect(Math.abs(length - radius * degrees * Math.PI / 180)).toBeLessThan(1);
      }
    }
    expect(path('25363', '1823')).toHaveLength(4);
    expect(path('44098', '4061')).toHaveLength(4);
  });

  it('passes below Anticipation and respects an explicit same-orbit straight link', () => {
    const points = path('31517', '11722');
    const ys = points.filter((_, i) => i % 2 === 1);
    expect(Math.max(...ys)).toBeGreaterThan(nodes['62431']!.y! + 160);
    expect(path('483', '12601')).toHaveLength(4);
  });
});

it('only infers a center for positioned nodes on the same nonzero ring without overrides', () => {
  const tree = makeTree({
    '1': { x: 100, y: 0, orbit: 2 },
    '2': { x: 0, y: 100, orbit: 2 },
    '3': { x: 0, y: 100, orbit: 2, group: 2 },
    '4': { x: 0, y: 100, orbit: 3 },
    '5': { x: 0, y: 80, orbit: 2 },
    '6': { orbit: 2 },
  });
  tree.groups['1'] = { x: 0, y: 0, orbits: [2], nodes: ['1', '2', '4', '5', '6'] };
  const links = ['2', '3', '4', '5', '6'].map((to) => ({ from: '1', to }));
  const raw = { ...tree, edges: links };
  const [arc, ...straight] = normalizeEdges(raw);
  expect(arc).toEqual({ from: '1', to: '2', orbit: 2, orbitX: 0, orbitY: 0 });
  expect(straight).toEqual(links.slice(1));
  expect(links[0]).toEqual({ from: '1', to: '2' });
  expect(normalizeEdges({ ...raw, groups: {} })).toEqual(links);
  const offset = { from: '1', to: '2', orbit: 1, orbitX: 100, orbitY: 100 };
  expect(normalizeEdges({ ...raw, edges: [offset] })).toEqual([offset]);
});
