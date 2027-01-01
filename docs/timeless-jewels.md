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
Turquoise rings mark changes, pale rings show targets and gold double
rings mark finder matches. Only the preview draws replacement emblems over
the tree. Text identifies each roll.

### Artwork and provenance

The winged lodestar and horned eye in `public/jewels/` are original SVG
illustrations drawn for this planner. The 66 notable and eight keystone
silhouettes in `src/jewels/emblems.ts` are original paths keyed by English
effect name. They use no third-party image files or game sprite extractions.
The panel and tree render them with the same painter. Each shape has a
unique texture key, so repeats reuse a texture within the current scene.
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
Darkness. It excludes external modifiers, item-specific desecrated stats
and forced notable overrides. The item parser reads only seed and leader.

## Compare sockets for an owned jewel

**Find best socket** fixes the seed and leader. Filter by a replacement name
or stat, or leave the field blank to include all rolled notables. Each socket
uses the planner's Main allocation proposal, even in weapon-set mode.
The path calculation runs in short slices and is reused while filtering.
Counts distinguish existing allocated matches in Main plus the active set,
matches that the socket route itself adds, and remaining matches nearby.
Main and ascendancy point deltas cover only the path to the socket.
Over-budget routes and unreachable sockets appear after usable candidates.

Within each group prefer allocated matches, then an already allocated socket.
With a filter, break ties by matches along the route, cost and total matches.
Comma-separated terms match any listed effect and each node counts once.
Without one, prefer cheaper routes before total coverage. Ties use socket
labels. Rank by notable coverage only. Evaluate keystones, Tribute, and bonuses
lost on replaced passives in the resulting preview before saving.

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

Trade links use exact seed alternatives with a minimum of one matching
filter. Batches start at the selected seed and include up to nine numbers
for one leader. Any leader includes up to three Heroic Tragedy seeds or two Undying Hate seeds. Review the [stat IDs](https://www.pathofexile.com/api/trade2/data/stats)
and [league list](https://www.pathofexile.com/api/trade2/data/leagues)
in `src/jewels/trade.ts` when updating leagues. No trades are executed.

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
