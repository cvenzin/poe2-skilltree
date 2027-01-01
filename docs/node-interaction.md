# Tree interaction design

The tree is the primary place to inspect and edit a build. Keep node details
compact, make the effect of an edit visible before it happens, and leave room
for the tree. Input behavior follows the pointer being used: a mouse on a
phone-sized screen uses desktop interactions, and touch on a larger screen
uses mobile interactions.

While [Timeless jewels](timeless-jewels.md) is open on 1.0.1, a click or tap selects
an ordinary socket. With a seed or a finder preview, tapping a transformed
notable keeps its tooltip open and the sheet in its current position.
Touching the tree ends numeric seed entry without clearing the seed.
Tap the seed field again to resume editing.
The tree tooltip marks the original stats of a replaced passive with a muted
strikethrough. Additive Tribute leaves the original attribute bonus active.
**Find seeds for this position** opens the replacement picker from the tooltip.
Mouse clicks and taps before a seed is entered open the picker directly for
eligible notables. Long press still inspects. The socket map confirms a change with
**Use socket**. The socket ranking opens a preview without allocating a route.
Escape dismisses a touch inspection before the underlying picker. In the seed grid, left and
right step by one, up and down by four, Page Up and Page Down by eight.
Home and End jump to the first and last seed in the group.
Node inspection, zoom and pan remain available. Editing
passives and previewing paths resume when the panel closes. Otherwise Escape dismisses
inspection first, then the panel. On phones the panel folds down to its header.

## Campaign rewards in 1.0.1

Search for **campaign**, the reward, an option or its location. Hover a reward
around the class circle for its effect, location and collection status.
Click to toggle a fixed reward or open the chooser. Shift+click and Alt+Enter
on a search result open the full inspector. Tap or long press to inspect,
then use the card action to edit. Jewel previews permit inspection only.
Changing a reward is one undoable edit, independent of passive reset, class,
Ascendancy and weapon-set changes. **New Build** starts with no rewards.

## Ascendancy variants in 1.0.x

Click or tap a variant skill, or use Alt+Enter on its search result, to
inspect the options. The first action opens a dialog. Choosing an option
commits its path. Reopen the skill to change the choice or remove the node.
Replacements go through the existing review for dependent branches.
Searching for an option selects its visible parent on the tree.
Traditions of Combat retains separate clickable option nodes. Path Seeker
uses the chooser in 1.0.0 and separate clickable nodes in 1.0.1.

For Lessons in War the chooser lists each Warband's four passives from left
to right. **Preview** temporarily frames that group on the tree and shows its
stats, starting at the first passive. Close the preview or press Escape to
restore the camera, chooser scroll position and focus on the initiating
Preview button. Only choosing a Warband changes allocations or history.

## Locked passives

Dimmed nodes and dotted connections show where a prerequisite is missing.
Once unlocked, nodes and connections return to their normal appearance
without persistent rings around the nodes or their prerequisites.
Hover, tap or focus a result to restore contrast. Click a locked node, use
Shift+click on its parent, or press Alt+Enter on a search result to inspect
linked requirements and unlocks. On touch, the links appear in the tooltip.
Following one temporarily highlights that passive by its key. The current
query, results and cursor stay intact. Closing the linked inspection returns
to the selected result or overview, respecting the camera preference. On a
phone the original result tooltip reopens. Panning cancels inspection without
recentring. Allocate each prerequisite manually.

Spirit Walker shows Sacred Unity's progress and zero cost. Selecting Oracle
shows its extra passives before The Unseen Path is allocated. **Hide unallocated
Oracle passives** in the search settings hides them for the current session.
Allocated nodes and active path previews remain visible. Explicit Oracle queries
temporarily reveal matches. The Unseen Path's inspector can highlight the full
group. Switching away from Oracle removes those passives and their hit targets.

## Desktop: mouse and pen

### Inspect and allocate

- Hover a node to see its name and stats. For an available unallocated node,
  highlight the path to it and show the point cost.
- Click the node to allocate the path. If the path needs a default attribute
  choice, show the choice and the full path cost before completing it.
- Keep the tooltip informational: it follows the pointer, does not intercept
  it, and has no allocation or close button. Escape dismisses it until the
  pointer leaves and re-enters the node.

### Remove

- Hover an allocated non-attribute node to mark the nodes its removal would
  also remove in red and show the point refund. This includes dependent
  weapon-set branches.
- Click to remove the node and its dependent branches immediately, without a
  confirmation. The edit is undoable in one step.
- Clicking an allocated attribute node opens its bonus editor. Its Remove
  control previews the effect; a removal that affects other nodes requires
  confirmation inside the editor.

## Mobile: touch

### Inspect and allocate

- Tap an unallocated node to show its details and highlighted path; tap the
  same node again to allocate. Alternatively, long press to inspect, release,
  and tap the same node once to allocate. A long press alone never allocates.
- Center the tooltip card horizontally at the top or bottom of the screen,
  opposite the finger. Keep its title centered and stat text left-aligned.
  Once a valid path is ready, show its cost and a quiet “Tap again to allocate”
  cue. Keep inspection visible after release so the user can read it.
- Allow long tooltip content to scroll. The close control, a tap on empty tree
  space, or a pan or pinch dismisses inspection. Scrolling and dismissal must
  not edit the build.
- Favor the node directly under the finger. An ambiguous tap dismisses any
  preview without selecting a node or showing a toast.
  Resolve touch targets during ancestor capture,
  before Pixi processes the canvas press, so the first tap can use the expanded
  target area.

### Remove

- Tap an allocated node to remove it. If removal would also remove dependent
  nodes, mark those nodes on the tree and ask for confirmation with the point
  impact. A single-node removal is immediate.
- Tapping an allocated attribute node opens its bonus editor. Choosing a
  bonus or pressing **Remove node** takes a separate tap. Removing dependent
  nodes requires confirmation in the editor. Cancelling leaves the build
  unchanged; a completed edit is undoable in one step.

## Search filters and camera

On desktop, the shortcut row stays visible through a toolbar press that
moves focus away from Search. Releasing or cancelling the press ends that
hold, so the next click also lands on the intended control.

Search matches all terms in any order across a passive's name, stats and
variant text. Exact node and option names come first. Case and accents are
ignored. Unquoted `es` expands to Energy Shield and `crit` to Critical.
Use `"spell damage"` for a phrase within a field and `fire -spell` or
`fire -"spell damage"` to exclude results. Include at least one positive term.
Negative values such as `-1` and hyphens within words remain searchable.

For a passive with mutually exclusive choices, all terms must match the
parent and one choice together. Exclusions apply to that pair. For example,
`forge -tempest` finds Lessons in War through Redblade, while `forge tempest`
cannot combine Redblade with Mutewind. Each parent appears once.

The sliders beside search open **Search filters and camera**. Choosing a
shortcut replaces the query. Choose it again to clear it. Whole queries
match the following filters regardless of case. Quotes preserve a literal
substring search, so `"notable"` finds text mentioning the word.

| Shortcut | Accepted queries |
| --- | --- |
| Keystones | `keystone`, `keystones` |
| Notables | `notable`, `notables` |
| Jewel sockets | `jewel`, `jewels`, `jewel socket`, `jewel sockets` |
| Anoint only | `anoint`, `anoints`, `anoint only`, `anoint-only` |
| Allocated | `allocated` |
| Ordinary passives with prerequisites, including unlocked ones | `hidden` |
| Oracle exclusives while Oracle is selected | `oracle`, `oracle notable`, `oracle notables` |

Filters follow visible tree nodes and selected ascendancy. Allocated includes
shared nodes and all weapon sets. It updates on edits, undo and redo even with
the toolbar closed. Only positioned nodes can receive a search ring.

Resizing the window or rotating a phone refits the default overview and
the fully zoomed-out view. When exploring a branch, the camera keeps the
same zoom and the same point at the centre as far as the tree bounds allow.

Search framing uses the space beside the expanded desktop Build panel.
Collapsing the panel gives the camera the full width. Small overview searches
keep bright rings. Above 16 results the rings fade progressively, reaching
their minimum overview opacity at 512 results. During navigation the current
ring stays bright while the other rings dim further.

- **Automatic** fits matches, follows explicit selections and returns to the
  previous view on clear. It is the default.
- **Focus on selection** moves only on explicit result navigation. Typing,
  edits and clearing the search leave the camera alone.
- **Manual** only changes the highlights, even when stepping through matches.

On phones up to 640px wide, submitting a matching search closes Build and
inspects the selected result at the bottom of the screen. No matches leaves
the query open for editing. Manually collapsing Build keeps the current query
even if its debounce is pending. The collapsed row shows navigation only when
there are matches. Previous and next wrap around. Tap the count for an overview
or, for a single match, to inspect it again. Clear restores the regular Build
row, including the patch update button when available. Search inspection
never commits an edit or counts as the first allocation
tap. The camera follows the chosen preference, including on overview requests.

The preference stays in this browser across builds, versions and reloads.
When local storage is unavailable it lasts for the session. Changing modes
discards the old camera snapshot. Switching back to Automatic during search
captures the current view before framing results.
Switching to Manual or Focus on selection stops ongoing search movement.
If a wide overview used extra room beside Build, clearing it in these modes
keeps the current view. Normal limits return as you pan or zoom back in.

## Keyboard access

Search highlights matching nodes on the tree and shows the count or “No matches” for a nonblank query. Stepping
through results shows the current position and total. On desktop, focused search
shows keyboard hints. When pressing another toolbar control, the hints stay
in place until release so the control still receives the click.
An empty result suggests a shorter search and shows how
to clear it with Escape. Unlocking or refunding a skill refreshes
those highlights even with the toolbar collapsed. Enter and Shift+Enter move
through matches; Alt+Enter opens a separate accessible inspector for the
current match. It provides the full node details and an action to allocate,
edit an attribute, or remove. Escape closes it and returns focus to search.
Keyboard cascade removals use a confirmation. Undo and redo remain in the
Build menu and are also available through their keyboard shortcuts. For more
than ten allocated nodes, R opens the build controls and shows the reset
confirmation with Cancel focused and the node count on the reset button.
A second press of R confirms it. Holding R leaves the dialog open.

## Passive keywords

Shift+click a passive with a mouse or pen, press Alt+Enter on a search result,
or open its touch tooltip. Dotted underlines brighten on hover, keyboard focus
or expansion. Select a dotted term to read a short explanation
below the stat. Select the term again or press Escape while focused on a term
to close the explanation. Selecting another term in the same stat list
replaces it. Reading a definition clears the pending tap to allocate.
Ordinary hover keeps its original appearance and follows the pointer.

The [local glossary](../src/data/passiveKeywords.ts) uses the export's tag
even when the displayed word differs. Unsupported terms and versions stay
plain. The definitions cover shared meanings in 0.5.0, 0.5.1, 0.5.2, 0.5.5,
1.0.0 and 1.0.1. Review them before enabling a new version. Reference material
includes the [PoE2DB keyword glossary](https://poe2db.tw/us/Keywords),
[0.5.0 patch notes](https://www.pathofexile.com/forum/view-thread/3932540)
and [1.0.0 patch notes](https://poe2db.tw/us/Version_1.0.0).

## Shared behavior

- **Granted skills** show their tags and description from the selected tree.
  Shift+click a node with a mouse or pen to read the full skill in the
  scrollable inspector without changing the build. Touch users can expand
  **Skill details** in the tooltip. The keyboard inspector opens these details
  by default. In the variant dialog, expand **About** under an option to
  inspect its skill separately from choosing it. Levels, costs, requirements
  and individual effects use the exported values without character scaling.
- **Instilling-only passives:** Delirium anoints stay visible and searchable.
  Hover, tap, long press, and keyboard inspection show their stats, an
  “Instilling only” explanation, and the selected export's recipe in order,
  with locally hosted Liquid Emotion icons and full ingredient names. They
  have no path preview, point cost, allocation action, or jewel-radius rings
  (including Zarokh's Gift). Repeated taps only inspect. Item instilments are
  outside the build model. The 0.5.0 export's unnamed placeholders remain
  unchanged; newer names and recipes are not backfilled into older trees.
- **Idle rendering:** A stationary tree stops rendering until input or a visual
  change wakes it. Camera animations, pan inertia, wheel smoothing, and pulsing
  search results keep rendering until they finish, capped at 60 FPS even on
  high-refresh displays. Search results pulse once for one second when their
  highlights are rebuilt, then remain at full opacity so an idle search can
  sleep too. Moving between matches does not restart the pulse. Hidden tabs pause
  the scene; returning repaints it. Reduced-motion search highlights remain static.
- **Costs and availability:** Show the actual cost of a proposed path,
  accounting for free skills, automatic options, ascendancy points, and the
  edited tree. Explain rejected or unavailable edits when the reason is known.
  A pointer preview over budget shows both its cost and the rejection reason.
- **Weapon sets:** Main and each set edit their own allocations. Manifold
  Master unlocks Set 3 and the Weapon Masteries selectors. Choosing a mastery
  on the tree fills the first empty slot. Use the selectors to move, replace,
  swap or clear a mastery. Preview all dependent branches before a shared refund. See [weapon-set support](weapon-set-support.md)
  for connectivity and budget rules.
- **Special choices:** Replacing an option that would remove dependent nodes
  requires confirmation. Class starts are implicit; use Reset in the Build
  menu to clear allocations.
- **Safe interaction:** Pan, pinch, cancelled pointers, and releasing a gesture
  must not allocate or remove nodes. Changes to the build or editing context
  invalidate any pending preview or confirmation rather than committing a
  stale action.
  DOM overlays (including the planner menu, dialogs, and touch tooltips) own
  any pointer gesture that starts on them until release or cancellation, even
  if the finger moves onto the tree. A canvas input guard filters Pixi's
  document-level events before hit-testing, so scrolling an overlay cannot
  change the inspected node, preview a path, or activate a background node.
  Canvas-origin drags still receive outside releases for normal cleanup.
