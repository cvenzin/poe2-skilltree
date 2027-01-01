import type { TreeData } from '../data/types';
import { visibleSearchMatches } from '../interaction/search';
import { jewelChanges } from '../jewels/view';
import { allAllocated } from '../state/allocation';
import { useStore } from '../state/store';

/** Follow the exact graph key, even when several passives share a name. */
export function inspectLinkedNode(nodeKey: string, mobile: boolean) {
  useStore.getState().setHovered({
    nodeKey, clientX: 0, clientY: 0, inputType: mobile ? 'search' : 'keyboard', linked: true,
  });
}

/** Only an explicit close returns to the result. Panning and edits still cancel normally. */
export function closeInspection() {
  const state = useStore.getState();
  state.dismissInspection();
  if (!state.hovered?.linked || !state.searchMatches.length) return;
  const nodeKey = state.searchMatches[state.searchCursor];
  useStore.setState({ searchStep: state.searchStep + 1 });
  if (state.hovered.inputType === 'search' && nodeKey) {
    state.setHovered({ nodeKey, inputType: 'search', clientX: 0, clientY: 0 });
  }
}

/** Enter and closing Build must see the text on screen, even during debounce. */
export function commitSearch(query: string, data: TreeData) {
  const state = useStore.getState();
  if (query === state.searchQuery) return;
  state.setSearch(query, visibleSearchMatches(query, data, state.ascendancyId,
    allAllocated(state.allocation), state.className, state.hideOracle, jewelChanges(state, data)));
}

/** Guide links inspect rewards on the current tree without creating a draft. */
export function inspectCampaign(target: string, data: TreeData) {
  const state = useStore.getState();
  const reward = /^\d+$/.test(target) ? data.campaignRewards?.[target] : undefined;
  const query = reward?.name ?? (target === 'all' ? 'campaign' : target === 'spirit' ? 'campaign "to Spirit"' : '');
  if (!query || !Object.keys(data.campaignRewards ?? {}).length) {
    state.setValidationMessage('This reward is unavailable. Choose tree 1.0.1 to inspect campaign rewards.');
    return;
  }
  state.dismissInspection();
  useStore.setState({ jewelPreview: null });
  commitSearch(query, data);
  state.showSearchOverview();
  if (reward) {
    state.stepSearch(1);
    state.setHovered({ nodeKey: target, clientX: 0, clientY: 0, inputType: 'keyboard' });
  }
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
