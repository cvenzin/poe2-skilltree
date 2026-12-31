import ControlIcon from '../ControlIcon';
import { families, type Family } from '../../jewels/plan';
import BonusIcon from './BonusIcon';
import { rememberVisit } from './introduction';

export function JewelArt({ family }: Readonly<{ family: Family }>) {
  const file = family === 'uh' ? 'undying-hate' : 'heroic-tragedy';
  return <img width="40" height="40" alt="" src={import.meta.env.BASE_URL + 'jewels/' + file + '.svg'} />;
}

interface Props {
  family: Family;
  choose: (finder: boolean) => void;
}

export default function JewelGoals({ family, choose }: Readonly<Props>) {
  const { notables, sample } = families[family];
  const effect = notables[sample]!;
  function select(finder: boolean) {
    rememberVisit();
    choose(finder);
  }
  return <div className="tj-goals" data-family={family}>
    <button type="button" aria-label="I have a jewel" aria-describedby="tj-owned-hint" onClick={() => select(false)}>
      <JewelArt family={family} />
      <span><strong>I have a jewel</strong>
        <small id="tj-owned-hint">Paste an item or enter a seed to compare sockets.</small>
      </span>
      <ControlIcon name="next" />
    </button>
    <button type="button" aria-label="Find a jewel with specific effects" aria-describedby="tj-effect-hint" onClick={() => select(true)}>
      <span className="tj-pair"><BonusIcon bonus={effect} /><BonusIcon bonus={effect} /></span>
      <span><strong>Find a jewel with specific effects</strong>
        <small id="tj-effect-hint">Try <b>2 × {effect.name}</b></small>
      </span>
      <ControlIcon name="next" />
    </button>
  </div>;
}
