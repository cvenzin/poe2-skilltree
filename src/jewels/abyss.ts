// Game data © Grinding Gear Games. Sources and table order in docs/timeless-jewels.md.
import type { Bonus, WeightedBonus } from './kalguur';

export const keystones = {
  Amanamu: {"name":"Sacrifice of Flesh","stats":["When taking damage from Hits, 20% of Life Loss is prevented, then 150% of Life Loss prevented this way is Lost over 4 seconds"]},
  Kulemak: {"name":"Sacrifice of Loyalty","stats":["You deal 1% more Damage per 2 total Power of your Undead Minions","Undead Minions have 25% less maximum Life"]},
  Kurgal: {"name":"Sacrifice of Mind","stats":["Mana Recovery from Regeneration Overflows maximum Mana","50% less Mana Regeneration Rate"]},
  Tecrod: {"name":"Sacrifice of Blood","stats":["Regenerate 1 Life per second per 16 Life spent in the past 4 seconds","20% more Life Cost of Skills"]},
  Ulaman: {"name":"Sacrifice of Sight","stats":["Projectiles do one of the following at random:","Fork an additional time","Chain an additional time","Chain from Terrain an additional time","Cannot collide with targets"]},
};

// Buried Animosity has zero weight and consumes no roll.
export const notables: WeightedBonus[] = [
  {"name":"Disciple of Darkness","stats":["20% increased Tribute"],"weight":100},
  {"name":"Creature of Death","stats":["1% of damage taken Recouped as Life per 10 Tribute","Recover 1% of maximum Life on Kill per 50 Tribute"],"weight":100},
  {"name":"Creature of Magic","stats":["1% of damage taken Recouped as Mana per 10 Tribute","Recover 1% of maximum Mana on Kill per 50 Tribute"],"weight":100},
  {"name":"Quickened Corpses","stats":["Minions have 3% increased Attack and Cast Speed per 50 Tribute","Minions deal 1% increased damage per 10 Tribute"],"weight":100},
  {"name":"Ambivalent Command","stats":["Minions have 4% increased Cooldown Recovery Rate per 10 Tribute","Minions lose 2% Life per 10 Tribute you have when following Commands"],"weight":100},
  {"name":"Boneshedder","stats":["Projectiles have 10% chance for an additional Projectile when Forking per 10 Tribute"],"weight":100},
  {"name":"Unfiltered Brutality","stats":["8% increased Attack Damage per 10 Tribute","1% increased damage taken per 10 Tribute"],"weight":100},
  {"name":"Derogatory Gaze","stats":["3% reduced Accuracy Rating per 25 Tribute","5% increased Attack Critical Hit Chance per 10 Tribute"],"weight":100},
  {"name":"Abyssal Conduit","stats":["2% increased Mana Cost Efficiency per 10 Tribute"],"weight":100},
  {"name":"Expedited Horrors","stats":["3% faster Curse Activation per 20 Tribute","3% increased Curse Duration per 10 Tribute"],"weight":100},
  {"name":"Confined Exaltation","stats":["1% increased Spirit Reservation Efficiency of Skills per 20 Tribute","2% reduced Presence Area of Effect per 10 Tribute"],"weight":100},
  {"name":"Arcane Ascension","stats":["1% of Maximum Life Converted to Energy Shield per 20 Tribute"],"weight":100},
  {"name":"Ravenous Mind","stats":["2% increased Mana Recovery rate per 10 Tribute"],"weight":100},
  {"name":"Gluttonous Presence","stats":["2% increased Life Recovery rate per 10 Tribute"],"weight":100},
  {"name":"Unrestrained Intellect","stats":["1% increased Cooldown Recovery Rate per 10 Tribute","+2 to Intelligence per 25 Tribute"],"weight":100},
  {"name":"Cruel Strength","stats":["+2 to Strength per 25 Tribute","2% increased Stun Buildup per 10 Tribute"],"weight":100},
  {"name":"Opportunistic Dexterity","stats":["+2 to Dexterity per 25 Tribute","2% increased Parried Debuff Duration per 10 Tribute"],"weight":100},
  {"name":"Unreal Potential","stats":["1% chance when you gain a Charge to gain an additional Charge per 10 Tribute"],"weight":100},
  {"name":"I Have Darkvision","stats":["2% increased Accuracy Rating per 10 Tribute","2% reduced Light Radius per 10 Tribute"],"weight":100},
  {"name":"Domineering Commands","stats":["Empowered Attacks deal 2% increased damage per 10 Tribute","4% increased Warcry Speed per 25 Tribute"],"weight":100},
  {"name":"Worthy Tithes","stats":["Remnants you create have 2% increased effect per 10 Tribute"],"weight":100},
  {"name":"Fast Rot","stats":["2% increased Magnitude of Damaging Ailments you inflict per 10 Tribute","1% reduced Duration of Damaging Ailments per 10 Tribute"],"weight":100},
  {"name":"Hollow Bones","stats":["Gain Deflection Rating equal to 2% of Evasion Rating per 25 Tribute","2% increased Evasion Rating per 10 Tribute"],"weight":100},
  {"name":"Ancient Bastion","stats":["2% reduced Energy Shield Recharge Rate per 25 Tribute","4% increased maximum Energy Shield per 10 Tribute"],"weight":100},
  {"name":"Deformed Steel","stats":["2% increased Armour per 10 Tribute","5% increased Stun Threshold per 25 Tribute"],"weight":100},
  {"name":"Mystic Brew","stats":["3% increased Flask Effect Duration per 25 Tribute","1% increased Life and Mana Recovery from Flasks per 10 Tribute"],"weight":100},
  {"name":"Resilient Wards","stats":["3% increased Charm Effect Duration per 25 Tribute","Charms applied to you have 1% increased Effect per 10 Tribute"],"weight":100},
  {"name":"Dreadful Fortitude","stats":["Your Heavy Stun buildup empties 1% faster per 10 Tribute","5% increased Armour, Evasion and Energy Shield from Equipped Shield per 25 Tribute"],"weight":100},
  {"name":"Barbed Allegiance","stats":["+0.5% to Thorns Critical Hit Chance per 50 Tribute","2% increased Thorns damage per 10 Tribute"],"weight":100},
];

export const smallTribute: Bonus = { name: 'Tribute', tribute: 5, stats: ['+5 to Tribute'] };
export const attributeTribute: Bonus = { name: 'Tribute', tribute: 3, stats: ['+3 to Tribute'], additive: true };

export function tributeTotal(changes: ReadonlyMap<string, Bonus>, allocated: ReadonlySet<string>) {
  let base = 0, small = 0, attributes = 0, disciples = 0;
  for (const [key, bonus] of changes) {
    if (!allocated.has(key)) continue;
    if (bonus.tribute) {
      base += bonus.tribute;
      if (bonus.additive) attributes++;
      else small++;
    }
    if (bonus === notables[0]) disciples++;
  }
  return { small, attributes, disciples, total: Math.floor(base * (100 + disciples * 20) / 100) };
}
