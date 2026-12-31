import { tributeTotal } from '../../jewels/abyss';
import type { Bonus } from '../../jewels/kalguur';

interface Props {
  changes: ReadonlyMap<string, Bonus>;
  allocated: ReadonlySet<string>;
  mode: string;
}

export default function Tribute({ changes, allocated, mode }: Readonly<Props>) {
  const { small, attributes, disciples, total } = tributeTotal(changes, allocated);
  return <details className="tj-tribute">
    <summary>
      <strong>{total} Tribute · {mode}</strong>
      <small>Before desecration</small>
    </summary>
    <div className="tj-note">
      <p>Preview for allocated passives in this radius.</p>
      <p>{small} small × 5 · {attributes} attribute × 3
        {disciples > 0 && <> · +{disciples * 20}% from Disciple of Darkness</>}</p>
      <p>Small passives become Tribute. Attribute passives keep their bonus and gain Tribute.</p>
      <p>Only base jewel effects are shown. Check your item for extra stats or a notable override.</p>
    </div>
  </details>;
}
