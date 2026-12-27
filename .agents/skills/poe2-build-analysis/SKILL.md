---
name: poe2-build-analysis
description: Analyze Path of Exile 2 builds and damage mechanics. Use for build advice, DPS estimates, and comparisons of passives, skills, supports, gem quality, or ailment interactions.
---

# Analyze a PoE 2 build

Identify the target patch, character, and goal. Follow the
[project source guidance](../../../AGENTS.md#poe-2-sources). Use the build's
tree version when reading passives. The [gem catalogue](../../../docs/gems.md)
has its own patch and displays unmodified values. Verify that the relevant
gem, equipment, and ascendancy effects apply to the requested build.

Compare options against the same target and assumptions. State any missing
inputs that materially affect the result. Use a range or a break-even point
when the available data cannot support a single DPS figure.

## Damage components and mitigation

- Resolve [damage conversion](https://poe2db.tw/us/Damage_Conversion) inherent
  to the skill first, then conversion from other sources. For **gain as extra**,
  use the source damage at the relevant step. Gains from the same base into
  the same damage type at that step add together. For example, 30% and 25%
  gained as extra fire give 55% of that base as extra fire.
- Apply damage-type modifiers to the resulting type. For each component,
  add applicable **increased** modifiers and subtract **reduced** modifiers
  in the same calculation. Multiply independent **more** and **less**
  modifiers separately. Two 20% increases give ×1.40, while two independent
  20% more modifiers give ×1.44.
- [Exposure](https://poe2db.tw/us/Exposure) and resistance-lowering curses
  stack and can each reduce resistance below 0%. By default, only the
  strongest Exposure for each element applies.
- Apply [resistance penetration](https://poe2db.tw/us/Keywords) afterward
  to hits only. By default, it treats positive resistance as low as 0% and
  leaves zero or negative resistance unchanged. Penetration does not increase
  ailment damage.

## Gem quality and hit count

- Use **normal gem quality** by default. Verify the quality amount and the
  affected component. A bonus to a minion's command does not automatically
  apply to its regular attacks. Count alternate or additional quality effects
  only when their requirements are met. In 1.0, the
  [Advanced Thaumaturgy](https://poe2db.tw/us/Advanced_Thaumaturgy) bonuses
  require the Gemling Legionnaire ascendancy passive.
- Some skills can **shotgun** through multiple direct hits or overlapping
  explosions from one use. By default, [projectiles](https://poe2db.tw/us/Keywords)
  fired simultaneously from one source can score only one direct hit per
  target. Check each skill's exceptions and explosion limits. Crossbow
  projectiles can hit the same target, and merging fragments can combine
  their damage into a single hit.
- For single-target hit DPS, multiply average damage per hit by expected
  hits per use and sustained uses per second for each component. Account
  for spread, area of effect, target size, movement, and reloads where
  relevant. Treat full overlap as a best case.

## Ignite and Flammability

- Ignite counts as one elemental ailment. [Flammability](https://poe2db.tw/us/Flammability)
  stacks and is a debuff, separate from Ignite. In 1.0, hits roll a chance
  to ignite using total Flammability including the current hit's contribution.
  Non-hit effects that ignite as if they had hit, such as
  [Ignited Ground](https://poe2db.tw/us/Ignited_Ground), require 50% total
  Flammability on the target.
- An enemy can have multiple [Ignites](https://www.poe2wiki.net/wiki/Ignite)
  at once. Each expires independently. By default, only the strongest active
  Ignite deals damage. Estimate uptime separately from hit frequency.
- “Ignites deal damage faster” raises the damage rate and shortens the time
  to deal the same total damage. It does not speed up application. Verify
  how “faster” and “more rapidly” stack for the patch before combining them.
  For example, [GGG changed Incendiary Shot's wording in 1.0](https://pathofexile2.com/community/post/683).
