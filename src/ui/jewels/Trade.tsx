import { useState } from 'react';
import { familyFor, type Leader } from '../../jewels/plan';
import { leagues, tradeUrl } from '../../jewels/trade';
import ControlIcon from '../ControlIcon';

export default function Trade({ seed, seeds, leader }: Readonly<{ seed: number; seeds?: number[]; leader: Leader }>) {
  const [league, setLeague] = useState(leagues[0]!);
  const [any, setAny] = useState(false);
  const list = seeds ?? [seed];
  const from = Math.max(0, list.indexOf(seed));
  const batch = list.slice(from, from + (any ? (familyFor(leader) === 'uh' ? 2 : 3) : 9));
  const link = (numbers: number[], label: string) => <a className="ui-button" href={tradeUrl(numbers, league, leader, any)}
    target="_blank" rel="noopener noreferrer">{label} <ControlIcon name="external" size={14} /></a>;
  return <details className="tj-trade">
    <summary aria-label="Search PoE 2 trade">Trade</summary>
    <select className="ui-field" aria-label="Trade league" value={league} onChange={e => setLeague(e.target.value)}>
      {leagues.map(l => <option key={l}>{l}</option>)}
    </select>
    <label className="tj-check"><input type="checkbox" checked={any} onChange={e => setAny(e.target.checked)} />
      Any leader (keystone may change)</label>
    <div className="tj-actions">
      {link([seed], 'Seed ' + seed)}
      {batch.length > 1 && link(batch, 'These ' + batch.length + ' seeds')}
    </div>
    {batch.length > 1 && <small>{batch.join(' · ')}</small>}
  </details>;
}
