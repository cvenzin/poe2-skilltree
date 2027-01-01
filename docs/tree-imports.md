# Tree export imports

## 1.0.1

Imported on 2026-12-24 from [GGG's 1.0.1 commit](https://github.com/grindinggear/poe2-skilltree-export/commit/1a72b08b75823aae3110523a81f164a99511e7e7)
on `main`, dated 2026-12-23. GGG published no matching tag or release.
See the [patch notes](https://pathofexile2.com/community/post/24252) and
[subsequent hotfix](https://pathofexile2.com/community/post/25389).
All 42 files in `public/trees/1.0.1/` match the
[source archive](https://codeload.github.com/grindinggear/poe2-skilltree-export/zip/1a72b08b75823aae3110523a81f164a99511e7e7)
byte for byte. The SHA-256 of `data.json` is
`568b170cc9eccdefd9a83aef051d8e047eafca1badd6016e0e77e22a839e4e9b`.
The default is 1.0.1 with Witch first. All five earlier versions remain available.

### Graph and mechanics audit

- Compared with 1.0.0, the 5,630 raw records include 38 added keys and one
  removed key. Of the retained nodes, 49 changed stats, 17 changed names,
  nine changed incoming links and six changed outgoing links. The graph has
  6,638 edges. The class roster, 26 playable ascendancies, starting overrides
  and 225 unlock constraints remain intact.
- New clusters include Harmony of Elements, Prospero's Pact and Infinite
  Incantation. Stormweaver's Shaper of Storms now covers Chill and Shock.
  Copy review reports the removed Shaper of Winter (18849). Players can
  choose their new route without overwriting the original.
- Path Seeker now supplies positioned options 12795 and 57253 with explicit
  links and four-point grants. The existing choice and budget rules handle
  both. The remaining 14 variant passives supply 45 override choices.
  Normalization separates 19 disconnected quest rewards and their options
  from the graph for the [campaign ring](passive-tree-effects.md).
- Entwined Realities uses Very Large for allocation, refunds and preview.
  The 1260-unit estimate and unchanged jewel sizes are documented in
  [passive effects](passive-tree-effects.md). Reviewed free skills, point
  grants, Manifold Master, Traveller's Wisdom, Smith's Masterwork, Hulking
  Form stat scaling and keyword definitions. The base caps remain 123/24/8
  with the existing [campaign limitations](weapon-set-support.md#points).
- GGG changed the Mercenary background and repacked frame and skill
  atlases. The frame atlas dropped nine alternate jewel frames. Socket
  rendering uses the supplied `JewelFrame` states when alternate art is
  absent. The [gem catalogue](gems.md) was refreshed separately.

### Verification

**Passed** — 590 tests across 43 files, production build and lint. The build
warned about two chunks over 750 kB. Checked all six exports, atlas frames,
variants, alternate starts, the Oracle boundary, budgets, version copies,
sharing and export. All 42 files loaded over HTTP. The built page and both
social titles include 1.0.1.

**Passed** — in-app desktop checks covered a 1.0.0 Stormweaver link and
copy warning, class and patch switching, search, tooltips, allocating
Harmony of Elements, both weapon sets, cascade removal, undo/redo, a
specialization rejection, share and draft reloads, and one-point allocation
of Desensitisation from Zealot's Oath as Oracle. At 390 × 844 checked
search, the keystone ring, pointer pan, wheel zoom and socketing Toxic
Residue into Gas Arrow. No console errors or warnings observed.

**Skipped** — native touch gestures and game-client testing, including
measurement of the exact Oracle boundary.

## 1.0.0

Imported on 2026-12-11 from [GGG's release and tag 1.0.0](https://github.com/grindinggear/poe2-skilltree-export/releases/tag/1.0.0),
commit [`73854d1d3484e99dac5a4f82f3b6e0ab9ee45c18`](https://github.com/grindinggear/poe2-skilltree-export/commit/73854d1d3484e99dac5a4f82f3b6e0ab9ee45c18).
The commit message says “1.0.0 preview”. GGG published the tag as a regular
release and [confirmed launch](https://pathofexile2.com/news/1758).
See the [full release notes](https://pathofexile2.com/community/post/683).
The release had no separate attachments. All 42 files in `public/trees/1.0.0/`
match the pinned source archive byte for byte, including the upstream README.
The SHA-256 of `data.json` is
`765bcfa6f95d7361d8f0dbd820a38b32fe0a02ecf616bfbac75eba4b8e0f5966`.

The new default keeps Witch first. The four 0.5.x versions remain available.
The playable roster now includes Duelist (Master at Arms, Knight) and Shadow
(Assassin, Infiltrator), bringing it to 10 classes and 26 ascendancies.
Named ascendancies without trees and unnamed slots remain unavailable.
Both new classes have background atlases. Frame, mastery-effect and skill
atlases changed along with their WebP images.

### Graph and mechanics audit

- Compared with 0.5.5, the 5,593 raw records include 587 new keys and
  147 previous keys are absent. Of the 5,006 retained keys, 952 have changed
  stats, 51 changed table IDs, 516 changed incoming links and 494 changed
  outgoing links. Top-level edges and per-node edge indices are gone.
  Outgoing links supply 6,612 edges, including 1,995 arcs with centres in
  per-node `connections`.
- The 324 overrides include class-specific starting skills and 47 choices
  for 15 variant passives. Traditions of Combat still uses three positioned
  options. All 225 unlock constraints resolve, including the warband gates.
  See [passive effects](passive-tree-effects.md) for Path Seeker, Oracle,
  class overrides, the radius change and remaining rounding assumptions.
- Rechecked free skills, Smith's Masterwork, Hulking Form, Traveller's Wisdom,
  alternate attribute choices, instilling recipes and passive-point grants.
  Base caps remain 123/24/8 pending independent verification of campaign
  rewards. [Weapon-set support](weapon-set-support.md) describes Manifold
  Master's six-point conversion, third branch and per-set mastery assignments.
  The planner keeps Set 3 in the link inside the `.build` file and exports
  variant and mastery recommendations using documented fields.
  Cross-checks included [Master at Arms](https://poe2db.tw/us/Master_at_Arms)
  and [Path Seeker](https://poe2db.tw/us/Path_Seeker). The PoE 2 Wiki was
  inaccessible during this import.

### Verification

**Passed** — 435 tests across 34 files, production build and lint. Tests
cover all five trees, class and ascendancy frames, all variant round-trips,
the new radius boundary, point caps, cascade removal, history, boot priority
and legacy saves. All 42 new files returned HTTP 200 from Vite.

**Passed** — in-app browser checks included both new classes and all four
ascendancies, class-specific search, skill details, warband replacement,
undo/redo, specialization rejection, all three sets, mastery swaps, Manifold
Master removal, the export warning, share and saved draft reloads, and a 0.5.5
Witch link with an allocation. A fresh preview opened on 1.0.0 Witch with no
allocated skills. Checked mastery controls at a 390 × 844
viewport, pointer drag and wheel zoom. No console errors or warnings observed.

**Skipped** — native touch gestures and in-game import. The preview used pointer
input and a mobile viewport. No game client was used.

## 0.5.5

- Source: [GGG export commit 0.5.5](https://github.com/grindinggear/poe2-skilltree-export/commit/bd87e6512c92b868542eddfb1ba4ea8b6dc2da36).
- Commit: `bd87e6512c92b868542eddfb1ba4ea8b6dc2da36` (2026-09-04).
- This export was committed to `main` without a matching release or tag;
  GitHub's latest published release still points to 0.5.2. The live patch is
  documented in [GGG's 0.5.5 patch notes](https://www.pathofexile.com/forum/view-thread/4000864).
- Imported on: 2026-10-09.
- Destination: `public/trees/0.5.5/`, copied from the immutable commit's source archive.
- `data.json` SHA-256: `b52be9c4f17e4114064255ef1b8c58292e9db0e395d95af235a8d3fef0d44642`.
- All 38 upstream files, including data, matching assets, and README, are
  preserved unmodified and verified byte-for-byte against the staged archive.

The previously bundled 0.5.2 data matches its own release; it was not already
0.5.5 with an outdated label. This import adds 0.5.5 as a separate version and
sets it as the default, preserving 0.5.2, 0.5.1, and 0.5.0 for existing builds.
The version selector and share links derive their version from that selection.

Compared with 0.5.2, the export has 5,153 nodes and 6,076 edges (two additional
icon-less Huntress ascendancy connectors). There are 287 changed existing node
records, mostly Hit stat markup, plus node/group/edge updates, passive names,
and granted-skill metadata. Staunch Deflection gains Deflection Rating equal to
8% of Evasion Rating. Dominus' Providence replaces
`Unaffected by Elemental Weakness` with `30% reduced effect of Curses on you`.
These stats were cross-checked against
[PoE2DB's Staunch Deflection](https://poe2db.tw/us/Staunch_Deflection) and
[Dominus' Providence](https://poe2db.tw/us/Dominus_Providence) pages; those pages
do not expose a patch label, so the pinned GGG export remains authoritative.
The relevant PoE 2 Wiki page could not be read (HTTP 403).

No top-level or node fields were added. Classes, playable ascendancies,
multiple-choice rules, and unlock constraints remain compatible with the
existing adapters. Both skills atlases and their WebP images changed; other
assets are identical to 0.5.2. No application adapter or budget changes were
needed.

Validation: all 87 tests pass across all four bundled exports, including
data/atlas compatibility, allocation/pathing, weapon-set branches, history,
persistence, sharing, attributes, and in-game build export. Production build
and lint pass. The updated import skill passes its frontmatter validator.

## 0.5.2

- Source: [GGG release 0.5.2](https://github.com/grindinggear/poe2-skilltree-export/releases/tag/0.5.2).
- Commit: `1e9eb2d8c1946398c3aaaacfbaead5c75c0d1fa6`.
- Imported on: 2026-10-09.
- Destination: `public/trees/0.5.2/`, copied from the release commit's source
  archive. The release had no separately uploaded export assets.
- `data.json` SHA-256: `f83c94ce7b09f2bfc5b3b1d63523c2ab3d2582d0e964f6aeec34b8b0390abcfe`.
- Upstream data, atlas JSON, WebP images, and README are preserved unmodified.

Compared with the bundled 0.5.1 export, 0.5.2 has the same 5,151 node keys and
6,074 edges, with eight changed node records. Changes include infusion stat
wording, Ice Storm / Lightning Storm stats, and Zarokh's Gift socket wording.
No new top-level or node fields were introduced, and edge topology is unchanged.
Atlas JSON metadata changed; frame definitions and WebP images did not.
Required images, frame keys for all rendered node
states, scales, bounds, playable class starts, and class backgrounds were
checked against the existing adapters.

The new export becomes the default. Versions 0.5.1 and 0.5.0 remain available
for existing shared builds. No application compatibility changes or budget
changes were needed.

Validation: all 38 imported files match the release commit byte-for-byte.
Production build and lint pass. Browser checks covered all eight playable
classes and 22 ascendancies, updated Ice Storm tooltip stats, search/path
preview, click allocation, undo/redo, saved-build reload, shared links with
both weapon sets, all version switches, and an older-version shared link.
Mobile checks covered toolbar/search, long-press suppression, quick-tap
allocation, and touch pan/pinch without unintended allocations. No browser
errors or failed HTTP responses were observed in these checks.

Focused checks against all three bundled versions covered graph endpoints,
weapon-set isolation, dependent-branch cascade pruning, passive and weapon-set
budget rejection, immutable undo/redo snapshots, share round-trips, legacy
saved builds, and unlock constraints. Verification also exposed an existing
renderer lint issue: updating `propsRef` during render. Its update now runs in
the existing class/ascendancy effect, and switching was rechecked in the browser.

