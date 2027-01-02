import { stripStatsMarkup } from '../../interaction/statsMarkup';
import type { TreeData } from '../../data/types';
import { bucketOf, type Allocation } from '../../state/allocation';
import type { Bonus } from '../../jewels/kalguur';
import type { JewelPreview } from '../../jewels/view';
import { isOverride } from '../../jewels/desecration';
import BonusIcon from './BonusIcon';

interface Props {
  data: TreeData;
  allocation: Allocation;
  keys: string[];
  changes: Map<string, Bonus>;
  preview: JewelPreview;
  update: (patch: Partial<JewelPreview>) => void;
}

export default function JewelChanges({ data, allocation, keys, changes, preview, update }: Readonly<Props>) {
  return <div className="tj-changes">
    {keys.map(key => {
      const base = data.nodes[key]!;
      const bonus = changes.get(key)!;
      const bucket = bucketOf(allocation, key);
      const hit = preview.highlights.includes(key);
      return <details key={key} className={hit ? 'tj-hit' : ''} open={preview.inspected === key}>
        <summary onClick={e => {
          e.preventDefault();
          update({ inspected: preview.inspected === key ? undefined : key });
        }}>
          <span>{base.name}{bucket && ' · ' + (bucket === 'shared' ? 'Main' : 'Set ' + bucket.slice(-1))}</span>
          <strong><BonusIcon bonus={bonus} />{hit && '★ '}{bonus.name}</strong>
        </summary>
        <div className="tj-stats">{isOverride(bonus) && 'Desecrated · '}{bonus.stats.join(' · ')}</div>
        <small>Replaces {base.stats?.map(stripStatsMarkup).join(' · ')}</small>
        {!base.isKeystone && <button type="button" className="tj-sample" onClick={() => update({ target: key })}>
          Find seeds for {base.name} →
        </button>}
      </details>;
    })}
  </div>;
}
