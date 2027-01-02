import { familyFor, type JewelPlan } from '../../jewels/plan';
import { itemNotables } from '../../jewels/desecration';
import { availableTradeOptions, itemFilters, leagues, tradeOptions, tradeUrl, type TradeFilter, type TradeSettings } from '../../jewels/trade';
import ControlIcon from '../ControlIcon';
import TradeBatches from './TradeBatches';

interface Props {
  plan: Omit<JewelPlan, 'socket'>;
  seeds?: number[];
  settings: TradeSettings;
  onChange: (next: TradeSettings) => void;
}

export default function Trade({ plan, seeds, settings, onChange }: Readonly<Props>) {
  const { seed, leader, mods } = plan;
  const { league, any } = settings;
  const abyss = familyFor(leader) === 'uh';
  const filters = settings.filters ?? itemFilters(mods);
  const overrides = itemNotables(mods);
  const link = (numbers: number[], label: string) => <a className="ui-button" href={tradeUrl(numbers, league, leader, any, filters)}
    target="_blank" rel="noopener noreferrer">{label} <ControlIcon name="external" size={14} /></a>;
  return <details className="tj-trade">
    <summary aria-label="Search PoE 2 trade">Trade</summary>
    <select className="ui-field" aria-label="Trade league" value={league} onChange={e => onChange({ ...settings, league: e.target.value })}>
      {leagues.map(l => <option key={l}>{l}</option>)}
    </select>
    <label className="tj-check"><input type="checkbox" checked={any} onChange={e => onChange({ ...settings, any: e.target.checked, batchPage: 0 })} />
      Any leader (keystone may change)</label>
    {abyss && <TradeModifiers filters={filters} onChange={next => onChange({ ...settings, filters: next })} />}
    {overrides.length > 0 && <small className="tj-trade-note">Trade can’t filter for {overrides.map(n => n.name).join(' or ')}. Check the listing.</small>}
    {seeds && seeds.length > 1 ?
      <TradeBatches key={seed} seeds={seeds} seed={seed} leader={leader} any={any} link={link}
        page={settings.batchPage ?? 0} setPage={batchPage => onChange({ ...settings, batchPage })} /> :
      <div className="tj-actions">{link([seed], 'Seed ' + seed)}</div>}
  </details>;
}

const groups = { attribute: 'Attribute passives', small: 'Small passives', jewel: 'Jewel' };

function TradeModifiers({ filters, onChange }: Readonly<{
  filters: TradeFilter[]; onChange: (filters: TradeFilter[]) => void;
}>) {
  const available = availableTradeOptions(filters);
  return <details className="tj-trade-mods">
    <summary>Desecrated modifiers{filters.length > 0 && <small>{filters.length} active</small>}</summary>
    {filters.map(filter => {
      const { code, kind, label, min, max } = tradeOptions.find(option => option.code === filter.code)!;
      return <div key={code} className="tj-trade-row">
        <label htmlFor={'tj-min-' + code}>{label}</label>
        <select id={'tj-min-' + code} className="ui-field" aria-label={'Minimum ' + label} value={filter.min}
          onChange={e => onChange(filters.map(f => f === filter ? { code, min: Number(e.target.value) } : f))}>
          {Array.from({ length: max - min + 1 }, (_, i) =>
            <option key={i} value={i + min}>≥ {i + min}{kind === 'small' && '%'}</option>)}
        </select>
        <button type="button" className="ui-close" aria-label={'Remove ' + label + ' filter'}
          onClick={() => onChange(filters.filter(f => f !== filter))}><ControlIcon name="close" size={16} /></button>
      </div>;
    })}
    {available.length > 0 && <select className="ui-field" aria-label="Add desecrated modifier" value=""
      onChange={e => {
        const option = available.find(o => o.code === e.target.value);
        if (option) onChange([...filters, { code: option.code, min: option.min }]);
      }}>
      <option value="" disabled>+ Add modifier</option>
      {Object.entries(groups).map(([kind, group]) => {
        const options = available.filter(o => o.kind === kind);
        return options.length ? <optgroup key={kind} label={group}>
          {options.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
        </optgroup> : null;
      })}
    </select>}
  </details>;
}
