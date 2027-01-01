# PoE2 Weapon Set Support — Design

How weapon-set passive allocation works in the planner. Base tree data comes
from GGG's official
[poe2-skilltree-export](https://github.com/grindinggear/poe2-skilltree-export);
weapon-set allocation is pure user build state layered on top.

## Model

Each node belongs to one bucket in [Allocation](../src/state/allocation.ts).

- **Main** (`shared`) connects through shared nodes only and contributes to
  every set.
- **Set 1**, **Set 2** and, when unlocked, **Set 3** each connect to the
  class start through `shared ∪ setN`. A branch cannot use another set's
  exclusive nodes.

- **Keystones, jewel sockets, and ascendancy skills are shared.** Allocate
  keystones and sockets in Main through a shared-only path. Set previews block
  unallocated keystones and sockets; an already shared one can connect a branch.

### Master at Arms in 1.0.0

Manifold Master unlocks Set 3 and converts six passive points to specialization
points. Each set can specialize 30 points. The preceding Passive Points skill
also grants one ordinary point, bringing the active cap to 124. With both
endgame rewards those caps become 31 specialized and 126 active per set.

The seven free Weapon Mastery nodes are shared ascendancy skills. The planner
treats them as distinct choices, with one slot per set. Clicking a mastery in
Main fills the first empty slot. Use **Weapon Masteries** to pick a specific
slot or clear it with **None**. Choosing an assigned mastery moves it or swaps
the two slots. Assignments are undoable and cost no additional points. The
game client's handling of duplicate choices has not been verified.

Refunding Manifold Master removes the third branch and all mastery assignments
in the same edit. To change ascendancy while using Set 3, first refund that
branch or its unlock. See [GGG's 1.0.0 tree](https://github.com/grindinggear/poe2-skilltree-export/releases/tag/1.0.0)
and [Master at Arms on PoE2DB](https://poe2db.tw/us/Master_at_Arms).

### Points

A weapon set's **active** total is `shared + setN`, validated against the
passive-point budget *independently per set* (shared counts toward each). The
set-specific count additionally has its own specialization cap.

```text
shared + setN ≤ PASSIVE_CAP + martyr + olroth + allocated grantedPassivePoints
setN ≤ WEAPON_SET_CAP + olroth + allocated weaponPassivePointsGranted
```

Sets can have different active totals and different unspent remainders.
Base caps enforced by the planner are constants in [`src/state/budgets.ts`](../src/state/budgets.ts):
123 passives from levels and campaign rewards, 24 specialized points per set
from the campaign, and 8 ascendancy points counted separately.

Expand **Point budget** to select two optional endgame rewards. Each is
worth at most one point and neither appears in the campaign ring.

- **Martyr of the First Edict** adds one active point after the character
  claims it at the Site of the Chosen. [GGG confirmed the league unlock](https://pathofexile2.com/en/news/12548)
  for Conquerors of Wraeclast. New 1.0 builds assume it. Earlier builds and
  links without an explicit reward use the original base caps.
- **Olroth’s Boon** grants one [weapon set passive point](https://poe2db.tw/us/Weapon_Set_Passive_Skill_Points),
  usable on Main or separately per set. Like a campaign point it increases
  both limits by one. GGG's [0.5.3 notes](https://www.pathofexile.com/forum/view-thread/3968601)
  document the existing 10-slot reward. It is opt-in on all bundled trees.

With both rewards, the limits before Ascendancy are 125 active and 25
specialized. Removing a spent bonus is rejected without changing history.
Resetting passives and changing class retain the selection.

Effective caps use the selected
ascendancy's allocated shared skills and the fields in that version's export.
Oracle and Pathfinder can grant ordinary passive points. Weapon Master adds
100 specialized points per set; its conversion does not subtract from the active
passive total. The displayed counters and edit/import checks use these same caps.
These exceptions are present in all bundled exports; see GGG's
[Weapon Master patch notes](https://www.pathofexile.com/forum/view-thread/3826682)
and the [weapon-set rules](https://www.poe2wiki.net/wiki/Weapon_set).

Skills marked `isFree` in the export cost no points. Sanguimancy, Smith's
Masterwork, Sacred Unity and Weapon Masteries retain their connection and unlock requirements
without consuming the eight paid ascendancy points. See
[passive tree effects](passive-tree-effects.md) for prerequisite gates, verified
Oracle radius sizes and derived tooltip values.

Removing a point-granting skill or switching ascendancy is rejected if the
surviving allocation would exceed its reduced budget. Refund the excess passive
or specialization points first. Rejected edits preserve allocation and history.

## Editing

The **Editing** selector picks the tree that receives edits. Main starts at
`shared` and blocks all set branches. A set starts at `shared ∪ setN` and
blocks all other branches. Only a build with Manifold Master can edit Set 3.

Per-mode frontier/blocked sets come from `frontierForMode` / `blockedForMode`.
Weapon-set paths can start from an allocated Path Seeker option. Select or
replace the option in Main before using it as a starting point. The option connects out to the
main tree. A path into the option must come through its ascendancy skill.
If the shortest main-tree route needs unavailable ascendancy points, the
planner also checks the ordinary passive route.
Clicking a node that belongs to a different tree explains which Editing mode to select. There is no
node-conversion between trees — switch mode and re-allocate.

`resolveCascade` ([`src/interaction/pathing.ts`](../src/interaction/pathing.ts))
revalidates after every edit: the main tree is pruned to shared-only
reachability first, then each set is pruned against the *surviving* main tree —
so removing a shared node correctly drops any branch that hung off it.
Mouse hover previews cascades with red rings and a concise refund; clicking
commits once, with Undo recovery. Touch and keyboard cascades use confirmation,
with per-tree counts only when multiple trees are affected. Leaf removal can be immediate;
attribute nodes keep their bonus editor. See [node interaction](node-interaction.md).
Constraint gates, radius anchors, and optionless multiple-choice hubs are
recomputed until the cascade settles. Replacing a multiple-choice option
prunes the previous option's dependent branch in the same undoable edit.
Switching ascendancy removes the previous ascendancy's skills and revalidates
the remaining main tree and all sets, then clears history and transient context.

## Rendering

All branches remain visible. Allocated nodes share a frame. The
[edge colour](../src/render/tree/edgeState.ts) identifies Main in gold,
Set 1 in green, Set 2 in red and Set 3 in violet (`#C292FA`). An edge between
different exclusive sets stays uncoloured.

Selecting a weapon set under **Editing** makes its allocated connections
35% wider and lightens their colour. Main restores normal widths and colours.
Shared paths, other sets, locked connections and blue path previews retain
their usual appearance. The renderer updates the stroke uniforms in place.

All edge states (including blue path preview) share the stroke system in
`src/render/tree/edgeStyle.ts`, also used by ascendancy connections. Base widths
at the initial fitted camera are 1.65 CSS px for inactive, 2.7 px for
allocated/shared and all weapon sets, and 3 px for preview. Widths grow with the zoom ratio
to the power 0.35, clamped to 0.7–2.2 px for inactive, 1.25–3.4 px for allocated
paths, and 1.45–3.6 px for preview. Allocated paths additionally
receive a 10% width reduction at the initial fit and below (2.43 px at fit),
easing smoothly back to their previous width between 1× and 2× fitted zoom.
The 1.25 px minimum still applies; inactive and blue preview widths are unchanged.
Gold is `#E1C36C`, green `#70C991`, red `#E27273`, and preview `#779FFF`;
inactive stays `#766B58`. The reference remains the initial fit when
restoring a camera. A 0.65 px dark underlay on each side separates strokes from
background artwork, without blur or animation.

Across all versions, [edge normalization](../src/data/treeGraph.ts) preserves
explicit arc centers and straight overrides (`orbit: 0` without a center).
When a link has no geometry, nodes on the same positive orbit in the same
group follow the shorter arc around the group center if their radii agree
within 0.2 world units. This restores both rings around Hallowed while
keeping the spokes straight. Allocation and pathfinding still use the
original node links.

Straight and curved centerlines reuse the existing Pixi path calculations and
are cached when the layer mounts. State changes only repartition affected
colour groups; unchanged groups retain their buffers. Zoom updates shader
uniforms without retracing paths or uploading vertices. Each state draws its
center and underlay together, and custom geometry/shaders are released when
the scene or ascendancy overlay is destroyed. Antialiasing and DPR handling
remain enabled; stroke boundary smoothing uses physical-pixel feathering.

## Weapon Sets toggle

A "Weapon Sets" checkbox (off by default) gates the whole feature. When off:
the edit selector is hidden, editing is forced to the main tree, counters
collapse to a single passive counter with the effective cap for shared-only
builds, and tooltips omit weapon-set wording. Builds retaining set allocations
keep all active totals, remaining points and the shared/specialization breakdown
visible, with a note to enable the controls to edit those allocations.
It's a free user preference (not persisted); loading a build that already uses
sets flips it on so points are never hidden.

Each set has a row for its active total, remaining points and specialization usage.
The selected set button and matching row carry a notch and the set’s tree color.
Shared passives and ascendancy points appear separately below the rows.
A shared-only build with the toggle off shows its remaining points and usage
bars for the passive budget and any selected ascendancy. These counters
use `countBudgets` and `effectiveBudgetCaps`. Mastery selectors stay available
while Manifold Master is allocated, even with branch editing turned off.

## Persistence

`BuildSnapshot` stores `shared`, `set1`, `set2`, optional `set3` and `masteries`, plus
[attribute choices and a default](attribute-selection.md)
([`persistence.ts`](../src/state/persistence.ts),
[`shareHash.ts`](../src/state/shareHash.ts)). Backward compatible: a
pre-weapon-set build (single `allocated` list, or share hash with only `n=`)
loads as shared-only. The hash includes `w1=`, `w2=` and `w3=` for
nonempty branches. Optional `wm=` stores three comma-separated mastery keys
in set order. Empty slots keep their positions.
Boot selects the installed URL version first, then the active saved build's
installed version, then the default. The [local build library](build-library.md)
stores independent named snapshots and an unnamed draft. Shared links open a
draft without replacing named builds. Version changes save a separate copy and
preserve the source; reopening the base URL restores the active copy and its
version without another edit. Imports return editing to Main and clear hover,
preview, search, and history. Reconciliation drops unknown keys, empty export records, foreign
ascendancy skills, locked nodes, and unreachable branches in each bucket;
mismatched ascendancies become none. Imports use the same fixed-point cascade
as edits, including legal radius anchors and removal of optionless
multiple-choice hubs. Conflicting options for one hub are rejected.
Over-budget builds and exclusive keystones/sockets are rejected rather than
silently moving special nodes onto potentially disconnected shared paths.
Legacy exclusive ascendancy skills can safely become shared because their
ascendancy connection is independent of the weapon-set branch.

## In-game Build Planner export

For 1.0.x variant skills the planner exports the positioned passive ID and
recommends the option through `additional_text`. The embedded link restores
the exact choice. [GGG's BuildPassive documentation](https://www.pathofexile.com/developer/docs/game#buildplanner)
lists `weapon_set` indices 0–2 and has no separate variant field. Whether the
client accepts an override ID directly is unverified.
Path Seeker's 1.0.1 options have their own positions and export their own IDs.

The file includes Main and Sets 1 and 2. Weapon Mastery nodes include
`additional_text` naming their assigned set. Set 3 allocations are preserved
in the embedded planner link only. The download dialog and file description
flag this when the third branch has nodes.

`src/state/gggBuild.ts` serializes a snapshot to GGG's experimental v1
[`.build` format](https://www.pathofexile.com/developer/docs/game#buildplanner).
Shared passives use string IDs; exclusive passives use `{ id, weapon_set: 1 | 2 }`.
Chosen attribute nodes use objects with `additional_text` recommendations,
retaining the same IDs and weapon-set assignments.
IDs come from each node's `id` (the PassiveSkills table string), never its numeric
tree key. Ascendancy passives remain shared, and implicit start nodes are omitted.
Missing IDs, unavailable passives, and locked nodes fail export rather than losing
allocations silently. Turning off the UI toggle leaves the export unchanged.

The mobile export dialog downloads the file and links to GGG's account upload
page. It does not sign in or upload on the user's behalf.

## Not implemented

Gear/skill-gem weapon-set binding, DPS/stat calculation, automatic tree
optimization, and user-configurable point totals.

## Verification

Run `npm test` for allocation, pathing, budget, history, sharing, persistence,
and bundled-export compatibility regressions. Renderer changes also need desktop
and touch checks for preview/commit, cascade removal, pan/zoom, and long-press.
