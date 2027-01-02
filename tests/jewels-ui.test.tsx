import { readFileSync } from 'node:fs';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { normalizeTreeData } from '../src/data/normalize';
import type { RawTreeData } from '../src/data/types';
import { jewelSites } from '../src/jewels/calculator';
import { buildAllocation } from '../src/state/allocation';
import { useStore } from '../src/state/store';
import Finder from '../src/ui/jewels/Finder';
import JewelPanel from '../src/ui/jewels/JewelPanel';
import SocketCard from '../src/ui/jewels/SocketCard';
import { rankSockets, socketRolls, type SocketRoute } from '../src/jewels/socketRanking';
import { notables } from '../src/jewels/kalguur';
import SeedGrid from '../src/ui/jewels/SeedGrid';
import BestSocket from '../src/ui/jewels/BestSocket';
import { firstVisit, rememberVisit } from '../src/ui/jewels/introduction';
import SocketMap from '../src/ui/jewels/SocketMap';
import Trade from '../src/ui/jewels/Trade';
import { defaultTrade } from '../src/jewels/trade';
import NodeTooltip from '../src/ui/NodeTooltip';
import Toolbar from '../src/ui/Toolbar';

vi.mock('../src/state/store', async (original) => {
  const actual = await original<typeof import('../src/state/store')>();
  return { ...actual, useStore: Object.assign((select: (s: ReturnType<typeof actual.useStore.getState>) => unknown) =>
    select(actual.useStore.getState()), actual.useStore) };
});
const data = normalizeTreeData(JSON.parse(readFileSync('public/trees/1.0.1/data.json', 'utf8')) as RawTreeData, '1.0.1');
const jewel = { socket: '45196', seed: 955, leader: 'Medved' } as const;
const preview = { ...jewel, highlights: ['26479'], inspected: '26479', left: 408, bottom: 0, focus: 0 };
const allocation = buildAllocation(['45196', '26479'], ['45751'], []);

beforeEach(() => {
  vi.stubGlobal('window', { innerHeight: 800, matchMedia: () => ({ matches: false }) });
  useStore.setState(useStore.getInitialState(), true);
  useStore.setState({ activeVersion: data.version, className: 'Witch',
    status: { kind: 'ready', data, version: '1.0.1', atlases: null! } });
});
afterEach(() => vi.unstubAllGlobals());

it('keeps the toolbar entry specific to supported versions and shows the saved number', () => {
  const toolbar = () => render(<Toolbar data={data} onUpdated={vi.fn()} />);
  expect(toolbar()).toContain('aria-label="Timeless jewels"');
  useStore.setState({ jewel });
  expect(toolbar()).toContain('Timeless jewels, Heroic Tragedy 955');
  useStore.setState({ activeVersion: '1.0.0', jewel: undefined });
  expect(toolbar()).not.toContain('Timeless jewels');
  useStore.setState({ activeVersion: '0.5.5', jewel: undefined });
  expect(toolbar()).not.toContain('Timeless jewels');
});

it('pairs the menu icons until a saved jewel identifies the family', () => {
  const icons = () => [...render(<Toolbar data={data} onUpdated={vi.fn()} />)
    .matchAll(/<img [^>]*src="[^"]*\/([^/"]+\.webp)"/g)].map(match => match[1]);
  const gems = ['uncut-skill-gem.webp', 'uncut-support-gem.webp'];
  expect(icons()).toEqual([...gems, 'heroic-tragedy.webp', 'undying-hate.webp']);
  useStore.setState({ jewel });
  expect(icons()).toEqual([...gems, 'heroic-tragedy.webp']);
  useStore.setState({ jewel: { ...jewel, leader: 'Amanamu' } });
  expect(icons()).toEqual([...gems, 'undying-hate.webp']);
  useStore.setState({ activeVersion: '1.0.0', jewel: undefined });
  expect(icons()).toEqual(gems);
});

it.each([['Medved', 'heroic-tragedy'], ['Amanamu', 'undying-hate']] as const)(
  'uses the same item art for %s on the goal card and preview header', (leader, file) => {
    const image = 'jewels/' + file + '.webp';
    const blank = { ...preview, leader, seed: undefined };
    const goals = render(<JewelPanel mobile={false} data={data} preview={blank} />);
    expect(goals).toContain('I have a jewel');
    expect(goals).toContain(image);
    expect(render(<JewelPanel mobile data={data} preview={blank} />)).toContain(image);
    expect(render(<JewelPanel mobile={false} data={data} preview={{ ...preview, leader }} />)).toContain(image);
  });

it('remembers the goal choice locally and bypasses it for a shared preview', () => {
  const blank = { ...preview, seed: undefined };
  expect(render(<JewelPanel mobile={false} data={data} preview={blank} />)).toContain('Find a jewel with specific effects');
  expect(render(<JewelPanel mobile={false} data={data} preview={preview} />)).not.toContain('I have a jewel');
  expect(() => rememberVisit()).not.toThrow();
  const store = new Map<string, string>();
  vi.stubGlobal('window', { localStorage: { setItem: store.set.bind(store), getItem: store.get.bind(store) } });
  expect(firstVisit()).toBe(true);
  rememberVisit();
  expect(firstVisit()).toBe(false);
  expect(render(<JewelPanel mobile={false} data={data} preview={blank} />)).not.toContain('I have a jewel');
});

it('opens mobile preview without consuming the desktop introduction or listing secondary actions', () => {
  const setItem = vi.fn();
  vi.stubGlobal('window', { localStorage: { getItem: () => null, setItem } });
  const blank = render(<JewelPanel mobile data={data} preview={{ ...preview, seed: undefined }} />);
  expect(blank).not.toContain('I have a jewel');
  expect(blank).toContain('Try seed 955');
  expect(setItem).not.toHaveBeenCalled();
  const html = render(<JewelPanel mobile data={data} preview={preview} />);
  expect(html).toContain('More jewel actions');
  expect(html).not.toContain('Share jewel');
  expect(html).not.toContain('Search PoE 2 trade');
  expect(html).not.toContain('tj-choices');
});

it('bounds large seed lists to the selected page and hides them on demand', () => {
  const seeds = Array.from({ length: 30000 }, (_, i) => 79 + i);
  const props = { seeds, value: 301, choose: vi.fn() };
  const html = render(<SeedGrid {...props} expanded />);
  expect(html.match(/aria-pressed=/g)).toHaveLength(8);
  expect(html).toContain('tabindex="0">301');
  expect(html).toContain('Next page');
  expect(render(<SeedGrid {...props} />)).not.toContain('aria-pressed');
  expect(render(<SeedGrid seeds={[79]} value={79} expanded choose={vi.fn()} />)).not.toContain('Next page');
});

it('limits the final grid page and disables navigation past each end', () => {
  const seeds = [377, 750, 885, 1115, 1743, 3121, 3276, 3412, 3602];
  const markup = (value: number) => render(<SeedGrid seeds={seeds} value={value} expanded choose={vi.fn()} />);
  expect(markup(377)).toContain('aria-label="Previous seed" disabled');
  const end = markup(3602);
  expect(end).toContain('aria-label="Next seed" disabled');
  expect(end.match(/aria-pressed=/g)).toHaveLength(1);
  expect(end).toContain('aria-pressed="true" tabindex="0">3602');
});

it('distinguishes existing matches, bonuses on a socket path and over-budget alternatives', () => {
  const sites = jewelSites(data, { allocated: new Set(), ascendancyId: null });
  const site = sites.find(s => s.key === jewel.socket)!;
  const list = socketRolls([site], { ...jewel, seed: 377 }, { className: 'Witch', allocationMode: 'shared',
    ascendancyId: null, allocation: buildAllocation(['26479'], [], []) });
  const route: SocketRoute = { main: 4, ascendancy: 0, status: 'available', added: ['45751'] };
  const options = (['unreachable', 'budget', 'allocated', 'available'] as const).map((key, i) => ({
    ...list[0]!, site: { ...site, key, label: 'Socket ' + i },
  }));
  const routes = new Map(options.map(({ site }) => [site.key, { ...route, status: site.key,
    ascendancy: site.key === 'budget' ? 1 : 0 }]));
  const rows = rankSockets(options, routes, new Set([notables[0]!]));
  expect(rows.map(row => row.site.key)).toEqual(['allocated', 'available', 'budget', 'unreachable']);
  const html = rows.map(result => render(<SocketCard result={result} current={result === rows[0]}
    filtered onChoose={vi.fn()} />));
  expect(html[0]).toContain('Socket allocated');
  expect(html[1]).toContain('1 allocated');
  expect(html[1]).toContain('1 on path');
  expect(html[1]).toContain('2 × Scorched Earth');
  expect(html[2]).toContain('+4 Main · +1 ascendancy · Over budget');
  expect(html[3]).toContain('No Main route');
  const all = rankSockets(list, new Map([[site.key, route]]));
  const unfiltered = render(<SocketCard result={all[0]!} current={false} filtered={false} onChoose={vi.fn()} />);
  expect(unfiltered).toContain('11 nearby');
  expect(unfiltered).toContain('Natural Energies');
});

it('opens the socket filter with fixed jewel details and a loading status', () => {
  const sites = jewelSites(data, { allocated: new Set(), ascendancyId: null });
  const html = render(<BestSocket data={data} sites={sites} plan={jewel} order="build" onOrder={vi.fn()} filter="fire" onFilter={vi.fn()} onChoose={vi.fn()} />);
  expect(html).toContain('Seed 955 · Medved');
  expect(html).toContain('Checking socket paths');
  expect(html).toContain('Clear filter');
});

it('offers a sample before entering a seed and distinguishes replacement from removal', () => {
  const html = render(<JewelPanel mobile={false} data={data} preview={{ ...preview, seed: undefined }} />);
  expect(html).toContain('Try seed 955');
  expect(html).not.toContain('tj-changes');
  useStore.setState({ jewel: { ...jewel, seed: 377 } });
  const plan = render(<JewelPanel mobile={false} data={data} preview={preview} />);
  expect(plan).toContain('Remove 377');
  expect(plan).toContain('Replace jewel');
  expect(plan).toContain('Planned until you allocate');
  expect(plan).toContain('Near Lasting Trauma · 45196');
});

it('marks the inspected match and counts shared and set allocations in the active mode', () => {
  useStore.setState({ jewel, allocation, allocationMode: 'set1', jewelPreview: preview });
  const html = render(<JewelPanel mobile={false} data={data} preview={preview} />);
  expect(html).toContain('13 changes · 2 in Set 1');
  expect(html).toContain('Steadfast Resolve · Main');
  expect(html).toContain('★ Scorched Earth');
  expect(html).toContain('class="tj-hit" open=""');
  expect(html).toContain('Active in all sets');
  expect(html).toContain('Done');
});

it('distinguishes minimums from exclusions and explains an empty target', () => {
  const sites = jewelSites(data, { allocated: new Set(), ascendancyId: null });
  const props = { mobile: false, picking: false, onPick: vi.fn(), data, onTarget: vi.fn(), family: 'ht' as const, sites, site: sites[0]!, allocated: new Set<string>(), mode: 'Main', onRules: vi.fn(), onResult: vi.fn() };
  const rules = [{ ids: [0], label: 'Scorched Earth', count: 2 }, { ids: [15], label: "Mercenary's Lot", count: 0 }];
  const html = render(<Finder {...props} rules={rules} />);
  expect(html).toContain('Minimum copies of Scorched Earth');
  expect(html).toContain('Exclude · Mercenary');
  expect(html).not.toContain('Minimum copies of Mercenary');
  const empty = render(<Finder {...props} site={{ ...props.site, nodes: [] }} rules={[]} />);
  expect(empty).toContain('No eligible notables');
  expect(empty).toContain('Scorched Earth');
  expect(empty).not.toContain('Require Scorched Earth');
});

it('shows an exact replacement picker with weighted choices for either family', () => {
  for (const [leader, name, percent] of [['Medved', 'Scorched Earth', '4.7%'], ['Amanamu', 'Unfiltered Brutality', '3.4%']] as const) {
    const html = render(<JewelPanel mobile={false} data={data} preview={{ ...preview, target: '26479', leader }} />);
    expect(html).toContain('Choose a replacement for');
    expect(html).toContain('Steadfast Resolve');
    expect(html).toContain('Choose ' + name);
    expect(html).toContain(percent);
    expect(html).not.toContain('Find matching seeds');
    expect(html).not.toContain('Save to build');
  }
});

it('renders all ordinary socket map choices and describes the selected keystone', () => {
  const sites = jewelSites(data, { allocated: new Set(), ascendancyId: null });
  const current = sites.find(s => s.nodes.some(n => n.keystone))!;
  const keystone = current.nodes.find(n => n.keystone)!;
  const html = render(<SocketMap data={data} sites={sites} selected={current.key}
    allocated={new Set([current.key])} onChoose={vi.fn()} onClose={vi.fn()} />);
  expect(html.match(/class="tj-map-point"/g)).toHaveLength(60);
  expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
  expect(html).toContain('data-owned="true"');
  expect(html).toContain(data.nodes[keystone.key]!.name);
});

it('starts the trade batch at the selected seed and omits the batch for the last seed', () => {
  const seeds = [377, 955, 1000];
  const html = render(<Trade plan={jewel} seeds={seeds} settings={defaultTrade} onChange={vi.fn()} />);
  expect(html).toContain('These 2 seeds');
  expect(html).toContain('955 · 1000');
  expect(html).not.toContain('Desecrated modifiers');
  expect(render(<Trade plan={{ seed: 1000, leader: 'Olroth' }} seeds={seeds} settings={defaultTrade} onChange={vi.fn()} />)).not.toContain('These');
});

it('prefills both Undying Hate links and allows clearing all minimums without changing the item', () => {
  const plan = { seed: 79, leader: 'Amanamu', mods: ['tribute4', 'armour3'] } as const;
  const props = { plan, seeds: [79, 80, 81], onChange: vi.fn() };
  const settings = { ...defaultTrade, any: true };
  const html = render(<Trade {...props} settings={settings} />);
  expect(html).toContain('These 2 seeds');
  expect(html).toContain('2 active');
  expect(html.match(/desecrated\.stat_1119086588/g)).toHaveLength(2);
  expect(html.match(/desecrated\.stat_970480050/g)).toHaveLength(2);
  const cleared = render(<Trade {...props} settings={{ ...settings, filters: [] }} />);
  expect(cleared).not.toContain('desecrated.stat_');
  expect(cleared).toContain('Add desecrated modifier');
  expect(plan.mods).toEqual(['tribute4', 'armour3']);
});

it('shows temporary effects and saved socket status without treating a plan as equipped', () => {
  const hovered = { nodeKey: jewel.socket, clientX: 10, clientY: 20, inputType: 'mouse' };
  useStore.setState({ jewel });
  useStore.setState({ hovered });
  expect(render(<NodeTooltip />)).toContain('955 · Medved · Planned');
  useStore.setState({ jewelPreview: preview });
  expect(render(<NodeTooltip />)).toContain('955 · Medved · Preview');
  useStore.setState({ hovered: { ...hovered, nodeKey: '26479', inputType: 'touch' } });
  const html = render(<NodeTooltip />);
  expect(html).toContain('Scorched Earth');
  expect(html).toContain('Preview · Replaces Steadfast Resolve');
  expect(html).toContain('Dismiss node inspection');
  useStore.setState({ jewelPreview: null });
  expect(render(<NodeTooltip />)).not.toContain('Scorched Earth');
  useStore.setState({ allocation, weaponSetsEnabled: true });
  useStore.setState({ hovered });
  expect(render(<NodeTooltip />)).toContain('955 · Medved · Active');
  useStore.setState({ hovered: { ...hovered, nodeKey: '26479' }, weaponSetsEnabled: true });
  expect(render(<NodeTooltip />)).toContain('Replaces Steadfast Resolve');
});
