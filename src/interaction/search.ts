import type { TreeData } from '../data/types';
import { stripStatsMarkup } from './statsMarkup';
import { computeConstraintHiddenKeys } from '../data/normalize';
import { classOverrides } from '../data/passiveDisplay';

// Only whole, unquoted queries activate a shortcut. Quoting "jewel", for
// example, finds the word in names and stats, including non-socket passives.
export const searchFilters = [
  { label: 'Keystones', terms: ['keystone', 'keystones'], flag: 'isKeystone' },
  { label: 'Notables', terms: ['notable', 'notables'], flag: 'isNotable' },
  { label: 'Jewel sockets', terms: ['jewel', 'jewels', 'jewel socket', 'jewel sockets'], flag: 'isJewelSocket' },
  { label: 'Anoint only', terms: ['anoint', 'anoints', 'anoint only', 'anoint-only'], flag: 'isBlighted' },
  { label: 'Allocated', terms: ['allocated'], flag: 'allocated' },
] as const;

export function searchFilter(query: string) {
  const term = normalizeForSearch(query.trim());
  return searchFilters.find(({ terms }) => terms.some((alias) => alias === term));
}

/**
 * Search index for a single loaded tree.
 *
 * Each entry is `{ key, haystack }` where `haystack` is the node's name +
 * stripped stats text, lowercased and stripped of combining marks (so an
 * `e`-acute matches `e`). The plain matcher is `haystack.includes(query)`
 * which is sub-ms over ~1500 entries; we don't need a trigram index yet.
 *
 * NOT indexed:
 *   - `flavourText`, `reminderText`, `masteryEffects[].reminderText` (lore/help)
 *   - Mastery nodes themselves (hidden — PoE 1 leftover, see memory)
 *   - Ascendancy nodes belonging to non-playable ascendancies (filtered from render)
 *   - Nodes without world positions (no place to highlight or frame on)
 *
 * The `[Tag|Display]` markup is stripped so typing either the glossary tag
 * (e.g. "CriticalDamageBonus") or the display ("Critical Damage Bonus") works.
 */
export interface SearchEntry {
  key: string;
  haystack: string;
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

    const name = node.name ?? '';
    const stats = (node.stats ?? []).map(stripStatsMarkup).join(' ');
    const variants = node.variantEffects?.map(({ effect }) => {
      const option = data.nodes[effect];
      return [option?.name, ...(option?.stats ?? [])].join(' ');
    }).join(' ') ?? '';
    const haystack = normalizeForSearch(`${name} ${stats} ${stripStatsMarkup(variants)}`.trim());
    if (haystack.trim().length === 0) continue;
    out.push({ key, haystack });
  }
  return out;
}

const indices = new WeakMap<TreeData, { className: string | null; index: SearchEntry[] }>();

export function visibleSearchMatches(query: string, data: TreeData, ascendancyId: string | null, allocated: ReadonlySet<string>, className: string | null = null) {
  let cached = indices.get(data);
  if (cached?.className !== className) {
    cached = { className, index: buildSearchIndex(data, className) };
    indices.set(data, cached);
  }
  const filter = searchFilter(query);
  const matches = filter
    ? cached.index.filter(({ key }) => filter.flag === 'allocated'
      ? allocated.has(key) : data.nodes[key]?.[filter.flag]).map(({ key }) => key)
    : findMatches(query, cached.index);
  return filterConstraintHidden(matches, data, ascendancyId, allocated);
}

/** Case- and accent-insensitive normalisation. NFD decomposes a base
 *  letter + diacritic, then `[̀-ͯ]` strips the combining marks. */
export function normalizeForSearch(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** Substring match over the precomputed haystack. Returns the matched node
 *  keys in index order — stable across re-runs with the same data + query. */
export function findMatches(query: string, index: readonly SearchEntry[]): string[] {
  const q = normalizeForSearch(query.trim().replace(/^["“](.*)["”]$/, '$1'));
  if (q.length === 0) return [];
  const matches: string[] = [];
  for (const entry of index) {
    if (entry.haystack.includes(q)) matches.push(entry.key);
  }
  return matches;
}

/** Drop matches from unselected ascendancies or with unsatisfied constraints — those
 *  nodes are invisible in the canvas, so highlighting them with cyan rings
 *  would point at empty space. Allocating "The Unseen Path" makes the gated
 *  matches reappear on the next keystroke / allocation change. */
export function filterConstraintHidden(
  matches: readonly string[],
  data: TreeData,
  ascendancyId: string | null,
  allocated: ReadonlySet<string>,
): string[] {
  const hidden = computeConstraintHiddenKeys(data, ascendancyId, allocated);
  return matches.filter((key) => !hidden.has(key) &&
    (!data.nodes[key]?.ascendancyId || data.nodes[key]!.ascendancyId === ascendancyId));
}
