// Bundled trees in public/trees/<version>/, newest first.
// Follow the repository's update-poe2-tree skill when importing a version.

export const VERSIONS = ['1.0.1', '1.0.0', '0.5.5', '0.5.2', '0.5.1', '0.5.0'] as const;
export const DEFAULT_VERSION: (typeof VERSIONS)[number] = '1.0.1';

export function isReleaseTree(version: string | null | undefined) {
  return version === '1.0.0' || version === '1.0.1';
}

/** Offer the current default across release lines, including 0.5.x → 1.0.0. */
export function getPatchUpdateVersion(version: string | null): string | null {
  const index = VERSIONS.findIndex((v) => v === version);
  return index > VERSIONS.indexOf(DEFAULT_VERSION) ? DEFAULT_VERSION : null;
}

// The class a fresh visitor (no share hash, no saved build) lands on. Should
// match `data.playableClassIndices[0]` — in 0.5.0 that's Witch (index 1; the
// lower indices are PoE1 placeholder classes with no ascendancies). Used to
// start that class's background loading before data.json is parsed (App.tsx).
// A wrong guess is harmless: the post-parse boot logic picks the real default
// and the lazy backdrop path loads it — we'd just waste one preload.
export const DEFAULT_CLASS = 'Witch';
