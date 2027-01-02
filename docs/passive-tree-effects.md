# Passive effects on tree planning

The bundled GGG exports remain unchanged. Allocation rules and derived tooltip
values use these adapters for the bundled 0.5.x and 1.0.x trees.

[Timeless jewels](timeless-jewels.md) adds a derived layer for 1.0.1 only.
Undying Hate adds Tribute to attribute nodes and replaces small passives.
The tooltip compares replacements to the original effects. Search uses the
replacement name and stats when the socket is allocated in Main. Graph edges
and passive point costs stay unchanged.

## Variant skills and starting regions in 1.0.x

For each `isMultipleChoiceVariant` skill, the normalizer resolves
`variantEffects` against `skillOverrides`. Each effect becomes a positionless
option with its upstream skill key. The existing multiple-choice rules charge
one point for the chosen option and keep the parent free. Path Seeker restores
the two alternate starts and their four-point bonuses in 1.0.0. In 1.0.1 the
export supplies both options as positioned nodes with the same keys, exits
and bonuses. Lessons in War uses
the chosen effect as the gate for four warband skills. Four overlapping blank
slots are excluded from search, rendering and allocation.

The 19 disconnected `QuestFlagRewardPassive` records in 1.0.1 appear on the
class circle. Normalization stores them in `campaignRewards` before expanding
ordinary variants. The seven selectable rewards use the original effect IDs.
All rewards remain outside the passive graph, budgets, weapon sets and jewel
calculations. The planner records manual selections, without simulating character
stats or reading quest completion. [PoE2DB](https://poe2db.tw/us/Quest) supplies
location guidance. GGG supplies the positions and stats but leaves the icon
fields empty. The renderer loads `public/campaign-rewards.json` and its WebP
only for trees with rewards. The sheet contains the game's reward icons,
background and gold highlight, plus three Expedition boon item textures
(© Grinding Gear Games, Steam build 27775983). Uncollected boons use dimmed
item art. The altar, Venom Draught and Goddess of Justice have separate
textures for each choice. The passive atlas supplies fallback icons during
loading or on failure. Hit areas and search targets stay the same.

The current class's `overridePairs` control starting-region icons, names and
stats while allocation uses the original graph keys. Two Druid pairs refer
to absent base nodes (19680 and 55194) and are skipped.

## Free ascendancy skills and unlocks

`TreeNode.isFree` makes a skill cost zero points while retaining its normal
connectivity and prerequisite checks. This applies to Sanguimancy, Smith's
Masterwork, Sacred Unity and the seven Weapon Mastery options attached to
Manifold Master. The planner allows one mastery per set, with up to three
distinct choices. See [weapon sets](weapon-set-support.md#master-at-arms-in-100).
The same budget counter validates edits, imports
and in-game exports, allowing eight paid ascendancy points alongside a free skill.

Sacred Unity requires Vivid Stampede, Wild Protector and Primal Bounty.
[Locked passive previews](node-interaction.md#locked-passives) let players
inspect prerequisites before allocating. Pathing, radius eligibility, refunds
and imports still use the full unlock constraints. The selected ascendancy
limits previews and switching ascendancy removes the old overlay registrations.

## Entwined Realities and radius previews

Allocation, cascade retention and the Oracle keystone hover ring use the same
patch-specific distance. Jewel previews still show three sizes in world units.

| Tree | Small | Medium | Large | Entwined Realities |
| --- | ---: | ---: | ---: | ---: |
| 0.5.x | 1200 | 1380 | 1560 | 1380 |
| 1.0.0 | 840 | 966 | 1092 | 966 |
| 1.0.1 | 840 | 966 | 1092 | 1260 |

[GGG's 1.0.1 notes](https://pathofexile2.com/community/post/24252) and
[PoE2DB](https://poe2db.tw/us/Entwined_Realities) change Entwined Realities
to Very Large. The planner estimates 1260 world units using the
[Very Large base radius](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/dev/src/Modules/Data.lua)
of 1500 × 1.2 × 0.7. The export's `keystonesInRadius` entries still stop at
Medium. The wiki's [Entwined Realities](https://www.poe2wiki.net/wiki/Entwined_Realities)
page still described Medium on December 24, 2026.

[GGG's 1.0.0 patch notes](https://pathofexile2.com/community/post/683)
reduce jewel radii by 30%. Applying the same Medium change to Entwined
Realities is supported by the export's `keystonesInRadius` distances. The
farthest listed pair is 964.66 units apart. The nearest ungated ordinary
passive without a listed keystone is 966.48 units from its closest keystone.
The Oracle boundary has not been measured in the game client.

Sources checked on 2026-10-31:

- Path of Building PoE 2's [radius table and conversion](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/dev/src/Modules/Data.lua)
  and [exported game distance multiplier](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/dev/src/Data/Misc.lua).
- Its [Entwined Realities adapter](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/dev/src/Modules/ModParser.lua)
  applies Medium radius to normal and notable passives. Jewel sockets,
  ascendancies, keystones, masteries, class starts, instilling-only skills and
  constraint-locked nodes are excluded from disconnected allocation.
- The bundled GGG exports' `keystonesInRadius` entries fit inside 1380 world
  units. They list only one keystone per node, even when circles overlap, so
  they are a cross-check rather than a complete allocation lookup.

Only keystones connected to the class tree grant radius access. Disconnected
radius allocations survive individually and cannot act as starting points for
paths beyond the radius or sustain their own keystone.

Removing an anchor or Entwined Realities revalidates shared and all weapon-set
branches. Ordinary paths can preserve nodes that have an independent connection.

## Derived tooltip values

`src/interaction/passiveEffects.ts` derives tooltip values without changing
upstream data, allocation, IDs or build serialization.

- Allocated Titan Hulking Form scales small main-tree passive magnitudes by
  1.5. Attribute travel nodes, ascendancy skills, notables and keystones are
  excluded. Integer magnitudes truncate; life regeneration percentages retain
  two decimals. Damage ranges scale both endpoints; condition distances and
  additional-projectile counts are unchanged. Sword Range in 1.0.0 retains
  one decimal place, matching the exported precision. Its in-game rounding
  under Hulking Form is unverified. The adapter handles the stat
  forms present in the bundled exports and needs review when new forms arrive.
- Allocated Smith's Masterwork shows its current +200 Armour bonus per
  allocated adjacent notable, alongside the original rule text.

See the wiki's [Hulking Form mechanics](https://www.poe2wiki.net/wiki/Hulking_Form)
and Path of Building PoE 2's [passive scaling](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/dev/src/Modules/CalcSetup.lua)
and [rounding](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/dev/src/Classes/ModStore.lua).
These are passive tooltip adjustments; gear effects and character-wide stat
totals remain outside the planner's scope.
