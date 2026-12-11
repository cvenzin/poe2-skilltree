import type { Edge, RawTreeData, TreeNode } from './types';

export function normalizeEdges(raw: RawTreeData): Edge[] {
  if (raw.edges) return raw.edges.map((e) => ({ ...e, from: String(e.from), to: String(e.to) }));

  // Only some 1.0.0 links have geometry. Each outgoing neighbour contributes
  // one edge, including straight links with no connections entry.
  return Object.entries(raw.nodes).flatMap(([from, node]) => node.out.map((to) => ({
    ...node.connections?.find((c) => c.to === to), from, to,
  })));
}

// These overrides grant alternate starts without explicit graph links.
const alternateStarts: Record<string, string> = {
  AscendancyRanger3Notable8_1: 'Sorceress',
  AscendancyRanger3Notable8_3: 'Warrior',
};

/** Adapt 1.0.0 choices to the existing hub + one paid option model.
 * Only the hub has a position. The option's numeric skill key survives
 * sharing and also resolves unlockConstraint references (Lessons in War). */
export function expandVariants(nodes: Record<string, TreeNode>, raw: RawTreeData): void {
  for (const [key, node] of Object.entries(nodes)) {
    // The four blank warband slots overlap the real gated skills. Keep
    // their endpoints for diagnostics, but never draw or allocate them.
    if (node.id?.startsWith('AscendancyDuelist1BlankNotable')) {
      nodes[key] = { ...node, id: null, name: undefined, icon: undefined, stats: [] };
    }
    if (!node.isMultipleChoiceVariant || !node.variantEffects) continue;
    const out = [...node.out];
    nodes[key] = { ...node, isMultipleChoice: true, out };
    for (const { effect, stats } of node.variantEffects) {
      const override = raw.skillOverrides?.[effect];
      const option = String(effect);
      if (!override?.id || override.ascendancyId !== node.ascendancyId || nodes[option]) {
        throw new Error(`Invalid passive variant ${option} for ${key}`);
      }
      const exits: string[] = [];
      const target = alternateStarts[override.id];
      if (target) {
        const index = raw.classes.findIndex((c) => c.name === target);
        const start = Object.values(nodes).find((n) => n.classStartIndex?.includes(index));
        if (!start) throw new Error(`Missing start for ${target}`);
        for (const neighbour of [...start.in, ...start.out]) {
          const entry = nodes[neighbour];
          if (!entry || entry.ascendancyId) continue;
          exits.push(neighbour);
          nodes[neighbour] = { ...entry, in: [...entry.in, option] };
        }
      }
      nodes[option] = {
        ...override, skill: effect, variantParent: key, isMultipleChoiceOption: true,
        // The parent already shows shared modifiers. Path Seeker supplies
        // its point bonus only in the override, outside variantEffects.
        stats: override.grantedPassivePoints ? override.stats : stats,
        group: node.group, orbit: node.orbit, orbitIndex: node.orbitIndex, in: [key], out: exits,
      };
      out.push(option);
    }
  }
}
