import { classOverrides } from '../data/passiveDisplay';
import type { TreeData } from '../data/types';
import { passiveTooltipNode } from '../interaction/passiveEffects';
import { stripStatsMarkup } from '../interaction/statsMarkup';
import { allAllocated, buildAllocation } from './allocation';
import { attributeNode } from './attributes';
import type { BuildSnapshot } from './store';

type Build = Omit<BuildSnapshot, 'version'>;
interface PassiveDisplay { name: string; stats: string[] }

export interface PassiveChange {
  key: string;
  before: PassiveDisplay;
  after: PassiveDisplay;
}

/** Resolve the same bonuses the inspector shows, using each patch's own choices.
 * Normalized variant options have their own allocated key. Reading those keys
 * directly compares only the selected option, exactly once. */
function describeBuild(data: TreeData, build: Build) {
  const overrides = classOverrides(data, build.className);
  const allocation = buildAllocation(build.shared, build.set1, build.set2, build.set3, build.masteries, build.endgame);
  const passives = new Map<string, PassiveDisplay>();
  for (const key of allAllocated(allocation)) {
    const base = overrides[key] ?? data.nodes[key];
    if (!base) continue;
    const selected = attributeNode(base, build.attributeChoices?.[key], data);
    const node = passiveTooltipNode(selected, data, allocation, build.ascendancyId);
    const stats = (node.stats ?? []).flatMap((stat) => stripStatsMarkup(stat).split('\n'))
      .map((line) => line.trim().replace(/\s+/g, ' ')).filter(Boolean);
    passives.set(key, { name: node.name ?? 'Node ' + key, stats });
  }
  return passives;
}

export function changedPassives(source: TreeData, original: Build, target: TreeData, copy: Build): PassiveChange[] {
  const old = describeBuild(source, original);
  const changes: PassiveChange[] = [];
  for (const [key, after] of describeBuild(target, copy)) {
    const before = old.get(key);
    // Compare every occurrence, keeping the export order intact for display.
    if (!before || before.stats.toSorted().join('\n') === after.stats.toSorted().join('\n')) continue;
    changes.push({ key, before, after });
  }
  return changes;
}
