---
name: update-poe2-tree
description: Check for new Path of Exile 2 passive tree exports from GGG, compare versions, or import and verify a requested export in this planner. Use for check-only requests and bundled tree updates.
---

# Check or update PoE 2 tree exports

Resolve code paths from the repository root. Follow the
[project source guidance](../../../AGENTS.md#poe-2-sources).

## Identify the requested export

- Compare [GGG releases](https://github.com/grindinggear/poe2-skilltree-export/releases),
  [tags](https://github.com/grindinggear/poe2-skilltree-export/tags), and
  [version-labelled commits on the default branch](https://github.com/grindinggear/poe2-skilltree-export/commits/main/).
  A live patch can have an export commit without a matching release or tag.
  GitHub's “Latest” badge can lag behind.
- Honor a requested version. For “latest”, verify the patch is live using
  official patch notes and launch or hotfix announcements. Exclude previews
  unless requested. Record the exact export version, immutable commit, source
  URL, and any tag and release URL.
- Compare against `src/data/versions.ts` and [import history](../../../docs/tree-imports.md).
  Check for a re-export under an existing version or tag. Compare contents
  before replacing anything or correcting a label.
- **Check only** — report the bundled and upstream versions, evidence, and
  any uncertainty, then stop without modifying the repository. Continue only
  for a requested import or update.

## Import and register

- Stage the release asset or source archive at the verified revision in a
  temporary directory outside `public/trees/`. Copy only the export, preserving
  upstream documentation and filenames. Keep archives and upstream `.git`
  metadata out of the project.
- Put `data.json` and `assets/` directly in `public/trees/<version>/` from the
  same export. Retain older version IDs and directories for saves and links.
  If the bundled data or assets differ from the claimed upstream version,
  import the matching export under its own version instead of relabelling.
- Check required fields, graph endpoints, class starts, playable ascendancies,
  node IDs and keys, unlock constraints, and choices against `src/data/types.ts`,
  `src/data/loader.ts`, `src/data/normalize.ts`, and `src/data/treeGraph.ts`.
- Check `src/render/atlas.ts` and `src/render/frameForNode.ts` against static
  and per-class `background-<class>` atlases. Verify frame keys, `meta.scale`,
  and each `meta.image` relative to its atlas JSON.
- Register the version once in `VERSIONS`, newest first. Check every registered
  directory exists and the selector and a new share link identify the selected
  export. Recheck `DEFAULT_CLASS` against the first playable class when changing
  the default tree.

## Audit mechanics and version-specific behavior

Read [passive effects](../../../docs/passive-tree-effects.md). Compare added,
removed, and changed nodes against the previous bundled export. Check IDs,
stats, values, flags, constraints, and connections, including removed options
that might invalidate saved allocations. Check for equivalent mechanics under
new keys. Audit version checks even if the schema is unchanged.

- Prefer structured fields such as `isFree`, `unlockConstraint`,
  `grantedPassivePoints`, `weaponPassivePointsGranted`, multiple-choice flags,
  `skillOverrides`, and graph links. Verify how the planner applies each field.
  Confirm changes to caps, allocation rules, and serialization independently.
- Review `isReleaseTree` in `src/data/versions.ts`. An unrecognized version
  can silently lose starting overrides in `src/data/passiveDisplay.ts` and use
  legacy radii in `src/interaction/pathing.ts`. Check jewel and Entwined
  Realities radii separately. Radius metadata can omit overlaps.
- Check `src/data/treeGraph.ts` for alternate starts, blank nodes, variants,
  and connection geometry. Review `src/data/passiveKeywords.ts` definitions
  before enabling them for the patch.
- Check `src/state/buildRules.ts`, `src/state/budgets.ts`, `src/state/attributes.ts`,
  and `src/state/weaponMasteries.ts` for special IDs, ascendancy restrictions,
  point grants, travel choices, Manifold Master, and free mastery slots.
- Review affected stats in `src/interaction/passiveEffects.ts`. Distinguish
  modifier magnitudes from thresholds, counts, and distances when scaling.
- Check passive requirements and patch warnings in `src/ui/SkillsDialog.tsx`.
  The [gem catalogue](../../../docs/gems.md) has an independent source and
  version. Keep its label accurate if only the tree changes.

Implement the necessary adaptations in application code. Preserve older
versions' behavior and add regression cases using incoming records where
practical. Document unsupported or unverified mechanics.

## Verify and choose the default

- For routine updates to the latest live export, test the candidate locally
  as `DEFAULT_VERSION`. Keep the current default for historical imports or
  when requested.
- Follow [project verification](../../../AGENTS.md#commands-and-verification)
  for imports, including preview setup. Review
  `tests/export-compatibility.test.ts` and `tests/release-tree.test.ts`.
  When changing defaults, recheck named routes and point costs in `e2e/`.
- Switch between the incoming and older trees. Check class and ascendancy
  selection, backgrounds, search, and tooltip stats. Exercise changed mechanics
  through allocation, refunds, and undo/redo on all available weapon sets,
  including Set 3 and mastery assignments where supported.
- Round-trip a new share link, reload a saved build, and open an older link.
  Check version-copy warnings for removed allocations, cleared choices, and
  changed bonuses. Confirm the original build survives the copy.
- Verify the in-game `.build` file separately using `src/state/gggBuild.ts`.
  Check passive IDs, Sets 1 and 2, and attribute, variant, and mastery
  recommendations. Set 3 allocations and gem plans travel in the embedded
  planner link. Confirm the link restores the full plan.
- Ship a changed default only after schema, atlas, allocation, and serialization
  checks pass. Restore the previous default if critical checks fail or remain
  incomplete. Verify a fresh visit opens the intended final default.
- Review the diff for accidental export edits, unrelated deletions, and
  temporary files. Record provenance, `data.json` SHA-256, schema and asset
  differences, mechanics support, limitations, and checks in `docs/tree-imports.md`.
  Report the version, commit, tag if available, final default, compatibility
  changes, verification results, and remaining limitations.
