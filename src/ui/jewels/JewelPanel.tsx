import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { TreeData } from '../../data/types';
import { allAllocated, frontierForMode } from '../../state/allocation';
import { useStore } from '../../state/store';
import { matchesRule } from '../../jewels/finder';
import type { SocketOrder } from '../../jewels/socketRanking';
import BestSocket from './BestSocket';
import JewelGoals, { JewelArt } from './JewelGoals';
import { firstVisit } from './introduction';
import JewelChanges from './JewelChanges';
import JewelInputs from './JewelInputs';
import SocketMap from './SocketMap';
import CopyAction from './CopyAction';
import { jewelLink } from '../../jewels/link';
import { isOverride } from '../../jewels/desecration';
import { calculate, jewelSites } from '../../jewels/calculator';
import { encodeJewel, families, familyFor, parseItem, validSeed, type Family, type JewelPlan } from '../../jewels/plan';
import type { Bonus } from '../../jewels/kalguur';
import Tribute from './Tribute';
import type { JewelPreview } from '../../jewels/view';
import type { ResultGroup, Rule } from '../../jewels/finder';
import ControlIcon from '../ControlIcon';
import Finder from './Finder';
import { defaultTrade } from '../../jewels/trade';
import Trade from './Trade';
import './JewelPanel.css';

function update(patch: Partial<JewelPreview>) {
  const current = useStore.getState().jewelPreview;
  if (current) useStore.setState({ jewelPreview: { ...current, ...patch } });
}

function close() {
  useStore.getState().dismissInspection();
  useStore.setState({ jewelPreview: null });
}

export default function JewelPanel({ data, preview, mobile }: Readonly<{
  data: TreeData; preview: JewelPreview; mobile: boolean;
}>) {
  const saved = useStore(s => s.jewel);
  const allocation = useStore(s => s.allocation);
  const mode = useStore(s => s.allocationMode);
  const ascendancyId = useStore(s => s.ascendancyId);
  const allocated = useMemo(() => frontierForMode(allocation, mode), [allocation, mode]);
  const sites = useMemo(() => jewelSites(data, { allocated: allAllocated(allocation), ascendancyId }), [data, allocation, ascendancyId]);
  const site = sites.find(s => s.key === preview.socket)!;
  const [page, setPage] = useState<'goals' | 'best' | 'effects' | 'more' | undefined>(() =>
    !mobile && !preview.seed && !preview.target && firstVisit() ? 'goals' : undefined);
  const [order, setOrder] = useState<SocketOrder>('build');
  const [filter, setFilter] = useState('');
  const [settings, setSettings] = useState(defaultTrade);
  const [search, setFinder] = useState(false);
  const [actions, setActions] = useState<HTMLDivElement | null>(null);
  const [map, setMap] = useState(false);
  const finder = search || !!preview.target;
  const [rules, setRules] = useState<Rule[]>([]);
  const [group, setGroup] = useState<{ result: ResultGroup; only: boolean }>();
  const [compact, setCompact] = useState(false);
  const [input, setInput] = useState(String(preview.seed ?? ''));
  const [error, setError] = useState('');
  const panel = useRef<HTMLElement>(null);
  const compare = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const { socket, seed, leader, mods } = preview;
  const plan = useMemo(() => seed ? { socket, seed, leader, mods } : undefined, [socket, seed, leader, mods]);
  const family = familyFor(leader);
  const { notables, min, max, example, name } = families[family];
  const picking = mobile && (!!preview.target || page === 'effects');
  const subpage = picking || page === 'more';
  const short = mobile && !picking && !compact && (page === 'more' || (!page && (finder || !seed)));
  if ((preview.target && page) || (mobile && page === 'goals') ||
    (!mobile && (page === 'effects' || page === 'more'))) setPage(undefined);
  if (preview.target && compact) setCompact(false);
  if (rules.some(r => r.node) && !preview.pins?.length) setRules(rules.filter(r => !r.node));
  const range = min + '–' + max.toLocaleString('en-US');
  // A different socket rolls different passives even for the same number.
  if (group && group.result.socket !== socket) setGroup(undefined);
  const seeds = group?.result.seeds;
  const changes = useMemo(() => plan ? calculate(site, plan) : new Map<string, Bonus>(), [site, plan]);
  const keys = site.nodes.map(n => n.key).filter(k => changes.has(k)).sort((a,b) =>
    Number(allocated.has(b)) - Number(allocated.has(a)) ||
    Number(preview.highlights.includes(b)) - Number(preview.highlights.includes(a)) ||
    Number(isOverride(changes.get(b)!)) - Number(isOverride(changes.get(a)!)));
  const equipped = allocated.has(socket);
  const same = saved && plan && encodeJewel(saved) === encodeJewel(plan);
  const modeLabel = mode === 'shared' ? 'Main' : 'Set ' + mode.slice(-1);
  useLayoutEffect(() => {
    const el = panel.current!;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      update({ left: mobile ? 0 : rect.right, bottom: mobile ? window.innerHeight - rect.top : 0 });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener('resize', measure);
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, [mobile]);
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0; }, [finder, socket, family, preview.target, page]);

  function trial(value?: number, only = false) {
    if (!value) { update({ trial: undefined }); return; }
    const highlights = matchKeys(site, value, only);
    update({ trial: { seed: value, highlights }, inspected: undefined });
  }
  function matchKeys(next: typeof site, value: number, only: boolean, modifiers?: readonly string[]) {
    return [...calculate(next, { socket: next.key, seed: value, leader, mods: modifiers })].filter(([key, n]) =>
      matchesRule(rules, key, notables.findIndex(row => row === n)) && (!only || allocated.has(key))).map(([key]) => key);
  }
  function chooseSeed(value: number, result = group) {
    const next = sites.find(s => s.key === result?.result.socket) ?? site;
    setSettings({ ...settings, batchPage: 0, filters: mods ? undefined : settings.filters });
    const nextPlan = { socket: next.key, seed: value, leader, mods: undefined };
    const highlights = matchKeys(next, value, !!result?.only);
    setInput(String(value));
    setError('');
    update({ ...nextPlan, highlights, trial: undefined, inspected: undefined });
  }
  function changeFamily(next: Family, item?: Omit<JewelPlan, 'socket'>) {
    setGroup(undefined);
    setSettings(defaultTrade);
    setRules([]);
    setFilter('');
    setOrder('build');
    if (page === 'best') setPage(undefined);
    setInput(String(item?.seed ?? ''));
    setError('');
    update({ trial: undefined, seed: item?.seed, leader: item?.leader ?? families[next].leader, mods: item?.mods,
      highlights: [], inspected: undefined, pins: [], target: undefined });
  }

  function enter(value: string) {
    const item = parseItem(value);
    if (item && familyFor(item.leader) !== family) return changeFamily(familyFor(item.leader), item);
    if (mods || item) setSettings({ ...settings, filters: undefined });
    const number = item?.seed ?? (/^\d{1,5}$/.test(value.trim()) ? Number(value) : 0);
    const valid = validSeed(number, family);
    setInput(item ? String(number) : value.length < 12 ? value.trim() : '');
    setError(item === null ? 'Check the English item text. Undying Hate allows one attribute bonus, one small-passive bonus and two notable replacements.' :
      valid || !value ? '' : /\D/.test(value.trim()) ? 'Paste the English item text or enter its number.' : 'Seed range ' + range + '.');
    setGroup(undefined);
    update({ seed: valid ? number : undefined, leader: item?.leader ?? leader, mods: item?.mods, highlights: [], inspected: undefined });
  }
  function exitRanking() {
    setPage(undefined);
    requestAnimationFrame(() => compare.current?.focus({ preventScroll: true }));
  }

  function selectSocket(key: string, matches?: string[]) {
    if (key !== socket || matches) {
      update({ socket: key, highlights: matches ?? [], pins: key === socket ? preview.pins : [],
        trial: undefined, inspected: undefined, target: undefined, focus: preview.focus + 1 });
    } else update({ focus: preview.focus + 1 });
    if (page === 'best') exitRanking();
    setMap(false);
  }

  function showTab(next: boolean) {
    setFinder(next);
    setPage(undefined);
    update({ trial: next ? preview.trial : undefined, target: undefined, inspected: undefined });
  }

  function save() {
    if (!plan) return;
    useStore.getState().setJewel(plan);
    close();
  }

  function back() {
    if (!subpage) return close();
    setPage(undefined);
    if (preview.target) update({ target: undefined, inspected: undefined });
    const selector = page === 'more' ? '.tj-more' : search ? '.tj-add' : '.tj-tabs [aria-pressed=true]';
    requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>(selector)?.focus({ preventScroll: true }));
  }

  const visibleSeed = preview.trial?.seed ?? seed;
  function headerTitle() {
    if (picking && preview.target) return <span className="tj-target">Replace {data.nodes[preview.target]?.name}</span>;
    if (picking) return 'Choose effect';
    if (page === 'more') return 'Jewel actions';
    if (compact) return name + (visibleSeed ? ' · ' + visibleSeed : '');
    return <>
      {page !== 'goals' && <JewelArt family={family} />}
      <select className="tj-family" aria-label="Timeless jewel type" value={family}
        onChange={e => changeFamily(e.target.value as Family)}>
        {Object.entries(families).map(([key, f]) => <option key={key} value={key}>{f.name}</option>)}
      </select>
    </>;
  }

  const trade = plan && <Trade key={family} plan={plan} seeds={seeds} settings={settings} onChange={setSettings} />;
  const guide = <a className="tj-guide" target="_blank" rel="noopener noreferrer" href={import.meta.env.BASE_URL + 'guides/timeless-jewels/'}>Timeless jewel guide ↗</a>;
  const extraActions = <>
    {plan && <CopyAction key={encodeJewel(plan)} preview value={() => jewelLink(plan, location.origin)}
      label="Share jewel" manualLabel="Copy this preview link" title="Copy this jewel and socket without your build" />}
    {saved && <button type="button" className="ui-button" onClick={() => { useStore.getState().setJewel(); close(); }}>Remove {saved.seed}</button>}
  </>;
  const compareButton = <button ref={compare} className="tj-sample" type="button" onClick={e => {
      setPage('best');
      if (!e.detail) requestAnimationFrame(() => panel.current?.querySelector<HTMLInputElement>('.tj-best input')?.focus());
    }}>
      <ControlIcon name="target" size={16} /> Find best socket
    </button>;
  return <section ref={panel} data-picker={picking || undefined}
    data-short={short || undefined}
    className={'tree-toolbar tj-panel' + (compact ? ' tj-compact' : page === 'goals' ? ' tj-intro' : '')}
    onKeyDown={e => {
      if (e.key === 'Escape' && subpage && !useStore.getState().hovered) { e.preventDefault(); back(); }
      if (e.key === 'Escape' && page === 'best') { e.preventDefault(); exitRanking(); }
    }}
    aria-label="Timeless jewels" onPointerDownCapture={() => {
      if (useStore.getState().hovered) useStore.getState().dismissInspection();
    }}>
    <header className="toolbar-header">
      <button key={subpage ? 'cancel' : 'build'} className="ui-close" type="button" onClick={back}
        aria-label={picking ? 'Cancel' : page === 'more' ? 'Back to preview' : 'Back to build'} autoFocus><ControlIcon name="previous" /></button>
      <span className="toolbar-title">{headerTitle()}</span>
      <button className="ui-close" type="button" aria-label={compact ? 'Expand jewel panel' : 'Collapse jewel panel'}
        aria-expanded={!compact} onClick={() => { if (subpage) setPage(undefined); update({ target: undefined }); setCompact(!compact); }}><ControlIcon name={compact ? 'update' : 'down'} /></button>
    </header>
    {!page && !picking && <div className="tj-tabs">
      <button type="button" aria-pressed={!finder} onClick={() => showTab(false)}>{mobile ? 'Preview' : 'Preview jewel'}</button>
      <button type="button" aria-pressed={finder} onClick={() => showTab(true)}>Find seeds</button>
    </div>}
    <div className="toolbar-content" ref={body}>
      {page === 'more' && <div className="tj-extra">{trade}{extraActions}</div>}
      {page === 'goals' && <JewelGoals family={family} choose={next => {
        showTab(next);
        requestAnimationFrame(() => panel.current?.querySelector<HTMLInputElement>(next ? '.tj-search' : '#tj-seed')?.focus());
      }} />}
      {page === 'best' && plan && <BestSocket data={data} sites={sites} plan={plan}
        order={order} onOrder={setOrder} filter={filter} onFilter={setFilter} onChoose={selectSocket} />}
      {!page && !preview.target && <div className="tj-socket">
        <label className="toolbar-field">{!mobile && <span>Socket · {equipped ? 'Allocated' : 'Unallocated'}</span>}
          <select className="ui-field" aria-label="Jewel socket" value={socket}
            onChange={e => selectSocket(e.target.value)}>
            {sites.map(s => <option key={s.key} value={s.key}>{allocated.has(s.key) ? '✓ ' : ''}{!mobile && 'Near '}{s.label} · {s.key}</option>)}
          </select>
        </label>
        <button className="ui-button" type="button" aria-label="Open socket map" title="Open socket map"
          onClick={() => setMap(true)}><ControlIcon name="map" /></button>
        <button className="ui-button" type="button" aria-label="Centre socket" title="Centre socket"
          onClick={() => update({ focus: preview.focus + 1 })}><ControlIcon name="target" /></button>
      </div>}
      {map && <SocketMap data={data} sites={sites} allocated={allocated} selected={socket}
        onChoose={selectSocket} onClose={() => setMap(false)} />}
      <div className="tj-section" hidden={!finder || (!!page && !picking)}>
        {mods && !picking && <small>Find seeds checks base rolls only. Returning to preview keeps your item.</small>}
        <Finder mobile={mobile} picking={picking} onPick={open => open ? setPage('effects') : back()}
          active={finder && (!page || picking)} trial={preview.trial?.seed} onTrial={trial} actions={finder ? actions : null} key={family} data={data} family={family} target={preview.target}
          onTarget={target => update({ target, inspected: target })} sites={sites} site={site} allocated={allocated} mode={modeLabel} rules={rules}
          onRules={next => {
            setRules(next);
            if (!next.some(r => r.node)) setGroup(undefined);
            setFinder(true);
            update({ trial: undefined, highlights: next.some(r => r.node) ? preview.highlights : [],
              pins: next.flatMap(r => r.node ?? []) });
          }}
          onResult={(result, only, selected) => {
            setGroup({ result, only });
            chooseSeed(selected ?? result.seeds[0]!, { result, only });
            setFinder(false);
          }} />
      </div>
      <div className="tj-section" hidden={finder || !!page}>
        <JewelInputs mobile={mobile} leader={leader} seed={seed} seeds={seeds} value={input} error={error}
          enter={enter} choose={chooseSeed} onLeader={l => update({ leader: l })} />
        {!seed && !error && <div className="tj-empty">
          {!mobile && <><strong>Already have a jewel?</strong>
          <span>Paste its English item text or enter the number of {family === 'uh' ? 'souls' : 'songworthy deeds'} above.</span></>}
          <button className="ui-button" type="button" onClick={() => enter(String(example))}>Try seed {example}</button>
          {!mobile && <span>Looking for a specific bonus? Tap a notable in the circle or choose <b>Find seeds</b>.</span>}
        </div>}
        {seed && <>
          <div className="tj-overview">
            <div className="tj-note" role="status">{keys.length} changes · {keys.filter(k => allocated.has(k)).length} in {modeLabel}
              {preview.highlights.length > 0 && <strong> · {preview.highlights.length} {preview.highlights.length === 1 ? 'match' : 'matches'}</strong>}
            </div>
            {mobile && compareButton}
          </div>
          {!mobile && <div className="tj-tools">{compareButton}{trade}</div>}
          {family === 'uh' && <Tribute key={seed} mods={mods} changes={changes} allocated={allocated} mode={modeLabel}
            onMods={next => {
              setSettings({ ...settings, filters: undefined });
              update({ mods: next, inspected: undefined, highlights: group ? matchKeys(site, seed, group.only, next) : [] });
            }} />}
          <JewelChanges keys={keys} changes={changes} allocation={allocation} data={data} preview={preview} update={update} />
        </>}
      </div>
      {!mobile ? <div className="tj-help">
        {!page && !seed && !preview.target && <button className="tj-sample" type="button" onClick={() => setPage('goals')}>Choose a goal</button>}
        {guide}
      </div> : page === 'more' && guide}
    </div>
    {!subpage && !preview.target && page !== 'goals' && <footer className="toolbar-actions">
      {page === 'best' ? <button type="button" className="ui-button" onClick={exitRanking}>Back to preview</button>
        : finder ? <>
          {(!mobile || preview.trial) && <button type="button" className="ui-button" onClick={() => showTab(false)}>
            {preview.trial && seed ? 'Back to ' + seed : 'Back to preview'}
          </button>}
          <div className="tj-submit" ref={setActions} />
        </> : <>
        {seed && (!mobile || !equipped) && <small>{mobile ? 'Allocate this socket in Main to activate.' : equipped ? 'Active in all sets when saved.' : 'Planned until you allocate this socket in Main.'}</small>}
        {mobile ? <button className="ui-button tj-more" type="button" aria-label="More jewel actions"
          onClick={() => setPage('more')}><ControlIcon name="more" size={22} /></button> : extraActions}
        <button type="button" className="ui-button ui-primary" disabled={!seed} onClick={same ? close : save}>
          {same ? 'Done' : saved ? 'Replace jewel' : 'Save to build'}</button>
      </>}
    </footer>}
  </section>;
}
