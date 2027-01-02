import { modifiers } from '../../jewels/desecration';
import { overrides } from '../../jewels/overrideData';
import { tradeOptions } from '../../jewels/trade';

const passiveSlots = { attribute: 'Attribute passives', small: 'Small passives' };
const notableOptions = overrides.map(({ name }, i) => ({ name, code: 'n' + (i + 1) }))
  .sort((a, b) => a.name.localeCompare(b.name));

export interface ModifierProps {
  mods?: readonly string[];
  onMods: (mods?: string[]) => void;
}

export default function ModifierEditor({ mods, onMods }: Readonly<ModifierProps>) {
  const rolls = modifiers(mods);
  const codes = mods ?? [];
  const notables = codes.filter((_, i) => rolls[i]!.kind === 'notable');
  const slots = {
    attribute: codes[rolls.findIndex(m => m.kind === 'attribute')],
    small: codes[rolls.findIndex(m => m.kind === 'small')],
    first: notables[0],
    second: notables[1],
  };
  function change(slot: keyof typeof slots, value: string) {
    const next = Object.values({ ...slots, [slot]: value }).filter((code): code is string => !!code);
    onMods(next.length ? next : undefined);
  }
  function passive(kind: keyof typeof passiveSlots) {
    const mod = rolls.filter(m => m.kind !== 'notable').find(m => m.kind === kind);
    const options = tradeOptions.filter(o => o.kind === kind);
    const option = options.find(o => o.code === mod?.code);
    const label = passiveSlots[kind];
    return <div className="tj-mod-slot">
      <label className="toolbar-field">{label}
        <select className="ui-field" value={mod?.code ?? ''} onChange={e => {
          const selected = options.find(o => o.code === e.target.value);
          change(kind, selected ? selected.code + selected.min : '');
        }}>
          <option value="">No bonus</option>
          {options.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
        </select>
      </label>
      {option && mod && <select className="ui-field" aria-label={option.label + ' roll'} value={mod.roll}
        onChange={e => change(kind, option.code + e.target.value)}>
        {Array.from({ length: option.max - option.min + 1 }, (_, i) =>
          <option key={i} value={i + option.min}>{kind === 'attribute' ? '+' : ''}{i + option.min}{kind === 'small' && '%'}</option>)}
      </select>}
    </div>;
  }
  return <details className="tj-mod-editor" onToggle={e => {
    if (e.currentTarget.open) e.currentTarget.scrollIntoView({ block: 'nearest' });
  }}>
    <summary>Edit modifiers</summary>
    {passive('attribute')}
    {passive('small')}
    {(['first', 'second'] as const).map(slot =>
      <label className="toolbar-field" key={slot}>{slot === 'first' ? 'First notable' : 'Second notable'}
        <select className="ui-field" disabled={slot === 'second' && !slots.first} value={slots[slot] ?? ''}
          onChange={e => change(slot, e.target.value)}>
          <option value="">No replacement</option>
          {notableOptions.map(o => <option key={o.code} value={o.code}>{o.name}</option>)}
        </select>
      </label>)}
    <div className="tj-heading">
      <small>Use the order on the jewel.</small>
      {mods && <button type="button" className="tj-sample" onClick={() => onMods()}>Clear all</button>}
    </div>
  </details>;
}
