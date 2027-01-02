# Local build library

The **Build** button and toolbar header show the selected ascendancy portrait,
or the class portrait before choosing an ascendancy. The 36 portraits in
`public/portraits-1.0.webp` are from the game client (© Grinding Gear Games,
Steam build 27775983). `BuildPortrait.tsx` maps class names and ascendancy IDs
to the sheet in row order. Unmapped characters use the planner logo.

The toolbar's **My builds** selector manages named builds. New drafts autosave,
but must be named to stay in the list after another build opens. Names are
trimmed and required. Both the library and export dialogs explain a blank name
next to the field. Duplicate names are allowed because builds use stable IDs.
Each saved entry contains its name, update timestamp, and complete
`BuildSnapshot`: tree version, class, ascendancy, shared and set-specific
allocations, mastery assignments, attribute choices, and default attribute.
[Skill plans](gems.md) are optional. An existing plan travels with the build
when it is duplicated, shared or copied between patches. A draft with gems
counts as populated for patch upgrades, even when no points are allocated.
A saved [Timeless Jewel](timeless-jewels.md) on 1.0.1 also counts as populated.
The optional `jewel` field and `ht=socket,seed,leader` (Heroic Tragedy)
or `uh=socket,seed,leader` (Undying Hate) share parameter survive
duplication, undo and reload, including while the socket is unallocated.
Undying Hate may include up to four ordered `mods` entries. Build and preview links
append the same validated codes after the leader, for example
`uh=60735,20173,Ulaman,tribute4,armour3,n19,n3`. Codes `n1` to `n25` use the override ID.
Additive codes include their roll, for example `tribute2`. The clipboard
text is never stored. Links without modifiers retain the original format.
A patch copy reports if the target tree cannot keep the plan.
**Share jewel** creates a separate `#jewel=1.0.1,socket,seed,leader` preview.
It carries no build or filter data. The planner consumes the fragment once,
validates the version and plan, and leaves the current build intact until save.
The optional `campaign` map stores each collected reward key and its selected
skill ID. Share links use `q=46213,52660:23584` for a fixed and a choice reward.
Invalid pairs are dropped on restore. A reward-only draft counts as populated.
Copying to an older tree warns before dropping rewards from the copy.
The in-game export carries them only in its planner link. Guide fragments
`#campaign=all`, `#campaign=spirit` and `#campaign=52660` open a search or
reward inspector on the current build and never load a new draft.

The optional `endgame` selection (`ep=martyr`, `ep=olroth` or `ep=both` in links)
travels with the allocation through undo, saves, copies and the planner link
inside a .build file. Restore it before checking budgets. Absent or invalid
values retain the base budget. New builds on 1.0.0 and 1.0.1 default to Martyr.
The `#endgame` guide link expands Point budget without editing the active build.

The optional `set3` and `masteries` fields are omitted for older builds.
Restoring a build without Manifold Master clears both fields.

The selector keeps the build name, class, ascendancy, and patch together.
The info button beside a named build reveals its full name and details on
hover, keyboard focus, or tap. Escape or clicking outside dismisses the preview;
the closed selector stays on one line.
**New Build** stays visible. Named builds have a **Build actions** overflow
menu for **Rename**, **Duplicate**, and destructive **Delete**. Open it with
Enter, Space, or the arrow keys; navigate with arrows, Home/End, or the first
letter of an action. Escape returns focus to the trigger. Clicking outside or
tabbing away dismisses it. Dialogs return focus to the trigger on dismissal.
Unnamed drafts instead show **Save** beside **New Build**.
Ordinary autosave status is subtle; storage failures appear as a red alert.

## Storage and restore

`poe2-tree:builds` contains a schema-versioned library (`schema: 1`), named
`builds`, `activeId`, and an optional `draft`. A null active ID selects the draft.
The original `poe2-tree:last` save migrates once to a named **My build** when
there is no library. Its original entry remains as a backup. An existing empty
library takes precedence over that entry, so deleted builds never return.
The original `allocated` array is still accepted as shared-only allocation.

Boot precedence remains URL hash, active library snapshot, defaults. When an
older, installed tree has an active unnamed draft with no shared or set-specific
allocations, gems or jewel, opening the base URL upgrades that draft in place to the default
tree. The class, ascendancy and default attribute carry over when compatible.
Autosave persists the upgrade after loading. No named copy is created. Named
builds (including empty ones) and populated drafts keep their saved versions.
Explicit shared links always request their own bundled tree, even if empty.

Opening a shared URL creates an independent draft. Saving it creates a new
named entry.
**Share** copies the current snapshot and puts its link in the address bar.
The first build edit after sharing or opening a link saves immediately, then
removes the old snapshot from the address bar so a refresh restores the edit.
Switching builds clears the URL hash, loads the build's own version, and resets
history and transient editing state through the existing snapshot restore.
Unavailable or invalid saved builds are preserved in the library instead of
being replaced with a blank tree.

## Save boundaries

Build edits autosave after 500 ms. Hover, search, camera, and undo history are
not build data. Pending edits flush before library actions, on page hide, and
when the document becomes hidden. Old-version persistence cannot write into a
newly selected build during asynchronous tree loading.

Naming, duplication, selection, and deletion commit only after browser storage
accepts the library. Failed autosaves retain the latest snapshot in memory and
show a visible error; switching is blocked until a save succeeds. Corrupt or
unreadable storage is left untouched for recovery; reload after resolving it.
If a shared URL or a fallback tree opens during startup while storage is full,
it stays in an independent draft in memory. Named builds remain intact when
saving recovers. During editing, opening a shared URL for another version first
requires the current build to save successfully. A refused link is removed from
the address bar so reloading after storage recovers restores the current draft.
The library is local to this browser, device, and site origin. There is no cloud
sync or cross-tab merge; avoid editing the library in multiple tabs at once.

The library also works during ordinary LAN HTTP development and mobile testing
(`npm run dev -- --host 0.0.0.0`). New IDs use `crypto.randomUUID` when available,
or UUID v4 bytes from `crypto.getRandomValues` on HTTP. Naming, duplication,
legacy migration and version copies use the same ID generator. Production
continues to use HTTPS; HTTP and HTTPS origins have separate browser storage.

## Version changes and deletion

On older trees, **Update to** followed by the latest patch number appears
beside **Build** and beside **Game patch** in the expanded toolbar. It opens
a review directly, even when all allocations carry over. **Update build**
opens a named copy on the latest tree, collapses the toolbar and briefly
confirms that the original was saved. Cancel leaves the source untouched.
When copying an unnamed draft, the planner first saves the original as
**My build**. A named original stays in **My builds**.

The **Game patch** selector also creates a named copy. It opens a review
only if the copy loses allocations or choices, or a retained passive has
different bonuses. Otherwise it copies immediately.

Both reviews list up to five removed node names and summarize other losses.
If nothing is lost, the review confirms that all allocations are preserved.
Expand the changed passive
count to compare old and new stat lines. Identical changes share a row with
a count. The comparison uses each version's class, selected attributes and
variant choices across all weapon sets. Reordering lines, editing markup or
changing spacing alone leaves bonuses unchanged. Each occurrence of a repeated
bonus counts. The review keeps each patch's original line order.

Both controls support upgrades from 0.5.x to 1.0.x. A newer choice
supersedes an earlier load or confirmation. Editing or switching the source
build invalidates a pending copy.

Changing **Class** on a populated build requires confirmation because it clears
all allocations and their undo history.

Deletion requires confirmation with the build's name. Deleting the active build
opens a remaining build with an available version; deleting the last usable
build opens a blank draft. Deleting a build cannot be undone. Allocation
undo/redo never crosses build boundaries.
Duplicating starts the copy with empty undo/redo history; renaming keeps the
current build's history.

## Verification

`tests/build-library.test.ts` covers migration, stable IDs, independent copies,
pending-edit flushing, reload, sharing and legacy hashes, version switching,
deletion, page-exit saves, storage errors, and corrupt-data preservation.
`tests/build-restore.test.ts` covers save failures before shared-link version
changes, startup drafts, recovery, and reload without overwriting named builds.
The existing allocation, persistence, sharing, and export suites remain in use.
UI checks cover desktop and mobile naming, switching, delete confirmation,
touch targets, dialog sizing, and reuse of the saved name during export.
