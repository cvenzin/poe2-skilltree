import type { TreeData } from '../data/types';
import { frontierKeysFor, isPassivePlaceholder } from '../data/normalize';
import { isWeaponMastery, reconcileMasteries } from './weaponMasteries';
import { hubOfOption, resolveCascade } from '../interaction/pathing';
import { addKeysToBucket, allAllocated, buildAllocation, isAllocated, pruneAllocation, type Allocation } from './allocation';

/** Older serializers accepted ascendancy skills in a set bucket. Their
 * ascendancy connection is independent of that set, so safely restore shared. */
export function shareAscendancyAllocation(allocation: Allocation, data: TreeData): Allocation {
  const keys = [...allocation.set1, ...allocation.set2, ...allocation.set3].filter((key) => data.nodes[key]?.ascendancyId);
  return keys.length ? addKeysToBucket(allocation, keys, 'shared') : allocation;
}

/** Structural validity shared by edits and imports. Reject exclusive special
 * nodes rather than moving them: their connecting path may exist only in a set. */
export function exclusiveAllocationError(allocation: Allocation, data: TreeData): string | null {
  for (const key of [...allocation.set1, ...allocation.set2, ...allocation.set3]) {
    const node = data.nodes[key];
    if (node?.isKeystone || node?.isJewelSocket || node?.ascendancyId) {
      return 'Keystones, jewel sockets, and ascendancy skills must be allocated in Main.';
    }
  }
  return null;
}

/** Imports have no last-clicked option to resolve an ambiguous choice. */
export function multipleChoiceAllocationError(allocation: Allocation, data: TreeData): string | null {
  const hubs = new Set<string>();
  let weaponMasteries = 0;
  for (const key of allAllocated(allocation)) {
    const node = data.nodes[key];
    if (isWeaponMastery(node)) {
      // Manifold Master grants a third set and one free mastery per set.
      if (++weaponMasteries > 3) return 'Manifold Master allows up to three Weapon Masteries.';
    }
    const hub = hubOfOption(data, key);
    if (!hub) continue;
    if (!isAllocated(allocation, hub)) return 'Multiple-choice options require their skill to be allocated.';
    if (hubs.has(hub)) return 'Only one option per multiple-choice skill can be allocated.';
    hubs.add(hub);
  }
  return null;
}

/** Constraint gates and radius anchors may themselves disappear in a cascade.
 * Alternate both validations until no more nodes are removed. */
export function revalidateAllocation(
  allocation: Allocation, data: TreeData, className: string | null, ascendancyId: string | null,
): Allocation {
  const keep = (bucket: ReadonlySet<string>) => [...bucket].filter((key) => {
    const node = data.nodes[key];
    return node && key !== 'root' && !node.classStartIndex?.length && !node.isAscendancyStart &&
      !node.isMastery && !node.isBlighted && !isPassivePlaceholder(node) &&
      (!node.ascendancyId || node.ascendancyId === ascendancyId);
  });
  let current = buildAllocation(keep(allocation.shared), keep(allocation.set1), keep(allocation.set2),
    keep(allocation.set3), allocation.masteries, allocation.endgame);
  const roots = className ? frontierKeysFor(data, className, ascendancyId) : null;
  for (;;) {
    const pruned = pruneAllocation(current, ascendancyId, data);
    const next = roots ? resolveCascade(data, pruned, roots, ascendancyId) : pruned;
    if (next.shared.size === current.shared.size && next.set1.size === current.set1.size &&
      next.set2.size === current.set2.size && next.set3.size === current.set3.size) {
      const unchanged = next.shared.size === allocation.shared.size && next.set1.size === allocation.set1.size &&
        next.set2.size === allocation.set2.size && next.set3.size === allocation.set3.size;
      return reconcileMasteries(unchanged ? allocation : next, data);
    }
    current = next;
  }
}
