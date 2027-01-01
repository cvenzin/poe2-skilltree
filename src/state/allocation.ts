import type { TreeData } from '../data/types';
import type { EndgamePoints } from './endgame';
import { pruneConstraintLocked } from '../data/normalize';

export const WEAPON_MODES = ['set1', 'set2', 'set3'] as const;
export const ALLOCATION_MODES = ['shared', ...WEAPON_MODES] as const;
export type WeaponMode = typeof WEAPON_MODES[number];
export type WeaponSet = 1 | 2 | 3;
export type AllocationMode = typeof ALLOCATION_MODES[number];
export type WeaponMasteries = Readonly<Partial<Record<WeaponMode, string>>>;

/** A passive has one owner. Each branch can connect through Main and its
 * own nodes only. Manifold Master unlocks the third branch. Its free skills
 * stay in Main with a separate record of which set uses each mastery. */
export type Allocation = Readonly<Record<AllocationMode, ReadonlySet<string>> & {
  masteries?: WeaponMasteries;
  endgame?: EndgamePoints;
}>;

export const EMPTY_ALLOCATION: Allocation = buildAllocation([], [], []);

export function clearPassives(a: Allocation): Allocation {
  return a.endgame ? { ...EMPTY_ALLOCATION, endgame: a.endgame } : EMPTY_ALLOCATION;
}

export function isEmptyAllocation(a: Allocation): boolean {
  return allocationSize(a) === 0;
}

export function allocationSize(a: Allocation): number {
  return a.shared.size + a.set1.size + a.set2.size + a.set3.size;
}

export function exclusiveFor(a: Allocation, set: WeaponSet): ReadonlySet<string> {
  return a[`set${set}`];
}

export function activeTree(a: Allocation, set: WeaponSet): Set<string> {
  return new Set([...a.shared, ...exclusiveFor(a, set)]);
}

export function allAllocated(a: Allocation): Set<string> {
  return new Set([...a.shared, ...a.set1, ...a.set2, ...a.set3]);
}

export function frontierForMode(a: Allocation, mode: AllocationMode): Set<string> {
  return mode === 'shared' ? new Set(a.shared) : new Set([...a.shared, ...a[mode]]);
}

export function blockedForMode(a: Allocation, mode: AllocationMode): Set<string> {
  const out = new Set<string>();
  for (const other of WEAPON_MODES) {
    if (other !== mode) for (const key of a[other]) out.add(key);
  }
  return out;
}

export function bucketOf(a: Allocation, key: string): AllocationMode | null {
  return ALLOCATION_MODES.find((mode) => a[mode].has(key)) ?? null;
}

export function isAllocated(a: Allocation, key: string): boolean {
  return bucketOf(a, key) !== null;
}

/** Move keys without mutating the previous snapshot. */
export function addKeysToBucket(a: Allocation, keys: Iterable<string>, mode: AllocationMode): Allocation {
  const next = { ...a, shared: new Set(a.shared), set1: new Set(a.set1), set2: new Set(a.set2), set3: new Set(a.set3) };
  for (const key of keys) {
    for (const other of ALLOCATION_MODES) next[other].delete(key);
    next[mode].add(key);
  }
  return next;
}

/** Import precedence for overlapping lists is shared, then sets in order. */
export function buildAllocation(
  shared: Iterable<string>, set1: Iterable<string>, set2: Iterable<string>,
  set3: Iterable<string> = [], masteries?: WeaponMasteries, endgame?: EndgamePoints,
): Allocation {
  const seen = new Set<string>();
  const unique = (keys: Iterable<string>) => {
    const result = new Set<string>();
    for (const key of keys) {
      if (seen.has(key)) continue;
      result.add(key);
      seen.add(key);
    }
    return result;
  };
  return { shared: unique(shared), set1: unique(set1), set2: unique(set2), set3: unique(set3),
    ...(masteries && { masteries }), ...(endgame && { endgame }) };
}

export function removeKey(a: Allocation, key: string): Allocation {
  const mode = bucketOf(a, key);
  if (!mode) return a;
  const remaining = new Set(a[mode]);
  remaining.delete(key);
  return { ...a, [mode]: remaining };
}

/** Keep the original object when no constraint changed. Revalidation also
 * checks connectivity and the Manifold Master requirement for Set 3. */
export function pruneAllocation(a: Allocation, ascendancyId: string | null, data: TreeData): Allocation {
  if (data.constrainedNodeKeys.size === 0) return a;
  const union = allAllocated(a);
  const pruned = pruneConstraintLocked(union, ascendancyId, data);
  if (pruned.size === union.size) return a;
  const keep = (s: ReadonlySet<string>) => new Set([...s].filter((k) => pruned.has(k)));
  return { ...a, shared: keep(a.shared), set1: keep(a.set1), set2: keep(a.set2), set3: keep(a.set3) };
}
