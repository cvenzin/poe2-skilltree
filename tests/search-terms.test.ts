import { expect, it } from 'vitest';
import { buildSearchIndex, findMatches } from '../src/interaction/search';
import { makeTree } from './fixtures/tree';

const data = makeTree({
  '2': { x: 0, y: 0, name: 'Stealth', stats: ['Recover [Mana] on Hit', '10% increased [Fire] Damage'] },
  '3': { x: 1, y: 0, name: 'Mana Stealth', stats: ['[Spell] Damage', 'Fire Resistance'] },
  '4': { x: 2, y: 0, name: 'Élan', stats: ['-1 second to [EnergyShield|Energy Shield] Recharge Delay'] },
  '5': { x: 3, y: 0, name: 'Non-Damaging Ailments', stats: ['[CriticalHit|Critical Hits] deal Fire Damage'] },
  '6': { x: 4, y: 0, name: 'Alacrity', stats: ['Increased Fire Attack Damage'] },
});
const index = buildSearchIndex(data);
const find = (query: string) => findMatches(query, index);

it('combines words across names and stats, promoting exact names with stable ties', () => {
  expect(find('  MANA   stealth ')).toEqual(['3', '2']);
  expect(find('stealth mana')).toEqual(['2', '3']);
  expect(find('damage mana fire')).toEqual(['2', '3']);
  expect(find('mana shield')).toEqual([]);
});

it('supports phrases, unfinished input and exclusions without crossing stat lines', () => {
  expect(find('fire -spell')).toEqual(['2', '5', '6']);
  expect(find('“fire damage”')).toEqual(['2', '5']);
  expect(find('fire -"fire damage"')).toEqual(['3', '6']);
  expect(find('"fire damage')).toEqual(['2', '5']);
  expect(find('"damage fire"')).toEqual([]);
  expect(find('non-damaging')).toEqual(['5']);
  expect(find('-1 es')).toEqual(['4']);
  expect(find('-spell')).toEqual([]);
  expect(find('""')).toEqual([]);
});

it('expands only unquoted aliases, including in exclusions', () => {
  expect(find('ES elan')).toEqual(['4']);
  expect(find('crit')).toEqual(['5']);
  expect(find('fire -crit')).toEqual(['2', '3', '6']);
  expect(find('"crit"')).toEqual(['5', '6']);
  expect(find('resistance')).toEqual(['3']);
});
