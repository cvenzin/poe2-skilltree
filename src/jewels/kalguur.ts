// Game data © Grinding Gear Games. Sources and table order in docs/timeless-jewels.md.
export interface Bonus { name: string; stats: string[]; additive?: boolean; tribute?: number }

export type WeightedBonus = Bonus & { weight: number };

export const keystones = {
  Vorana: {"name":"Black Scythe Training","stats":["Gain no inherent bonus from Strength","1% increased Energy Shield per 2 Strength"]},
  Medved: {"name":"Circular Teachings","stats":["Gain no inherent bonus from Dexterity","1% increased Armour per 2 Dexterity"]},
  Olroth: {"name":"Knightly Tenets","stats":["Gain no inherent bonus from Intelligence","1% increased Evasion Rating per 2 Intelligence"]},
};

// Weighted draws depend on export order. Only sort copies for presentation.
export const notables: WeightedBonus[] = [
  {"name":"Scorched Earth","stats":["40% increased Fire Damage","+15 to Intelligence"],"weight":1000},
  {"name":"War Tactics","stats":["20% increased Mana Regeneration Rate","40% increased Physical Damage"],"weight":1000},
  {"name":"Kalguuran Forged","stats":["+2% to Maximum Fire Resistance","10% reduced Freeze Duration on you"],"weight":250},
  {"name":"Born of Middengard","stats":["40% increased Armour","+10% to Cold Resistance"],"weight":1000},
  {"name":"Force of Will","stats":["2% increased maximum Mana","30% increased Stun Buildup"],"weight":500},
  {"name":"Runic Flows","stats":["10% increased Curse Duration","Regenerate 1.5% of maximum Life per second"],"weight":500},
  {"name":"Siege Mentality","stats":["10% faster start of Energy Shield Recharge","Break 40% increased Armour"],"weight":500},
  {"name":"Rune Knight","stats":["15% increased Critical Spell Damage Bonus","40% increased Melee Damage"],"weight":500},
  {"name":"Fiery Leadership","stats":["40% increased Flammability Magnitude","Minions have +15% to all Elemental Resistances"],"weight":500},
  {"name":"Druidic Alliance","stats":["+7% to Chaos Resistance","40% increased Totem Damage"],"weight":500},
  {"name":"Steel and Sorcery","stats":["20% increased Magnitude of Bleeding you inflict","10% increased effect of Arcane Surge on you"],"weight":500},
  {"name":"Triskelion's Light","stats":["10% increased Cold Exposure Effect","Empowered Attacks deal 50% increased Damage","10% increased Fire Exposure Effect","10% increased Lightning Exposure Effect"],"weight":500},
  {"name":"Stormtossed Voyager","stats":["+2% to Maximum Lightning Resistance","10% reduced Ignite Duration on you"],"weight":250},
  {"name":"Wrest Control","stats":["40% increased Lightning Damage","+15 to Strength"],"weight":1000},
  {"name":"Firedancer","stats":["40% increased Evasion Rating","+10% to Fire Resistance"],"weight":1000},
  {"name":"Mercenary's Lot","stats":["10% increased Attack Speed","15% increased Stun Threshold"],"weight":500},
  {"name":"Vorana's Fury","stats":["40% increased Projectile Damage","Gain 1 Rage on Melee Hit"],"weight":500},
  {"name":"Sensible Precautions","stats":["6% increased Block chance","40% increased Life Recovery from Flasks"],"weight":500},
  {"name":"Aim for the Jugular","stats":["30% increased Accuracy Rating","10% increased Magnitude of Bleeding you inflict"],"weight":500},
  {"name":"Survival Plan","stats":["2% increased maximum Life","40% increased Mana Recovery from Flasks"],"weight":500},
  {"name":"War of Attrition","stats":["10% increased amount of Life Leeched","20% increased Magnitude of Poison you inflict"],"weight":500},
  {"name":"Guerilla Warfare","stats":["40% increased chance to Shock","15% increased Totem Life"],"weight":500},
  {"name":"One for the Road","stats":["30% increased Flask Effect Duration","15% increased Warcry Cooldown Recovery Rate"],"weight":500},
  {"name":"Targeted Strike","stats":["8% increased Skill Effect Duration","20% increased Effect of your Mark Skills"],"weight":500},
  {"name":"Steel Bastion","stats":["40% increased Elemental Damage","20% increased Armour, Evasion and Energy Shield from Equipped Shield"],"weight":500},
  {"name":"Forceful Energies","stats":["10% increased Cast Speed","+10% Surpassing chance to Pierce a target"],"weight":500},
  {"name":"Winter Forest","stats":["40% increased Cold Damage","+15 to Dexterity"],"weight":1000},
  {"name":"Fight as One","stats":["8% increased Accuracy Rating","Minions deal 40% increased Damage"],"weight":500},
  {"name":"Summer Meadows","stats":["15% increased Evasion Rating","Minions have 30% increased maximum Life"],"weight":500},
  {"name":"Druidic Training","stats":["40% increased Spell Damage","10% increased Flask and Charm Charges gained"],"weight":500},
  {"name":"Corrupted Vision","stats":["30% increased Critical Hit Chance for Spells","5% chance to Blind Enemies on Hit"],"weight":500},
  {"name":"Runic Tattoos","stats":["30% increased Mana Regeneration Rate","15% increased Elemental Ailment Threshold"],"weight":500},
  {"name":"Furs and Leather","stats":["+2% to Maximum Cold Resistance","10% reduced Shock duration on you"],"weight":250},
  {"name":"Sudden Hail","stats":["8% increased Projectile Speed","30% increased Freeze Buildup"],"weight":500},
  {"name":"Natural Energies","stats":["40% increased maximum Energy Shield","+10% to Lightning Resistance"],"weight":1000},
  {"name":"Oaken Form","stats":["10% increased Charm Effect Duration","10% of Damage taken Recouped as Life"],"weight":500},
  {"name":"Spider's Lesson","stats":["37% increased Chaos Damage","Projectiles have 6% chance to Chain an additional time from terrain"],"weight":500},
];
