import type { TreeData, TreeNode } from '../data/types';
import { WEAPON_MODES, type Allocation, type WeaponMasteries, type WeaponMode } from './allocation';

const MANIFOLD_MASTER = '50042';

export function hasThirdSet(data: TreeData, shared: ReadonlySet<string>): boolean {
  return shared.has(MANIFOLD_MASTER) && data.nodes[MANIFOLD_MASTER]?.id === 'AscendancyDuelist1ThreeWeaponSetsNode_';
}

export function isWeaponMastery(node: TreeNode | undefined): boolean {
  return !!node?.isFree && node.ascendancyId === 'Duelist1' && node.in.includes(MANIFOLD_MASTER);
}

export function masteryOptions(data: TreeData): string[] {
  return data.nodes[MANIFOLD_MASTER]?.out.filter((key) => isWeaponMastery(data.nodes[key])) ?? [];
}

/** Reconcile persisted choices and canvas edits after reachability settles.
 * Clicking a free mastery fills the first vacant slot. Explicitly assigned
 * slots survive removals, saves and changes in numeric key order. */
export function reconcileMasteries(allocation: Allocation, data: TreeData): Allocation {
  const selected = hasThirdSet(data, allocation.shared)
    ? [...allocation.shared].filter((key) => isWeaponMastery(data.nodes[key])) : [];
  if (!selected.length && !allocation.masteries) return allocation;
  const slots: Partial<Record<WeaponMode, string>> = {};
  const remaining = new Set(selected);
  for (const mode of WEAPON_MODES) {
    const key = allocation.masteries?.[mode];
    if (key && remaining.delete(key)) slots[mode] = key;
  }
  for (const mode of WEAPON_MODES) {
    if (slots[mode]) continue;
    const key = remaining.values().next().value;
    if (!key) break;
    slots[mode] = key;
    remaining.delete(key);
  }
  if (selected.length && WEAPON_MODES.every((mode) => slots[mode] === allocation.masteries?.[mode])) return allocation;
  const { shared, set1, set2, set3 } = allocation;
  return { shared, set1, set2, set3, ...(selected.length && { masteries: slots }) };
}

/** Move or swap an existing mastery. New selections replace just that slot. */
export function assignMastery(data: TreeData, allocation: Allocation, mode: WeaponMode, key: string): Allocation {
  if (!hasThirdSet(data, allocation.shared) || (key && !isWeaponMastery(data.nodes[key]))) return allocation;
  const old = allocation.masteries?.[mode];
  if ((old ?? '') === key) return allocation;
  const masteries = { ...allocation.masteries };
  const other = WEAPON_MODES.find((slot) => masteries[slot] === key);
  if (other && old) masteries[other] = old;
  else if (other) delete masteries[other];
  if (key) masteries[mode] = key;
  else delete masteries[mode];
  const shared = new Set(allocation.shared);
  if (old && !other) shared.delete(old);
  if (key) shared.add(key);
  return { ...allocation, shared, masteries };
}

export function parseMasteries(value: unknown): WeaponMasteries | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const result: Partial<Record<WeaponMode, string>> = {};
  for (const mode of WEAPON_MODES) {
    const key = (value as Record<string, unknown>)[mode];
    if (typeof key === 'string' && /^\d+$/.test(key)) result[mode] = key;
  }
  return Object.keys(result).length ? result : undefined;
}
