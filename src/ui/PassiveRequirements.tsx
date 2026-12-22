import type { TreeData } from '../data/types';
import { classOverrides } from '../data/passiveDisplay';
import { isOraclePassive, prerequisites, unlocks } from '../interaction/passiveVisibility';
import { useStore } from '../state/store';
import { commitSearch } from './searchNavigation';

/** Use ordinary search navigation so following a link never arms a tap. */
function inspect(data: TreeData, key: string, name: string, mobile: boolean) {
  useStore.getState().dismissInspection();
  commitSearch(name, data);
  const cursor = useStore.getState().searchMatches.indexOf(key);
  if (cursor < 0) return;
  useStore.setState((s) => ({ searchCursor: cursor, searchStep: s.searchStep + 1 }));
  useStore.getState().setHoverState({ nodeKey: key, clientX: 0, clientY: 0,
    inputType: mobile ? 'search' : 'keyboard' }, null);
}

export default function PassiveRequirements({ data, nodeKey, allocated, display }: Readonly<{
  data: TreeData; nodeKey: string; allocated: ReadonlySet<string>; display: 'hover' | 'touch' | 'inspector';
}>) {
  const node = data.nodes[nodeKey]!;
  const required = prerequisites(data, node);
  const missing = required.filter((key) => !allocated.has(key));
  const children = unlocks(data, nodeKey);
  const oracle = children.some((key) => isOraclePassive(data.nodes[key]!));
  const named = children.filter((key) => data.nodes[key]?.isNotable);
  const small = children.length - named.length;
  const progress = required.length > 1;
  const overrides = classOverrides(data, useStore((s) => s.className));
  const link = (key: string) => {
    const name = overrides[key]?.name ?? data.nodes[key]?.name ?? key;
    return display === 'hover' ? <span key={key}>{name}</span> :
      <button key={key} type="button" onClick={() => inspect(data, key, name, display === 'touch')}>{name}</button>;
  };
  return <>
    {(missing.length > 0 || (progress && node.isFree)) && <div className="passive-requirements">
      <strong>{missing.length ? 'Requires' : 'Requirements met'}{progress && ` · ${required.length - missing.length}/${required.length}`}{node.isFree && ' · Free'}</strong>
      {(progress ? required : missing).map((key) => allocated.has(key)
        ? <span key={key}>✓ {data.nodes[key]?.name}</span> : link(key))}
    </div>}
    {children.length > 0 && <div className="passive-requirements">
      <strong>Unlocks</strong>
      {oracle ? (display === 'hover' ? <span>{children.length} Oracle passives</span> :
        <button type="button" onClick={() => {
          useStore.getState().dismissInspection();
          commitSearch('oracle', data);
          useStore.getState().showSearchOverview();
        }}>Highlight {children.length} Oracle passives</button>) : <>
        {named.map(link)}
        {small > 0 && <span>{small} small passive{small === 1 ? '' : 's'}</span>}
      </>}
    </div>}
  </>;
}
