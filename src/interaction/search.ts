import type { TreeData } from '../data/types';
import type { Bonus } from '../jewels/kalguur';
import { stripStatsMarkup } from './statsMarkup';
import { isOraclePassive, isOrdinaryGate, oracleFilter, passiveVisibility } from './passiveVisibility';
import { classOverrides } from '../data/passiveDisplay';

// Only whole, unquoted queries activate a shortcut. Quoting "jewel", for
// example, finds the word in names and stats, including non-socket passives.
export const searchFilters = [
  { label: 'Keystones', terms: ['keystone', 'keystones'], flag: 'isKeystone' },
  { label: 'Notables', terms: ['notable', 'notables'], flag: 'isNotable' },
  { label: 'Jewel sockets', terms: ['jewel', 'jewels', 'jewel socket', 'jewel sockets'], flag: 'isJewelSocket' },
  { label: 'Anoint only', terms: ['anoint', 'anoints', 'anoint only', 'anoint-only'], flag: 'isBlighted' },
  { label: 'Allocated', terms: ['allocated'], flag: 'allocated' },
  { label: 'Hidden', terms: ['hidden'], flag: 'hidden' },
] as const;

export function searchFilter(query: string) {
  const term = normalizeForSearch(query.trim());
  return searchFilters.find(({ terms }) => terms.some((alias) => alias === term));
}

/**
 * Search index for a single loaded tree.
 *
 * Normalize names, stat lines and variant text once per tree and class.
 * Separate fields with newlines so a quoted phrase stays inside one field.
 *
 * NOT indexed:
 *   - `flavourText`, `reminderText`, `masteryEffects[].reminderText` (lore/help)
 *   - Mastery nodes themselves (hidden — PoE 1 leftover, see memory)
 *   - Ascendancy nodes belonging to non-playable ascendancies (filtered from render)
 *   - Nodes without world positions (no place to highlight or frame on)
 *
 * Use the display text of [Tag|Display] markup, as in tooltips.
 */
export interface SearchEntry {
  key: string;
  choices: readonly { names: string[]; haystack: string }[];
}

export function buildSearchIndex(data: TreeData, className: string | null = null): SearchEntry[] {
  const out: SearchEntry[] = [];
  const overrides = classOverrides(data, className);
  for (const [key, base] of Object.entries(data.nodes)) {
    const node = overrides[key] ?? base;
    if (key === 'root') continue;
    if (node.isMastery) continue;
    if (node.x === undefined || node.y === undefined) continue;
    if (node.ascendancyId && !data.playableAscendancyIds.has(node.ascendancyId)) continue;

    // Each choice inherits its parent's fields, never a sibling's bonuses.
    // Keep one entry per visible node for filters and result navigation.
    const options = node.variantEffects?.length
      ? node.variantEffects.map(({ effect }) => data.nodes[effect]) : [undefined];
    const choices = options.map((option) => {
      const names: string[] = [];
      const fields: string[] = [];
      for (const skill of [node, option]) {
        if (skill?.name) names.push(normalizeForSearch(stripStatsMarkup(skill.name)));
        for (const stat of skill?.stats ?? []) fields.push(normalizeForSearch(stripStatsMarkup(stat)));
      }
      return { names, haystack: [...names, ...fields].join('\n').trim() };
    });
    if (choices.some(({ haystack }) => haystack)) out.push({ key, choices });
  }
  for (const [key, reward] of Object.entries(data.campaignRewards ?? {})) {
    const choices = reward.options.map(option => {
      const names = [reward.name, option.name].map(normalizeForSearch);
      const haystack = ['campaign rewards', reward.area, reward.objective, ...names, ...option.stats]
        .map(text => normalizeForSearch(stripStatsMarkup(text))).join('\n');
      return { names, haystack };
    });
    out.push({ key, choices });
  }
  return out;
}

const indices = new WeakMap<TreeData, { className: string | null; index: SearchEntry[] }>();

export function visibleSearchMatches(query: string, data: TreeData, ascendancyId: string | null, allocated: ReadonlySet<string>,
  className: string | null = null, hideOracle = false, replacements?: ReadonlyMap<string, Bonus>) {
  let cached = indices.get(data);
  if (cached?.className !== className) {
    cached = { className, index: buildSearchIndex(data, className) };
    indices.set(data, cached);
  }
  const filter = searchFilter(query);
  const oracle = oracleFilter(query);
  // Reuse the index for unchanged nodes. Equipped jewels replace both the name and stats.
  const index = !replacements?.size || filter || oracle ? cached.index : cached.index.map(entry => {
    const bonus = replacements.get(entry.key);
    if (!bonus) return entry;
    const stats = normalizeForSearch([bonus.name, ...bonus.stats].join('\n'));
    if (bonus.additive) return { key: entry.key, choices: entry.choices.map(choice => ({
      ...choice, haystack: choice.haystack + '\n' + stats,
    })) };
    return { key: entry.key, choices: [{ names: [normalizeForSearch(bonus.name)], haystack: stats }] };
  });
  const matches = filter || oracle ? index.filter(({ key }) => {
    const node = data.nodes[key];
    if (!node) return false;
    if (oracle) return isOraclePassive(node) && (oracle === 'all' || node.isNotable);
    if (filter?.flag === 'hidden') return isOrdinaryGate(node);
    if (filter?.flag === 'allocated') return allocated.has(key);
    return filter && node[filter.flag];
  }).map(({ key }) => key) : findMatches(query, index);
  return filterConstraintHidden(matches, data, ascendancyId, allocated, query, hideOracle);
}

/** Case- and accent-insensitive normalisation. NFD decomposes a base
 *  letter + diacritic, then `[̀-ͯ]` strips the combining marks. */
export function normalizeForSearch(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

const aliases = new Map([['es', 'energy shield'], ['crit', 'critical']]);

/** Parse once per search. An unfinished quote still works while typing.
 * A minus before a number is a stat value, not an exclusion. */
function parseTerms(query: string) {
  const include: string[] = [];
  const exclude: string[] = [];
  const input = normalizeForSearch(query).replace(/[“”]/g, '"');
  for (const match of input.matchAll(/(-?)"([^"]*)"?|[^\s"]+/g)) {
    const quoted = match[2] !== undefined;
    const negative = quoted ? match[1] === '-' : /^-\p{L}/u.test(match[0]);
    const word = match[2]?.trim() ?? match[0].slice(negative ? 1 : 0);
    if (!word || word === '-') continue;
    const term = quoted ? word : aliases.get(word) ?? word;
    (negative ? exclude : include).push(term);
  }
  return { include, exclude };
}

/** All positive terms must match the same node. Exact names lead, then
 * partial matches in stable index order for next/previous navigation. */
export function findMatches(query: string, index: readonly SearchEntry[]): string[] {
  const { include, exclude } = parseTerms(query);
  if (!include.length) return [];
  const name = include.join(' ');
  const exact: string[] = [];
  const matches: string[] = [];
  for (const entry of index) {
    let bucket: string[] | undefined;
    for (const { haystack, names } of entry.choices) {
      if (!include.every((term) => haystack.includes(term)) ||
          exclude.some((term) => haystack.includes(term))) continue;
      bucket = names.includes(name) ? exact : matches;
      if (bucket === exact) break;
    }
    bucket?.push(entry.key);
  }
  return exact.concat(matches);
}

/** Only return targets the canvas can display, including inspectable locked nodes. */
export function filterConstraintHidden(
  matches: readonly string[],
  data: TreeData,
  ascendancyId: string | null,
  allocated: ReadonlySet<string>,
  query = '',
  hideOracle = false,
): string[] {
  const view = { ascendancyId, allocated, query, hideOracle };
  return matches.filter((key) => data.campaignRewards?.[key] || passiveVisibility(data, key, view) !== 'hidden');
}
