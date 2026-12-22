import type { TreeData } from '../data/types';
import { visibleSearchMatches } from '../interaction/search';
import { allAllocated } from '../state/allocation';
import { useStore } from '../state/store';

/** Enter and closing Build must see the text on screen, even during debounce. */
export function commitSearch(query: string, data: TreeData) {
  const state = useStore.getState();
  if (query === state.searchQuery) return;
  state.setSearch(query, visibleSearchMatches(query, data, state.ascendancyId,
    allAllocated(state.allocation), state.className, state.hideOracle));
}

/** Reuse the search cursor, but never arm a canvas tap or propose a refund. */
export function inspectMobileMatch(delta: 1 | -1) {
  const state = useStore.getState();
  if (!state.searchMatches.length) return;
  state.dismissInspection();
  state.stepSearch(delta);
  const { searchMatches, searchCursor } = useStore.getState();
  const nodeKey = searchMatches[searchCursor];
  if (nodeKey) state.setHovered({ nodeKey, inputType: 'search', clientX: 0, clientY: 0 });
}
