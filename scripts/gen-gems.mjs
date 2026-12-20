// Generate the offline 1.0 gem index from local PoE2DB snapshots. See docs/gems.md.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const root = process.argv[2];
if (!root) throw Error('Pass the directory containing the 1.0 source snapshots.');
const read = (file) => readFileSync(root + '/' + file + '.html', 'utf8');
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
if (skills.length !== 294 || supports.length !== 486) throw Error('Unexpected 1.0 catalogue size');
for (const [i, skill] of skills.entries()) {
  const path = 'gem-cache/' + skill.id;
  layers.push({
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
await sharp({create: {width: 1024, height: Math.ceil(skills.length / 16) * 64,
  channels: 4, background: '#0000'}}).composite(layers).webp({quality: 86}).toFile('public/skills-1.0.webp');
const list = items => items.map(g => JSON.stringify(g)).join(',\n');
writeFileSync('src/data/gems.json','{"skills":[\n' + list(skills) + '\n],"supports":[\n' + list(supports) + '\n]}\n');
