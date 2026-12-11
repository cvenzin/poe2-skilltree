// Hardcoded list of skill-tree export versions staged under `public/trees/<version>/`.
// Follow the repository's update-poe2-tree skill when importing a version.

export const VERSIONS = ['1.0.0', '0.5.5', '0.5.2', '0.5.1', '0.5.0'] as const;
export const DEFAULT_VERSION: (typeof VERSIONS)[number] = '1.0.0';

/** Return the newest installed patch in the same major/minor line, if newer. */
export function getPatchUpdateVersion(version: string | null): string | null {
  if (!version) return null;
  const current = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!current) return null;

  const [, major, minor, patch] = current;
  const currentPatch = Number(patch);
  let update: { version: string; patch: number } | null = null;

  for (const candidate of VERSIONS) {
    const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(candidate);
    if (!match || match[1] !== major || match[2] !== minor) continue;
    const candidatePatch = Number(match[3]);
    if (candidatePatch > currentPatch && (!update || candidatePatch > update.patch)) {
      update = { version: candidate, patch: candidatePatch };
    }
  }

  return update?.version ?? null;
}

// The class a fresh visitor (no share hash, no saved build) lands on. Should
// match `data.playableClassIndices[0]` — in 0.5.0 that's Witch (index 1; the
// lower indices are PoE1 placeholder classes with no ascendancies). Used to
// start that class's background loading before data.json is parsed (App.tsx).
// A wrong guess is harmless: the post-parse boot logic picks the real default
// and the lazy backdrop path loads it — we'd just waste one preload.
export const DEFAULT_CLASS = 'Witch';
