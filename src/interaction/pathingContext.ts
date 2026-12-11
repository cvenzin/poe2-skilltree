import { computeConstraintHiddenKeys } from '../data/normalize';
import type { TreeData } from '../data/types';
import { allAllocated, frontierForMode, blockedForMode, type Allocation, type AllocationMode } from '../state/allocation';
import { buildBlockedKeys, computeEntwinedAllocatableKeys, isEntwinedRealitiesActive, walkAllocated } from './pathing';

/** Allocation and graph context shared by previews and committed node edits. */
export interface PathingContext {
  allocation: Allocation;
  classStartKey: string;
  ascendancyId: string | null;
  allAllocated: ReadonlySet<string>;
  frontierKeys: ReadonlySet<string>;
  /** Roots and connectable allocations for each editing mode. */
  frontierByMode: Record<AllocationMode, ReadonlySet<string>>;
  /** Graph exclusions and allocations the mode cannot route through. */
  blockedByMode: Record<AllocationMode, ReadonlySet<string>>;
  hiddenKeys: ReadonlySet<string>;
  /** Nodes accessible without a connecting path through Entwined Realities. */
  entwinedKeys: ReadonlySet<string>;
  entwinedActive: boolean;
}

/** Build the full pathing context for the current allocation. Computes the
 *  base block set once, then the per-edit-mode frontier and blocked sets (the
 *  main tree can't route through weapon-set nodes; the sets can't route through
 *  each other). Constraint gates are shared ascendancy
 *  nodes; Entwined anchors must also belong to the shared tree. */
export function buildPathingContext(
  data: TreeData,
  classStartKey: string,
  ascendancyId: string | null,
  frontierKeys: ReadonlySet<string>,
  allocation: Allocation,
): PathingContext {
  const all = allAllocated(allocation);
  const hiddenKeys = computeConstraintHiddenKeys(data, ascendancyId, all);
  const base = buildBlockedKeys(data, classStartKey, ascendancyId, all);
  const entwinedActive = isEntwinedRealitiesActive(data, allocation.shared, ascendancyId);
  const frontier = (mode: AllocationMode) => {
    const active = frontierForMode(allocation, mode);
    return entwinedActive ? walkAllocated(data, active, frontierKeys) : new Set([...frontierKeys, ...active]);
  };
  // Compute the shared-only exclusions once for every weapon branch.
  const exclusiveBase = new Set(base);
  for (const [key, node] of Object.entries(data.nodes)) {
    const requiresMain = node.isKeystone || node.isJewelSocket || (node.ascendancyId && !node.isAscendancyStart);
    if (requiresMain && !allocation.shared.has(key)) exclusiveBase.add(key);
  }
  const blocked = (mode: AllocationMode) => {
    const out = new Set(mode === 'shared' ? base : exclusiveBase);
    for (const key of blockedForMode(allocation, mode)) out.add(key);
    return out;
  };
  return {
    allocation,
    classStartKey,
    ascendancyId,
    frontierKeys,
    allAllocated: all,
    frontierByMode: {
      shared: frontier('shared'),
      set1: frontier('set1'),
      set2: frontier('set2'),
      set3: frontier('set3'),
    },
    blockedByMode: {
      shared: blocked('shared'),
      set1: blocked('set1'),
      set2: blocked('set2'),
      set3: blocked('set3'),
    },
    hiddenKeys,
    entwinedKeys: computeEntwinedAllocatableKeys(data, allocation.shared, ascendancyId, hiddenKeys),
    entwinedActive,
  };
}
