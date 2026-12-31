import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import SeedGrid from './SeedGrid';
import { useSeedSearch } from './useSeedSearch';
import { createPortal } from 'react-dom';
import { buildOptions } from '../../jewels/bonusSearch';
import { findMatches } from '../../interaction/search';
import type { Site } from '../../jewels/calculator';
import type { Query, ResultGroup, Rule } from '../../jewels/finder';
import { families, type Family } from '../../jewels/plan';
import ControlIcon from '../ControlIcon';
import BonusIcon from './BonusIcon';
import type { TreeData } from '../../data/types';

interface Props {
  active?: boolean;
  trial?: number;
  onTrial?: (seed?: number, only?: boolean) => void;
  actions?: HTMLDivElement | null;
  data: TreeData;
  target?: string;
  onTarget: (node?: string) => void;
  family: Family;
  sites: Site[];
  site: Site;
  allocated: Set<string>;
  mode: string;
  rules: Rule[];
  onRules: (rules: Rule[]) => void;
  onResult: (group: ResultGroup, only: boolean, seed?: number) => void;
}

export default function Finder({ active = false, trial, onTrial, actions, data, target, onTarget, family, sites, site, allocated, mode, rules, onRules, onResult }: Readonly<Props>) {
  const { index, ordered, notables, total } = useMemo(() => buildOptions(family), [family]);
  const sample = families[family].sample;
  const [text, setText] = useState('');
  const [area, setScope] = useState('here');
  const pinned = rules.some(r => r.node);
  const scope = pinned ? 'here' : area;
  const candidates = site.nodes.filter(n => !n.keystone);
  const [previousTarget, setPreviousTarget] = useState(target);
  if (target !== previousTarget) {
    setPreviousTarget(target);
    setText('');
  }
  const [only, setOnly] = useState(false);
  const [limit, setLimit] = useState(8);
  const instant = useRef<HTMLDivElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const ids = text.trim() ? findMatches(text, index).map(Number) : ordered;
  const selected = scope === 'here' ? site : undefined;
  const targets = useMemo(() => selected ? [selected] : scope === 'owned' ? sites.filter(s => allocated.has(s.key)) : sites,
    [selected, scope, sites, allocated]);
  const query = useMemo<Query>(() => ({ family, sites: targets, rules, allocated, onlyAllocated: only }),
    [family, targets, rules, allocated, only]);
  const blocked = only && rules.some(r => r.node && !allocated.has(r.node));
  const possible = !blocked && targets.some(s => s.nodes.some(n => !n.keystone && (!only || allocated.has(n.key))));
  const automatic = pinned && scope === 'here' && possible;
  const { results, failed, busy, progress, toggle } = useSeedSearch(query, active && !target, automatic, groups => {
    if (automatic && groups.length) onTrial?.(groups[0]?.seeds[0], only);
    else output.current?.scrollIntoView({ block: 'nearest' });
  });
  function clear() {
    onTrial?.();
    setLimit(8);
  }
  function add(selection: number[], label: string, count: number) {
    clear();
    if (target) {
      onRules([...rules.filter(r => r.node !== target), { node: target, ids: selection, count: 1, label }]);
      setScope('here');
      onTarget();
      return;
    }
    const old = rules.find(r => !r.node && r.ids.join() === selection.join());
    const next = { ids: selection, label, count: count && old ? old.count + 1 : count };
    onRules([...rules.filter(r => r !== old), next]);
    setText('');
  }
  const count = results?.reduce((n, r) => n + r.seeds.length, 0) ?? 0;
  const description = targets.length === 1
    ? (count === 1 ? 'matching seed' : 'matching seeds')
    : (count === 1 ? 'seed and socket match' : 'seed and socket matches');
  const top = automatic && results?.[0];
  const current = top && trial && top.seeds.includes(trial) ? trial : undefined;
  const showingGrid = !!current && active && !target;
  useLayoutEffect(() => {
    if (showingGrid && !document.activeElement?.matches('input, select')) {
      instant.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [showingGrid, results]);
  const submit = top && current ? <button type="button" className="ui-button ui-primary"
    onClick={() => onResult(top, only, current)}>View seed {current}</button> : <button type="button" className="ui-button ui-primary" disabled={!possible || !rules.some(r => r.count)}
    onClick={toggle}>{busy ? 'Cancel search' : 'Find matching seeds'}</button>;
  return <>
    {target ? <div className="tj-target">
      <div><small>Choose a replacement for</small><strong>{data.nodes[target]?.name}</strong></div>
      <button type="button" className="ui-button" autoFocus onClick={() => onTarget()}>Cancel</button>
    </div> : <>
      <div className="tj-fields">
        <label className="toolbar-field"><span>Search in</span>
          <select className="ui-field" value={scope} disabled={pinned} onChange={e => { clear(); setScope(e.target.value); }}>
            <option value="here">Selected socket</option><option value="owned">Allocated sockets</option>
            <option value="all">All {sites.length} sockets</option>
          </select>
        </label>
        <label className="toolbar-field"><span>Exact position</span>
          <select className="ui-field" aria-label="Target notable" value="" onChange={e => onTarget(e.target.value)}>
            <option value="" disabled>Pick notable…</option>
            {candidates.map(n => <option key={n.key} value={n.key}>{data.nodes[n.key]?.name}</option>)}
          </select>
        </label>
      </div>
      <label className="tj-check"><input type="checkbox" checked={only} onChange={e => { clear(); setOnly(e.target.checked); }}/>
        Only allocated nodes · {mode}</label>
      {rules.map(rule => <div className="tj-rule" key={rule.node ? 'node-' + rule.node : rule.ids.join()}>
        {rule.node ? <button type="button" className="tj-edit" onClick={() => onTarget(rule.node)}>
          <small>{data.nodes[rule.node]?.name}</small><strong>→ {rule.label}</strong>
        </button> : <span>{rule.count ? rule.label : 'Exclude · ' + rule.label}</span>}
        {!rule.node && !!rule.count && <select className="ui-field" aria-label={'Minimum copies of ' + rule.label} value={rule.count}
          onChange={e => { clear(); onRules(rules.map(r => r === rule ? { ...r, count: Number(e.target.value) } : r)); }}>
          {Array.from({ length: Math.max(8, rule.count) }, (_, i) => <option key={i} value={i+1}>≥ {i+1}</option>)}
        </select>}
        <button type="button" className="ui-close" aria-label={'Remove ' + (rule.node ? data.nodes[rule.node]?.name : rule.label)} onClick={() => {
          clear(); onRules(rules.filter(r => r !== rule));
        }}><ControlIcon name="close" /></button>
      </div>)}
      {pinned && <small>Changing sockets clears exact positions.</small>}
      {top && current && <div className="tj-instant" ref={instant}>
        <strong role="status">{count.toLocaleString()} {description}</strong>
        {results.length > 1 && <small>Top group · {top.hits} hits · {top.owned} allocated</small>}
        <SeedGrid key={site.key} seeds={top.seeds} value={current} expanded choose={n => onTrial?.(n, only)} />
      </div>}
    </>}
    <label className="toolbar-field"><span>Notable or stat</span>
      <input className="ui-field tj-search" value={text} placeholder={family === 'uh' ? 'Try attack damage or Unfiltered Brutality' : 'Try fire damage or Scorched Earth'}
        onChange={e => setText(e.target.value)} />
    </label>
    {!ids.length && <div className="tj-note">No matching {families[family].name} notables.</div>}
    {!target && !text && !rules.length && <button type="button" className="tj-sample"
      onClick={() => {
        clear();
        onRules([{ ids: [sample], label: notables[sample]!.name, count: 2 }]);
      }}>Try 2 × {notables[sample]!.name} →</button>}
    {!!ids.length && (target || text || !rules.length) && <div key={target} className={target ? 'tj-choices' : 'tj-options'}>
      <small className="tj-odds">Approximate chance per notable</small>
      {!target && text.trim() && ids.length > 1 && <div className="tj-rule">
        <span>Any of {ids.length} matches</span>
        <button type="button" className="ui-button" onClick={() => add(ids, text.trim(), 1)}>Require</button>
        <button type="button" className="ui-button" onClick={() => add(ids, text.trim(), 0)}>Exclude</button>
      </div>}
      {ids.map(id => {
        const n = notables[id]!;
        const content = <>
          <BonusIcon bonus={n} />
          <span><strong>{n.name}</strong><span className="tj-stats">{n.stats.join(' · ')}</span></span>
          <small>{(100 * n.weight / total).toFixed(1)}%</small>
        </>;
        if (target) return <button key={id} type="button" className="tj-option tj-pick" aria-label={'Choose ' + n.name}
          onClick={() => add([id], n.name, 1)}>{content}</button>;
        return <div key={id} className="tj-option">
          <div className="tj-pick">{content}</div>
          <div className="tj-actions">
            <button type="button" className="ui-button" aria-label={'Require ' + n.name} onClick={() => add([id], n.name, 1)}>Require</button>
            <button type="button" className="ui-button" aria-label={'Exclude ' + n.name} onClick={() => add([id], n.name, 0)}>Exclude</button>
          </div>
        </div>;
      })}
    </div>}
    {!target && <>
    {blocked ? <div className="ui-warning">A targeted notable is unallocated. Turn off “Only allocated nodes” or remove it.</div>
      : !possible && <div className="tj-note">No eligible notables. Expand the search area or include unallocated nodes.</div>}
    {actions ? createPortal(submit, actions) : submit}
    <div ref={output} aria-live="polite">
      {failed && 'Search failed. Try again or reload the planner.'}
      {busy && (targets.length > 1 && progress ? 'Checking socket ' + progress + ' of ' + targets.length + '…' : 'Checking seeds…')}
      {results && (!top || results.length > 1) && <div className="tj-results">
        <strong>{top ? 'Other groups' : count ? count.toLocaleString() + ' ' + description : 'No results. Try fewer restrictions.'}</strong>
        {results.slice(top ? 1 : 0, limit).map(group => <button type="button" className="ui-button tj-result"
          key={group.socket + '-' + group.hits + '-' + group.owned} onClick={() => onResult(group, only)}>
          <span>Near {sites.find(s => s.key === group.socket)?.label}
            <small>{group.hits} {group.hits === 1 ? 'hit' : 'hits'} · {group.owned} allocated</small></span>
          <span>{group.seeds.length} {group.seeds.length === 1 ? 'seed' : 'seeds'}</span><ControlIcon name="next" />
        </button>)}
        {limit < results.length && <button type="button" className="ui-button" onClick={() => setLimit(limit+10)}>Show more</button>}
      </div>}
    </div>
    </>}
  </>;
}
