import { useMemo, useRef, useState, type ReactNode } from 'react';
import { findMatches } from '../../interaction/search';
import { buildOptions } from '../../jewels/bonusSearch';
import { families, type Family } from '../../jewels/plan';
import ControlIcon from '../ControlIcon';
import BonusIcon from './BonusIcon';

interface Props {
  family: Family;
  mobile: boolean;
  exact: boolean;
  showResults: boolean;
  example?: ReactNode;
  add: (ids: number[], label: string, count: number) => void;
}

export default function EffectOptions({ family, mobile, exact, showResults, example, add }: Readonly<Props>) {
  const { index, ordered, notables, total } = useMemo(() => buildOptions(family), [family]);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [expanded, setExpanded] = useState<string>();
  const [copies, setCopies] = useState(1);
  const query = text.trim();
  const ids = query ? findMatches(text, index).map(Number) : ordered;

  function actions(selection: number[], label: string, group = false) {
    function choose(count: number) {
      add(selection, label, count);
      setExpanded(undefined);
      setText('');
      if (!mobile) search.current?.focus({ preventScroll: true });
    }
    return <div className="tj-actions">
      <select aria-label="Copies to add" className="ui-field" value={copies} onChange={e => setCopies(Number(e.target.value))}>
        {Array.from({ length: 8 }, (_, i) => <option key={i} value={i+1}>≥ {i+1}</option>)}
      </select>
      <button type="button" className="ui-button" aria-label={group ? undefined : 'Require ' + label} onClick={() => choose(copies)}>Require</button>
      <button type="button" className="ui-button" aria-label={group ? undefined : 'Exclude ' + label} onClick={() => choose(0)}>Exclude</button>
    </div>;
  }

  function option(selection: number[], label: string, content: ReactNode, group = false) {
    const key = group ? 'group' : label;
    if (exact) return <button key={key} type="button" className="tj-option tj-pick" aria-label={'Choose ' + label}
      onClick={() => add(selection, label, 1)}>{content}</button>;
    const open = expanded === key;
    return <div className="tj-option" key={key}>
      <button className="tj-pick" type="button" aria-expanded={open} onClick={event => {
        setCopies(1);
        setExpanded(open ? undefined : key);
        if (!open) {
          const row = event.currentTarget.parentElement;
          requestAnimationFrame(() => row?.scrollIntoView({ block: 'nearest' }));
        }
      }}>{content}<ControlIcon name={open ? 'down' : 'next'} size={16} /></button>
      {open && actions(selection, label, group)}
    </div>;
  }

  return <>
    <div className="toolbar-field tj-query">
      {mobile ? <ControlIcon name="search" /> : <div className="tj-query-heading">
        <label htmlFor="tj-search">Notable or stat</label>
        {!exact && !text && example}
      </div>}
      <input ref={search} id="tj-search" className="ui-field tj-search" value={text} aria-label="Notable or stat"
        placeholder={mobile ? 'Search by name or stat' : family === 'uh' ? 'Try attack damage or Unfiltered Brutality' : 'Try fire damage or Scorched Earth'}
        onChange={e => {
          if (mobile) e.currentTarget.closest('.toolbar-content')?.scrollTo(0, 0);
          else list.current?.scrollTo(0, 0);
          setExpanded(undefined);
          setText(e.target.value);
        }} />
    </div>
    {!ids.length && <div className="tj-note">No matching {families[family].name} notables.</div>}
    {!!ids.length && (mobile || exact || text || !showResults) && <div ref={list} className="tj-choices">
      {!mobile && <small className="tj-odds">Approximate chance per notable</small>}
      {!exact && query && ids.length > 1 && option(ids, query, <span>Any of {ids.length} matches</span>, true)}
      {ids.map(id => {
        const n = notables[id]!;
        return option([id], n.name, <>
          <BonusIcon bonus={n} />
          <span><strong>{n.name}</strong><span className="tj-stats">{n.stats.join(' · ')}</span></span>
          <small title="Approximate chance per notable">{(100 * families[family].notables[id]!.weight / total).toFixed(1)}%</small>
        </>);
      })}
    </div>}
  </>;
}
