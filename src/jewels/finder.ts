import { hiddenSeed, replacement, type Site } from './calculator';
import { JewelRandom } from './random';
import { families, type Family } from './plan';

export interface Rule {
  ids: number[];
  count: number; // Zero excludes any match.
  node?: string; // Require this replacement at one specific notable.
  label: string;
}

export interface Query {
  family: Family;
  sites: Site[];
  rules: Rule[];
  allocated: Set<string>;
  onlyAllocated: boolean;
}

export interface ResultGroup {
  socket: string;
  hits: number;
  owned: number;
  seeds: number[];
}

export function matchesRule(rules: Rule[], key: string, id: number) {
  return rules.some(r => r.count && (!r.node || r.node === key) && r.ids.includes(id));
}

/** Group alternatives by socket and useful hit counts. Retain every seed. */
export function findSeeds({ family, sites, rules, allocated, onlyAllocated }: Query,
  onSocket?: (index: number) => void): ResultGroup[] {
  const { min, max, notables } = families[family];
  const rng = new JewelRandom();
  const groups: ResultGroup[] = [];
  const general = rules.filter(rule => !rule.node);
  const pins = rules.filter(rule => rule.node);
  const wanted = new Set(general.filter(rule => rule.count).flatMap(rule => rule.ids));
  if (!wanted.size && !pins.length) return [];
  for (const [index, site] of sites.entries()) {
    onSocket?.(index + 1);
    const nodes = site.nodes.filter(n => !n.keystone && (!onlyAllocated || allocated.has(n.key)));
    if (!nodes.length || rules.some(rule => rule.count > nodes.length)) continue;
    if (pins.some(pin => !nodes.some(n => n.key === pin.node))) continue;
    const rolls = nodes.map(n => ({ ...n, required: pins.find(pin => pin.node === n.key)?.ids,
      owned: allocated.has(n.key) })).sort((a, b) => Number(!!b.required) - Number(!!a.required));
    const counts = new Uint8Array(notables.length);
    const matches = new Map<number, ResultGroup>();
    seeds: for (let seed = min; seed <= max; seed++) {
      const hidden = hiddenSeed(seed, site.index, rng, family);
      counts.fill(0);
      let hits = 0, owned = 0;
      for (const n of rolls) {
        const id = replacement(n.skill, hidden, rng, notables);
        if (n.required && !n.required.includes(id)) continue seeds;
        counts[id] = counts[id]! + 1;
        if (n.required || wanted.has(id)) {
          hits++;
          if (n.owned) owned++;
        }
      }
      if (!hits || !general.every(rule => {
        const total = rule.ids.reduce((sum, id) => sum + counts[id]!, 0);
        return rule.count ? total >= rule.count : !total;
      })) continue;
      const rank = hits * 100 + owned;
      let group = matches.get(rank);
      if (!group) {
        group = { socket: site.key, hits, owned, seeds: [] };
        matches.set(rank, group);
      }
      group.seeds.push(seed);
    }
    groups.push(...matches.values());
  }
  return groups.sort((a, b) => b.owned - a.owned || b.hits - a.hits);
}
