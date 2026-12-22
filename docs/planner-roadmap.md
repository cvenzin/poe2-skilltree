# Planner implementation roadmap

Proposed work, in delivery order. Start with small improvements that can ship
independently. Let players discover locked nodes early. Leave changes to saved
builds and automatic point spending until the corresponding previews are proven.

The first release covers steps 1–3. Each numbered step is a reviewable outcome.
Split larger steps into smaller changes in the order shown. The phases describe
delivery order, so independent work can ship when ready.

## 1. Quick improvements

Implemented. See [search filters and camera](node-interaction.md#search-filters-and-camera)
and [class-specific starting regions](passive-tree-effects.md#variant-skills-and-starting-regions-in-100).

1. **Search camera preference.** Keep automatic framing as the default. Add
   manual framing and focus on selection beside search. Remember the preference
   locally. Manual mode never moves the camera, including on clear. In focus
   mode, only explicit result navigation moves it. Check typing, clearing,
   allocating with an active query and reduced motion.
2. **Adapt starting passives automatically.** Show the selected class's icons,
   names and stats without extra indicators or tooltip notes. Preserve the
   original allocation keys. Check two classes sharing a starting area.
3. **Search by node type.** Add keystone, notable, jewel socket, anoint-only
   and allocated filters. Offer visible shortcuts and typed aliases. Keep
   literal searches available for names containing these words. Recompute
   allocated results after edits, undo and redo.

**Release check** — Existing builds, allocation, touch gestures and shared links
behave as before. No new build fields or permanent panels.

## 2. Search and discovery

Complete. See [search and phone navigation](node-interaction.md#search-filters-and-camera).

4. **Combine search terms.** Match words in any order across names, stats and
   variant text. Add exact phrases, exclusions and common aliases such as
   `es` and `crit`. Preserve accent handling and exact-name priority.
   Test `mana stealth`, `fire -spell` and quoted names.
5. **Navigate results on a phone.** Add previous, next, result count, overview
   and clear to a compact bar that survives keyboard dismissal and toolbar
   collapse. Stepping inspects a result without spending points. Reuse keyboard
   navigation and keep controls clear of the tooltip and the user's finger.
6. **Skipped.** Leave tooltip highlighting, variant explanations, spelling
   suggestions and regex search out of this release.

## 3. Show locked passives before spending points

Implemented. See [locked passives](node-interaction.md#locked-passives) and
[Warband previews](node-interaction.md#ascendancy-variants-in-100).

7. **Separate visibility from eligibility.** Start with tests for hidden, visible
   but locked, and available nodes. Use the same visibility decision for canvas
   nodes, edges, hit testing, search and inspection. Keep unsatisfied constraints
   in path blocking, radius eligibility, cascade removal and import validation.
   [Pathing](../src/interaction/pathingContext.ts) tracks locks separately from
   [visibility](../src/interaction/passiveVisibility.ts).
8. **Reveal ordinary gated nodes.** Draw them dimmed with dotted connections.
   Restore contrast on focus, hover or tap. Show missing prerequisites, links
   to inspect them and an “Unlocks” list on the parent. Include them in normal
   search and a dedicated `hidden` filter. Until phase 6, players can inspect
   and follow the prerequisites manually. Never offer an invalid allocation.
9. **Reveal Sacred Unity.** Use the same presentation for Spirit Walker. Show
   progress through all three prerequisites and explain that the node itself
   is free. Test unlocking, refunding a prerequisite and switching ascendancy.
10. **Preview Oracle.** Selecting Oracle reveals its exclusive passives. Add
    `oracle` and `oracle notable` searches and a highlight action from The Unseen
    Path. Default to dimmed previews with one Oracle-only hide option inside
    search settings. Hide preserves allocated nodes and connections. Explicit Oracle searches temporarily
    reveal matches. Check readability alongside weapon sets and search rings.
11. **Preview Lessons in War.** List the four associated passives per Warband
    in the chooser first. Then preview one Warband at a time on the tree.
    The three groups share positions. Cancel restores the current branch.
    Only an explicit choice can apply the existing replacement and refund flow.

### Visibility checks for the bundled 1.0.0 tree

| Selection | Expected before allocating prerequisites |
| --- | --- |
| Any class | 15 ordinary gated nodes, including 9 notables. Follow Oath of the Brotherhood → Teachings of the Brotherhood → Commandments of Silence. |
| Druid without Oracle, or another class | No Oracle-only results, edges or touch targets. |
| Oracle | 176 exclusive passives, including 42 notables. Exclude 21 mastery entries. |
| Spirit Walker | Sacred Unity shows which requirements are met. |
| Master at Arms | Three choices with four passives each. At most one group occupies the four slots. |

Use these counts as regression fixtures. Derive membership and prerequisites
from each selected export. Verify older trees separately. Anoint-only nodes
remain inspection-only. No phase 3 preview changes the build or history.

## 4. Compare options without changing the build

12. **Improve weapon-set readability.** Add a view selector independent of the
    editing mode. Dim inactive branches while keeping shared paths visible.
    Add distinct patterns, set indicators and a colour-blind-friendly palette.
    Check Set 3 and overlapping search, preview and removal highlights.
13. **Pin and compare nodes.** Extend the separate inspector with pinning and
    two-node comparison. Keep ordinary hover passive. Add on-demand keyword
    explanations and source links using verified, version-appropriate text.
14. **Find similar passives.** Start with a stat action that searches for the
    same modifier. Add related modifiers, nearby and unallocated filters, then
    point distances where a valid route exists. Label unavailable routes.
15. **Compare class starts and patches.** Preview another class's starting
    effects without changing class or camera. For patch comparison, start
    with changes to the current build. Then add full-tree filters for added,
    removed, moved, changed and reconnected nodes, old/new stats and changes
    to jewel coverage. Keep search readable and dispose of comparison assets.
16. **Summarize passive bonuses.** Start with attributes and verified additive
    modifiers. Link totals back to contributing nodes. Add per-set totals and
    path-preview differences. Keep conditions and unsupported modifiers visible
    separately. Validate scaling, overrides, free nodes and variants. Limit
    scope to passive contributions, without inferring character DPS or gear.

## 5. Save planning intent and share progress

17. **Share a view.** Link to a versioned node or query with the relevant class
    and ascendancy. Opening a view must preserve the user's active build.
    Keep old build hashes working and test links on desktop and mobile.
18. **Save bookmarks and notes.** Start with session-only favourites, targets
    and next destinations. Add a list, remaining cost where known and short
    notes. Then persist optional fields with build descriptions. Test
    duplication, patch copies, missing nodes, link size and legacy saves.
19. **Compare builds and save checkpoints.** Compare two existing builds
    read-only first. Then save named progression snapshots and share stages.
    Preview restoration before replacing active allocations. Provide explicit
    device transfer and backup. Add external imports one format at a time,
    with a compatibility report and a separate draft for each import.

## 6. Plan and apply routes safely

20. **Plan prerequisites without committing.** Extend the existing
    [edit proposal](../src/interaction/nodeActions.ts) to include required
    nodes and travel in legal order. Start with the Brotherhood chain, then
    multi-parent gates such as Master of the Arena. Deduplicate shared paths,
    detect cycles and explain unreachable targets. Test previews against
    manual allocations before enabling any automatic spending.
21. **Apply ordinary gated paths.** Show the complete route and cost. Apply
    the reviewed proposal as one undoable edit. Revalidate at commit and
    cancel stale proposals. Check partial prerequisites, attribute choices,
    refunds, disconnected branches and every weapon-set budget.
22. **Handle ascendancy investments.** Show passive, specialization and
    ascendancy costs separately. Require explicit confirmation before spending
    additional ascendancy points. Keep ascendancy purchases in Main. Test
    The Unseen Path, Sacred Unity and Warband replacement independently.
    Never switch ascendancy or Warband implicitly.
23. **Connect multiple targets.** Use saved targets from step 18. Suggest
    routes, show the additional cost and allow review before applying.
    Preserve existing allocations. Measure responsiveness on large trees.
24. **Optimize existing builds last.** Make replacement a separate action.
    Preserve pinned travel nodes, chosen attributes, variants and set ownership.
    Show every addition, removal, changed bonus and net point saving. Offer
    alternatives without claiming a guaranteed optimum. Reject invalid plans
    without changing history. Apply accepted changes in a single undo step.

## Verification for each implementation change

- Add focused Vitest regressions, then run `npm test`, `npm run build` and
  `npm run lint`. Record passed, failed, skipped or blocked for each check.
- Follow [the project's preview procedure](../AGENTS.md) for affected desktop,
  keyboard and mobile flows. Check console and asset failures. For rendering,
  check idle behavior, class/version switches and cleanup. For persistence,
  check reload, legacy saves, old links and round-trips.
- For routing, compare preview and commit, then test cascade removal, separate
  budgets, invalid edits, undo/redo and exports. Verify patch-specific mechanics
  before changing any existing rules.
- Update [interaction](node-interaction.md), [passive effects](passive-tree-effects.md),
  [weapon sets](weapon-set-support.md) and [build library](build-library.md)
  documentation as each supported behavior ships.
