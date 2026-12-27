# Regression checks

## What CI enforces

- TypeScript checks indexed access, missing returns and read-only allocation
  buckets and history. Oxlint checks unsafe uses of untyped data in `src`,
  promises, exhaustive switches and disabled, focused or incomplete Vitest tests.
- Vitest exercises the rules and compares the version registry with the trees
  on disk. The export checks follow the registry, including non-default patches.
- Playwright runs against the production build. It exercises consecutive
  toolbar presses, class-change cancellation and confirmation, sharing followed
  by edits and reload, mobile layout, rotation and canvas taps. The browser
  fixture fails on console errors, failed requests and HTTP errors.

Run the [CI commands](../README.md#continuous-integration) to check a change.
For a new regression, reproduce the broken outcome in the smallest relevant
suite. Check that the test fails before the fix and passes afterwards. Keep
the failing input or interaction in the test. Avoid assertions about source
text, line numbers or past commits.

## Historical audit at `cbd4014`

Reviewed the 121 commits reachable from local refs, including the two merged
dependency updates and the extra PR ref. The evidence is the repository history,
including fix descriptions, changes and regression tests. No external issue
tracker or deployment logs were included. Feature additions, balance changes
and visual preferences alone are outside this count.

Counting each row in the two tables once gives **47 of 51 groups (92%)**
with a guard for every listed failure. The first table has 39 groups in
which every probe failed as expected. The second adds eight groups with
direct checks. This treats the partial Oracle result and three environmental
gaps as misses. Grouping related failures is a judgment call.

For a repeatable comparison, change one behavior in a scratch copy of the
current source and run the relevant suite. Count a detection only when a
test fails on that behavior and passes on the clean code. The first 72
changes produced 63 detections before strengthening the tests and 71 after
(87.5% to 98.6%). The original run counted two missing asset tests as misses.
Adding 14 more cases gave **85 of 86** (98.8%). These percentages measure
faults injected into targeted suites. Several probes can exercise one incident,
and some exercise compatibility risks addressed alongside a fix. They do
not estimate the percentage of all production incidents prevented.

The sole survivor computed Oracle radius candidates from the pre-pruning
allocation. Subsequent passes still removed the disconnected nodes in the
tested builds. Restoring the historical behavior of treating radius nodes as
independent traversal roots failed the severed-keystone test. Keep that
observable outcome as the contract.

The audit groups related changes below. Counts are detected probes over
attempts. Suite names refer to files under [tests](../tests/). CI runs the
behavior checks directly, without replaying source substitutions.

| History | Failure | Suite | Caught |
| --- | --- | --- | ---: |
| `9c8101d` | Data or atlas requests escape the deployment subpath | asset-loading | 2/2 |
| `2d45a69` `b7140e2` | The public disclaimer drifts from the license | metadata | 1/1 |
| `6cb70a2` | Holding a node commits or refunds it | node-activation | 1/1 |
| `2151645` | Locked passives survive losing a prerequisite | allocation, passive-visibility | 1/1 |
| `4402a20` | Tooltip and search expose raw markup or lose the underline | node-tooltip, search-terms | 2/2 |
| `106c124` `e4521b2` | Choice hubs cost points, miss options with exits or fail to auto-pick | store, build-rules, node-actions | 3/3 |
| `87bea37` | Dragging or pinching activates a node | gesture-suppression | 1/1 |
| `84e4c61` | Inactive Voices sockets appear in the normalized tree | export-compatibility | 1/1 |
| `6d16d38` | Concurrent background loads duplicate work or outlive a destroyed bundle | asset-loading | 2/2 |
| `4e5c560` `7580390` | Class identifiers or legacy shared-only saves break | sharing, persistence | 2/2 |
| `7428102` | Edges lead to invisible nodes | export-compatibility | 1/1 |
| `97e7e30` | Exclusive special nodes leak into paths, Oracle anchors or exports | build-rules, ggg-build | 3/3 |
| `97e7e30` | Free skills, granted points, per-set caps or refund checks are miscounted | store, build-rules | 5/5 |
| `97e7e30` | Ascendancy swaps or option replacements leave invalid branches | build-rules | 2/2 |
| `97e7e30` | Restore uses the wrong source, editing mode, class, budget or bucket | import-rules | 5/5 |
| `97e7e30` | Old overlay references or hidden search results survive context changes | render-lifecycle | 2/2 |
| `f54884a` | A reload before the next edit loses a version upgrade | persistence | 1/1 |
| `ae1ae01` | Imports admit conflicting choices, mastery bridges, empty hubs or disconnected nodes | import-rules | 4/4 |
| `ae1ae01` `6cee084` | Late version requests overwrite newer selections or edits | version-changes | 2/2 |
| `ae1ae01` | Canvas failures go unreported or replace a newer scene | canvas-errors | 2/2 |
| `ae1ae01` `9562b60` | Search uses a stale cursor or draft, or zooms too far | store, search-input, search-camera | 3/3 |
| `3d508dd` | Radius eligibility, scaled stats, armour or gated overlay cleanup are wrong | passive-effects, render-lifecycle | 5/5 |
| `9562b60` | Saving on HTTP or undoing a Pathfinder attribute unlock breaks | build-library, attributes | 2/2 |
| `9562b60` `a00d0bc` | Touches commit immediately, stay suppressed or reuse a stale confirmation | node-activation, gesture-suppression | 3/3 |
| `1b4b248` | Pending searches return after reset or retained branch totals disappear | search-input, weapon-set-controls | 2/2 |
| `e63bd60` `2ead5ea` | Touch targeting runs after Pixi or leaves listeners behind | touch-targets | 2/2 |
| `f45ccc9` | Anoints become traversable | instilling | 1/1 |
| `5ec5a24` | Overlay gestures cross into the canvas | canvas-input-guard | 1/1 |
| `3a78dd5` | A share hash hides edits or navigation proceeds after a failed save | build-restore | 2/2 |
| `0e7f093` | Set paths change ascendancy or version copies retain unavailable nodes or skip review | build-rules, version-changes | 3/3 |
| `6df8992` | Path Seeker runs backwards during allocation or restore, or hides a legal fallback | build-rules | 3/3 |
| `6df8992` | Disconnected Oracle radius nodes sustain a severed branch | build-rules | 1/2 |
| `6df8992` | Refused links mask drafts, rejected costs or reset prompts disappear, search fails to refresh | build-restore, node-tooltip, reset-control, search-input | 4/4 |
| `9ac7b60` `cfde33e` | A gem-only draft silently upgrades | build-restore | 1/1 |
| `07aecbf` | Patch comparisons flag reordered stats or search combines sibling variants | version-changes, search-terms | 2/2 |
| `07aecbf` | Clearing search loses the previous camera, scale or first pan | search-camera | 3/3 |
| `3060c11` | Orbit links become straight spokes | orbit-edges | 1/1 |
| `347c0e2` | A canvas tap selects a newly opened attribute button | touch-targets | 1/1 |
| `fff3fba` | Campaign rewards appear as passives | release-tree | 1/1 |
| `e4e42ee` | Resizing loses the centre of the tree | search-camera | 1/1 |

### Other historical checks and limits

These are outside the injected-fault score.

| History | Check |
| --- | --- |
| `270d506` `85ea81f` `0bafcfe` | Chromium checks collapsed controls, mobile overflow, attribute access and rotation. |
| `8cd3e4d` `d4bdb2c` `35d2615` | Chromium checks tooltip position, input size and touch height. |
| `7b0f6a7` | Import tests reject oversized builds with legacy cap overrides. |
| `7ca3a55` `66fbe37` | Type-check the app and tests to catch optional regex captures and DOM versus Node timer types. |
| `e8a907a` `b1f734b` | Metadata tests check the crawler sitemap URL and server-rendered About content. |
| `0e7f093` | Chromium cancels a class change and checks the original allocation before confirming a second request. |
| `6de40af` | Chromium clicks Share with search focused, then Undo, and checks both the reloaded draft and the shared snapshot. |
| `cd21ad4` | A stale HTML response across two deployments depends on host and browser caching. A fresh local build cannot establish this. |
| `46bd891` | Chromium holds the font and tree requests, advances the splash timer and checks that a late font cannot replace the fallback. |
| `9d8c3a3` | Geometry tests do not measure the final search-ring stroke on a GPU. |
| `fea421b` `f3b0f61` `828399c` | Bundle and render-loop tests limit load and idle work. Device-specific startup and pan latency remain unmeasured. |
