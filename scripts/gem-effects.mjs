import summaries from './support-summaries.json' with { type: 'json' };
import skillSummaries from './skill-summaries.json' with { type: 'json' };

function plain(html) {
  return html.replace(/<(?!br\b)[^>]+>/gi, '')
    .replace(/<br\s*\/?>\s*(?=Supported Skills |Projectiles from |Maximum |Modifiers to |Lose all )/g, ' · ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replaceAll('&amp;', '&').replaceAll('&#039;', "'").replaceAll('&nbsp;', ' ')
    .replace(/\s+/g, ' ').trim().replace(/\.\.$/, '.');
}

function fields(html, name) {
  const pattern = new RegExp('<div class="' + name + '">(.*?)</div>', 'gs');
  return [...html.matchAll(pattern)].map(match => plain(match[1])).filter(Boolean);
}

// Preserve each component's heading, especially for minion commands and
// secondary hits. Square brackets denote internal, untranslated game stats.
function readSection(section, skill) {
  const heading = fields(section, 'TextGem TitleBar')[0]
    ?.replace(/\s*\(&lt;&lt;support_context_(\w+)&gt;&gt;\)/g, ' ($1)')
    .replace(/\(&lt;span .*?&gt;([SA])&lt;\/span&gt;\)/, (_, type) => type === 'S' ? '(spell)' : '(attack)');
  const properties = fields(section, 'hybridProperty').filter(p => !p.startsWith('This Skill will copy'));
  const lines = fields(section, 'explicitMod').filter(p => !p.includes('['));
  if (skill) {
    if (heading) properties.push(...fields(section, 'secDescrText'));
    for (const value of fields(section, 'qualityMod')) {
      if (!value.includes('[')) lines.push('Normal quality · ' + value);
    }
  }
  return { heading: heading === 'Support' ? '' : heading ?? '', lines: [...properties, ...lines] };
}

function concise(line) {
  return line.replace(/^Supported Skills (?:have |deal )?/i, '')
    .replace(/ (?:with|by|from) Supported Skills$/i, '')
    .replace(/ of Supported Skills$/i, '')
    .replace(/ of Supported (\w+) Skills$/i, ' of $1 Skills')
    .replace(/^./, first => first.toUpperCase());
}

function skillLine(line) {
  // Don't silently turn absent magnitudes or intervals into zeroes.
  return line.replace('Overwhelm % Physical Damage Reduction', 'Overwhelm physical damage reduction (amount unspecified)')
    .replace(/^% more (.*) if Shattered$/, 'More $1 if Shattered (amount unspecified)')
    .replace('Gains a Stage every seconds, up to a maximum of (0—1) Stages', '+(0—1) maximum Stages')
    .replace('Can Hit each enemy only once every seconds', 'Hit interval per enemy unspecified');
}

function validateSkillNumbers(id, summary, lines) {
  const numbers = text => (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];
  const source = numbers(lines.join(' ').replace(/\b[a-z]+\b/gi, word => {
    const value = words.indexOf(word.toLowerCase());
    return value < 0 ? word : String(value);
  }));
  for (const n of numbers(summary)) {
    if (!source.includes(n)) throw Error('Review ' + n + ' in ' + id);
  }
}

export function gemEffect(gem, html) {
  const skill = gem.kind !== 'support';
  const popup = html.split('newItemPopup GemPopup')[1]?.split('<div class="default fst-italic">')[0];
  const properties = fields(popup ?? '', 'property');
  // Some gems only list the tier in the gemcutting index. Grants have no tier.
  const tier = properties.find(p => p.startsWith('Tier:'))?.split(' (')[0];
  if (!popup || fields(popup, 'itemName')[0] !== gem.name ||
      (tier ? tier !== 'Tier: ' + gem.tier :
        gem.tier && !['Elemental_Penetration', 'Skeletal_Sniper'].includes(gem.id))) {
    throw Error('Check gem page for ' + gem.id);
  }
  const description = fields(popup, 'secDescrText')[0]?.replace('cvausing', 'causing').replace('bythose', 'by those')
    .replaceAll('[HitDamage|Hit]', 'Hit');
  const sections = popup.split('<div class="hybridHeader gemTabs">').map(part => readSection(part, skill));
  const stats = sections.filter(section => !section.heading).flatMap(section => section.lines);
  const triggered = sections.filter(section => section.heading && section.lines.length);
  if (skill) {
    const reservation = properties.find(p => p.startsWith('Reservation: '))?.replace('Reservation: ', '') ?? '';
    const details = [
      ...properties.filter(p => p.includes(':') && !p.startsWith('Tier:')),
      ...fields(popup, 'requirements'), ...stats,
    ];
    // In 1.0.1 the target count and distance are split across two incomplete lines.
    if (gem.id === 'Herald_of_Plague') {
      const count = details.indexOf('Each Poison affecting enemies you kill is Spread to (3—5) enemies within metres');
      const range = details.indexOf('Each Poison affecting enemies you Kill is Spread to an enemy within (1.6—1.8) metres');
      if (count >= 0 && range >= 0) {
        details[range] = details[range].replace('an enemy', '(3—5) enemies');
        details.splice(count, 1);
      }
    }
    const summary = skillSummaries[gem.id];
    if (!summary || !description || !details.some(line => line.startsWith('Level:'))) {
      throw Error('Missing skill data for ' + gem.id);
    }
    const [effect, penalty = ''] = summary;
    validateSkillNumbers(gem.id, effect + ' ' + penalty, [description, ...details, ...triggered.flatMap(s => s.lines)]);
    return {
      effect, penalty, reservation, description, stats: details.map(skillLine),
      triggered: triggered.map(s => ({ ...s, lines: s.lines.map(skillLine) })),
    };
  }
  // PoE2DB leaves the lower bound blank. Retain only the known upper bound.
  if (gem.id === 'Fluke') stats[1] = stats[1].replace('between % and', 'up to');
  const costs = properties.filter(p => p.includes(':') && !/^(Tier|Category):/.test(p));
  if (!description || !sections.some(s => s.lines.length)) throw Error('Missing support data for ' + gem.id);
  if (!summaries[gem.id] && (stats.length !== 1 || triggered.length)) {
    throw Error('Review multi-line effect for ' + gem.id);
  }
  const [effect, penalty = ''] = summaries[gem.id] ?? [concise(stats[0])];
  const lines = [...stats, ...costs, ...triggered.flatMap(section => section.lines)];
  const percentages = lines.join(' ').match(/\d+(?:\.\d+)?%/g) ?? [];
  for (const value of (effect + ' ' + penalty).match(/\d+(?:\.\d+)?%/g) ?? []) {
    if (!percentages.includes(value)) {
      throw Error('Review ' + value + ' in summary for ' + gem.id);
    }
  }
  return { effect, penalty, description, stats: [...costs, ...stats], triggered };
}
