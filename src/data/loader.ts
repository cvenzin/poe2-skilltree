import type { RawTreeData, TreeData, TreeNode } from './types';
import { normalizeTreeData } from './normalize';

export async function loadTreeData(version: string): Promise<TreeData> {
  const url = `${import.meta.env.BASE_URL}trees/${version}/data.json`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status} ${r.statusText}`);
  const raw = (await r.json()) as unknown;
  sanityCheck(raw, version);
  return normalizeTreeData(raw, version);
}

// Minimal schema validation — enough to catch a wrong/corrupt file early
// during loading. Not a full validator; we trust the export format
// once the top-level shape is correct.
function sanityCheck(data: unknown, version: string): asserts data is RawTreeData {
  if (!data || typeof data !== 'object') {
    throw new Error(`data.json (${version}) is not an object`);
  }
  const required = ['classes', 'groups', 'nodes', 'min_x', 'min_y', 'max_x', 'max_y'] as const;
  for (const key of required) {
    if (!(key in data)) throw new Error(`data.json (${version}) missing required field: ${key}`);
  }
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.classes) || d.classes.length === 0) {
    throw new Error(`data.json (${version}) has no classes`);
  }
  if (typeof d.nodes !== 'object' || d.nodes === null) {
    throw new Error(`data.json (${version}) nodes is not an object`);
  }
  const nodes = Object.values(d.nodes) as TreeNode[];
  if (d.edges !== undefined && !Array.isArray(d.edges)) {
    throw new Error(`data.json (${version}) edges is not an array`);
  }
  if (!nodes.every((n) => n && Array.isArray(n.in) && Array.isArray(n.out) &&
    (n.connections === undefined || Array.isArray(n.connections)))) {
    throw new Error(`data.json (${version}) has invalid node adjacency`);
  }
  if (!nodes.some((n) => Array.isArray(n.classStartIndex) && n.classStartIndex.length)) {
    throw new Error(`data.json (${version}) has no nodes with classStartIndex`);
  }
}
