# Project guidance

## Scope and architecture

This is a static Path of Exile 2 passive-tree viewer and build planner using
React, TypeScript, Vite, PixiJS v8, pixi-viewport, and Zustand. GitHub Pages
serves it at `https://poe2planner.app/`. Use `import.meta.env.BASE_URL` for
public asset URLs.

- `src/data/` covers export types, loading, normalization, and available versions.
- `src/interaction/` covers graph pathing, search, and stat markup.
- `src/state/` covers allocation rules, Zustand state, undo/redo, persistence,
  and sharing. The budget constants live in `src/state/budgets.ts`.
- `src/render/` covers the Pixi canvas, atlas loading, textures, and node visuals.
  `TreeCanvas.tsx` owns the Pixi scene lifecycle in React. `render/tree/` handles
  scene mounting, class/ascendancy swaps, pointer interaction, camera, edges,
  nodes, and overlays.
- `src/ui/` covers React controls, tooltips, keyboard shortcuts, and theme.
- `public/trees/<version>/` contains upstream `data.json` and `assets/` for each
  tree version.

Use [README.md](README.md) for setup. Consult the relevant design docs before
changing behavior and update them when supported behavior changes.

- [Weapon-set support](docs/weapon-set-support.md) covers allocation, pathing,
  budgets, weapon-set visuals, and build serialization.
- [Attribute selection](docs/attribute-selection.md) covers travel-node choices and defaults.
- [Skills and supports](docs/gems.md) covers gem plans and catalogue updates.
- [Build library](docs/build-library.md) covers storage, restore, and sharing.
- [Node interaction](docs/node-interaction.md) covers pointer, touch, and
  keyboard behavior.
- [Passive tree effects](docs/passive-tree-effects.md) covers special passive
  mechanics.
- [Tree imports](docs/tree-imports.md) records provenance, audits, and known limitations.

## Commands and verification

- Use Node.js 26 and `npm ci` with the committed lockfile. `npm run dev`
  starts Vite and `npm run preview` serves the production build.
- Run targeted tests during development. For routine application changes, run
  `npm run lint`, `npm test`, and `npm run build`.
- For tree imports and release verification, use the [full CI workflow](.github/workflows/deploy.yml) instead.
  Run `npm run lint`, `npm run test:coverage` (includes `npm test`),
  `npm run build`, `npm run check:bundles`, then `npm run test:e2e`.
  See [README](README.md#continuous-integration) for Chromium setup and thresholds.
  Playwright serves the fresh production build on port 4173.
- Vitest tests in `tests/` cover planner rules and every registered export's
  data and atlases. Playwright tests in `e2e/` exercise browser workflows.
  Add regression coverage for meaningful gaps.
- Perform manual browser checks for affected runtime behavior when the
  environment permits.
  - For allocation, check path preview and commit, cascade removal, budget
    rejection, undo/redo, and all available weapon sets. Where supported,
    unlock and refund Manifold Master and check Set 3 and mastery assignments.
  - For persistence, check share round-trips, reload, and legacy builds.
  - For rendering, check asset loading, missing frames, version/class switching,
    and resource cleanup.
  - For UI changes, check desktop and mobile interactions where relevant.
- Include screenshots of new visible features inline in the final response.
  Show desktop and mobile layouts when relevant. If capture is blocked, explain why.
- Keep the tree, tooltips and controls uncluttered. If a proposed feature
  risks adding visual clutter, flag it before implementation and discuss a
  simpler alternative with the user.
- Report verification as **passed, failed, skipped, or blocked**. Report a check
  as passed only after performing it. Explain failures and incomplete checks.
- Regenerate PNGs with `node scripts/gen-icons.mjs` when changing the icon
  source, `public/favicon.svg`.

### Preview browser and Vite connectivity

Use the in-app preview browser for local manual checks in this workspace. Start
Vite outside the network-restricted execution sandbox from the outset through
the normal execution approval mechanism.

```sh
npm run dev -- --host 0.0.0.0 --port 5188 --strictPort
```

- If the port is occupied, choose another explicit port.
- Wait for Vite to report ready. Verify HTTP connectivity from outside the
  network-restricted sandbox before opening the preview browser. Use
  `curl.exe --fail http://127.0.0.1:<port>/` on Windows or
  `curl --fail http://127.0.0.1:<port>/` elsewhere.
- Open the verified URL and inspect the affected flows, console errors, and
  failed asset requests.
- If navigation times out, close the failed preview tab and report the limitation.
- Stop the Vite process started for the check when finished, including its
  child processes.
- Keep firewall and browser security settings intact.

## Behavior to preserve

- Each allocated node belongs to exactly one of `shared`, `set1`, `set2`, or
  `set3`. Shared paths use shared nodes only. Each weapon-set branch can use
  shared nodes and its own nodes. Removing a shared node prunes dependent branches.
- Manifold Master unlocks Set 3. Weapon Masteries stay shared with separate
  assignments per set. Refunding the unlock clears Set 3 and assignments together.
- Allocation sets and undo/redo snapshots are immutable. Return fresh objects
  for changes so Zustand and history retain correct identity and contents.
- Validate passive totals per weapon set and specialization limits independently.
  Keep ascendancy accounting separate. Verify mechanics and patch applicability
  before changing these rules or constants.
- Preserve legacy localStorage builds (`allocated` becomes `shared`) and
  links with `v=` and `c=` that encode all allocations in `n=`. Keep class names,
  ascendancy IDs, node keys, and version handling stable.
- Boot prefers a valid share link, then the active saved snapshot, then defaults.
  Only unnamed drafts with no allocations or gems auto-upgrade to the default.
  Explicit version changes create a copy and preserve the source build.
- Handle upstream export quirks in normalization or rendering adapters. Respect
  playable class/ascendancy filtering and unlock constraints across pathing
  and search.
- Release Pixi textures, subscriptions, listeners, and ticker callbacks when
  switching versions or unmounting. Preserve pan/zoom and mobile long-press
  behavior when changing canvas interaction.

## File size and cohesion

Review the whole file for independent responsibilities around 200–300 lines
for components, hooks, services, and utilities, 300–400 for pages and containers,
and 400–500 for tests. Generated files and upstream exports are exempt.

Group types, interfaces, and configuration by concept. Extract cohesive pieces
when it improves readability, testing, or maintenance during related work.
Keep unrelated refactors out of focused changes.

## PoE 2 sources

Check publication dates and the relevant patch. Distinguish released content
from previews, unused records, and historical behavior.

- Use GGG's [news](https://pathofexile2.com/en/news) and [community forum](https://pathofexile2.com/en/community)
  for announcements, game status, patch notes, hotfixes, and developer
  clarifications from 1.0 onward. Use the [Early Access patch archive](https://www.pathofexile.com/forum/view-forum/2212)
  for older patches. Prefer GGG staff posts when resolving conflicts.
  Community discussion and bug reports alone cannot confirm behavior.
- Use the [PoE 2 Wiki](https://www.poe2wiki.net/wiki/Path_of_Exile_2_Wiki)
  for mechanics and terminology and [PoE2DB](https://poe2db.tw/) for stat
  wording and cross-checking passives, skills, and items.
- The selected [GGG export](https://github.com/grindinggear/poe2-skilltree-export)
  is authoritative for bundled tree data. Preserve original files, provenance,
  and attribution. Verify executable rules and game compatibility separately.

## Repository skills

- Use [update-poe2-tree](.agents/skills/update-poe2-tree/SKILL.md) to check
  for new GGG tree exports, import a version, or update bundled trees.
- Use [poe2-build-analysis](.agents/skills/poe2-build-analysis/SKILL.md) for
  build advice, damage calculations, and skill or support comparisons.
- Use [poe2-meta-research](.agents/skills/poe2-meta-research/SKILL.md) to
  connect popular poe.ninja builds and Search Console questions with
  interactive guide examples.
