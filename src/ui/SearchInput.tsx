import ControlIcon from './ControlIcon';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useStore } from '../state/store';
import type { TreeData } from '../data/types';
import { classOverrides } from '../data/passiveDisplay';
import { jewelChanges } from '../jewels/view';
import { searchFilter, searchFilters } from '../interaction/search';
import { ORACLE } from '../interaction/passiveVisibility';
import { commitSearch, inspectMobileMatch } from './searchNavigation';
import { cameraModes, type SearchCameraMode } from '../state/searchCameraMode';
import { proposeNodeEdit } from '../interaction/nodeActions';
import './SearchInput.css';

const DEBOUNCE_MS = 120;

interface SearchInputProps {
  data: TreeData;
  inputRef: RefObject<HTMLInputElement | null>;
  onMobileSubmit?: () => void;
}

/**
 * Search input on the toolbar.
 *
 *   `[🔍 input                  count   ×]`
 *
 * Debounces the keystroke → matches recompute by 120 ms so per-keystroke
 * scans coalesce. The search index is cached for the active tree and class.
 *
 * Keyboard handled here (not in the global hook): Enter / Shift+Enter step
 * through matches; Alt+Enter inspects the selected node; Esc clears.
 * Global Ctrl/Cmd+F focuses this input via a
 * custom `poe2:focus-search` window event handled by the toolbar.
 */
export default function SearchInput({ data, inputRef, onMobileSubmit }: Readonly<SearchInputProps>) {
  const query = useStore((s) => s.searchQuery);
  const overrides = classOverrides(data, useStore((s) => s.className));
  const resetToken = useStore((s) => s.searchResetToken);
  const matches = useStore((s) => s.searchMatches);
  const cursor = useStore((s) => s.searchCursor);
  const clearSearch = useStore((s) => s.clearSearch);
  const stepSearch = useStore((s) => s.stepSearch);

  const [draft, setDraft] = useState(query);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const pendingTimer = useRef<ReturnType<typeof globalThis.setTimeout> | undefined>(undefined);

  // Sync the visible draft to external clears (Esc hotkey, context switch)
  // via the "set state during render" pattern. The conditional guards against
  // infinite re-render — only query changes or explicit resets update state.
  // The reset token also catches clears while the committed query is empty.
  // Doing this in render (not useEffect) avoids an extra commit pass.
  const [lastQuery, setLastQuery] = useState(query);
  const [lastResetToken, setLastResetToken] = useState(resetToken);
  if (query !== lastQuery || resetToken !== lastResetToken) {
    setLastQuery(query);
    setLastResetToken(resetToken);
    setDraft(query);
  }

  // Debounced commit: every time `draft` changes, schedule a commit; clear
  // any pending one so only the last keystroke wins. The store keeps a
  // committed query current across build edits, even when this input unmounts.
  useEffect(() => {
    const timer = pendingTimer.current = globalThis.setTimeout(() => {
      // A reset may occur before React cleans up this effect.
      if (useStore.getState().searchResetToken !== resetToken) return;
      commitSearch(draft, data);
    }, DEBOUNCE_MS);
    return () => { globalThis.clearTimeout(timer); };
  }, [draft, query, resetToken, data]);

  const hasQuery = draft.length > 0;
  // Don't report stale matches while the latest input is being debounced.
  const feedback = draft === query && draft.trim() ? matchSummary(matches.length, cursor) : '';

  const noResults = Boolean(feedback) && matches.length === 0;
  const selected = cursor >= 0 ? matches[cursor] : undefined;
  const bonus = useStore(s => selected && jewelChanges(s, data).get(selected));
  const announcement = feedback && selected
    ? `Result ${cursor + 1} of ${matches.length}: ${(bonus && bonus.name) ?? overrides[selected]?.name ?? data.nodes[selected]?.name ?? data.campaignRewards?.[selected]?.name ?? 'Node'}`
    : feedback;

  return (
    <div className="tree-search ui-field" data-empty={noResults || undefined}>
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        id="tree-search-input"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent?.isComposing) {
            e.preventDefault();
            // Enter is an explicit navigation request for the text on screen.
            // Flush it now; neither an old result set nor its pending timer
            // may select a different target after this key press.
            globalThis.clearTimeout(pendingTimer.current);
            commitSearch(draft, data);
            if (e.altKey) {
              inspectSearchResult(data);
            } else if (onMobileSubmit && useStore.getState().searchMatches.length) {
              inspectMobileMatch(e.shiftKey ? -1 : 1);
              onMobileSubmit();
            } else stepSearch(e.shiftKey ? -1 : 1);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            useStore.getState().dismissInspection();
            globalThis.clearTimeout(pendingTimer.current);
            setDraft('');
            clearSearch();
            inputRef.current?.blur();
          }
        }}
        placeholder="Search passive tree"
        aria-label="Search passive tree"
        aria-describedby="tree-search-help"
        aria-keyshortcuts="Alt+Enter"
      />
      <span className="visually-hidden" id="tree-search-help">
        {noResults ? 'No matching nodes. Escape clears the search.'
          : 'Enter: next match. Shift+Enter: previous match. Alt+Enter: inspect and edit the selected node.'}
      </span>
      <span className="visually-hidden" role="status">{announcement}</span>
      <label className="tree-search__icon" htmlFor="tree-search-input" aria-hidden="true">
        <ControlIcon name="search" size={16} />
      </label>
      <span className="tree-search__shortcuts" aria-hidden="true">
        {noResults ? <><span>{searchFilter(draft) ? 'No nodes in this group' : 'Try a shorter search'}</span><span><kbd>Esc</kbd> Clear</span></> : <>
          <span><kbd>Enter</kbd> Next</span>
          <span><kbd>Shift+Enter</kbd> Previous</span>
          <span><kbd>Alt+Enter</kbd> Inspect</span>
        </>}
      </span>
      {feedback && <span className="tree-search__count" aria-hidden="true">{feedback}</span>}
      {hasQuery && (
        <button
          type="button"
          onClick={() => { globalThis.clearTimeout(pendingTimer.current); setDraft(''); clearSearch(); inputRef.current?.focus(); }}
          title="Clear search (Esc)"
          aria-label="Clear search"
        >
          <ControlIcon name="close" size={16} />
        </button>
      )}
      <button type="button" className="tree-search__options-toggle" aria-expanded={optionsOpen}
        aria-label="Search filters and camera" title="Search filters and camera"
        onClick={() => setOptionsOpen(!optionsOpen)}>
        <ControlIcon name="filters" />
      </button>
      {optionsOpen && <SearchOptions draft={draft} onFilter={(term) => {
        globalThis.clearTimeout(pendingTimer.current);
        setDraft(term);
        commitSearch(term, data);
      }} />}
    </div>
  );
}

const cameraHelp = {
  automatic: 'Fit matches as you type. Clear search to return to your previous view.',
  selection: 'Move only when you navigate results or return to the overview.',
  manual: 'Highlight matches without moving the camera.',
};

function SearchOptions({ draft, onFilter }: Readonly<{ draft: string; onFilter: (term: string) => void }>) {
  const mode = useStore((s) => s.searchCameraMode);
  const oracle = useStore((s) => s.ascendancyId === ORACLE);
  const hideOracle = useStore((s) => s.hideOracle);
  const setMode = useStore((s) => s.setSearchCameraMode);
  const active = searchFilter(draft);
  return (
    <div className="tree-search__options">
      <div role="group" aria-label="Node filters" className="tree-search__filters">
        {searchFilters.map((filter) => (
          <button key={filter.flag} type="button" aria-pressed={filter === active}
            onClick={() => onFilter(filter === active ? '' : filter.terms[0])}>{filter.label}</button>
        ))}
      </div>
      <span>Use quotes to search for a word like “jewel” in names and stats.</span>
      {oracle && <label>Hide unallocated Oracle passives
        <input type="checkbox" checked={hideOracle}
          onChange={(e) => useStore.setState({ hideOracle: e.target.checked })} />
      </label>}
      {oracle && <span>Search “oracle” or “oracle notable” to reveal matches.</span>}
      <label>Search camera
        <select className="ui-field" value={mode} aria-describedby="search-camera-help"
          onChange={(event) => setMode(event.target.value as SearchCameraMode)}>
          {Object.entries(cameraModes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <span id="search-camera-help">{cameraHelp[mode]}</span>
    </div>
  );
}

function matchSummary(count: number, cursor: number) {
  if (count === 0) return 'No matches';
  if (cursor >= 0) return `${cursor + 1} / ${count}`;
  return count === 1 ? '1 match' : `${count} matches`;
}

/** Search is the keyboard entry point; its details never change the mouse tooltip. */
function inspectSearchResult(data: TreeData): void {
  let state = useStore.getState();
  if (state.searchCursor < 0) { state.stepSearch(1); state = useStore.getState(); }
  const key = state.searchMatches[state.searchCursor];
  if (!key) return;
  const proposal = data.campaignRewards?.[key] ? null : proposeNodeEdit(key, data, state);
  state.dismissInspection();
  state.setHoverState({ nodeKey: key, clientX: 0, clientY: 0, inputType: 'keyboard' },
    !proposal || typeof proposal === 'string' ? null : proposal.path);
}
