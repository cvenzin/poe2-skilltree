import type { TreeData } from '../data/types';
import { allAllocated } from '../state/allocation';
import type { AppState } from '../state/store';
import { calculate, jewelSites } from './calculator';
import type { JewelPlan, Leader } from './plan';
import type { Bonus } from './kalguur';

export interface JewelPreview {
  socket: string;
  seed?: number;
  leader: Leader;
  mods?: JewelPlan['mods'];
  highlights: readonly string[];
  left: number;
  bottom: number;
  focus: number;
  inspected?: string;
  target?: string;
  trial?: { seed: number; highlights: readonly string[] };
  pins?: readonly string[];
  // Remount the editing session when a standalone preview link opens.
  session?: number;
}

// Automatic finder previews are temporary. Keep the player's input and saved build intact.
export function visiblePreview(preview: JewelPreview | null) {
  return preview?.trial ? { ...preview, ...preview.trial, mods: undefined } : preview;
}

const empty = new Map<string, Bonus>();
const cache = new WeakMap<TreeData, {
  allocation: AppState['allocation']; ascendancy: string | null;
  plan: JewelPlan | JewelPreview; changes: Map<string, Bonus>;
}>();

/** An unallocated plan only changes the tree while explicitly previewing. */
export function jewelChanges(state: AppState, data: TreeData) {
  const { allocation, ascendancyId } = state;
  const plan = visiblePreview(state.jewelPreview) ?? state.jewel;
  if (!plan?.seed || (!state.jewelPreview && !allocation.shared.has(plan.socket))) return empty;
  const cached = cache.get(data);
  if (cached?.plan.socket === plan.socket && cached.plan.seed === plan.seed && cached.plan.leader === plan.leader &&
    cached.plan.mods === plan.mods &&
    cached.allocation === allocation && cached.ascendancy === ascendancyId) return cached.changes;
  const site = jewelSites(data, { allocated: allAllocated(allocation), ascendancyId }).find(s => s.key === plan.socket);
  const changes = site ? calculate(site, { ...plan, seed: plan.seed }) : empty;
  cache.set(data, { allocation, ascendancy: ascendancyId, plan, changes });
  return changes;
}
