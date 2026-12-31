import { families, familyFor, type Leader } from '../../jewels/plan';
import SeedGrid from './SeedGrid';
import ControlIcon from '../ControlIcon';

interface Props {
  mobile: boolean;
  leader: Leader;
  value: string;
  seed?: number;
  seeds?: number[];
  error: string;
  enter: (value: string) => void;
  choose: (value: number) => void;
  onLeader: (leader: Leader) => void;
}

export default function JewelInputs({ mobile, leader, value, seed, seeds, error, enter, choose, onLeader }: Readonly<Props>) {
  const { min, max, keystones } = families[familyFor(leader)];
  const step = (dir: number) => {
    const number = seed && seed + dir;
    const valid = number && number >= min && number <= max;
    return <button type="button" className="ui-button" aria-label={dir < 0 ? 'Previous seed' : 'Next seed'}
      disabled={!valid} onClick={() => { if (valid) enter(String(number)); }}>
      <ControlIcon name={dir < 0 ? 'previous' : 'next'} />
    </button>;
  };
  return <>
    <div className="tj-fields tj-inputs">
      <div className="toolbar-field">
        {!mobile && <label htmlFor="tj-seed">Seed · {min}–{max.toLocaleString('en-US')}</label>}
        <div className={seed && !seeds ? 'tj-seeds' : ''}>
          {seed && !seeds && step(-1)}
          <input className="ui-field" id="tj-seed" inputMode="numeric" value={value} aria-label="Jewel seed" aria-invalid={!!error}
            placeholder="Paste item or seed" onChange={e => enter(e.target.value)}
            onPaste={e => { e.preventDefault(); enter(e.clipboardData.getData('text')); }} />
          {seed && !seeds && step(1)}
        </div>
      </div>
      <label className="toolbar-field">{!mobile && <span>Leader</span>}
        <select className="ui-field" aria-label="Leader" value={leader} onChange={e => onLeader(e.target.value as Leader)}>
          {Object.keys(keystones).map(l => <option key={l}>{l}</option>)}
        </select>
      </label>
    </div>
    {error && <div className="ui-warning" role="alert">{error}</div>}
    {seeds && seed && <SeedGrid seeds={seeds} value={seed} choose={choose} />}
  </>;
}
