import { families, familyFor, type Leader } from './plan';

// GGG trade2/data/stats, the seed stat uses a distinct suffix for each leader.
const suffix = { Vorana: 21, Medved: 22, Olroth: 23, Amanamu: 24, Kulemak: 25, Kurgal: 26, Tecrod: 27, Ulaman: 28 };
export const leagues = ['Conquerors of Wraeclast', 'HC Conquerors of Wraeclast', 'Standard', 'Hardcore'];

export function tradeUrl(seeds: number[], league: string, leader: Leader, any = false) {
  const family = families[familyFor(leader)];
  const leaders = Object.keys(family.keystones) as Leader[];
  const filters = seeds.flatMap(seed => (any ? leaders : [leader]).map(name => ({
    id: 'explicit.stat_3418580811|' + suffix[name],
    value: { min: seed, max: seed },
  })));
  const query = {
    status: { option: 'online' },
    name: family.name,
    type: 'Timeless Jewel',
    stats: [{ type: 'count', value: { min: 1 }, filters }],
  };
  return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league) +
    '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}
