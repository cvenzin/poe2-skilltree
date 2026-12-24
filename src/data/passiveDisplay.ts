import type { TreeData, TreeNode } from './types';
import { isReleaseTree } from './versions';

// Only the starting region changes. Cache the small set of replacements,
// keeping the original graph keys, allocation flags and table IDs.
const cache = new WeakMap<TreeData, Map<string, Record<string, TreeNode>>>();
const empty: Record<string, TreeNode> = {};

export function classOverrides(data: TreeData, className: string | null): Record<string, TreeNode> {
  if (!className || !isReleaseTree(data.version)) return empty;
  let byClass = cache.get(data);
  if (!byClass) {
    byClass = new Map();
    cache.set(data, byClass);
  }
  const cached = byClass.get(className);
  if (cached) return cached;
  const result: Record<string, TreeNode> = {};
  const pairs = data.classes.find((c) => c.name === className)?.overridePairs;
  if (pairs && !Array.isArray(pairs)) {
    for (const [key, skill] of Object.entries(pairs)) {
      const base = data.nodes[key];
      const replacement = data.skillOverrides?.[skill];
      if (!base || !replacement) continue;
      const { name, stats, icon, grantedSkill } = replacement;
      result[key] = { ...base, name, stats, icon, grantedSkill, overrideIconKind: replacement.isNotable ? 'notable' : 'normal' };
    }
  }
  byClass.set(className, result);
  return result;
}

export function selectedVariant(node: TreeNode, allocated: ReadonlySet<string>, data: TreeData) {
  const selected = node.variantEffects?.find(({ effect }) => allocated.has(String(effect)));
  return selected && data.nodes[selected.effect];
}

/** Into the Shadows repeats the parent's grant on each variant. */
export function grantedSkillFor(node: TreeNode, parent?: TreeNode) {
  const skill = node.grantedSkill;
  if (!skill || typeof skill === 'string') return;
  const inherited = parent?.grantedSkill;
  if (typeof inherited === 'object' && inherited.typeLine === skill.typeLine) return;
  return skill;
}
