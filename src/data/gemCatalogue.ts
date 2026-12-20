import catalogue from './gems.json';
import type { GemPlan, SkillRow } from '../state/gemPlan';
import { MAX_SOCKETS } from '../state/gemPlan';

export const { skills, supports } = catalogue;
export type Skill = typeof skills[number];
export type Gem = typeof supports[number] | Skill;
const byId = new Map([...skills, ...supports].map(gem => [gem.id, gem]));
const skillMap = new Map(skills.map(gem => [gem.id, gem]));

export function skillById(id: string) {
  return skillMap.get(id);
}

export function gemById(id: string) {
  return byId.get(id);
}

export function nameOf(id: string) {
  return byId.get(id)?.name ?? id.replaceAll('_', ' ');
}

export function matchesGem(gem: Gem, query: string) {
  const text = [gem.name, gem.tags, gem.kind].join(' ').toLowerCase().replaceAll("'", '');
  return query.toLowerCase().replaceAll("'", '').trim().split(/\s+/).every(part => text.includes(part));
}

export function supportChoices(skill: Skill, tier: number) {
  const recommendations = new Set(skill.recommended);
  return skill.options.flatMap(index => {
    const gem = supports[index];
    return gem && gem.tier <= tier ? [{ gem, recommended: recommendations.has(index) }] : [];
  });
}

// Replacing a numbered rank takes its existing socket, even on a full row.
function family(id: string) {
  return id.replace(/_(I|II|III|IV|V)$/, '');
}

export function socketGem(row: SkillRow, id: string): SkillRow {
  if (row.includes(id)) return row;
  const index = row.findIndex((current, i) => i > 0 && family(current) === family(id));
  if (index > 0) return row.with(index, id) as SkillRow;
  return row.length <= MAX_SOCKETS ? [...row, id] : row;
}

export const infernalist: GemPlan = {
  tier: 3,
  rows: [
    ['Skeletal_Arsonist', 'Multishot_II', 'Fire_Attunement', 'Feeding_Frenzy_I'],
    ['Raging_Spirits', 'Fire_Attunement', 'Prolonged_Duration_I', 'Minion_Splash_I'],
    ['Flame_Wall', 'Rapid_Casting_I', 'Efficiency_I', 'Fortress_I'],
    ['Demon_Magus', 'Fireball', 'Feeding_Frenzy_I', 'Last_Gasp'],
    ['Summon_Infernal_Hound', 'Meat_Shield_II', 'Last_Gasp', 'Searing_Flame_I'],
    ['Skeletal_Warrior', 'Meat_Shield_II', 'Last_Gasp', 'Elemental_Army'],
    ['Pain_Offering', 'Prolonged_Duration_II', 'Efficiency_I', 'Meat_Shield_II'],
    ['Unearth', 'Brutality_II', 'Prolonged_Duration_I', 'Minion_Splash_I'],
  ],
};

export const tips: Record<string, string> = {
  Skeletal_Arsonist: 'Spend spare Spirit here. Cast Flame Wall between your bombers and their target to add fire damage to projectiles.',
  Raging_Spirits: 'Keep the buff active. Cast Flame Wall near enemies to summon spirits and refresh the pack.',
  Flame_Wall: 'Keep the gem low level if mana runs short. Cast across the path of your Arsonists’ bombs.',
  Demon_Magus: 'Requires Vassal of K’Tash. Socket a spell first. Fireball can summon Raging Spirits from patch 1.0.0c onward and uses your mana.',
  Summon_Infernal_Hound: 'Requires Loyal Hellhound. Keep the hound alive to protect you and ignite nearby enemies.',
  Skeletal_Warrior: 'Use the warriors from your sceptre to screen your ranged minions.',
  Pain_Offering: 'Sacrifice a skeleton near your damage dealers. Keep them close to the spike for the buff.',
  Unearth: 'Aim through corpses to raise temporary minions between packs.',
};

export const effects: Record<string, string> = {
  Fire_Attunement: 'Adds fire, reduces cold and lightning',
  Multishot_I: 'Fires extra projectiles',
  Elemental_Armament_I: 'Boosts elemental attack damage',
  Elemental_Armament_II: 'Boosts elemental attack damage',
  Multishot_II: 'Fires extra projectiles',
  Feeding_Frenzy_I: 'Minions deal and take more damage',
  Prolonged_Duration_I: 'Extends duration',
  Prolonged_Duration_II: 'Extends duration',
  Minion_Splash_I: 'Minion melee hits splash',
  Rapid_Casting_I: 'Speeds up casting',
  Efficiency_I: 'Reduces cost',
  Fortress_I: 'Forms a ring of fire',
  Meat_Shield_II: 'Minions deal and take less damage',
  Last_Gasp: 'Delays death after a fatal hit',
  Elemental_Army: 'Raises minion elemental resistances',
  Searing_Flame_I: 'Stronger ignites, weaker hits',
  Brutality_II: 'More physical damage, no other types',
};
