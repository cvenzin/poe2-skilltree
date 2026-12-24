// Generate the offline 1.0 gem index from local PoE2DB snapshots. See docs/gems.md.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { gemEffect } from './gem-effects.mjs';

const root = process.argv[2];
if (!root) throw Error('Pass the directory containing the 1.0 source snapshots.');
const read = (file) => readFileSync(root + '/' + file + '.html', 'utf8');
const catalogue = 'src/data/gems.json';
function enrich(gems) {
  return gems.map(gem => ({ ...gem, ...gemEffect(gem, read('gem-cache/' + gem.id)) }));
}
function writeCatalogue(skills, supports) {
  const list = items => items.map(g => JSON.stringify(g)).join(',\n');
  writeFileSync(catalogue, '{"skills":[\n' + list(skills) + '\n],"supports":[\n' + list(supports) + '\n]}\n');
}

// Text-only refreshes keep the existing sorted references and icon sheet.
const supportsOnly = process.argv.includes('--supports-only');
const skillsOnly = process.argv.includes('--skills-only');
if (supportsOnly || skillsOnly) {
  if (supportsOnly && skillsOnly) throw Error('Choose one text refresh mode');
  const { skills, supports } = JSON.parse(readFileSync(catalogue, 'utf8'));
  writeCatalogue(skillsOnly ? enrich(skills) : skills, supportsOnly ? enrich(supports) : supports);
  process.exit(0);
}
const links = (html) => [...html.matchAll(/href="\/us\/([\w-]+)">([^<]+)/g)];
const entries = new Map();
for (const kind of ['skill', 'spirit', 'support']) {
  const cutting = read(kind + '-index').split('<h5')[1];
  for (const [, row] of cutting.matchAll(/<tr><td>(.*?)<\/tr>/gs)) {
    const tier = Number(row.match(/(?:^|<td>)(\d+)<\/td>/)?.[1]);
    if (!tier) throw Error('Missing tier');
    for (const [, id, name] of links(row)) entries.set(id, { id, name, kind, tier });
  }
}
for (const id of ['Demon_Magus', 'Summon_Infernal_Hound', 'Skeletal_Warrior']) {
  entries.set(id, { id, name: id.replaceAll('_', ' '), kind: 'granted', tier: 0 });
}
for (const kind of ['skill', 'support']) {
  for (const card of read(kind + '-index').split('<h5')[3].split('<div class="col">')) {
    const gem = entries.get(links(card)[0]?.[1]);
    if (!gem) continue;
    gem.color = card.match(/class="gem_(\w+)"/)?.[1] ?? 'white';
    gem.tags = (card.match(/class="default">(.*?)<\/div>/s)?.[1] ?? '').replace(/<[^>]+>/g, '').replace(/^Support,? ?/, '');
  }
}
if ([...entries.values()].some(g => g.tags === undefined)) throw Error('Missing gem metadata');
const sorted = [...entries.values()].sort((a, b) => a.id < b.id ? -1 : 1);
const supports = sorted.filter(g => g.kind === 'support');
const skills = sorted.filter(g => g.kind !== 'support');
const supportIds = new Map(supports.map((g, i) => [g.id, i]));
const layers = [];
if (skills.length !== 294 || supports.length !== 488) throw Error('Unexpected 1.0.1 catalogue size');
const reuseIcons = process.argv.includes('--reuse-icons');
if (reuseIcons) {
  const previous = JSON.parse(readFileSync(catalogue, 'utf8')).skills;
  if (skills.length !== previous.length || skills.some((s, i) => previous[i].id !== s.id)) {
    throw Error('Skill order changed. Regenerate the icon sheet.');
  }
}
for (const [i, skill] of skills.entries()) {
  const path = 'gem-cache/' + skill.id;
  if (!reuseIcons) layers.push({
    input: await sharp(root + '/' + path + '.webp').resize(64, 64).png().toBuffer(),
    top: Math.floor(i / 16) * 64, left: i % 16 * 64,
  });
  const sections = read(path).split('<h5').slice(1);
  const ids = (heading) => {
    const section = sections.find(part => part.startsWith(' class="card-header">' + heading)) ?? '';
    return [...new Set(links(section.split('</table>')[0].replace(/<img [^>]*>/g, '')).map(m => supportIds.get(m[1])).filter(n => n !== undefined))];
  };
  skill.recommended = ids('Recommended Support Gems');
  skill.options = [...new Set([...skill.recommended, ...ids('Supported By')])];
}
if (skills.some(g => !g.options.length)) throw Error('Missing support options');
console.log('No recommendations', skills.filter(g => !g.recommended.length).map(g => g.id));
if (!reuseIcons) await sharp({create: {width: 1024, height: Math.ceil(skills.length / 16) * 64,
  channels: 4, background: '#0000'}}).composite(layers).webp({quality: 86}).toFile('public/skills-1.0.webp');
writeCatalogue(enrich(skills), enrich(supports));
