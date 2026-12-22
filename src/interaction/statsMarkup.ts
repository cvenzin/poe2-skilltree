/**
 * PoE node `stats[]` entries contain markup like
 *   "12% increased [Lightning] Damage"
 *   "[CriticalDamageBonus|Critical Damage Bonus] of Hits"
 *   "Grants Skill: <underline>{Fire Spell on Hit}"
 *
 * The first form means "render the tag verbatim". The second form means
 * "the tag is `CriticalDamageBonus` (glossary key) but render as `Critical
 * Damage Bonus`". The third form is presentation markup — the brace contents
 * are visually underlined (see {@link tokenizeStatLine}); plain-text consumers
 * see the inner text only.
 *
 * The bracket regex matches `[Tag]` and `[Tag|Display]` greedy-stop at `]` so
 * two adjacent tags in one line don't merge.
 */
const BRACKET_MARKUP = /\[([^\]|]+)(?:\|([^\]]+))?\]/g;
const UNDERLINE_MARKUP = /<underline>\{([^}]+)\}/g;

function expandBracketMarkup(text: string): string {
  return text.replace(BRACKET_MARKUP, (_, tag: string, display?: string) => display ?? tag);
}

export function stripStatsMarkup(text: string): string {
  return expandBracketMarkup(text).replace(UNDERLINE_MARKUP, (_, inner: string) => inner);
}

export type StatToken =
  | { kind: 'text' | 'underline'; text: string }
  | { kind: 'keyword'; tag: string; text: string };

const STAT_MARKUP = new RegExp(UNDERLINE_MARKUP.source + '|' + BRACKET_MARKUP.source, 'g');

/** Preserve the key independently of the visible inflected word.
 * Granted skill names keep their underline and are never buttons. */
export function tokenizeStatLine(text: string): StatToken[] {
  const tokens: StatToken[] = [];
  let cursor = 0;
  for (const m of text.matchAll(STAT_MARKUP)) {
    if (m.index > cursor) tokens.push({ kind: 'text', text: text.slice(cursor, m.index) });
    if (m[1] !== undefined) tokens.push({ kind: 'underline', text: expandBracketMarkup(m[1]) });
    else tokens.push({ kind: 'keyword', tag: m[2]!, text: m[3] ?? m[2]! });
    cursor = m.index + m[0].length;
  }
  if (cursor < text.length || !tokens.length) tokens.push({ kind: 'text', text: text.slice(cursor) });
  return tokens;
}
