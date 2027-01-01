import type { RefObject } from 'react';
import { classOverrides } from '../data/passiveDisplay';
import { jewelChanges } from '../jewels/view';
import type { TreeData } from '../data/types';
import { useStore } from '../state/store';
import ControlIcon from './ControlIcon';
import { inspectMobileMatch } from './searchNavigation';

interface Props {
  data: TreeData;
  buildButton: RefObject<HTMLButtonElement | null>;
}

/** Shares the collapsed Build row. The count doubles as the overview control. */
export default function MobileSearchNav({ data, buildButton }: Readonly<Props>) {
  const query = useStore((s) => s.searchQuery);
  const matches = useStore((s) => s.searchMatches);
  const cursor = useStore((s) => s.searchCursor);
  const className = useStore((s) => s.className);
  const total = matches.length;
  if (!total) return null;
  const selected = matches[cursor];
  const name = selected && (jewelChanges(useStore.getState(), data).get(selected) ?? classOverrides(data, className)[selected] ?? data.nodes[selected] ?? data.campaignRewards?.[selected])?.name;
  const label = selected ? `Result ${cursor + 1} of ${total}, ${name ?? 'Node'}` : `All ${total} results`;
  const overview = () => {
    const state = useStore.getState();
    state.dismissInspection();
    state.showSearchOverview();
  };
  return (
    <div className="mobile-search-nav" role="group" aria-label={`Search results for ${query}`}>
      <span className="visually-hidden" role="status">{label}</span>
      {total > 1 && <button type="button" aria-label="Previous match" onClick={() => inspectMobileMatch(-1)}>
        <ControlIcon name="previous" size={20} />
      </button>}
      <button type="button" className="mobile-search-count"
        aria-label={total === 1 ? 'Inspect only match' : 'Show all matches'}
        onClick={total === 1 ? () => inspectMobileMatch(1) : overview}>
        {total === 1 ? '1 match' : selected ? `${cursor + 1}/${total}` : `All ${total}`}
      </button>
      {total > 1 && <button type="button" aria-label="Next match" onClick={() => inspectMobileMatch(1)}>
        <ControlIcon name="next" size={20} />
      </button>}
      <button type="button" aria-label="Clear search" onClick={() => {
        useStore.getState().clearSearch();
        buildButton.current?.focus();
      }}>
        <ControlIcon name="close" size={16} />
      </button>
    </div>
  );
}
