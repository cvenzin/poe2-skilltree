import { readFileSync } from 'node:fs';
import { beforeEach, expect, it } from 'vitest';
import type { RawTreeData } from '../src/data/types';
import { normalizeTreeData } from '../src/data/normalize';
import { visibleSearchMatches } from '../src/interaction/search';
import { calculate, hiddenSeed, jewelSites } from '../src/jewels/calculator';
import { tributeTotal, notables as abyssNotables } from '../src/jewels/abyss';
import { isPreviewLink, jewelLink, readPreviewLink } from '../src/jewels/link';
import { findSeeds, matchesRule } from '../src/jewels/finder';
import { parseItem, parseJewel, reconcileJewel } from '../src/jewels/plan';
import { JewelRandom } from '../src/jewels/random';
import { buildOptions, desiredBonuses } from '../src/jewels/bonusSearch';
import { rankSockets, socketRolls, socketRoutes, type SocketRoute } from '../src/jewels/socketRanking';
import { proposeNodeEdit, type ProposalState } from '../src/interaction/nodeActions';
import { notables } from '../src/jewels/kalguur';
import { jewelChanges, visiblePreview } from '../src/jewels/view';
import { tradeUrl } from '../src/jewels/trade';
import { decodeShareHash, encodeShareHash, reconcileShareHash } from '../src/state/shareHash';
import { parseSnapshot } from '../src/state/buildStorage';
import { readSnapshot } from '../src/state/persistence';
import { useStore } from '../src/state/store';
import { buildAllocation } from '../src/state/allocation';

function tree(version: string) {
  return normalizeTreeData(JSON.parse(readFileSync('public/trees/' + version + '/data.json', 'utf8')) as RawTreeData, version);
}
const data = tree('1.0.1');
const view = { allocated: new Set<string>(), ascendancyId: null };
const sites = jewelSites(data, view);
const site = sites.find(s => s.key === '45196')!;
const plan = { seed: 955, socket: '45196', leader: 'Medved' } as const;
const state = useStore.getState;
beforeEach(() => {
  useStore.setState(useStore.getInitialState(), true);
  useStore.setState({ className: 'Witch', activeVersion: '1.0.1',
    status: { kind: 'ready', version: '1.0.1', data, atlases: null! } });
});

function routes(build: ProposalState, list = sites) {
  const work = socketRoutes(data, list, build);
  let next = work.next();
  while (!next.done) next = work.next();
  return next.value;
}

it('unions desired bonus alternatives without double counting the same notable', () => {
  const options = buildOptions('ht');
  expect(desiredBonuses(' ', options)).toBeUndefined();
  expect(desiredBonuses('Scorched Earth, scorched earth', options)?.size).toBe(1);
  const wanted = desiredBonuses('Scorched Earth, cold damage', options)!;
  expect([...wanted].map(row => row.name)).toEqual(expect.arrayContaining(['Scorched Earth', 'Winter Forest']));
});

it('ranks identical copies within route tiers and highlights just one matching effect', () => {
  const [fire, mana, cold] = [notables[0]!, notables[1]!, notables[2]!];
  const paths = new Map<string, SocketRoute>();
  function candidate(key: string, bonuses: typeof notables[number][], status: SocketRoute['status']) {
    paths.set(key, { main: 0, ascendancy: 0, status, added: [] });
    return { site: { ...site, key }, tribute: undefined,
      rolls: bonuses.map((bonus, i) => ({ key: String(i), allocated: i === 0, bonus })) };
  }
  const rolls = [
    candidate('mixed', [mana, fire, fire, mana, cold], 'allocated'),
    candidate('repeat', [cold, fire, fire, fire], 'available'),
    candidate('costly', [mana, mana, mana, mana], 'budget'),
  ];
  const wanted = new Set([fire, mana]);
  expect(rankSockets(rolls, paths, wanted)[0]!.site.key).toBe('mixed');
  const ranked = rankSockets(rolls, paths, wanted, 'copies');
  expect(ranked.map(r => r.site.key)).toEqual(['repeat', 'mixed', 'costly']);
  expect(ranked[0]!.matches.map(r => r.key)).toEqual(['1', '2', '3']);
  expect(ranked[1]!.matches.map(r => r.bonus)).toEqual([mana, mana]);
  expect(rankSockets(rolls, paths, new Set([mana]), 'copies').map(r => r.site.key)).toEqual(['mixed', 'costly']);
});

it('costs sockets using actual Main routes even when previewing a weapon set', () => {
  const build: ProposalState = { className: 'Witch', ascendancyId: null,
    allocation: buildAllocation([], [], []), allocationMode: 'set1' };
  const paths = routes(build);
  const direct = proposeNodeEdit(site.key, data, { ...build, allocationMode: 'shared' });
  if (typeof direct === 'string') throw Error(direct);
  expect(paths.get(site.key)).toMatchObject({ status: 'available', main: direct.added.length, added: direct.added });
  expect(paths.size).toBe(60);
  const rolls = socketRolls(sites, plan, build);
  const ranked = rankSockets(rolls, paths);
  expect(ranked[0]!.route.main).toBe(Math.min(...ranked.filter(r => !r.tier).map(r => r.route.main)));
  const fire = rankSockets(rolls, paths, new Set([notables[0]!]));
  expect(fire).toHaveLength(20);
  const nearby = fire.find(r => r.site === site)!;
  expect(nearby.matches).toHaveLength(2);
  expect(nearby.owned).toHaveLength(0);
  expect(nearby.along.every(r => direct.added.includes(r.key))).toBe(true);
  expect(nearby.nearby.every(r => !direct.added.includes(r.key))).toBe(true);
  const allocated = { ...build, allocation: direct.next };
  const active = rankSockets(socketRolls(sites, plan, allocated), routes(allocated), new Set([notables[0]!]));
  expect(active[0]!.site.key).toBe(site.key);
  expect(active[0]!.route).toMatchObject({ status: 'allocated', main: 0 });
  expect(active[0]!.owned.length).toBeGreaterThan(0);
  expect(build.allocation.shared.size).toBe(0);
  expect(rankSockets(rolls, paths, new Set())).toEqual([]);
  expect(routes({ ...build, className: null }, [site]).get(site.key)?.status).toBe('unreachable');
});

it('counts a desired bonus only in its own weapon set and ignores Tribute and keystones', () => {
  const build: ProposalState = { className: 'Witch', ascendancyId: null, allocationMode: 'set1',
    allocation: buildAllocation([site.key], ['26479'], ['45751']) };
  const paths = routes(build, [site]);
  const wanted = new Set([abyssNotables[6]!]);
  const abyss = { seed: 79, leader: 'Amanamu' } as const;
  for (const allocationMode of ['shared', 'set1', 'set2'] as const) {
    const rolls = socketRolls([site], abyss, { ...build, allocationMode });
    expect(rolls[0]!.rolls).toHaveLength(13);
    expect(rankSockets(rolls, paths, wanted)[0]!.owned).toHaveLength(allocationMode === 'set1' ? 1 : 0);
  }
});

it('renders the temporary seed while keeping the original preview untouched', () => {
  const preview = { ...plan, highlights: [], left: 0, bottom: 0, focus: 0 };
  const trial = { seed: 377, highlights: ['26479', '45751'] };
  expect(visiblePreview({ ...preview, trial })).toMatchObject(trial);
  expect(jewelChanges({ ...state(), jewelPreview: { ...preview, trial } }, data).get('45751')?.name).toBe('Scorched Earth');
  expect(jewelChanges({ ...state(), jewelPreview: preview }, data).get('45751')?.name).toBe("Mercenary's Lot");
  expect(preview.seed).toBe(955);
});

it('matches exact positions and counts overlapping requirements only once', () => {
  const rules = ['26479', '45751'].map(node => ({ node, ids: [0], count: 1, label: 'Scorched Earth' }));
  const query = { family: 'ht' as const, rules, sites: [site], allocated: new Set(['26479']), onlyAllocated: false };
  const matches = findSeeds(query);
  expect(matches).toHaveLength(1);
  expect(matches[0]).toMatchObject({ hits: 2, owned: 1 });
  expect(matches[0]!.seeds).toHaveLength(22);
  expect(matches[0]!.seeds).toContain(377);
  expect(matches[0]!.seeds).not.toContain(955);
  expect(matchesRule(rules, '45751', 0)).toBe(true);
  expect(matchesRule(rules, '10500', 0)).toBe(false);
  expect(findSeeds({ ...query, onlyAllocated: true })).toEqual([]);
  const both = { ...query, allocated: new Set(['26479', '45751']), onlyAllocated: true };
  const general = { ids: [0], count: 2, label: 'Scorched Earth' };
  expect(findSeeds({ ...both, rules: [...rules, general] })).toEqual([{ ...matches[0], owned: 2 }]);
  expect(findSeeds({ ...both, rules: [...rules, { ...general, count: 0 }] })).toEqual([]);
});

it('round-trips preview links separately from build links and validates the patch, seed, leader and socket', () => {
  for (const [alias, expected] of [['#heroic-tragedy-955', plan],
    ['#undying-hate-79', { ...plan, seed: 79, leader: 'Amanamu' }]] as const) {
    const url = new URL(jewelLink(expected, 'https://poe2planner.app/?private'));
    expect(url.search).toBe('');
    expect(isPreviewLink(alias)).toBe(true);
    expect(isPreviewLink(url.hash)).toBe(true);
    expect(readPreviewLink(alias, data)).toEqual(expected);
    expect(readPreviewLink(url.hash, data)).toEqual(expected);
    expect(readPreviewLink(url.hash, { ...data, version: '1.0.0' })).toBeUndefined();
  }
  expect(isPreviewLink('#v=1.0.1&c=Witch')).toBe(false);
  for (const value of ['1.0.0,45196,955,Medved', '1.0.1,45196,79,Medved', '1.0.1,45196,955,invalid',
    '1.0.1,11184,955,Medved', '1.0.1,45196,955,Medved,extra', '1.0.1,45196,1e3,Medved']) {
    expect(readPreviewLink('#jewel=' + value, data)).toBeUndefined();
  }
});

it('keeps original socket indices and omits special slots and locked passives on 1.0.1', () => {
  const all = sites;
  expect(all).toHaveLength(60);
  expect(all.find(s => s.key === '45196')).toMatchObject({ index: 38, label: 'Lasting Trauma' });
  expect(all.filter(s => s.nodes.some(n => n.keystone))).toHaveLength(17);
  expect(all.flatMap(s => s.nodes).every(n => !data.nodes[n.key]?.unlockConstraint)).toBe(true);
  expect(reconcileJewel({ ...plan, socket: '17788' }, data)).toBeUndefined();
  expect(reconcileJewel({ ...plan, socket: '11184' }, data)).toBeUndefined();
  const older = tree('1.0.0');
  expect(jewelSites(older, view)).toEqual([]);
  expect(reconcileJewel(plan, older)).toBeUndefined();
  expect(reconcileJewel(plan, { ...data, version: '0.5.5' })).toBeUndefined();
});

it('reproduces the published 6790 and 955 examples and preserves base nodes', () => {
  expect(hiddenSeed(6790, 20, new JewelRandom())).toBe(17962);
  const other = sites.find(s => s.key === '21984')!;
  const changes = calculate(other, { ...plan, seed: 6790, socket: other.key });
  expect(Object.fromEntries([...changes].map(([k,v]) => [k,v.name]))).toEqual({
    4810: 'Survival Plan', 7782: 'Sensible Precautions', 26563: 'Steel Bastion',
    33229: "Spider's Lesson", 35564: 'Born of Middengard', 55568: 'Firedancer',
  });
  const result = calculate(site, plan);
  expect(result.get('10500')?.name).toBe('Steel Bastion');
  expect(result.get('26479')?.name).toBe('Scorched Earth');
  expect(result.get('45751')?.name).toBe("Mercenary's Lot");
  expect(data.nodes['26479']?.name).toBe('Steadfast Resolve');
});

it('only changes keystones when switching leaders', () => {
  const s = sites.find(x => x.nodes.some(n => n.keystone))!;
  const key = s.nodes.find(n => n.keystone)!.key;
  const a = calculate(s, { ...plan, socket: s.key });
  const b = calculate(s, { ...plan, socket: s.key, leader: 'Olroth' });
  expect(a.get(key)?.name).toBe('Circular Teachings');
  expect(b.get(key)?.name).toBe('Knightly Tenets');
  for (const n of s.nodes.filter(n => !n.keystone)) expect(a.get(n.key)).toBe(b.get(n.key));
});

it('searches all 7,901 numbers and distinguishes allocated copies, duplicate requirements and exclusions', () => {
  const query = { family: 'ht' as const, sites: [site], rules: [{ label: 'Scorched Earth', ids: [0], count: 2 }],
    allocated: new Set(['26479','45751']), onlyAllocated: false };
  const all = findSeeds(query).flatMap(g => g.seeds);
  expect(all).toHaveLength(984);
  expect(all).toContain(955);
  const active = findSeeds({ ...query, onlyAllocated: true }).flatMap(g => g.seeds);
  expect(active).toHaveLength(22);
  expect(active).toContain(377);
  expect(active).not.toContain(955);
  const excluded = findSeeds({ ...query, rules: [...query.rules, { label: 'No Mercenary', ids: [15], count: 0 }] });
  expect(excluded.flatMap(g => g.seeds)).not.toContain(955);
  // 377 has Mercenary's Lot on unallocated Escalation.
  expect(excluded.flatMap(g => g.seeds)).not.toContain(377);
  const onPath = findSeeds({ ...query, onlyAllocated: true,
    rules: [...query.rules, { label: 'No Mercenary', ids: [15], count: 0 }] });
  expect(onPath.flatMap(g => g.seeds)).toContain(377);
});

it('parses item text and validates inputs at save boundaries', () => {
  expect(parseItem('Heroic Tragedy\r\nRemembrancing 955 songworthy deeds by the line of Medved')).toEqual({ seed: 955, leader: 'Medved' });
  expect(parseItem('Undying Hate 955')).toBeUndefined();
  for (const seed of [99,8001,3.2,'955',null]) expect(parseJewel({ ...plan, seed })).toBeUndefined();
  for (const seed of [100,8000]) expect(parseJewel({ ...plan, seed })?.seed).toBe(seed);
  expect(parseJewel({ ...plan, leader: 'Unknown' })).toBeUndefined();
  expect(decodeShareHash('#v=1.0.1&c=Witch&ht=45196,8001,Medved')?.jewel).toBeUndefined();
});

it('keeps plans dormant until shared allocation, with undo, restore and sharing', () => {
  state().setJewel(plan);
  expect(jewelChanges(state(), data).size).toBe(0);
  const snapshot = readSnapshot('1.0.1')!;
  expect(parseSnapshot(snapshot)?.jewel).toEqual(plan);
  const url = encodeShareHash({ ...snapshot, sharedKeys: [], set1Keys: [], set2Keys: [] });
  expect(reconcileShareHash(decodeShareHash(url)!, data)?.jewel).toEqual(plan);
  state().undo();
  expect(state().jewel).toBeUndefined();
  state().redo();
  useStore.setState({ allocation: buildAllocation([site.key], [], []) });
  const search = (query: string) => visibleSearchMatches(query, data, null, state().allocation.shared,
    'Witch', false, jewelChanges(state(), data));
  expect(search('Scorched Earth')).toContain('26479');
  expect(search('Steadfast Resolve')).not.toContain('26479');
  state().resetAllocation();
  expect(search('Steadfast Resolve')).toContain('26479');
  expect(jewelChanges(state(), data).size).toBe(0);
  state().undo();
  expect(jewelChanges(state(), data).size).toBe(13);
  state().loadSnapshot({ ...snapshot, jewel: undefined });
  expect(state().jewel).toBeUndefined();
});

it('makes exact alternative price searches with optional leader restriction', () => {
  const url = new URL(tradeUrl([955,377], 'Standard', 'Medved'));
  const filters = JSON.parse(url.searchParams.get('q')!).query.stats[0].filters;
  expect(filters).toHaveLength(2);
  expect(filters[0]).toEqual({ id: 'explicit.stat_3418580811|22', value: { min: 955, max: 955 } });
  expect(new URL(tradeUrl([955], 'Standard', 'Vorana', true)).searchParams.get('q')).toContain('3418580811|23');
});

const hate = { socket: '45196', leader: 'Amanamu', seed: 79 } as const;

it('reproduces Undying Hate reference rolls, including the zero-weight gap', () => {
  expect(hiddenSeed(79, 38, new JewelRandom(), 'uh')).toBe(19754);
  expect(abyssNotables).toHaveLength(29);
  expect(abyssNotables.some(n => n.name === 'Buried Animosity')).toBe(false);
  const changes = calculate(site, hate);
  expect(changes.get('26479')?.name).toBe('Unfiltered Brutality');
  expect(changes.get('45751')?.name).toBe('Ravenous Mind');
  const other = sites.find(s => s.key === '21984')!;
  const next = calculate(other, { ...hate, socket: other.key });
  expect([...other.nodes].sort((a,b) => a.skill - b.skill).map(n => next.get(n.key)?.name)).toEqual([
    'Ambivalent Command', 'Expedited Horrors', 'Unreal Potential', 'Confined Exaltation',
    'Unrestrained Intellect', 'Unreal Potential',
  ]);
});

it('applies all five Abyssal keystones independently of notable rolls', () => {
  const s = sites.find(site => site.nodes.some(n => n.keystone))!;
  const key = s.nodes.find(n => n.keystone)!.key;
  const notable = s.nodes.find(n => !n.keystone)!.key;
  const leaders = ['Amanamu', 'Kulemak', 'Kurgal', 'Tecrod', 'Ulaman'] as const;
  const changes = leaders.map(leader => calculate(s, { seed: 30977, leader, socket: s.key }));
  expect(changes.map(c => c.get(key)?.name)).toEqual(
    ['Flesh', 'Loyalty', 'Mind', 'Blood', 'Sight'].map(n => 'Sacrifice of ' + n));
  expect(new Set(changes.map(c => c.get(notable))).size).toBe(1);
});

it('adds Tribute to attributes, replaces small nodes, and totals allocated points only', () => {
  const changes = calculate(site, hate);
  const taken = new Set(['22975', '27439', '5800', '18073', '21161', '24477']);
  expect(tributeTotal(changes, taken)).toEqual({ small: 4, attributes: 2, disciples: 0, total: 26 });
  const search = (term: string) => visibleSearchMatches(term, data, null, taken, 'Witch', false, changes);
  expect(search('Tribute')).toEqual(expect.arrayContaining(['22975', '5800']));
  expect(search('Attribute')).toContain('22975');
  expect(search('Attack Damage and Accuracy')).not.toContain('5800');
  const disciple = calculate(site, { ...hate, seed: 80 });
  const escalation = site.nodes.find(n => data.nodes[n.key]?.name === 'Escalation')!;
  taken.add(escalation.key);
  expect(tributeTotal(disciple, taken)).toMatchObject({ total: 31, disciples: 1 });
});

it('checks the full Undying Hate seed range for duplicate notables', () => {
  const matching = findSeeds({ family: 'uh', sites: [site], allocated: new Set(), onlyAllocated: false,
    rules: [{ ids: [6], label: 'Unfiltered Brutality', count: 2 }] });
  expect(matching.map(m => [m.hits, m.seeds.length])).toEqual([[4,33], [3,194], [2,1967]]);
  expect(matching[0]?.seeds[0]).toBe(1186);
});

it('validates the leader, patch and seed range at item, storage and share boundaries', () => {
  const line = 'Glorifying the defilement of 30977(79-30977) souls in tribute to Tecrod';
  expect(parseItem(line)).toEqual({ leader: 'Tecrod', seed: 30977 });
  expect(parseItem(line.replace('Tecrod', 'Vorana'))).toBeUndefined();
  for (const seed of [78, 30978]) expect(parseJewel({ ...hate, seed })).toBeUndefined();
  for (const seed of [79, 30977]) {
    const jewel = { ...hate, seed };
    state().setJewel(jewel);
    const snapshot = readSnapshot('1.0.1')!;
    expect(parseSnapshot(snapshot)?.jewel).toEqual(jewel);
    expect(parseSnapshot({ ...snapshot, version: '1.0.0' })?.jewel).toBeUndefined();
    const hash = encodeShareHash({ ...snapshot, sharedKeys: [], set1Keys: [], set2Keys: [] });
    expect(hash).toContain('uh=45196,' + seed + ',Amanamu');
    expect(decodeShareHash(hash)?.jewel).toEqual(jewel);
    expect(decodeShareHash(hash.replace('1.0.1', '1.0.0'))?.jewel).toBeUndefined();
    expect(decodeShareHash(hash.replace('uh=', 'ht='))?.jewel).toBeUndefined();
  }
  const url = new URL(tradeUrl([79, 30977], 'Standard', 'Kurgal', true));
  const query = JSON.parse(url.searchParams.get('q')!).query;
  expect(query.name).toBe('Undying Hate');
  expect(query.stats[0].filters).toHaveLength(10);
  expect(query.stats[0].filters[9]).toEqual({ id: 'explicit.stat_3418580811|28', value: { min: 30977, max: 30977 } });
});
