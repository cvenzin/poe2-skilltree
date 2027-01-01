import { readFileSync } from 'node:fs';
import { expect, it, beforeEach } from 'vitest';
import { normalizeTreeData } from '../src/data/normalize';
import type { RawTreeData } from '../src/data/types';
import { visibleSearchMatches } from '../src/interaction/search';
import { useStore } from '../src/state/store';
import { readSnapshot, reconcileSnapshot } from '../src/state/persistence';
import { parseSnapshot } from '../src/state/buildStorage';
import { decodeShareHash, reconcileShareHash } from '../src/state/shareHash';
import { createGggBuild } from '../src/state/gggBuild';

const version = '1.0.1';
const load = (v: string) => JSON.parse(readFileSync(`public/trees/${v}/data.json`, 'utf8')) as RawTreeData;
const raw = load(version);
const data = normalizeTreeData(raw, version);
const state = useStore.getState;

beforeEach(() => {
  useStore.setState(useStore.getInitialState(), true);
  useStore.setState({ activeVersion: version, className: 'Duelist', ascendancyId: 'Duelist1',
    status: { kind: 'ready', version, data, atlases: {} as never } });
});

it('keeps the complete positioned ring and choices searchable outside the passive graph', () => {
  const rewards = Object.entries(raw.nodes).filter(([, node]) => node.id?.startsWith('QuestFlagRewardPassive'));
  expect(rewards).toHaveLength(19);
  const search = (term: string) => visibleSearchMatches(term, data, null, new Set());
  expect(search('campaign')).toEqual(rewards.map(([key]) => key));
  expect(search('campaign "to Spirit"')).toHaveLength(4);
  expect(search('Venom Draught of Clarity')).toEqual(['52660']);
  expect(search('campaign "of Stone" "mana regeneration"')).toEqual([]);
  expect(search('Whakapanu Island')).toEqual(['61963']);
  expect(search('allocated')).toEqual([]);
  for (const [key, node] of rewards) {
    const reward = data.campaignRewards![key]!;
    expect(reward).toMatchObject({ name: node.name, x: node.x, y: node.y });
    expect(reward.options).toHaveLength(node.variantEffects?.length ?? 1);
    for (const option of reward.options) {
      expect(option.name).toBeTruthy();
      expect(option.stats.length).toBeGreaterThan(0);
      expect(data.nodes[option.id]).toBeUndefined();
      expect(data.nodeBySkillId.has(option.id)).toBe(false);
    }
  }
});

it('links every guide entry to its reward with the same name and no duplicates', () => {
  const guide = readFileSync('guides/campaign-rewards/index.html', 'utf8');
  const links = [...guide.matchAll(/href="%BASE_URL%#campaign=(\d+)"[^>]*>([^<]+)</g)];
  expect(links.map(match => match[1]).sort()).toEqual(Object.keys(data.campaignRewards!).sort());
  for (const [, key, name] of links) {
    expect(name!.trim().replaceAll('’', "'")).toBe(data.campaignRewards![key!]!.name);
  }
});

it('tracks fixed rewards and exclusive replacements through undo, redo and passive resets', () => {
  const allocation = state().allocation;
  state().setReward('46213', 46213);
  state().setReward('52660', 51539);
  const first = state().campaign;
  state().setReward('52660', 23584);
  expect(first).toEqual({ 46213: 46213, 52660: 51539 });
  expect(state().campaign).toEqual({ 46213: 46213, 52660: 23584 });
  expect(state().allocation).toBe(allocation);
  state().setReward('52660', 46213);
  state().setReward('52660', 23584);
  state().setReward('99999', 51539);
  expect(state().past).toHaveLength(3);
  state().undo();
  expect(state().campaign).toBe(first);
  state().redo();
  state().setReward('52660', null);
  state().resetAllocation();
  expect(state().campaign).toEqual({ 46213: 46213 });
  state().setReward('46213', null);
  expect(readSnapshot(version)).not.toHaveProperty('campaign');
});

it('round-trips saves and the planner link without putting quest IDs into game passives', () => {
  state().requestNodeAllocation('50042', data);
  const before = createGggBuild(readSnapshot(version)!, data, 'Duelist', 'https://poe2planner.app/');
  state().setReward('46213', 46213);
  state().setReward('52660', 23584);
  const saved = parseSnapshot(JSON.parse(JSON.stringify(readSnapshot(version))))!;
  expect(saved.campaign).toEqual({ 46213: 46213, 52660: 23584 });
  const file = createGggBuild(saved, data, 'Duelist', 'https://poe2planner.app/');
  expect(file.passives).toEqual(before.passives);
  const restored = reconcileShareHash(decodeShareHash(new URL(file.link).hash)!, data)!;
  expect(restored.campaign).toEqual(saved.campaign);
  const old = normalizeTreeData(load('1.0.0'), '1.0.0');
  expect(reconcileSnapshot(saved, old)?.campaign).toBeUndefined();
  expect(reconcileShareHash(decodeShareHash('#v=1.0.1&c=Duelist&q=52660:46213,7855,99999,bad,17386')!, data)?.campaign)
    .toEqual({ 17386: 17386 });
  state().loadSnapshot({ ...restored, campaign: undefined });
  expect(state().campaign).toBeUndefined();
});
