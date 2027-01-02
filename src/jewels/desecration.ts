import { overrides, placements } from './overrideData';
import type { Bonus } from './kalguur';
import type { JewelRandom } from './random';

// Stable item codes are shared by saved builds and both link formats.
// Only store known rolls. The original clipboard text never leaves the input.
interface Addition {
  code: AdditionCode;
  roll: number;
  kind: 'attribute' | 'small';
  stat: string;
  tribute: number;
}
type Modifier = Addition | { kind: 'notable'; bonus: typeof overrides[number] };
const catalogue = new Map<string, Modifier>();
const byLine = new Map<string, string>();

// Game data © Grinding Gear Games. Keep the parser and trade selector on the
// same roll ranges. Keys are stable save codes (docs/timeless-jewels.md).
export const additions = {
  tribute: ['attribute', 2, 5, '+# to Tribute'],
  all: ['attribute', 2, 3, '+# to all Attributes'],
  str: ['attribute', 4, 8, '+# to Strength'],
  dex: ['attribute', 4, 8, '+# to Dexterity'],
  int: ['attribute', 4, 8, '+# to Intelligence'],
  armour: ['small', 2, 4, '#% increased Armour'],
  attack: ['small', 3, 5, '#% increased Attack Damage'],
  chaos: ['small', 3, 5, '#% increased Chaos Damage'],
  ailment: ['small', 3, 6, '#% increased Elemental Ailment Threshold'],
  elemental: ['small', 3, 5, '#% increased Elemental Damage'],
  es: ['small', 2, 4, '#% increased Energy Shield'],
  evasion: ['small', 2, 4, '#% increased Evasion Rating'],
  life: ['small', 2, 3, '#% increased Life Regeneration rate'],
  mana: ['small', 2, 3, '#% increased Mana Regeneration rate'],
  minion: ['small', 3, 5, 'Minions deal #% increased damage'],
  physical: ['small', 3, 5, '#% increased Physical Damage'],
  spell: ['small', 3, 5, '#% increased Spell Damage'],
  stun: ['small', 3, 6, '#% increased Stun Threshold'],
} as const;
export type AdditionCode = keyof typeof additions;

for (const code of Object.keys(additions) as AdditionCode[]) {
  const [kind, min, max, template] = additions[code];
  for (let roll = min; roll <= max; roll++) {
    const stat = template.replace('#', String(roll));
    catalogue.set(code + roll, { code, roll, kind, stat, tribute: code === 'tribute' ? roll : 0 });
    byLine.set(('Conquered ' + kind + ' Passive Skills also grant ' + stat).toLowerCase(), code + roll);
  }
}

overrides.forEach((bonus, index) => {
  const code = 'n' + (index + 1);
  catalogue.set(code, { kind: 'notable', bonus });
  byLine.set('one conquered notable passive skill becomes ' + bonus.name.toLowerCase(), code);
});

export const MAX_DESECRATIONS = 4;

// Allow partial previews (including older links with only the notables).
// Never reorder the two notable rolls, since that changes their placement.
export function validMods(value: unknown): value is readonly string[] {
  if (!Array.isArray(value) || !value.length || value.length > MAX_DESECRATIONS) return false;
  const remaining = { attribute: 1, small: 1, notable: 2 };
  for (const code of value) {
    const mod = typeof code === 'string' && catalogue.get(code);
    if (!mod || !remaining[mod.kind]) return false;
    remaining[mod.kind]--;
  }
  return true;
}

export function readMods(text: string) {
  const mods: string[] = [];
  for (const raw of text.split(/[\r\n]+/)) {
    const line = raw.toLowerCase().replace(/\(\d+[-–]\d+\)|\(desecrated\)/g, '').trim().replace(/\s+/g, ' ');
    if (!/^(one )?conquered\b/.test(line)) continue;
    const code = byLine.get(line);
    // Partial imports can change the placement of both notables.
    if (!code || mods.length === MAX_DESECRATIONS) return null;
    mods.push(code);
  }
  if (!mods.length) return undefined;
  return validMods(mods) ? mods : null;
}

export function modifiers(codes?: readonly string[]) {
  return codes?.map(code => catalogue.get(code)!) ?? [];
}

export function isOverride(bonus: Bonus) {
  return 'hash' in bonus;
}

export function itemNotables(codes?: readonly string[]) {
  return modifiers(codes).flatMap(mod => mod.kind === 'notable' ? [mod.bonus] : []);
}

export function withAdditions(base: Bonus, codes?: readonly string[]): Bonus {
  const kind = base.additive ? 'attribute' : 'small';
  const mod = modifiers(codes).find((entry): entry is Addition => entry.kind === kind);
  if (!mod) return base;
  const tribute = base.tribute! + mod.tribute;
  const stats = ['+' + tribute + ' to Tribute'];
  if (!mod.tribute) stats.push(mod.stat);
  return { ...base, tribute, stats };
}

// Adapted from Path of Building Community (public/pob-license.txt).
// Modifier order matters. The first determines the draw and the second an offset.
export function placeOverrides(socket: string, hidden: number, rng: JewelRandom, codes?: readonly string[]) {
  const placed = new Map<number, Bonus>();
  const [first, second] = itemNotables(codes);
  const row = placements[socket];
  if (!first || !row) return placed;
  const [sum, ...skills] = row;
  const count = skills.length;
  const input = (sum + first.hash) >>> 0;
  rng.reset([input, hidden, skills[0]! % 2 ? skills[count - 1]! : Number(socket)]);
  const index = rng.below(count);
  placed.set(skills[index]!, first);
  if (second && count > 1) {
    const offset = count === 2 ? 1 : 1 + ((input + second.hash) >>> 0) % (count - 2);
    placed.set(skills[(index + offset) % count]!, second);
  }
  return placed;
}
