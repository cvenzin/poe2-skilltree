# Timeless Jewels on 1.0.1

The [player guide](../guides/timeless-jewels/index.html) walks through Heroic
Tragedy seeds 955 and 377 and Undying Hate seed 79. Guide links open a
temporary preview. The calculator and saved jewel effects are exclusive to
tree 1.0.1. Older builds must first be copied to 1.0.1. Review the data and
fixtures before changing `JEWEL_VERSION` in `src/jewels/plan.ts`.

## Preview and save

Open **Timeless jewels** beside Skills. On phones (up to 640px wide), the
sheet opens directly in **Preview**. Paste the item, enter its seed or try
the example. **More** (•••) contains the guide, **Trade**, **Share jewel**
and removal of a saved plan when available. The arrow returns to Preview.

On desktop, the first visit offers **I have a jewel**
or **Find a jewel with specific effects**. A local preference remembers only
that the introduction was seen. Revisit with **Choose a goal** when the seed
is blank. Saved plans and shared previews bypass the introduction.

The initial socket comes from the
saved plan, selected socket search result, first shared socket or the guide
example near Lasting Trauma, in that order. Choose a jewel in the panel
header or paste English item text to switch automatically. Each leader
belongs to a single family. This keeps existing Heroic Tragedy saves valid. Select another socket on the tree or
by nearby notable and node key. The radius fits beside the panel on desktop
and above the sheet on mobile. Expand a row to locate the original passive.
The optional socket map plots ordinary sockets in tree coordinates and
distinguishes allocated sockets. Confirm with **Use socket**. Seed arrows step
by one or through the selected result group. **Share jewel** copies only
the 1.0.1 preview, separate from the [build link](build-library.md).
Heroic Tragedy uses blue runes and Undying Hate uses green runes.
The thin line along the outer edge marks the exact
radius. Pale rings show targets and gold double rings mark finder matches.
Only the preview draws replacement emblems over the tree. Text identifies
each roll.

### Artwork and provenance

The build menu pairs [Heroic Tragedy](https://poe2db.tw/us/Heroic_Tragedy)
at the top left with [Undying Hate](https://poe2db.tw/us/Undying_Hate) at
the bottom right. Saving a jewel shows just its icon beside the seed.
The two WebP files in `public/jewels/` are item artwork © Grinding Gear
Games, sourced from PoE2DB. The **I have a jewel** card and panel header
use the same artwork.

The tree keeps the gold `JewelFrameAllocated` from the
[1.0.1 export](tree-imports.md#101) visible while the socket loads. The
six lossless WebPs in `public/jewels/tree/` come from Path of Exile 2
Steam build 27775983, © Grinding Gear Games. The source textures are
under `Art/2DArt/UIImages/InGame/`. The game tables `PassiveJewelUniqueArt`
and `PassiveJewelRadiiArt` identify the socket and radius artwork.

| File | Source texture |
| --- | --- |
| heroic-tragedy | PassiveSkillScreenJewelSocketActiveExpeditionJewel |
| undying-hate | PassiveSkillScreenJewelSocketActiveAbyssJewel (4K) |
| abyss-halo | Abyss/AbyssActivePatternKeystone (4K) |
| abyss-ring | Abyss/AbyssPassiveSkillScreenJewelCircle1 (4K) |
| kalguur-ring-1, kalguur-ring-2 | PassiveSkillScreenKalguuranJewelCircle1 and 2 |

The tree loads each texture on demand. Heroic Tragedy combines two
Kalguuran layers. Undying Hate uses the same Abyss circle in both
radius slots. The planner offsets the second layer by a quarter turn
to stagger the runes along the same boundary. For the static halo, the
renderer draws the same texture twice with additive blending and a
green tint on the second pass to match the in-game close-up. The halo
stays visible on an active socket when the radius is hidden. A dormant
plan shows a dim socket without a halo.

The eight WebP files in `public/jewels/effects/` are keystone artwork
© Grinding Gear Games, downloaded unchanged from
[PoE2DB](https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/passives/KalguuranStrKeystone.webp).
Each filename follows the source path under `Art/2DArt/SkillIcons/passives/`.
The mappings in `src/jewels/emblems.ts` match the two item pages above
and the 1.0.1 [alternate passive data](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/9d981c8b27698ed06b5815693a1ec5e5b85d35ee/src/Data/TimelessJewelData/LegionPassives.lua).
The game uses three images per family for the 37 Kalguuran and 29 Abyssal
notables. To make different rolls easy to distinguish, the panel and tree
use the planner’s 66 distinct notable silhouettes alongside the eight game
keystone images. The preview caches one texture per icon per scene.
Tribute and desecrated overrides retain their separate planner symbols.

The radius is static.
Ordinary hovers reuse the overlay. Outside preview, hovering a socket
or an eligible Entwined keystone updates its radius.
The opening cards show the selected family and the finder's two-copy
example. Their accessible descriptions contain the instructions and example.

The preview is read-only. Closing it restores the saved effects. Saving costs
no passive points. The socket must be allocated in Main for the jewel to be
active outside the preview. Refunding the socket or resetting allocations
leaves the plan dormant. Remove the jewel in the panel to delete it.
The in-game export contains a link to the plan. It does not equip an item.
The calculator displays changes to text and search results. It does not
simulate character stats or modify the underlying tree or its pathing rules.

## Undying Hate and Tribute

Use type 7 and revision 1. The 29 eligible notables have weight 100 each.
Skip Buried Animosity entirely because its weight is zero. The five leaders
map to the [Abyssal keystones](https://poe2db.tw/us/Undying_Hate).
Ordinary small nodes become +5 Tribute. Generic attribute nodes retain their
bonuses and add +3 Tribute. To keep the tree readable, the rings and change
list focus on notables and keystones. Inspect other passives on the tree
or expand the Tribute row to see the breakdown for Main plus the current set.
The estimate applies the 20% increases from allocated copies of Disciple of
Darkness after adding Tribute from attribute modifiers. External sources of
Tribute are excluded. Pasting English item text reads up to four desecrated
modifiers. The Tribute disclosure lists them. Inspect the passives
for their combined stats. A green eye marks a desecrated notable. Its text
includes Tribute thresholds, which are not simulated as character stats.

**Tribute → Edit modifiers** edits the preview directly. Offer the five attribute
and thirteen small-passive options with their legal rolls and the two ordered
notable slots. Changing a bonus starts at its minimum roll. Removing the first
notable promotes the second. Clearing all slots restores the base preview.
Editing resets the trade minimums and refreshes highlights for a finder group.
Only saving commits edits to the build.

A socket change retains the modifiers and recalculates placement. Typing or
stepping to a seed, accepting a finder result or switching family clears them.
A temporary finder trial ignores the modifiers and Back restores them.
The seed finder uses base rolls only. Trade can filter numeric modifiers.

The [reveal order](https://www.poe2wiki.net/wiki/Undying_Hate#Desecrated_modifiers)
is one attribute bonus, one small-passive bonus, then two notable replacements.
The [1.0.1 modifier data](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/9d981c8b27698ed06b5815693a1ec5e5b85d35ee/src/Data/ModVeiled.lua)
uses separate `historic_abyss_jewel_1` and `historic_abyss_jewel_2` pools for
the first two rolls. Enforce these capacities on paste, restore and link
import. Keep partial previews, including older links with just the notables.
Preserve the order of the two replacements. Reject an unknown Conquered line
or an overfilled pool instead of dropping individual rolls.

### Reproducing desecrated placements

The 18 additive modifiers follow [PoE2DB](https://poe2db.tw/us/Undying_Hate).
The 25 notable overrides use the order, hashes, stats and original passive
stat inputs from the 1.0.1 [LegionPassives.lua](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/9d981c8b27698ed06b5815693a1ec5e5b85d35ee/src/Data/TimelessJewelData/LegionPassives.lua).
Download that file and run `node scripts/gen-desecration.mjs path/to/LegionPassives.lua`
from the project root. The generator verifies the file digest and combines
the data with the local GGG export. Review the digest, radius, stat inputs,
stable link codes and fixtures before updating.

For each socket, precompute the stat sum and skill IDs in single-precision
distance order with group and within-group order breaking ties. Use all
eligible positions before filtering out unavailable passives. Only visible,
unlocked positions can receive a displayed or ranked effect. The first
override determines the random draw and the second determines an offset.
See [Path of Building’s implementation](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/9d981c8b27698ed06b5815693a1ec5e5b85d35ee/src/Modules/TimelessJewel.lua),
[reference cases](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/9d981c8b27698ed06b5815693a1ec5e5b85d35ee/spec/System/TestTimelessJewel_spec.lua)
and [license](../public/pob-license.txt). Tests in `tests/desecration.test.ts`
cover these placements and item round-trips.

## Compare sockets for an owned jewel

**Find best socket** fixes the seed and leader. Filter by a replacement name
or stat, or leave the field blank to include all rolled notables. Each socket
uses the planner's Main allocation proposal, even in weapon-set mode.
For pasted Undying Hate modifiers, the filter and counts use final rolls
including the item's overrides. Cards show Tribute from current allocations
without adding hypothetical route passives.
The path calculation runs in short slices and is reused while filtering.
Counts distinguish existing allocated matches in Main plus the active set,
matches that the socket route itself adds, and remaining matches nearby.
Main and ascendancy point deltas cover only the path to the socket.
Over-budget routes and unreachable sockets appear after usable candidates.

**Allocated first** is the default. Within each group prefer allocated matches,
then an already allocated socket.
With a filter, break ties by matches along the route, cost and total matches.
Comma-separated terms match any listed effect and each node counts once.
Without one, prefer cheaper routes before total coverage. Ties use socket
labels. Rank by notable coverage only. Evaluate keystones, Tribute, and bonuses
lost on replaced passives in the resulting preview before saving.

**Most copies** compares identical final rolls after applying the filter.
Show one notable per socket, breaking equal counts by allocated copies, then
copies on the route and then name. Keep the same route tiers, sort each by
copy count before the usual tie breakers, and highlight all copies of the
chosen notable. The sort persists during the session until the family changes.

## Finder

On desktop, **Find seeds** keeps the filters and search box above a scrolling
list. Expand an effect or a group of matches to choose a quantity and
**Require** or **Exclude**. Add more rules from the list or run the search.
Results take the place of the list until you type another search.
For **Exact position**, select the replacement directly.

On phones choose **Find seeds → Add effect**. The taller sheet keeps
search visible while the list scrolls. Tap an effect or a group of search
matches, then choose the quantity and **Require**, or **Exclude**.
The sheet returns to the rules and leaves room to inspect the tree.
Open **Filters** for socket scope, **Exact position** and the allocated
nodes filter. An exact position needs only a tap on the desired replacement.
Back or Escape cancels the picker without adding a rule.

A Web Worker checks 100 through 8,000 for Heroic Tragedy and 79 through
30,977 for Undying Hate, inclusive. Search a single
socket, all allocated sockets, or all 60 ordinary sockets. The separate
allocated-nodes filter applies to both requirements and exclusions, counting
shared passives plus the selected weapon set. Locked passives are omitted.
On touch, tap a transformed notable to read its roll, then choose **Find
seeds for this position** to search there. A mouse click opens the picker
directly. You can also select an in-range notable from an expanded row or via
**Exact position** to require a particular replacement there. The finder
limits the search to that socket and clears positions on a socket change.
The two Scorched Earth targets on Steadfast Resolve and Colossal Shield
at socket 45196 give 22 results, including 377. The picker percentages
use each notable's share of the total eligible weight for its family.
The worker enumerates all seeds to count actual matches.
Only eligible single-socket exact targets run automatically after 200 ms.
Changes cancel superseded work. Generic, allocated-socket and all-socket
searches require explicit submission. The first seed of the highest-ranked
group appears as a temporary trial on the tree. Back restores the original
preview, View seed accepts a number for inspection, and only Save or Replace
changes the build. The grid renders at most eight numbers per page.

Each general requirement specifies a minimum count of any notable in that rule.
A count of zero excludes every notable in that rule. Overlapping rules can
be satisfied by the same passive. Results count each matching node once,
then group by socket, total hits and allocated hits. Groups with more
allocated hits appear first. The leader determines the keystone independently.

## Trade filters

Both jewel families use **Instant Buyout and In Person** (`status.option = "available"`)
for single seeds, batches and Any leader searches.
Trade links use exact seed alternatives with a minimum of one matching
filter. Batches start at the selected seed and include up to nine numbers
for one leader. Any leader includes up to three Heroic Tragedy seeds or two Undying Hate seeds. Review the [stat IDs](https://www.pathofexile.com/api/trade2/data/stats)
and [league list](https://www.pathofexile.com/api/trade2/data/leagues)
in `src/jewels/trade.ts` when updating leagues. No trades are executed.

The batch arrows partition the selected result group before and after the
preview seed. Either end may contain a short batch. Navigation changes only
the batch link. Choosing a seed or toggling Any leader resets the starting
point. Switching layouts or closing More keeps the current batch.
**Copy all seeds** copies the whole group in order, separated by commas,
with a selectable field if clipboard access fails.

For Undying Hate, **Trade → Desecrated modifiers** accepts one attribute
minimum, one small-passive minimum and a modifier count from one to four.
Hide a group once selected and offer it again when its filter is removed. The 18 additive filters use GGG's `desecrated.stat_*` IDs and the
same roll ranges as the item parser. **Modifier count** uses
`pseudo.pseudo_number_of_desecrated_mods`. Send all minimums in a separate
`and` group so no modifier can satisfy a seed alternative. The same filters
apply to individual seeds, batches and Any leader.

Pasted, saved and shared items prefill additive minimums. Items with three
or four rolls also prefill the count minimum. Named notable
overrides have no trade filter. List them in a reminder to check the item.
Filter edits belong to the open panel and never affect the preview, the
finder, saved builds or shared links. Opening a different item resets the
minimums. Closing More on a phone preserves them for the current session.

## Calculation and sources

The in-repo TypeScript implementation follows the
[community description and ordered weights](https://github.com/FrZRyZe/poe2-timeless-jewels).
See also the [Path of Building discussion](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/pull/3194)
and the [Kalguuran and Abyssal game data](https://github.com/vaisest/PathOfBuilding-PoE2/blob/timeless-finder/src/Data/TimelessJewelData/LegionPassives.lua)
for names and English stats. Game data belongs to Grinding Gear Games.
The calculation is community research. GGG supplies the [bundled tree data](https://github.com/grindinggear/poe2-skilltree-export).

- Use the original zero-based index in `jewelSlots`, including omitted
  special slots. Never use the position in the alphabetized selector.
- Both jewels have the same [base radius](https://poe2db.tw/us/Heroic_Tragedy). The radius in tree
  coordinates is 1,500 × 1.2 × 0.7 = 1,260 on the supported
  [release tree](https://pathofexile2.com/community/post/683).
- Seed the game variant of TinyMT32 with the visible number, faction,
  slot parameters and socket index. Use the resulting hidden seed and
  each passive's skill ID for a fresh weighted draw in game data order.
  Keep the 37 Kalguuran and 29 Abyssal rows in that order. Only sort UI copies.
- Recheck the radius, indices, keystones and replacement table before
  supporting another patch. Regression examples live in `tests/jewels.test.ts`.
