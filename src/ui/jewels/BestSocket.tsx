import { useEffect, useMemo, useState } from 'react';
import type { TreeData } from '../../data/types';
import { itemNotables } from '../../jewels/desecration';
import { buildOptions, desiredBonuses } from '../../jewels/bonusSearch';
import { modeName } from '../../interaction/nodeActions';
import type { Site } from '../../jewels/calculator';
import { familyFor, type JewelPlan } from '../../jewels/plan';
import { rankSockets, socketRolls, socketRoutes, type SocketOrder, type SocketRoute } from '../../jewels/socketRanking';
import { useStore } from '../../state/store';
import SocketCard from './SocketCard';
import './BestSocket.css';

interface Props {
  data: TreeData;
  sites: Site[];
  plan: JewelPlan;
  order: SocketOrder;
  onOrder: (order: SocketOrder) => void;
  filter: string;
  onFilter: (value: string) => void;
  onChoose: (socket: string, highlights: string[]) => void;
}

export default function BestSocket({ data, sites, plan, order, onOrder, filter, onFilter, onChoose }: Readonly<Props>) {
  const allocation = useStore(s => s.allocation);
  const className = useStore(s => s.className);
  const ascendancyId = useStore(s => s.ascendancyId);
  const allocationMode = useStore(s => s.allocationMode);
  const build = useMemo(() => ({ allocation, className, ascendancyId, allocationMode }),
    [allocation, className, ascendancyId, allocationMode]);
  const { seed, leader, mods } = plan;
  const family = familyFor(leader);
  const options = useMemo(() => buildOptions(family, itemNotables(mods)), [family, mods]);
  const [limit, setLimit] = useState(5);
  const [routes, setRoutes] = useState<Map<string, SocketRoute>>();
  useEffect(() => {
    const work = socketRoutes(data, sites, build);
    function step() {
      const end = performance.now() + 7;
      do {
        const next = work.next();
        if (next.done) { setRoutes(next.value); return; }
      } while (performance.now() < end);
      timer = window.setTimeout(step, 0);
    }
    let timer = window.setTimeout(step, 0);
    return () => window.clearTimeout(timer);
  }, [data, sites, build]);
  const rolls = useMemo(() => socketRolls(sites, { seed, leader, mods }, build), [sites, seed, leader, mods, build]);
  const wanted = desiredBonuses(filter, options);
  const ranked = routes ? rankSockets(rolls, routes, wanted, order) : [];
  const mode = modeName[allocationMode];
  const copies = order === 'copies';
  const description = copies ? 'Most frequent notable per socket' : wanted ? 'Matching notables' : 'All notables';
  return <div className="tj-best">
    <div className="tj-heading">
      <select className="ui-field" aria-label="Sort sockets" value={order}
        onChange={e => { onOrder(e.target.value as SocketOrder); setLimit(5); }}>
        <option value="build">Allocated first</option>
        <option value="copies">Most copies</option>
      </select>
      <span>Seed {seed} · {leader}</span>
    </div>
    <label className="toolbar-field">Desired notable or stat
      <input type="search" className="ui-field" value={filter} autoComplete="off"
        placeholder={family === 'ht' ? 'e.g. Scorched Earth, cold damage' : 'e.g. Unfiltered Brutality, minions'}
        onChange={e => { onFilter(e.target.value); setLimit(5); }} />
    </label>
    <small>{description} · {mode === 'Main' ? mode : 'Main + ' + mode}. Points cover the socket path only.{mods && ' Tribute counts current allocations.'}</small>
    <div className="tj-heading" role="status">
      {routes ? ranked.length ? ranked.length + ' of ' + sites.length + ' sockets' : 'No matches. Try another stat or notable.' : 'Checking socket paths…'}
      {filter && <button className="tj-sample" type="button" onClick={() => { onFilter(''); setLimit(5); }}>Clear filter</button>}
    </div>
    {ranked.slice(0, limit).map(result => <SocketCard key={result.site.key} result={result}
      current={result.site.key === plan.socket} filtered={copies || !!wanted} onChoose={onChoose} />)}
    {limit < ranked.length && <button type="button" className="ui-button" onClick={() => setLimit(limit + 5)}>More sockets</button>}
  </div>;
}
