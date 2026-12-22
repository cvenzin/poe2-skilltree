import type { TreeData } from '../../data/types';
import { buildPathingContext } from '../../interaction/pathingContext';
import type { Allocation } from '../../state/allocation';
import type { MountContext } from './types';
import { passiveVisibility } from '../../interaction/passiveVisibility';
import { useStore } from '../../state/store';

/** Recompute the constraint-derived parts of `ctx.pathing` from the latest
 *  allocation. Called on every allocation change because constraints (and the
 *  per-mode block sets) flip when nodes are added or removed. Preserves the
 *  existing `ascendancyId` / `classStartKey` — those only change in
 *  {@link swapContext}. */
export function refreshConstraintState(
  ctx: MountContext,
  data: TreeData,
  allocation: Allocation,
): void {
  if (!ctx.pathing) return;
  const { classStartKey, ascendancyId, frontierKeys } = ctx.pathing;
  ctx.pathing = buildPathingContext(data, classStartKey, ascendancyId, frontierKeys, allocation);
}

/** Locked wraps are inspectable. Only hidden wraps lose hit testing and edges. */
export function applyConstraintVisibility(ctx: MountContext, data: TreeData): void {
  if (!ctx.pathing) return;
  const { ascendancyId, allAllocated: allocated } = ctx.pathing;
  const { hideOracle, searchQuery: query, variantPreview, previewPath } = useStore.getState();
  const view = { ascendancyId, allocated, hideOracle, query, variantPreview, previewPath };
  for (const key of ctx.constrainedWraps) {
    const wrap = ctx.nodeWraps.get(key);
    if (!wrap) continue;
    const status = passiveVisibility(data, key, view);
    wrap.visible = status !== 'hidden';
    wrap.eventMode = wrap.visible ? 'static' : 'none';
    wrap.cursor = status === 'locked' ? 'help' : 'pointer';
  }
  applyConstraintContrast(ctx);
}

/** Reapply after search dimming, including when only the focused result changes. */
export function applyConstraintContrast(ctx: MountContext): void {
  if (!ctx.pathing) return;
  const { hovered, searchMatches, searchCursor, variantPreview } = useStore.getState();
  const matches = searchMatches.length ? new Set(searchMatches) : null;
  for (const key of ctx.constrainedWraps) {
    const wrap = ctx.nodeWraps.get(key);
    if (!wrap?.visible) continue;
    const focused = hovered?.nodeKey === key || searchMatches[searchCursor] === key ||
      (variantPreview && ctx.ascendancyNodeKeys.has(key));
    const dim = matches && !matches.has(key);
    wrap.alpha = focused ? 1 : dim ? 0.35 : ctx.pathing.lockedKeys.has(key) ? 0.57 : 1;
  }
}
