import { families, familyFor, type Leader } from './plan';
import { additions, MAX_DESECRATIONS, modifiers, type AdditionCode } from './desecration';

// GGG trade2/data/stats, the seed stat uses a distinct suffix for each leader.
const suffix = { Vorana: 21, Medved: 22, Olroth: 23, Amanamu: 24, Kulemak: 25, Kurgal: 26, Tecrod: 27, Ulaman: 28 };
export const leagues = ['Conquerors of Wraeclast', 'HC Conquerors of Wraeclast', 'Standard', 'Hardcore'];

// These lines also exist as explicit stats. Only the desecrated versions
// describe the rolls on an Undying Hate.
const stats: Record<AdditionCode, [label: string, stat: number]> = {
  tribute: ['Tribute', 1119086588],
  all: ['All attributes', 2552484522],
  str: ['Strength', 3871530702],
  dex: ['Dexterity', 1938221597],
  int: ['Intelligence', 3116427713],
  armour: ['Armour', 970480050],
  attack: ['Attack damage', 8816597],
  chaos: ['Chaos damage', 2601021356],
  ailment: ['Elemental ailment threshold', 1283490138],
  elemental: ['Elemental damage', 4240116297],
  es: ['Energy shield', 2780670304],
  evasion: ['Evasion rating', 468694293],
  life: ['Life regeneration rate', 4264952559],
  mana: ['Mana regeneration rate', 1818915622],
  minion: ['Minion damage', 3343033032],
  physical: ['Physical damage', 1829333149],
  spell: ['Spell damage', 3038857426],
  stun: ['Stun threshold', 2475870935],
};

export type TradeFilter = { code: AdditionCode | 'count'; min: number };
export const tradeOptions = [
  ...(Object.keys(additions) as AdditionCode[]).map(code => {
    const [kind, min, max] = additions[code];
    const [label, id] = stats[code];
    return { code, label, min, max, kind, id: 'desecrated.stat_' + id };
  }),
  { code: 'count', label: 'Modifier count', min: 1, max: MAX_DESECRATIONS, kind: 'jewel', id: 'pseudo.pseudo_number_of_desecrated_mods' } as const,
];

export function itemFilters(mods?: readonly string[]): TradeFilter[] {
  const filters: TradeFilter[] = [];
  for (const mod of modifiers(mods)) {
    if (mod.kind !== 'notable') filters.push({ code: mod.code, min: mod.roll });
  }
  // The third and fourth rolls can be requested by count, but not by name.
  if (mods && mods.length >= 3) filters.push({ code: 'count', min: mods.length });
  return filters;
}

export function availableTradeOptions(filters: readonly TradeFilter[]) {
  const used = new Set(filters.map(({ code }) => code === 'count' ? 'jewel' : additions[code][0]));
  return tradeOptions.filter(option => !used.has(option.kind));
}

export interface TradeSettings {
  league: string;
  any: boolean;
  filters?: TradeFilter[];
  batchPage?: number;
}

export const defaultTrade: TradeSettings = { league: leagues[0]!, any: false };

// Anchor page zero at the preview seed. Earlier pages end at that boundary,
// so both ends may be short but no seed is skipped or searched twice.
export function tradeBatch(seeds: readonly number[], seed: number, leader: Leader, any: boolean, page: number) {
  const size = any ? (familyFor(leader) === 'uh' ? 2 : 3) : 9;
  const anchor = Math.max(0, seeds.indexOf(seed));
  const offset = anchor + page * size;
  const start = Math.max(0, offset);
  const end = Math.min(seeds.length, offset + size);
  return { start, end, numbers: seeds.slice(start, end) };
}

export function tradeUrl(seeds: number[], league: string, leader: Leader, any = false, required: readonly TradeFilter[] = []) {
  const family = families[familyFor(leader)];
  const leaders = Object.keys(family.keystones) as Leader[];
  const filters = seeds.flatMap(seed => (any ? leaders : [leader]).map(name => ({
    id: 'explicit.stat_3418580811|' + suffix[name],
    value: { min: seed, max: seed },
  })));
  // A jewel must match one seed/leader pair AND every requested minimum.
  const minimums = family === families.uh ? required.map(({ code, min }) => ({
    id: tradeOptions.find(option => option.code === code)!.id, value: { min },
  })) : [];
  const query = {
    status: { option: 'available' }, // Instant Buyout and In Person
    name: family.name,
    type: 'Timeless Jewel',
    stats: [
      { type: 'count', value: { min: 1 }, filters },
      ...(minimums.length ? [{ type: 'and', filters: minimums }] : []),
    ],
  };
  return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league) +
    '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}
