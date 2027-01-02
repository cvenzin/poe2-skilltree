import { findMatches, normalizeForSearch } from '../interaction/search';
import type { Bonus } from './kalguur';
import { families, type Family } from './plan';

export function buildOptions(family: Family, extra: Bonus[] = []) {
  const notables = [...families[family].notables, ...extra];
  const index = notables.map(({ name, stats }, id) => ({
    key: String(id), choices: [{ names: [normalizeForSearch(name)], haystack: normalizeForSearch([name, ...stats].join('\n')) }],
  }));
  const ordered = index.map(entry => Number(entry.key)).sort((a,b) => notables[a]!.name.localeCompare(notables[b]!.name));
  const total = families[family].notables.reduce((sum, n) => sum + n.weight, 0);
  return { index, ordered, notables, total };
}

export function desiredBonuses(text: string, options: ReturnType<typeof buildOptions>) {
  if (!text.trim()) return;
  const ids = text.split(',').flatMap(term => findMatches(term.trim(), options.index));
  return new Set(ids.map(id => options.notables[Number(id)]!));
}
