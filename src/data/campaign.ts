import type { RawTreeData, TreeNode } from './types';

export interface CampaignReward {
  name: string;
  x: number;
  y: number;
  area: string;
  objective: string;
  icon: string;
  options: { id: number; name: string; stats: string[] }[];
}

// GGG supplies positions and stats but no art or directions. Map skill IDs to
// local normal-passive icons and locations verified against PoE2DB's Quest list.
const locations: Record<string, [area: string, objective: string, icon: string]> = {
  34570: ['Act 1 · Clearfell', 'Defeat Beira of the Rotten Pack and use the head.', 'ColdResistNode'],
  46213: ['Act 1 · Freythorn', 'Defeat the King in the Mists and use the skull.', 'AuraNotable'],
  17386: ['Act 1 · Ogham Manor', 'Defeat Candlemass, the Living Rite and use the essence.', 'life1'],
  22820: ['Act 2 · Valley of the Titans', 'Bring both relics from Keth and the Bone Pits to the altar.', 'CharmNode1'],
  49308: ['Act 2 · The Spires of Deshar', 'Use the Sisters of Garukhan shrine.', 'LightningResistNode'],
  14354: ['Act 3 · The Azak Bog', 'Defeat Ignagduk, the Bog Witch and use the skull.', 'AuraNotable'],
  52660: ['Act 3 · The Venom Crypts', 'Bring the venom vial to Servi and choose a draught.', 'manaregeneration'],
  49123: ['Act 3 · Jiquani’s Machinarium', 'Defeat Blackjaw, the Remnant and use the core.', 'FireResistNode'],
  9654: ['Act 4 · Eye of Hinekora', 'Pay your respects to Navali in the Silent Hall.', 'mana'],
  30762: ['Act 4 · Halls of the Dead', 'Complete Tawhoa’s trial and offer the tattoo.', 'blankDex'],
  61559: ['Act 4 · Halls of the Dead', 'Complete Tasalio’s trial and offer the tattoo.', 'blankInt'],
  7855: ['Act 4 · Halls of the Dead', 'Complete Ngamahu’s trial and offer the tattoo.', 'blankStr'],
  61963: ['Act 4 · Whakapanu Island', 'Hunt the Great White One and choose a lesson.', 'ArmourAndEvasionNode'],
  64768: ['Act 4 · Solitary Confinement', 'Find the Goddess of Justice in the Abandoned Prison and choose a blessing.', 'flaskstr'],
  48343: ['Act 5 · The Cisterns', 'Clear the waterwheel, return to Elwynian and use the vial.', 'lifepercentage'],
  55625: ['Act 5 · Blighted Crypt', 'Destroy the Heart of the Blight, defeat the Blighted Revulsion and use the skull.', 'AuraNotable'],
  44745: ['Endgame · Expedition', 'Complete Expedition Remnant encounters and use Vorana’s Boon.', 'ElementalResistance2'],
  7753: ['Endgame · Expedition', 'Complete Expedition Remnant encounters and use Uhtred’s Boon.', 'AuraNotable'],
  57906: ['Endgame · Expedition', 'Complete Expedition Remnant encounters and use Medved’s Boon.', 'LifeandMana'],
};

export function campaignReward(key: string, node: TreeNode, raw: RawTreeData): CampaignReward | undefined {
  const location = locations[key];
  if (!location || !node.name || node.x === undefined || node.y === undefined || !node.skill) return;
  const [area, objective, icon] = location;
  const options = node.variantEffects?.map(({ effect, stats }) => ({
    id: effect, name: raw.skillOverrides?.[effect]?.name ?? '', stats,
  })) ?? [{ id: node.skill, name: node.name, stats: node.stats ?? [] }];
  return { name: node.name, x: node.x, y: node.y, area, objective, icon, options };
}
