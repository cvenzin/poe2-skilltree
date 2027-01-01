import { VERSIONS, DEFAULT_VERSION, getPatchUpdateVersion } from '../data/versions';
import { decodeShareHash } from './shareHash';
import { loadPersistedSnapshot } from './persistence';
import { selectedSnapshot, type BuildLibrary } from './buildStorage';

/** Keep named builds pinned, even if empty. Only retarget the active draft,
 * preserving character preferences until the new tree can reconcile them.
 * Normal autosave writes the upgrade after a successful load. */
function selectForBoot(library: BuildLibrary) {
  const snapshot = selectedSnapshot(library);
  if (library.activeId !== null || !snapshot || !getPatchUpdateVersion(snapshot.version)) return snapshot;
  if (snapshot.campaign || snapshot.jewel || snapshot.gems ||
    snapshot.shared.length || snapshot.set1.length || snapshot.set2.length || snapshot.set3?.length) return snapshot;
  return { ...snapshot, version: DEFAULT_VERSION };
}

export function loadBootSnapshot(version?: string) {
  return loadPersistedSnapshot(version, selectForBoot);
}

/** Select the version before loading assets, using URL > saved build > defaults. */
export function resolveBootVersion(hash: string): string {
  const hashVersion = decodeShareHash(hash)?.version;
  const installed = (version: string | undefined): version is string =>
    version !== undefined && (VERSIONS as readonly string[]).includes(version);
  if (installed(hashVersion)) return hashVersion;
  const savedVersion = loadBootSnapshot()?.version;
  return installed(savedVersion) ? savedVersion : DEFAULT_VERSION;
}
