import { modifiers, withAdditions } from '../../jewels/desecration';
import { attributeTribute, tributeTotal } from '../../jewels/abyss';
import type { Bonus } from '../../jewels/kalguur';
import ModifierEditor, { type ModifierProps } from './ModifierEditor';

interface Props extends ModifierProps {
  changes: ReadonlyMap<string, Bonus>;
  allocated: ReadonlySet<string>;
  mode: string;
}

export default function Tribute({ changes, allocated, mode, mods, onMods }: Readonly<Props>) {
  const { small, attributes, disciples, total } = tributeTotal(changes, allocated);
  const perAttribute = withAdditions(attributeTribute, mods).tribute;
  return <details className="tj-tribute">
    <summary>
      <strong>{total} Tribute · {mode}</strong>
      <small>{mods ? mods.length + (mods.length === 1 ? ' desecrated mod' : ' desecrated mods') : 'Before desecration'}</small>
    </summary>
    <div className="tj-note">
      <p>Preview for allocated passives in this radius.</p>
      <p>{small} small × 5 · {attributes} attribute × {perAttribute}
        {disciples > 0 && <> · +{disciples * 20}% from Disciple of Darkness</>}</p>
      <p>Small passives become Tribute. Attribute passives keep their bonus and gain Tribute.</p>
      {mods ? modifiers(mods).map((mod, index) => <p className="tj-stats" key={index}>
        {mod.kind === 'notable' ? 'Notable · ' + mod.bonus.name +
          ([...changes.values()].includes(mod.bonus) ? '' : ' (unavailable here)') :
          (mod.kind === 'small' ? 'Each small passive' : 'Each attribute passive') + ' · ' + mod.stat}
      </p>) : <p>Paste your item or choose its modifiers below.</p>}
    </div>
    <ModifierEditor mods={mods} onMods={onMods} />
  </details>;
}
