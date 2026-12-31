import { frontierKeysFor, startNodeKeyForClass } from '../data/normalize';
import type { TreeData } from '../data/types';
import { buildPathingContext } from '../interaction/pathingContext';
import { proposeNodeEdit, type ProposalState } from '../interaction/nodeActions';
import { frontierForMode } from '../state/allocation';
import { allocationBudgetError, countBudgets } from '../state/budgets';
import { calculate, type Site } from './calculator';
import type { JewelPlan } from './plan';
import type { Bonus } from './kalguur';

export interface SocketRoute {
  main: number;
  ascendancy: number;
  status: 'allocated' | 'available' | 'budget' | 'unreachable';
  added: readonly string[];
}

// Compute once per build, outside the text-filter loop. Yield between routes on slower devices.
export function* socketRoutes(data: TreeData, sites: Site[], build: ProposalState) {
  const { className, ascendancyId, allocation } = build;
  const ctx = className ? buildPathingContext(data, startNodeKeyForClass(className, data),
    ascendancyId, frontierKeysFor(data, className, ascendancyId), allocation) : null;
  const main = { ...build, allocationMode: 'shared' as const };
  const before = countBudgets(allocation, ascendancyId, data);
  const routes = new Map<string, SocketRoute>();
  for (const { key } of sites) {
    const zero = { main: 0, ascendancy: 0, added: [] };
    if (allocation.shared.has(key)) {
      routes.set(key, { ...zero, status: 'allocated' });
    } else {
      const edit = ctx && proposeNodeEdit(key, data, main, ctx);
      if (!edit || typeof edit === 'string' || !edit.next.shared.has(key) || edit.removed.length ||
          (edit.error && edit.error !== allocationBudgetError(edit.next, ascendancyId, data)?.message)) {
        routes.set(key, { ...zero, status: 'unreachable' });
      } else {
        const after = countBudgets(edit.next, ascendancyId, data);
        routes.set(key, { main: after.shared - before.shared, ascendancy: after.ascendancy - before.ascendancy,
          status: edit.error ? 'budget' : 'available', added: edit.added });
      }
    }
    yield;
  }
  return routes;
}

export function socketRolls(sites: Site[], plan: Omit<JewelPlan, 'socket'>, build: ProposalState) {
  const allocated = frontierForMode(build.allocation, build.allocationMode);
  return sites.map(site => {
    const bonuses = calculate(site, { ...plan, socket: site.key });
    const rolls = site.nodes.filter(n => !n.keystone).map(({ key }) =>
      ({ key, bonus: bonuses.get(key)!, allocated: allocated.has(key) }));
    return { site, rolls };
  });
}

export function rankSockets(sockets: ReturnType<typeof socketRolls>, routes: Map<string, SocketRoute>,
  desired?: ReadonlySet<Bonus>) {
  return sockets.flatMap(({ site, rolls }) => {
    const route = routes.get(site.key)!;
    const matches = rolls.filter(r => !desired || desired.has(r.bonus));
    if (!matches.length) return [];
    const owned = matches.filter(r => r.allocated);
    const along = matches.filter(r => !r.allocated && route.added.includes(r.key));
    const nearby = matches.filter(r => !r.allocated && !route.added.includes(r.key));
    const tier = route.status === 'unreachable' ? 2 : route.status === 'budget' ? 1 : 0;
    return [{ site, route, tier, owned, along, nearby, matches: [...owned, ...along, ...nearby] }];
  }).sort((a, b) => a.tier - b.tier || b.owned.length - a.owned.length ||
    Number(b.route.status === 'allocated') - Number(a.route.status === 'allocated') ||
    (desired ? b.along.length - a.along.length : 0) ||
    (a.route.main + a.route.ascendancy) - (b.route.main + b.route.ascendancy) ||
    b.matches.length - a.matches.length || a.site.label.localeCompare(b.site.label));
}
