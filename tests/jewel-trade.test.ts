import { expect, it } from 'vitest';
import { additions } from '../src/jewels/desecration';
import { parseItem } from '../src/jewels/plan';
import { availableTradeOptions, itemFilters, tradeBatch, tradeOptions, tradeUrl } from '../src/jewels/trade';

function groups(url: string) {
  return JSON.parse(new URL(url).searchParams.get('q')!).query.stats;
}

it.each(['Medved', 'Kulemak'] as const)('includes instant buyout and in-person listings for %s', leader => {
  for (const seeds of [[955], [955, 377]]) {
    for (const any of [false, true]) {
      const url = new URL(tradeUrl(seeds, 'Standard', leader, any));
      expect(JSON.parse(url.searchParams.get('q')!).query.status).toEqual({ option: 'available' });
    }
  }
});

it.each([
  ['Medved', false, 9], ['Medved', true, 3], ['Amanamu', false, 9], ['Amanamu', true, 2],
] as const)('pages in both directions around each chosen %s seed (any leader %s)', (leader, any, size) => {
  const seeds = Array.from({ length: 23 }, (_, i) => 955 + i * 2);
  for (const [index, seed] of seeds.entries()) {
    const current = tradeBatch(seeds, seed, leader, any, 0);
    expect(current.numbers).toEqual(seeds.slice(index, index + size));
    const all = [...current.numbers];
    let page = 0;
    let batch = current;
    while (batch.start > 0) {
      const prev = tradeBatch(seeds, seed, leader, any, --page);
      expect(prev.end).toBe(batch.start);
      expect(prev.start).toBeLessThan(batch.start);
      all.unshift(...prev.numbers);
      batch = prev;
    }
    page = 0;
    batch = current;
    while (batch.end < seeds.length) {
      const next = tradeBatch(seeds, seed, leader, any, ++page);
      expect(next.start).toBe(batch.end);
      expect(next.end).toBeGreaterThan(batch.end);
      all.push(...next.numbers);
      batch = next;
    }
    expect(all).toEqual(seeds);
  }
});

it('maps the whole additive catalogue to distinct desecrated trade stats and legal minimums', () => {
  const options = tradeOptions.filter(o => o.kind !== 'jewel');
  expect(options).toHaveLength(18);
  expect(new Set(options.map(o => o.id)).size).toBe(18);
  for (const { code, min, max, id, kind } of options) {
    expect(id).toMatch(/^desecrated\.stat_\d+$/);
    const template = additions[code][3];
    for (const roll of [min, max]) {
      const line = 'Conquered ' + kind + ' Passive Skills also grant ' + template.replace('#', String(roll));
      const item = parseItem('Glorifying the defilement of 79 souls in tribute to Amanamu\n' + line);
      expect(itemFilters(item?.mods)).toEqual([{ code, min: roll }]);
    }
  }
});

it('requires both roll minimums and a four-modifier jewel alongside the seed alternatives for single and batch searches', () => {
  const filters = itemFilters(['tribute4', 'armour3', 'n19', 'n3']);
  for (const any of [false, true]) {
    for (const seeds of [[79], [79, 30977]]) {
      const [alternatives, required] = groups(tradeUrl(seeds, 'Standard', 'Ulaman', any, filters));
      expect(alternatives).toMatchObject({ type: 'count', value: { min: 1 } });
      expect(alternatives.filters).toHaveLength(seeds.length * (any ? 5 : 1));
      expect(alternatives.filters.at(-1)).toEqual({
        id: 'explicit.stat_3418580811|28', value: { min: seeds.at(-1), max: seeds.at(-1) },
      });
      expect(required).toEqual({ type: 'and', filters: [
        { id: 'desecrated.stat_1119086588', value: { min: 4 } },
        { id: 'desecrated.stat_970480050', value: { min: 3 } },
        { id: 'pseudo.pseudo_number_of_desecrated_mods', value: { min: 4 } },
      ] });
    }
  }
});

it('offers one filter per passive pool and a separate count of one through four', () => {
  const two = itemFilters(['tribute4', 'armour3']);
  expect(availableTradeOptions(two)).toEqual([expect.objectContaining({ code: 'count', min: 1, max: 4 })]);
  const three = itemFilters(['tribute4', 'armour3', 'n19']);
  expect(three).toEqual([...two, { code: 'count', min: 3 }]);
  expect(availableTradeOptions(three)).toEqual([]);
  expect(availableTradeOptions(three.slice(1)).map(o => o.code)).toEqual(['tribute', 'all', 'str', 'dex', 'int']);
});

it('uses a separate count stat and never translates named overrides into a trade requirement', () => {
  expect(itemFilters(['n13', 'n3'])).toEqual([]);
  expect(itemFilters(['n13', 'str7'])).toEqual([{ code: 'str', min: 7 }]);
  const count = [{ code: 'count', min: 2 }] as const;
  expect(groups(tradeUrl([79], 'Standard', 'Tecrod', false, count))[1].filters).toEqual([
    { id: 'pseudo.pseudo_number_of_desecrated_mods', value: { min: 2 } },
  ]);
  expect(groups(tradeUrl([79], 'Standard', 'Tecrod', false, []))).toHaveLength(1);
  expect(groups(tradeUrl([955], 'Standard', 'Medved', false, count))).toHaveLength(1);
});
