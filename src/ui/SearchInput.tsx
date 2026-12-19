import ControlIcon from './ControlIcon';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useStore } from '../state/store';
import { allAllocated } from '../state/allocation';
import type { TreeData } from '../data/types';
import { classOverrides } from '../data/passiveDisplay';
import { visibleSearchMatches } from '../interaction/search';
import { proposeNodeEdit } from '../interaction/nodeActions';
import './SearchInput.css';

const DEBOUNCE_MS = 120;

interface SearchInputProps {
  data: TreeData;
  inputRef: RefObject<HTMLInputElement | null>;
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
export default function SearchInput({ data, inputRef }: Readonly<SearchInputProps>) {
  const query = useStore((s) => s.searchQuery);
  const overrides = classOverrides(data, useStore((s) => s.className));
  const resetToken = useStore((s) => s.searchResetToken);
  const matches = useStore((s) => s.searchMatches);
  const cursor = useStore((s) => s.searchCursor);
  const setSearch = useStore((s) => s.setSearch);
  const clearSearch = useStore((s) => s.clearSearch);
  const stepSearch = useStore((s) => s.stepSearch);

  const [draft, setDraft] = useState(query);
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
    if (query === '' || resetToken !== lastResetToken) setDraft('');
  }

  // Debounced commit: every time `draft` changes, schedule a commit; clear
  // any pending one so only the last keystroke wins. The store keeps a
  // committed query current across build edits, even when this input unmounts.
  useEffect(() => {
    const timer = pendingTimer.current = globalThis.setTimeout(() => {
      // A reset may occur before React cleans up this effect.
      if (useStore.getState().searchResetToken !== resetToken) return;
      if (draft.trim().length === 0) {
        if (matches.length === 0 && draft === query) return;
        setSearch(draft, []);
        return;
      }
      const state = useStore.getState();
      setSearch(draft, visibleSearchMatches(draft, data, state.ascendancyId, allAllocated(state.allocation), state.className));
    }, DEBOUNCE_MS);
    return () => { globalThis.clearTimeout(timer); };
  }, [draft, query, resetToken, data, matches.length, setSearch]);

  const hasQuery = draft.length > 0;
  // Don't report stale matches while the latest input is being debounced.
  const feedback = draft === query && draft.trim() ? matchSummary(matches.length, cursor) : '';

  const noResults = Boolean(feedback) && matches.length === 0;
  const selected = cursor >= 0 ? matches[cursor] : undefined;
  const announcement = feedback && selected
    ? `Result ${cursor + 1} of ${matches.length}: ${overrides[selected]?.name ?? data.nodes[selected]?.name ?? 'Node'}`
    : feedback;

  return (
    <div className="tree-search ui-field" data-empty={noResults || undefined}>
      <input
        ref={inputRef}
        type="search"
        id="tree-search-input"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            // Enter is an explicit navigation request for the text on screen.
            // Flush it now; neither an old result set nor its pending timer
            // may select a different target after this key press.
            globalThis.clearTimeout(pendingTimer.current);
            const state = useStore.getState();
            setSearch(draft, visibleSearchMatches(draft, data,
              state.ascendancyId, allAllocated(state.allocation), state.className));
            if (e.altKey) {
              if (useStore.getState().searchCursor < 0) stepSearch(1);
              inspectSearchResult(data);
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
        {noResults ? 'Try a shorter search. Escape clears the search.'
          : 'Enter: next match. Shift+Enter: previous match. Alt+Enter: inspect and edit the selected node.'}
      </span>
      <span className="visually-hidden" role="status">{announcement}</span>
      <label className="tree-search__icon" htmlFor="tree-search-input" aria-hidden="true">
        <ControlIcon name="search" size={16} />
      </label>
      <span className="tree-search__shortcuts" aria-hidden="true">
        {noResults ? <><span>Try a shorter search</span><span><kbd>Esc</kbd> Clear</span></> : <>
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
  const proposal = proposeNodeEdit(key, data, state);
  state.dismissInspection();
  state.setHoverState({ nodeKey: key, clientX: 0, clientY: 0, inputType: 'keyboard' },
    typeof proposal === 'string' ? null : proposal.path);
}
