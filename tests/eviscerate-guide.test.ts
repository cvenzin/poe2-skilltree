import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { nameOf, skillById, supportChoices } from '../src/data/gemCatalogue';
import { normalizeTreeData } from '../src/data/normalize';
import type { RawTreeData } from '../src/data/types';
import { decodeShareHash, reconcileShareHash } from '../src/state/shareHash';

const html = readFileSync('guides/master-at-arms/index.html', 'utf8');
const hash = html.match(/href="%BASE_URL%(#v=[^"]+)"/)![1]!.replaceAll('&amp;', '&');
const raw = decodeShareHash(hash)!;

it('keeps the passives discussed in the guide on the intended branches', () => {
  const tree = JSON.parse(readFileSync(`public/trees/${raw.version}/data.json`, 'utf8')) as RawTreeData;
  const data = normalizeTreeData(tree, raw.version);
  const build = reconcileShareHash(raw, data)!;
  const names = (keys: string[]) => keys.map(key => data.nodes[key]?.name);
  expect(names(build.shared)).toEqual(expect.arrayContaining([
    "Giant's Blood", 'Manifold Master', 'Iron Reflexes', 'Pit Fighter', 'Abundance', 'Vaal Artefacts',
  ]));
  expect(names(build.set1)).toEqual(expect.arrayContaining(['Overwhelm', 'Crushing Fear', 'Ripping Blade', 'Heavy Blade']));
  expect(names(build.set2)).toEqual(expect.arrayContaining(['Vastiri Storm', 'Cruel Methods', 'Urgent Call']));
  expect(names(build.set3!)).toEqual(expect.arrayContaining(['Full Counter', 'Blade Flurry', 'Cross Strike', 'Thrill of Battle']));
});

it('lists the linked gems in the guide and uses supports available for each skill', () => {
  const { tier, rows } = raw.gems!;
  expect(rows).toHaveLength(6);
  for (const [id, ...supports] of rows) {
    const skill = skillById(id)!;
    const options = supportChoices(skill, tier).map(({ gem }) => gem.id);
    for (const support of supports) expect(options).toContain(support);
    expect(html).toContain(`· ${skill.name}</dt><dd>${supports.map(nameOf).join(', ')}`);
  }
});
