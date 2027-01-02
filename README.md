# PoE 2 Skill Tree

A web-based viewer and planner for the Path of Exile 2 passive skill tree.
Lets you pick a class and ascendancy, search nodes, preview pathing, allocate
points within a budget, undo/redo, and share builds via URL.

Live: <https://poe2planner.app/>

## Features

- [Skills & supports](docs/gems.md) lets you search gems, filter supports by tier and include your selections in saved builds and shared links.
- [Campaign rewards](https://poe2planner.app/guides/campaign-rewards/) on tree 1.0.1. Search for `campaign` to highlight 16 campaign rewards and three Expedition boons around the class portrait. Record fixed bonuses and choices independently of passive points, then save or share them with the build.
- [Timeless jewels](docs/timeless-jewels.md) previews Heroic Tragedy and Undying Hate on tree 1.0.1. Compare sockets and path costs for a fixed seed, find seeds by position or stat, and share a preview or save it with your build.

- The default 1.0.1 tree has 10 playable classes and 26 ascendancies, including
  Duelist (Master at Arms and Knight) and Shadow (Assassin and Infiltrator).
  Saved builds and links keep their own tree version.
- Click or tap a variant passive to choose its effect. Search also finds
  options by name. The planner saves the selection in builds and links.
- Search nodes by name or stats to highlight matches with circles on the tree; Enter / Shift+Enter steps through matches.
  Combine terms in any order, use quotes for a phrase or exclude a word
  with a minus sign. Try `recharge es` or `crit "spell damage" -minion`.
  On phones, submit a search to close Build and inspect the first match.
  Use the arrows beside Build to navigate or tap the count to see all matches.
  The sliders beside search open six shortcuts. Type `keystone`, `notable`,
  `jewel`, `anoint`, `hidden` or `allocated` to use them directly. Quote a term such as
  `"jewel"` for a literal text search. **Search camera** remembers Automatic,
  Focus on selection or Manual in this browser.
  Class, ascendancy and build switches clear the field and cancel pending searches.
  Enter uses the text currently in the field even before the debounce finishes;
  focused results retain the surrounding paths and clusters on narrow screens too.
- Starting passives in 1.0.x automatically show the selected class's icons,
  names and bonuses.
- [Locked passives](docs/node-interaction.md#locked-passives) appear dimmed with dotted
  paths. Click or tap to inspect their prerequisites. Choose Oracle to reveal its
  extra passives, or hide unallocated ones in the search settings. Lessons in War
  lets you preview each Warband before choosing.
- Hover an unallocated node with the mouse to preview the cheapest path;
  click to allocate. On touch, tap once to preview and again to allocate.
- Hover allocated nodes to preview their removal and dependent branches in red;
  one mouse click removes them. Touch and keyboard cascades use a confirmation.
- Expand **Point budget** for Martyr of the First Edict and Olroth’s Boon. At level 100, both rewards raise the base caps from 123 to 125 passives and from 24 to 25 specialized points per set. Ascendancy uses a separate eight-point budget. See [weapon-set support](docs/weapon-set-support.md#points).
- Free ascendancy skills, conditional node unlocks, Pathfinder starting paths
  and Oracle radius allocation are supported. Tooltips include Hulking Form
  scaling and Smith's Masterwork's current armour bonus; see
  [passive tree effects](docs/passive-tree-effects.md).
- Compact Undo / Redo controls inside the Build menu, with keyboard shortcuts,
  and reset with confirmation for larger builds.
- A local build library: name, rename, duplicate, switch between, and delete
  builds from **My builds**. Edits autosave in this browser, and the last active
  build reopens on your next visit. Shared links open as separate drafts.
- Select a default bonus for new attribute travel nodes, override individual
  nodes, or fill unspecified nodes from older builds. Choices support undo/redo,
  saving, sharing, and in-game export recommendations.
- Shareable links include class, ascendancy, allocations, tree version, skills and a planned jewel.
- Returning visitors with an unnamed draft and no allocated nodes start on
  the latest default tree. Named builds, populated drafts and shared links
  keep their version. Tap **Update** beside **Build** to review lost allocations,
  cleared choices and changed bonuses. **Update build** opens a copy on the
  latest tree and keeps the original in **My builds**.
- Manifold Master unlocks Set 3 for the Master at Arms. Assign a free Weapon
  Mastery to each set, and save or share all three branches.
- Export shared passives and Sets 1 and 2 to PoE 2's in-game `.build` format.
  Ascendancy variants and mastery assignments use node recommendations.
  Follow the link inside the file to reopen the full plan, including Set 3.
- Pan, wheel-zoom, and pinch-zoom on touch.
  Node interaction resumes after interrupted or cancelled touch gestures.
- The toolbar opens by default on desktop and starts collapsed on phones.
  Opening or closing it keeps keyboard focus on the toggle. My builds and
  search sit above class and ascendancy. The point budget compares each set’s
  active, remaining and specialization points. Undo, redo, reset, share and
  export stay visible while you scroll, except on very short screens where
  the entire panel scrolls under its heading.
  Phones, tablets up to 1024px and coarse pointers use 44px touch targets
  and 16px inputs by default. Tree zoom remains independent of text size.
  Ctrl/Cmd+F opens collapsed controls and focuses search. Each new query starts
  with all matches highlighted; Enter selects its first result.
- Mobile tooltips appear at the opposite screen edge
  from the pressed node (bottom for upper-half nodes, top for lower-half nodes).
  The tooltip stays at that edge during the hold; the toolbar fades while a
  top tooltip overlays it, then returns to normal when inspection ends.
  A long press keeps inspection and its path preview after release; one subsequent quick tap allocates.
- Compact informational tooltips show a concise path cost where useful.
  Granted skills include tags and a description. Shift+click the node for
  full stats, or expand **Skill details** in the touch tooltip.
  Disconnected Delirium anoints are inspection-only, with ordered Liquid
  Emotion recipes and icons; they cannot be allocated with passive points.
  Escape dismisses inspection; touch tooltips scroll and have a dismiss control.
  Alt+Enter in Search opens a separate, scrollable
  keyboard inspection dialog with actions.
  See [node interaction](docs/node-interaction.md) for touch targeting, cascade confirmation,
  keyboard controls and pending-action invalidation.
- Loading feedback appears only after 300 ms; the tree opens as soon as it is
  ready, with no minimum splash duration. The loader chooses its title font
  once when shown (the preloaded display face, or a stable system fallback).

## Tech stack

React 19, TypeScript 7, Vite, [pixi.js] v8, [pixi-viewport], [zustand],
[@floating-ui/react]. The viewer is a fully static SPA; GitHub Pages serves
the build with no backend.

[pixi.js]: https://pixijs.com/
[pixi-viewport]: https://github.com/davidfig/pixi-viewport
[zustand]: https://zustand-demo.pmnd.rs/
[@floating-ui/react]: https://floating-ui.com/

## Development

Use Node.js 26 (also used by CI).

```bash
npm ci
npm run dev      # vite dev server with HMR
npm run build    # type-check and build dist/ with a Vite manifest
npm run preview  # serve dist/ locally
npm run lint     # Oxlint, warnings fail the check
npm test         # Vitest regression suite, including all bundled tree exports
```

Lint rules live in `.oxlintrc.json` and use Oxlint's native TypeScript and React
plugins, including Hooks and Fast Refresh checks. Type-aware rules check
promises, exhaustive switches and unsafe use of untyped values in the app.
Vitest lint rules reject focused or disabled tests and incomplete assertions.
The app, tests and build tooling use strict TypeScript checks.

### Continuous integration

The [regression audit](docs/ci-regressions.md) maps past failures to CI checks
and records the results and limits of reintroducing those faults locally.

After `npm ci`, run the same checks as [.github/workflows/deploy.yml] locally.

```bash
npm run lint
npm run test:coverage
npm run build
npm run check:bundles
npx playwright install --only-shell chromium
npm run test:e2e
```

- `test:coverage` runs `npm test` with V8 coverage. Open `coverage/index.html`
  for details. Lines and branches must each reach 70% across `src/`. Pathing,
  allocation, persistence and share hash handling each require 95% of lines
  and 90% of branches. Raise the thresholds in `vite.config.ts` as coverage grows.
- [Bundle checks](scripts/check-bundles.ts) follow static JavaScript imports in
  the production manifest. The planner has a 340 kB gzip budget. Opening
  Skills & supports can add 170 kB, excluding already loaded chunks.
- [Playwright](e2e/) starts a production preview on `127.0.0.1:4173` and stops
  it after testing. Rebuild after changing app code. The tests use Chromium
  to exercise the canvas, editing both trees, attribute choices, ascendancy
  variants, undo/redo, sharing and the mobile toolbar. When changing the
  default tree, review the named routes and point costs in the browser tests.
  Failures leave screenshots and traces in `test-results/`.

Pull requests targeting `main` and pushes to `main` run these checks. GitHub
Actions keeps coverage reports and browser failure artifacts for seven days.
Only successful builds on `main` publish `dist/` to GitHub Pages.
[Dependabot](.github/dependabot.yml) checks npm and GitHub Actions weekly,
grouping minor and patch updates by ecosystem and leaving major upgrades separate.

[.github/workflows/deploy.yml]: .github/workflows/deploy.yml

### Custom domain

GitHub Pages serves the site at `https://poe2planner.app/`. Vite's `base` is
`/` so public assets and tree exports load from the domain root. Keep the
repository's **Settings → Pages → Custom domain** set to `poe2planner.app`
and enable **Enforce HTTPS** once GitHub has provisioned the certificate.
DNS is managed at Porkbun and points the apex domain and `www` to GitHub Pages.
This repository deploys through GitHub Actions, so a `CNAME` file is not required.

Vite uses the full `DEFAULT_VERSION` in the planner's page and social titles,
social descriptions and structured data. The About panel shows the active tree version
and uses `data-nosnippet` to keep its controls out of search snippets.
Edit `src/siteMetadata.ts` to change the title or the description shared by
search, the About panel and the no-JavaScript fallback.

On production builds, `scripts/sitemap.ts` adds a
`lastmod` date to each entry in `dist/sitemap.xml` using the latest commit
that touched that page's listed sources. Local uncommitted edits do not count.
Shallow clones and source archives keep the undated sitemap.

### Saved builds

Open the toolbar and use **Save** to name your current draft.
The **My builds** selector lists each saved build with its class, ascendancy,
and game patch. Use **New Build** for a blank draft. Open **Build actions** (•••)
for **Rename** to change a name, **Duplicate** to experiment with a copy,
or **Delete** to remove a saved build
after confirmation. Changes save automatically; switching saves pending edits
and clears undo/redo so history stays within one build.

Existing single-build saves become **My build** automatically. A shared link
opens as an independent draft; use **Save** to keep it. Changing
tree versions creates a separate saved copy and keeps the original. The export
dialog starts with the saved build's name.

Builds are stored in this browser on this device. Clearing site data removes
them; share links and exported files can serve as backups. Save failures appear
in the toolbar. See [docs/build-library.md](docs/build-library.md) for storage
and compatibility details.

### Export to the in-game Build Planner

Open **Build**, allocate at least one passive and choose **Export to PoE 2**.
Name the build and choose **Download build**. The dialog shows the filename
when the download starts. Choose **Open GGG upload page**, sign in with your
game account and submit the saved file. On Windows you can also use the
local `BuildPlanner` folder. In **Passive Skills**, select the guide in
**Build Planner** and spend your points in-game.

The dialog links to the [import guide](https://poe2planner.app/guides/export-to-poe2/).
GGG confirms subscriptions on PC and console. Personal uploads on each console,
controller shortcuts and the full iPhone and Android upload flows remain unverified.

The file contains your passive tree, ascendancy (when selected), and weapon-set
assignments. It uses GGG's [Build Planner format](https://www.pathofexile.com/developer/docs/game#buildplanner)
and includes a link back to the planned tree. Export runs locally in your browser.
This export omits gear, gem recommendations and leveling stages. The embedded
planner link retains planned skills and supports, campaign rewards and a saved jewel.

Attribute travel-node choices are included as recommendations on the relevant
nodes; you still choose the bonus in-game. See [attribute selection](docs/attribute-selection.md)
for mobile editing, defaults, legacy builds and Pathfinder alternatives.

### Static guides

The [guides overview](https://poe2planner.app/guides/) links to the
[passive tree](https://poe2planner.app/guides/passive-skill-tree/),
[weapon sets](https://poe2planner.app/guides/weapon-set-points/),
[campaign rewards](https://poe2planner.app/guides/campaign-rewards/),
[Timeless Jewels](https://poe2planner.app/guides/timeless-jewels/),
[Master at Arms Eviscerate](https://poe2planner.app/guides/master-at-arms/) and
[export](https://poe2planner.app/guides/export-to-poe2/) walkthroughs.
Vite builds each `guides/**/index.html` entry in `vite.config.ts` as standalone
HTML using `guides/guide.css` and assets from `public/guides/`. GitHub Pages
serves the directory URLs without JavaScript. The planner's About popover
and no-JavaScript fallback link to the overview. The export dialog links
directly to the export guide.

Edit titles and descriptions in `src/siteMetadata.ts`. Vite inserts the full
`DEFAULT_VERSION` in the planner and five patch-specific guide titles at build
time, including social cards and structured data. The overview and export
guide stay unversioned. When changing the default tree, review the five
guides for patch accuracy, including point totals, jewel results and examples.

The Ranger and Master at Arms examples use versioned share links. Keep the tree labels, point
totals and screenshots tied to the demonstrated patch until the examples
are checked again. Update the export screenshots when that flow changes.
Keep canonical URLs in sync with `public/sitemap.xml` and `scripts/sitemap.ts`.
Verify direct loads, narrow screens and example links against the production
build with `npm run test:e2e -- guides.spec.ts`.

### Regenerating icons and social artwork

`public/favicon.svg` is the source of truth for the icon. To regenerate the
rasterized PNG variants (`apple-touch-icon.png`, `icon-192.png`,
`icon-512.png`) and both passive tree previews:

```bash
node scripts/gen-icons.mjs
```

Run `node scripts/gen-social-image.mjs` to regenerate just the previews.
It renders the paths, icons, frames and cluster artwork around Chaos Inoculation from the
pinned 1.0.0 GGG export, with extra glow and larger nodes for small thumbnails.
The highlighted path runs from the Witch start and enters the wide preview
at the lower left. The generator checks connectivity before cropping.
As in the planner, a cluster uses its brighter artwork when a connected notable
is allocated and its darker artwork otherwise.
The planner uses `passive-tree-square.jpg` for its `WebApplication` image.
The export guide displays `guides/export-passive-tree.jpg` beside its introduction.
This separate illustration was generated from the square tree preview with a
download symbol in place of the keystone. The icon scripts leave it untouched.
The overview uses the planner's square preview. Other guide images show
the Ranger portrait, weapon branches, Timeless Jewels and Master at Arms.
Each page uses the same 1200 × 1200 image for `primaryImageOfPage`, Open Graph
and its entry in `public/sitemap.xml`.
`max-image-preview:large` permits larger search previews. Google decides
whether to show a thumbnail for each query.
All pages keep `passive-tree.jpg` (1200 × 630)
for X cards through `twitter:image`. The generator also writes the
wide image to `social-preview.png` and `og-image.png` for older embeds.

## Tree data

Tree data under `public/trees/<version>/` comes from
[GGG's official export](https://github.com/grindinggear/poe2-skilltree-export).
Follow the repository's [`update-poe2-tree` skill](.agents/skills/update-poe2-tree/SKILL.md)
to check for new exports, import and register versions, audit changed passives,
and verify runtime compatibility. Import provenance and verification are
recorded in [docs/tree-imports.md](docs/tree-imports.md).

Project working instructions live in [AGENTS.md](AGENTS.md). For game mechanics
and terminology, consult the [PoE 2 Wiki](https://www.poe2wiki.net/wiki/Path_of_Exile_2_Wiki);
use [PoE2DB](https://poe2db.tw/) for game-data lookups and stat wording. Check
that the information applies to the tree's patch version.

## License

MIT — see [LICENSE](LICENSE).

Path of Exile 2 is a trademark of Grinding Gear Games Ltd. This product
isn't affiliated with or endorsed by Grinding Gear Games in any way.

### Fonts

UI titles use **OptimusPrinceps SemiBold** by Manfred Klein
(self-hosted at `public/fonts/`, free for personal and commercial use,
redistribution allowed) with **Cinzel** (Google Fonts, SIL OFL) as the
loading fallback.
