import type { TreeData } from '../data/types';
import { passiveVisibility, type VisibilityContext } from '../interaction/passiveVisibility';
import type { Bonus, WeightedBonus } from './kalguur';
import { attributeTribute, smallTribute } from './abyss';
import { families, familyFor, JEWEL_VERSION, keystones, ordinarySocket, type Family, type JewelPlan } from './plan';
import { placeOverrides, withAdditions } from './desecration';
import { JewelRandom } from './random';

export const RADIUS = 1260;

export function hiddenSeed(seed: number, index: number, rng: JewelRandom, family: Family = 'ht') {
  rng.reset([seed, families[family].type, 1, index, 0]);
  return rng.below(65536) ^ 0x8000;
}

export function replacement(skill: number, hidden: number, rng: JewelRandom, notables: readonly WeightedBonus[]) {
  rng.reset([skill, hidden, 12345]);
  rng.below(101);
  let total = 0, pick = 0;
  for (let i = 0; i < notables.length; i++) {
    const weight = notables[i]!.weight;
    total += weight;
    if (rng.below(total) < weight) pick = i;
  }
  return pick;
}

export interface Site {
  key: string;
  index: number;
  label: string;
  nodes: { key: string; skill: number; keystone: boolean }[];
  small: { key: string; attribute: boolean }[];
}

export function jewelSites(data: TreeData, view: VisibilityContext): Site[] {
  if (data.version !== JEWEL_VERSION) return [];
  const passives = Object.entries(data.nodes).filter(([key, n]) =>
    !n.ascendancyId && !n.isBlighted && !n.classStartIndex?.length && !n.isJewelSocket &&
    !n.isAscendancyStart && !n.variantParent && !!n.name &&
    n.skill != null && n.x != null && n.y != null && passiveVisibility(data, key, view) === 'available');
  const sites: Site[] = [];
  // The index includes special slots, even those omitted by normalization.
  data.jewelSlots.forEach((id, index) => {
    const key = data.nodeBySkillId.get(id);
    if (!key || !ordinarySocket(data, key)) return;
    const socket = data.nodes[key]!;
    const small: Site['small'] = [];
    const nearby = [];
    for (const [k, n] of passives) {
      const distance = Math.hypot(n.x! - socket.x!, n.y! - socket.y!);
      if (distance > RADIUS) continue;
      if (n.isKeystone || n.isNotable) nearby.push({ key: k, skill: n.skill!, keystone: !!n.isKeystone, distance });
      else small.push({ key: k, attribute: !!n.isGenericAttribute });
    }
    nearby.sort((a, b) => a.distance - b.distance);
    const nearest = nearby.find(n => !n.keystone && !data.nodes[n.key]?.unlockConstraint);
    const label = nearest ? data.nodes[nearest.key]!.name : undefined;
    sites.push({ key, index, label: label ?? 'Socket ' + key, nodes: nearby, small });
  });
  return sites.sort((a, b) => a.label.localeCompare(b.label));
}

export function calculate(site: Site, plan: JewelPlan): Map<string, Bonus> {
  const rng = new JewelRandom();
  const family = familyFor(plan.leader);
  const { notables } = families[family];
  const hidden = hiddenSeed(plan.seed, site.index, rng, family);
  const changes = new Map<string, Bonus>();
  const overrides = family === 'uh' && plan.mods ? placeOverrides(site.key, hidden, rng, plan.mods) : undefined;
  for (const n of site.nodes) {
    const bonus = n.keystone ? keystones[plan.leader] :
      overrides?.get(n.skill) ?? notables[replacement(n.skill, hidden, rng, notables)]!;
    changes.set(n.key, bonus);
  }
  if (family === 'uh') {
    const attribute = withAdditions(attributeTribute, plan.mods);
    const small = withAdditions(smallTribute, plan.mods);
    for (const n of site.small) changes.set(n.key, n.attribute ? attribute : small);
  }
  return changes;
}
