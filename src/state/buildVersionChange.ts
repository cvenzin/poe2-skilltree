import { loadTreeData } from '../data/loader';
import { changedPassives, type PassiveChange } from './passiveChanges';
import { copyToTreeVersion } from './buildActions';
import { useBuildLibrary } from './buildLibrary';
import { readSnapshot, reconcileSnapshot } from './persistence';
import { useStore, type BuildSnapshot } from './store';

interface VersionChangeSource {
  request: number;
  buildId: string | null;
  version: string;
  fingerprint: string;
}

export interface BuildVersionChange {
  source: VersionChangeSource;
  targetVersion: string;
  snapshot: Omit<BuildSnapshot, 'version'>;
  droppedKeys: string[];
  bonusChanges: PassiveChange[];
  droppedAttributeChoices: number;
  ascendancyCleared: boolean;
  defaultAttributeCleared: boolean;
  campaignCleared?: boolean;
  jewelCleared?: boolean;
}

type StaleReason = 'superseded' | 'edited';
interface VersionChangeFeedback {
  reviewLosses?: (change: BuildVersionChange) => void;
  reportError?: (message: string) => void;
  reportEdit?: () => void;
}

let versionRequest = 0;

function staleReason(source: VersionChangeSource): StaleReason | null {
  if (source.request !== versionRequest || source.version !== useStore.getState().activeVersion ||
    source.buildId !== useBuildLibrary.getState().library.activeId) return 'superseded';
  return JSON.stringify(readSnapshot(source.version)) === source.fingerprint ? null : 'edited';
}

/** Prepare a review without saving a draft or switching versions. */
export async function prepareBuildVersionChange(targetVersion: string, {
  reportError = (message) => useStore.getState().setValidationMessage(message),
  reportEdit,
}: Omit<VersionChangeFeedback, 'reviewLosses'> = {}): Promise<BuildVersionChange | undefined> {
  // Both controls supersede prior requests, even when selecting the current version.
  const request = ++versionRequest;
  const { activeVersion, status } = useStore.getState();
  if (targetVersion === activeVersion) return;
  const before = activeVersion ? readSnapshot(activeVersion) : null;
  if (!before || status.kind !== 'ready' || status.version !== activeVersion) {
    reportError('The current build could not be read.');
    return;
  }

  const source = {
    request,
    buildId: useBuildLibrary.getState().library.activeId,
    version: before.version,
    fingerprint: JSON.stringify(before),
  };
  let snapshot: BuildVersionChange['snapshot'] | null;
  let bonusChanges: PassiveChange[];
  try {
    const data = await loadTreeData(targetVersion);
    const stale = staleReason(source);
    if (stale === 'edited') reportEdit?.();
    if (stale) return;
    snapshot = reconcileSnapshot(before, data);
    bonusChanges = snapshot ? changedPassives(status.data, before, data, snapshot) : [];
  } catch {
    const stale = staleReason(source);
    if (stale === 'edited') reportEdit?.();
    if (!stale) reportError('Could not load that tree version. Your current build has been kept.');
    return;
  }
  if (!snapshot) {
    reportError(`This build cannot be carried into tree ${targetVersion}.`);
    return;
  }

  const kept = new Set([...snapshot.shared, ...snapshot.set1, ...snapshot.set2, ...(snapshot.set3 ?? [])]);
  const droppedKeys = [...before.shared, ...before.set1, ...before.set2, ...(before.set3 ?? [])].filter((key) => !kept.has(key));
  const droppedAttributeChoices = Object.entries(before.attributeChoices ?? {})
    .filter(([key, choice]) => snapshot.attributeChoices?.[key] !== choice).length;
  const ascendancyCleared = before.ascendancyId !== snapshot.ascendancyId;
  const defaultAttributeCleared = before.defaultAttribute !== snapshot.defaultAttribute;
  return {
    source, targetVersion, snapshot, bonusChanges, droppedKeys, droppedAttributeChoices, ascendancyCleared, defaultAttributeCleared,
    campaignCleared: !!before.campaign && !snapshot.campaign,
    jewelCleared: !!before.jewel && !snapshot.jewel,
  };
}

export function hasVersionLosses(change: BuildVersionChange): boolean {
  return change.droppedKeys.length > 0 || change.droppedAttributeChoices > 0 ||
    change.ascendancyCleared || change.defaultAttributeCleared || !!change.jewelCleared || !!change.campaignCleared;
}

/** The manual selector can still copy immediately when nothing changes. */
export async function changeBuildVersion(targetVersion: string, feedback: VersionChangeFeedback = {}): Promise<void> {
  const change = await prepareBuildVersionChange(targetVersion, feedback);
  if (!change || staleReason(change.source)) return;
  const losses = hasVersionLosses(change);
  const { bonusChanges } = change;
  if (losses || bonusChanges.length) {
    if (feedback.reviewLosses) {
      feedback.reviewLosses(change);
      return;
    }
    const warning = losses ? 'Some allocations or attribute choices will be removed. ' : '';
    const bonuses = bonusChanges.length ? 'Some passive bonuses will change. ' : '';
    if (!globalThis.confirm(`Create a copy for tree ${targetVersion}? ${warning}${bonuses}Your original build will be kept.`)) return;
  }
  commitBuildVersionChange(change);
}

/** Recheck the source after confirmation, then save the conversion as a separate build. */
export function commitBuildVersionChange(change: BuildVersionChange): StaleReason | 'saved' | 'save-failed' {
  const { source, targetVersion, snapshot } = change;
  const stale = staleReason(source);
  if (stale) return stale;
  return copyToTreeVersion(targetVersion, snapshot) ? 'saved' : 'save-failed';
}
