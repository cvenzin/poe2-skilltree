import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { normalizeTreeData } from '../src/data/normalize';
import type { RawTreeData } from '../src/data/types';
import { visibleSearchMatches } from '../src/interaction/search';
import { tributeTotal } from '../src/jewels/abyss';
import { buildOptions, desiredBonuses } from '../src/jewels/bonusSearch';
import { calculate, jewelSites } from '../src/jewels/calculator';
import { isOverride, itemNotables } from '../src/jewels/desecration';
import { overrides, placements } from '../src/jewels/overrideData';
import { jewelLink, readPreviewLink } from '../src/jewels/link';
import { decodeJewel, parseItem, parseJewel, type Leader } from '../src/jewels/plan';
import { rankSockets, socketRolls } from '../src/jewels/socketRanking';
import { jewelChanges } from '../src/jewels/view';
import { buildAllocation } from '../src/state/allocation';
import { parseSnapshot } from '../src/state/buildStorage';
import { decodeShareHash, encodeShareHash } from '../src/state/shareHash';
import { useStore } from '../src/state/store';

const data = normalizeTreeData(JSON.parse(readFileSync('public/trees/1.0.1/data.json', 'utf8')) as RawTreeData, '1.0.1');
const sites = jewelSites(data, { allocated: new Set(), ascendancyId: null });
const site = sites.find(s => s.key === '45196')!;
const base = { seed: 79, leader: 'Amanamu', socket: site.key } as const;
const seedLine = 'Glorifying the defilement of 79(79-30977) souls in tribute to Amanamu';
const tribute = 'Conquered Attribute Passive Skills also grant +2(2-5) to Tribute (desecrated)';
const small = 'Conquered Small Passive Skills also grant 4(3-5)% increased Attack damage';
const notable = 'One Conquered Notable Passive Skill becomes ';

// Published 1.0.1 in-game placements, Path of Building #3194 (see docs/timeless-jewels.md).
const fixtures: [string, number, Leader, Record<string, string>][] = [
  ['60735', 20173, 'Ulaman', { Catapult: 'Certain Hand', Wasting: 'Unburdened Shadow' }],
  ['60735', 15242, 'Kulemak', { 'Strike Fast': 'Kingslayer' }],
  ['60735', 27832, 'Kurgal', { 'Prolonged Assault': 'Terse Curses', 'Non Lethal': 'Heightened Shadows' }],
  ['61834', 7717, 'Kulemak', { 'Explosives Expert': 'Unsavored Feast' }],
  ['46882', 15340, 'Amanamu', { "Dread Engineer's Concoction": 'Twisted Steel', 'Bond of the Ape': 'Unburdened Shadow' }],
  ['32763', 15340, 'Amanamu', { 'Inescapable Cold': 'Twisted Steel', 'Archon of the Blizzard': 'Unburdened Shadow' }],
  ['21984', 15340, 'Amanamu', { 'Bone Armour': 'Twisted Steel', Forthcoming: 'Unburdened Shadow' }],
];

it.each(fixtures)('places the ordered overrides at socket %s for seed %i', (socket, seed, leader, expected) => {
  const text = ['Glorifying the defilement of ' + seed + ' souls in tribute to ' + leader,
    ...Object.values(expected).map(name => notable + name)].join('\r\n');
  const changes = calculate(sites.find(s => s.key === socket)!, { socket, ...parseItem(text)! });
  const placed = [...changes].filter(([, bonus]) => isOverride(bonus));
  expect(Object.fromEntries(placed.map(([key, bonus]) => [data.nodes[key]!.name, bonus.name]))).toEqual(expected);
});

it('applies both passive bonuses without changing either notable placement', () => {
  const socket = '60735';
  const lines = ['Glorifying the defilement of 20173 souls in tribute to Ulaman', tribute, small,
    notable + 'Certain Hand', notable + 'Unburdened Shadow'];
  expect(parseItem(lines.slice(0, 4).join('\n'))?.mods).toEqual(['tribute2', 'attack4', 'n19']);
  const item = parseItem(lines.join('\r\n'))!;
  expect(item.mods).toEqual(['tribute2', 'attack4', 'n19', 'n3']);
  const changes = calculate(sites.find(s => s.key === socket)!, { socket, ...item });
  const placed = [...changes].filter(([, bonus]) => isOverride(bonus));
  expect(Object.fromEntries(placed.map(([key, bonus]) => [data.nodes[key]!.name, bonus.name]))).toEqual({
    Catapult: 'Certain Hand', Wasting: 'Unburdened Shadow',
  });
  // Socket 60735 has no attribute passives. Move the same jewel to one with both types.
  const moved = calculate(site, { socket: site.key, ...item });
  expect(moved.get('22975')).toMatchObject({ additive: true, tribute: 5 });
  expect(moved.get('5800')?.stats).toEqual(['+5 to Tribute', '4% increased Attack Damage']);
});

it('rejects conflicting slots and extra lines without silently dropping rolls', () => {
  const first = notable + 'Certain Hand';
  const second = notable + 'Kingslayer';
  for (const lines of [[tribute, tribute], [tribute, tribute.replace('+2(2-5) to Tribute', '+5 to Strength')],
    [small, small.replace('4(3-5)% increased Attack damage', '4% increased Armour')],
    [first, second, notable + 'Deep Venom'], [tribute, small, first, second, tribute]]) {
    expect(parseItem([seedLine, ...lines].join('\n'))).toBeNull();
  }
});

it('covers each ordinary socket, skips unavailable positions and preserves the base finder pool', () => {
  expect(overrides).toHaveLength(25);
  expect(buildOptions('uh').notables).toHaveLength(29);
  expect(Object.keys(placements)).toHaveLength(sites.length);
  for (const [i, bonus] of overrides.entries()) {
    expect(parseItem(seedLine + '\n' + notable + bonus.name)?.mods).toEqual(['n' + (i + 1)]);
  }
  for (const s of sites) {
    const changes = calculate(s, { ...base, socket: s.key, mods: ['n13', 'n21'] });
    const available = s.nodes.filter(n => !n.keystone).map(n => n.skill);
    const candidates = placements[s.key]!.slice(1);
    expect(candidates).toEqual(expect.arrayContaining(available));
    expect([...changes.keys()]).toEqual([...calculate(s, base).keys()]);
    expect([...changes.values()].filter(isOverride).length).toBeLessThanOrEqual(2);
  }
});

it('keeps an override on its locked position without moving it to another available notable', () => {
  const item = { socket: '32671', seed: 20173, leader: 'Ulaman', mods: ['n19'] } as const;
  const locked = sites.find(s => s.key === item.socket)!;
  const unlocked = jewelSites(data, { allocated: new Set(['20677']), ascendancyId: null })
    .find(s => s.key === item.socket)!;
  const before = calculate(locked, item);
  const after = calculate(unlocked, item);
  expect(before.has('10451')).toBe(false);
  expect([...before.values()].some(isOverride)).toBe(false);
  expect(after.get('10451')?.name).toBe('Certain Hand');
  for (const [key, bonus] of before) expect(after.get(key)).toBe(bonus);
});

it('recognises every additive stat at its upper bound and rejects out-of-range rolls', () => {
  const attributes = ['+5 to Tribute', '+3 to all Attributes', '+8 to Strength', '+8 to Dexterity', '+8 to Intelligence'];
  const stats = ['4% increased Armour', '4% increased Energy Shield', '4% increased Evasion Rating',
    '3% increased Life Regeneration rate', '3% increased Mana Regeneration rate', '6% increased Stun Threshold',
    '6% increased Elemental Ailment Threshold', 'Minions deal 5% increased damage',
    ...['Attack', 'Chaos', 'Elemental', 'Physical', 'Spell'].map(type => '5% increased ' + type + ' Damage')];
  const codes = new Set<string>();
  for (const [kind, lines] of [['Attribute', attributes], ['Small', stats]] as const) {
    for (const stat of lines) {
      const line = 'Conquered ' + kind + ' Passive Skills also grant ' + stat;
      const item = parseItem(seedLine + '\n' + line)!;
      codes.add(item.mods![0]!);
      expect(parseItem(seedLine + '\n' + line.replace(/\d/, '9'))).toBeNull();
    }
  }
  expect(codes.size).toBe(18);
});

it('counts extra Tribute before increases and applies small and attribute lines separately', () => {
  const item = parseItem([seedLine, 'Passives in radius are Conquered by the Abyssals', tribute, small].join('\r\n'))!;
  expect(item.mods).toEqual(['tribute2', 'attack4']);
  const plan = { ...base, ...item };
  const changes = calculate(site, plan);
  const taken = new Set(['22975', '5800', '18073', '21161']);
  expect(changes.get('22975')).toMatchObject({ additive: true, stats: ['+5 to Tribute'] });
  expect(changes.get('5800')?.stats).toEqual(['+5 to Tribute', '4% increased Attack Damage']);
  expect(tributeTotal(changes, taken).total).toBe(20);
  expect(tributeTotal(calculate(site, base), taken).total).toBe(18);
  taken.add(site.nodes.find(n => data.nodes[n.key]?.name === 'Escalation')!.key);
  expect(tributeTotal(calculate(site, { ...plan, seed: 80 }), taken).total).toBe(24);
  const stat = tribute.replace('+2(2-5) to Tribute', '+8 to Dexterity');
  const attrs = calculate(site, { ...base, ...parseItem(seedLine + '\n' + stat) });
  expect(attrs.get('22975')?.stats).toEqual(['+3 to Tribute', '+8 to Dexterity']);
  expect(visibleSearchMatches('Dexterity', data, null, taken, 'Witch', false, attrs)).toContain('22975');
});

it('filters the actual item rolls, counts current-set Tribute and invalidates same-seed previews', () => {
  const item = { ...base, mods: ['tribute2', 'armour3', 'n13', 'n21'] };
  const original = calculate(site, base);
  const changes = calculate(site, item);
  const key = [...changes].find(([, b]) => b.name === 'Deep Venom')![0];
  const allocation = buildAllocation([site.key], [key, '22975'], ['5800']);
  const build = { className: 'Witch', ascendancyId: null, allocation, allocationMode: 'set1' as const };
  const rolls = socketRolls([site], item, build);
  const paths = new Map([[site.key, { status: 'allocated' as const, added: [], main: 0, ascendancy: 0 }]]);
  const options = buildOptions('uh', itemNotables(item.mods));
  const ranked = rankSockets(rolls, paths, desiredBonuses('poisons', options));
  expect(ranked[0]?.owned.map(r => r.key)).toEqual([key]);
  expect(ranked[0]?.tribute).toBe(5);
  expect(rankSockets(rolls, paths, new Set([original.get(key)!]))[0]?.owned ?? []).toHaveLength(0);
  const preview = { ...item, highlights: [], left: 0, bottom: 0, focus: 0 };
  const state = { ...useStore.getInitialState(), allocation, jewel: base };
  expect(jewelChanges(state, data).get(key)).toBe(original.get(key));
  expect(jewelChanges({ ...state, jewelPreview: preview }, data).get(key)?.name).toBe('Deep Venom');
  const trial = { seed: base.seed, highlights: [] };
  expect(jewelChanges({ ...state, jewelPreview: { ...preview, trial } }, data).get(key)).toBe(original.get(key));
});

it('round-trips ordered modifiers through storage and both link formats and rejects malformed modifiers', () => {
  for (const mods of [['tribute4', 'armour3', 'n19', 'n3'], ['all3', 'es4', 'n21'],
    ['n19', 'n3'], ['n13', 'tribute2'], ['tribute5', 'minion3'], ['all2']]) {
    const jewel = { ...base, mods };
    const state = { version: '1.0.1', className: 'Witch', ascendancyId: null, jewel };
    expect(parseSnapshot({ ...state, shared: [] })?.jewel).toEqual(jewel);
    const hash = encodeShareHash({ ...state, sharedKeys: [], set1Keys: [], set2Keys: [] });
    expect(decodeShareHash(hash)?.jewel).toEqual(jewel);
    const link = new URL(jewelLink(jewel, 'https://poe2planner.app/'));
    expect(readPreviewLink(link.hash, data)).toEqual(jewel);
  }
  for (const mods of [['tribute6'], ['n0'], ['n26'], ['n2', 'n3', 'n4'], ['str4', 'all2'], ['es3', 'armour2'],
    ['tribute2', 'attack4', 'n1', 'n2', 'n3'], ['__proto__'], [], [1], 'n1']) {
    expect(parseJewel({ ...base, mods })).toBeUndefined();
  }
  expect(decodeJewel('45196,955,Medved,n13')).toBeUndefined();
  expect(parseItem([seedLine, tribute, notable + 'Unknown'].join('\n'))).toBeNull();
  expect(decodeJewel('45196,79,Amanamu,tribute2,all2')).toBeUndefined();
});
