---
name: poe2-meta-research
description: Research PoE 2 league builds, prioritise guide topics and design or refresh interactive examples for poe2planner.app using poe.ninja, Search Console and verified game mechanics.
---

# Research PoE 2 builds for the planner

Use poe.ninja to see what people play, Search Console to find questions players
bring to the site, and the planner to give them an interactive answer.

## Choose a question

- Identify the league, patch, date, progression stage and decision the reader
  needs to make. Use [poe.ninja’s PoE 2 builds](https://poe.ninja/poe2/builds)
  and select the relevant league. Record the snapshot, filters, character count
  and denominator for any percentages. Compare early snapshots or SSF when
  accessibility matters. Ladder characters skew towards developed builds.
- For guide planning, use the connected Search Console property for
  poe2planner.app. Check the latest available date, page totals and related
  query variants separately. Query rows are incomplete. Keep private metrics
  out of public pages. If unavailable, flag the gap and continue with public
  evidence. Look for concrete player questions on Reddit and GGG’s forums.
- Prefer a topic where the planner can demonstrate a decision. Separate
  measured demand, observed popularity and your recommendation.

## Verify the build

Inspect individual public characters or a dated author walkthrough for the
actual setup. Skills can overlap in the main skill filter. An unlock or item
does not prove a player uses a particular swap. For weapon sets, establish
each set’s gear, assigned skills, passive branch, mastery and reason to switch.
Label adaptations and gaps. Avoid inferring the rotation from aggregate counts.

Follow [project sources](../../../AGENTS.md#poe-2-sources) and use
[poe2-build-analysis](../poe2-build-analysis/SKILL.md) for recommendations.
Verify prerequisites, charge generation and spending, supports, attribute and
item requirements, and patch changes. Separate levelling choices from expensive
endgame dependencies. Cite primary mechanics and link the build evidence.

## Make the example usable

When creating a guide, build an original versioned example around the decision.
Use the repository’s share encoder and [weapon set rules](../../../docs/weapon-set-support.md).
Explain in-game setup that links cannot carry, plus any export limitations.
Reopen the encoded build through the real loader and compare the restored
class, paths, budgets, masteries and gems against the plan. Check the guide’s
links in the browser and cover meaningful failure modes with regression tests.
Keep dated evidence and refresh notes separate from evergreen instructions.
