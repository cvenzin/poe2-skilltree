import type { rankSockets, SocketRoute } from '../../jewels/socketRanking';
import ControlIcon from '../ControlIcon';
import BonusIcon from './BonusIcon';

interface Props {
  result: ReturnType<typeof rankSockets>[number];
  current: boolean;
  filtered: boolean;
  onChoose: (socket: string, highlights: string[]) => void;
}

function describeBonuses(names: string[]) {
  const unique = [...new Set(names)];
  const first = unique.slice(0, 2).map(name => {
    const count = names.filter(n => n === name).length;
    return count === 1 ? name : count + ' × ' + name;
  });
  return first.join(' · ') + (unique.length > 2 ? ' · +' + (unique.length - 2) : '');
}

function routeLabel(route: SocketRoute) {
  if (route.status === 'allocated') return 'Socket allocated';
  if (route.status === 'unreachable') return 'No Main route';
  return '+' + route.main + ' Main' + (route.ascendancy ? ' · +' + route.ascendancy + ' ascendancy' : '') +
    (route.status === 'budget' ? ' · Over budget' : '');
}

export default function SocketCard({ result, current, filtered, onChoose }: Readonly<Props>) {
  const { site, route, owned, along, nearby, matches, tier } = result;
  return <button type="button" className="tj-card" aria-current={current ? 'true' : undefined}
    onClick={() => onChoose(site.key, filtered ? matches.map(r => r.key) : owned.map(r => r.key))}>
    <span className="tj-heading"><strong>Near {site.label}</strong><small>{site.key}</small><ControlIcon name="next" /></span>
    <span className="tj-card-count"><b>{owned.length} allocated</b>
      {!!along.length && ' · ' + along.length + ' on path'}
      {!!nearby.length && ' · ' + nearby.length + ' nearby'}
      {result.tribute != null && ' · ' + result.tribute + ' Tribute'}
      <span className={tier ? 'ui-warning' : ''}>{routeLabel(route)}</span>
    </span>
    <span className="tj-rolls"><BonusIcon bonus={matches[0]!.bonus} />
      {describeBonuses(matches.map(r => r.bonus.name))}
    </span>
  </button>;
}
