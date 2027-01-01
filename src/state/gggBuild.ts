import type { TreeData, TreeNode } from '../data/types';
import { allocationBudgetError } from './budgets';
import type { BuildSnapshot } from './store';
import { exclusiveAllocationError, multipleChoiceAllocationError, shareAscendancyAllocation } from './buildRules';
import { selectedVariant } from '../data/passiveDisplay';
import { stripStatsMarkup } from '../interaction/statsMarkup';
import { hasThirdSet } from './weaponMasteries';
import { buildAllocation, pruneAllocation, type Allocation } from './allocation';
import { encodeShareHash } from './shareHash';
import { type AttributeChoice, attributeNode, attributeRecommendation, reconcileAttributeChoices } from './attributes';

/** GGG Build Planner v1 (experimental), passive-tree subset.
 * https://www.pathofexile.com/developer/docs/game#buildplanner
 * Shared passives use the documented string shorthand; exclusive passives
 * carry weapon_set 1 or 2. Numeric export keys are NOT PassiveSkills IDs. */
export interface GggBuild {
  name: string;
  description: string;
  link: string;
  ascendancy?: string;
  passives: Array<string | { id: string; weapon_set?: 1 | 2; additional_text?: string }>;
}

export function gggBuildFilename(name: string, version: string): string {
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  const patch = version.replace(/[^a-zA-Z0-9.-]/g, '');
  return `${slug || 'poe2-build'}-${patch}.build`;
}

// GGG documents recommendations on the positioned passive. The embedded
// link carries the exact variant and mastery slot, including Set 3.
function recommendation(
  key: string, node: TreeNode, data: TreeData, allocation: Allocation, choice?: AttributeChoice,
): string | undefined {
  const variant = selectedVariant(node, allocation.shared, data);
  if (variant) {
    const label = variant.name === node.name
      ? stripStatsMarkup(variant.stats?.[0] ?? '').replace(/^Grants Skill: /, '') : variant.name;
    return `Choose ${label}`;
  }
  const slot = Object.entries(allocation.masteries ?? {}).find(([, skill]) => skill === key)?.[0];
  if (slot) return `Weapon Mastery for Set ${slot.slice(-1)}`;
  if (choice) return `${attributeRecommendation(attributeNode(node, choice, data))} is recommended`;
  return undefined;
}

export function createGggBuild(
  snapshot: BuildSnapshot,
  data: TreeData,
  name: string,
  plannerUrl: string,
): GggBuild {
  if (!name.trim()) throw new Error('Enter a build name.');
  const cls = data.classes.find((entry, index) =>
    entry.name === snapshot.className && data.playableClassIndices.includes(index));
  if (!cls) throw new Error('Select a playable class before exporting.');
  if (snapshot.ascendancyId && (!data.playableAscendancyIds.has(snapshot.ascendancyId) ||
    !cls.ascendancies.some((asc) => asc.id === snapshot.ascendancyId))) {
    throw new Error('Select an ascendancy that belongs to your class before exporting.');
  }

  const allocation = shareAscendancyAllocation(buildAllocation(
    snapshot.shared, snapshot.set1, snapshot.set2, snapshot.set3, snapshot.masteries, snapshot.endgame,
  ), data);
  if (allocation.set3.size && !hasThirdSet(data, allocation.shared)) {
    throw new Error('Set 3 requires Manifold Master.');
  }
  if (pruneAllocation(allocation, snapshot.ascendancyId, data) !== allocation) {
    throw new Error('Some allocated passives are locked. Update your tree before exporting.');
  }
  const invalid = exclusiveAllocationError(allocation, data) ?? multipleChoiceAllocationError(allocation, data) ??
    allocationBudgetError(allocation, snapshot.ascendancyId, data)?.message;
  if (invalid) throw new Error(invalid);
  const passives: GggBuild['passives'] = [];
  const choices = reconcileAttributeChoices(snapshot.attributeChoices ?? {}, allocation, data, snapshot.ascendancyId);
  for (const [bucket, weaponSet] of [[allocation.shared, 0], [allocation.set1, 1], [allocation.set2, 2]] as const) {
    for (const key of [...bucket].sort((a, b) => Number(a) - Number(b))) {
      const node = data.nodes[key];
      if (!node) throw new Error('Some allocated passives are unavailable in this tree version.');
      // Starts are implicit; masteries are unused PoE 1 data, not PoE 2 passives.
      if (key === 'root' || node.classStartIndex || node.isAscendancyStart || node.isMastery || node.variantParent) continue;
      if (!node.id) throw new Error('Some allocated passives cannot be exported for this tree version.');
      if (node.ascendancyId && node.ascendancyId !== snapshot.ascendancyId) {
        throw new Error('Some passives belong to another ascendancy. Update your tree before exporting.');
      }
      // Ascendancy passives are always shared, including legacy snapshots.
      const additionalText = recommendation(key, node, data, allocation, choices[key]);
      const set = weaponSet === 0 || node.ascendancyId ? null : weaponSet;
      passives.push(additionalText || set ? {
        id: node.id, ...(set ? { weapon_set: set } : {}), ...(additionalText ? { additional_text: additionalText } : {}),
      } : node.id);
    }
  }
  if (passives.length === 0) throw new Error('Allocate at least one passive before exporting.');

  const url = new URL(plannerUrl);
  url.hash = encodeShareHash({
    version: snapshot.version, className: snapshot.className, ascendancyId: snapshot.ascendancyId,
    sharedKeys: [...allocation.shared], set1Keys: [...allocation.set1], set2Keys: [...allocation.set2],
    set3Keys: [...allocation.set3], masteries: allocation.masteries, endgame: allocation.endgame,
    campaign: snapshot.campaign, gems: snapshot.gems, jewel: snapshot.jewel,
    attributeChoices: choices, defaultAttribute: snapshot.defaultAttribute,
  });
  return {
    name: name.trim(),
    description: `${snapshot.className} passive tree planned for Path of Exile 2 ${snapshot.version}.` +
      (allocation.set3.size ? ' See the planner link for Set 3 allocations.' : ''),
    link: url.href,
    ...(snapshot.ascendancyId ? { ascendancy: snapshot.ascendancyId } : {}),
    passives,
  };
}
