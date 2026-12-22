import type { TreeData, TreeNode } from '../data/types';
import { isUnlockConstraintSatisfied } from '../data/normalize';

export const ORACLE = 'Druid1';

export function oracleFilter(query: string) {
  const term = query.trim().toLowerCase().replace(/\s+/g, ' ');
  if (term === 'oracle') return 'all';
  if (term === 'oracle notable' || term === 'oracle notables') return 'notable';
  return null;
}

export function isOraclePassive(node: TreeNode) {
  return node.unlockConstraint?.ascendancy === ORACLE && !node.isMastery;
}

export function isOrdinaryGate(node: TreeNode) {
  return !!node.unlockConstraint && !node.ascendancyId && !node.unlockConstraint.ascendancy;
}

export function prerequisites(data: TreeData, node: TreeNode): string[] {
  return node.unlockConstraint?.nodes.flatMap((id) => data.nodeBySkillId.get(id) ?? []) ?? [];
}

const childrenByTree = new WeakMap<TreeData, Map<string, string[]>>();

/** Invert the constraints once per export, outside the pointer-move loop. */
export function unlocks(data: TreeData, key: string): readonly string[] {
  let index = childrenByTree.get(data);
  if (!index) {
    index = new Map<string, string[]>();
    for (const child of data.constrainedNodeKeys) {
      const node = data.nodes[child]!;
      if (node.isMastery) continue;
      for (const parent of prerequisites(data, node)) {
        const siblings = index.get(parent) ?? [];
        siblings.push(child);
        index.set(parent, siblings);
      }
    }
    childrenByTree.set(data, index);
  }
  return index.get(key) ?? [];
}

export interface VisibilityContext {
  ascendancyId: string | null;
  allocated: ReadonlySet<string>;
  hideOracle?: boolean;
  query?: string;
  variantPreview?: string | null;
  previewPath?: readonly string[] | null;
}

/** Presentation only. Never use the visible set to determine path eligibility. */
export function passiveVisibility(data: TreeData, key: string, view: VisibilityContext) {
  const node = data.nodes[key];
  if (!node || node.isMastery || (node.ascendancyId && node.ascendancyId !== view.ascendancyId)) return 'hidden';
  const gate = node.unlockConstraint;
  if (!gate) return 'available';
  if (gate.ascendancy && gate.ascendancy !== view.ascendancyId) return 'hidden';
  if (view.hideOracle && isOraclePassive(node) && !view.allocated.has(key) && !view.previewPath?.includes(key)) {
    const filter = oracleFilter(view.query ?? '');
    if (!filter || (filter === 'notable' && !node.isNotable)) return 'hidden';
  }
  for (const id of gate.nodes) {
    const parent = data.nodeBySkillId.get(id);
    const required = parent && data.nodes[parent];
    if (!required || (required.ascendancyId && required.ascendancyId !== view.ascendancyId)) return 'hidden';
    // Positionless options share their children's slots. Only one group can be drawn.
    if (required.variantParent && (view.variantPreview ? view.variantPreview !== parent : !view.allocated.has(parent))) return 'hidden';
  }
  return isUnlockConstraintSatisfied(gate, view.ascendancyId, view.allocated, data) ? 'available' : 'locked';
}
