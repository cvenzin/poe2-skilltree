import type { TreeData } from '../data/types';
import * as kalguur from './kalguur';
import { readMods, validMods } from './desecration';
import * as abyss from './abyss';

export const JEWEL_VERSION = '1.0.1';
export const families = {
  ht: { name: 'Heroic Tragedy', type: 6, min: 100, max: 8000, example: 955, leader: 'Medved',
    notables: kalguur.notables, sample: 0, keystones: kalguur.keystones },
  uh: { name: 'Undying Hate', type: 7, min: 79, max: 30977, example: 79, leader: 'Amanamu',
    notables: abyss.notables, sample: 6, keystones: abyss.keystones },
} as const;
export type Family = keyof typeof families;
export function jewelArtUrl(family: Family) {
  return import.meta.env.BASE_URL + 'jewels/' + (family === 'uh' ? 'undying-hate' : 'heroic-tragedy') + '.webp';
}

export const keystones = { ...kalguur.keystones, ...abyss.keystones };
export type Leader = keyof typeof keystones;
const leaders = Object.keys(keystones) as Leader[];

export function familyFor(leader: Leader): Family {
  return Object.hasOwn(abyss.keystones, leader) ? 'uh' : 'ht';
}

export interface JewelPlan {
  readonly socket: string;
  readonly seed: number;
  readonly leader: Leader;
  readonly mods?: readonly string[];
}

export function validSeed(seed: number, family: Family) {
  const { min, max } = families[family];
  return Number.isInteger(seed) && seed >= min && seed <= max;
}

export function parseJewel(value: unknown): JewelPlan | undefined {
  if (!value || typeof value !== 'object') return;
  const { socket, seed, leader, mods } = value as Partial<JewelPlan>;
  if (typeof socket !== 'string' || !/^\d{1,5}$/.test(socket) || typeof seed !== 'number' ||
    !leader || !leaders.includes(leader) || !validSeed(seed, familyFor(leader))) return;
  if (mods === undefined) return { socket, seed, leader };
  if (familyFor(leader) !== 'uh' || !validMods(mods)) return;
  return { socket, seed, leader, mods: [...mods] };
}

export function encodeJewel(plan: JewelPlan) {
  return [plan.socket, plan.seed, plan.leader, ...(plan.mods ?? [])].join(',');
}

export function decodeJewel(value?: string) {
  if (!value || value.length > 64) return;
  const [socket, seed, leader, ...mods] = value.split(',');
  if (!seed || !/^\d{2,5}$/.test(seed)) return;
  return parseJewel({ socket, seed: Number(seed), leader, mods: mods.length ? mods : undefined });
}

export function ordinarySocket(data: TreeData, key: string) {
  const node = data.nodes[key];
  return data.version === JEWEL_VERSION && !!node?.isJewelSocket && !!node.id?.startsWith('jewel_slot');
}

export function reconcileJewel(value: unknown, data: TreeData) {
  const plan = parseJewel(value);
  if (plan && ordinarySocket(data, plan.socket) &&
    data.jewelSlots.includes(data.nodes[plan.socket]!.skill!)) return plan;
  return undefined;
}

export function parseItem(text: string): Omit<JewelPlan, 'socket'> | null | undefined {
  const heroic = /Remembrancing\s+(\d+)(?:\([\d-]+\))?\s+songworthy deeds by the line of (\w+)\b/i.exec(text);
  const abyssal = /Glorifying the defilement of\s+(\d+)(?:\([\d-]+\))?\s+souls in tribute to (\w+)\b/i.exec(text);
  if (!!heroic === !!abyssal) return;
  const match = heroic ?? abyssal;
  const family = heroic ? 'ht' : 'uh';
  const seed = Number(match?.[1]);
  const leader = leaders.find(name => name.toLowerCase() === match?.[2]?.toLowerCase());
  if (!leader || familyFor(leader) !== family || !validSeed(seed, family)) return;
  const mods = abyssal ? readMods(text) : undefined;
  if (mods === null) return null;
  return mods ? { seed, leader, mods } : { seed, leader };
}
