# Skills and supports

Open **Skills & supports** below **My builds**. Every class and ascendancy starts
with an empty plan unless the build already includes skills. Search by name,
tag or effect and filter by skill, Spirit or granted gems. Select a skill to see its
sockets. The star marks a recommendation from PoE2DB. Other suggestions come
from the skill's broader support list. Search supports by name, tag or effect.
For example, try `minion damage` or `cast speed`. Each rank shows its own
effect and any listed trade-off in both the picker and equipped sockets.
The info button expands the description, stat lines and PoE2DB link without
changing the build. Skill and Spirit gems also show a summary, tier and any
listed Spirit reservation. Blasphemy reserves Spirit per socketed curse.
Expand a skill to see its tags, level range, costs, requirements and separate
effects for components such as explosions and minion commands. Values run from
the first listed gem level to the last. Normal quality bonuses appear separately
where available. The planner doesn't apply quality, alternate quality or build
modifiers to the displayed values.

An empty plan shows the Uncut Skill Gem beside **Start with a skill** on
phones and above it on desktop. Adding a skill replaces the prompt with
the skill setup. Removing the final skill brings the prompt back.

The tier selector limits new support suggestions across the whole plan.
Lowering it flags higher tiers already in sockets. Choosing another numbered
rank replaces the existing rank in place. Active gems in meta skills have their
own picker and are independent of the support tier. For Demon Magus, choose
an active spell such as Fireball. Fire spells can summon Raging Spirits as of
[1.0.0c](https://pathofexile2.com/en/community/post/12865).

Use **Add skill** to add another skill. Skill tips are editorial suggestions.
The editor leaves passives unchanged and checks the two Infernalist grants
on both 1.0.x trees. It does not simulate equipment, Spirit, attributes, socket
unlocks, support families with different names, or all meta trigger rules.
A listed support may apply to only one component of a skill.

## Persistence

**Save skills** applies the staged edit. Cancel, Escape and close discard it.
Passive reset, class changes and allocation history leave skills alone. New
builds have no saved plan. Saving after removing every skill clears the plan.
The optional `gems` snapshot field has a tier and up to 20 ordered rows.
Each row holds a skill slug followed by up to five socket slugs. These limits
bound planner data and do not assert the number of sockets available in game.
In a share URL, `g=3~Demon_Magus.Fireball.Last_Gasp` is one example. Unknown
slugs are retained for display and removal. Malformed gem data is ignored
without invalidating the tree. The planner link inside a GGG export carries
the gems. The passive list in that file stays unchanged.

## Data and attribution

The build menu uses the [Uncut Skill Gem](https://poe2db.tw/us/Uncut_Skill_Gem)
and [Uncut Support Gem](https://poe2db.tw/us/Uncut_Support_Gem) item artwork
© Grinding Gear Games, sourced from PoE2DB. The two local WebP files load
independently of the skill catalogue.

The picker and equipped sockets use `public/supports-1.0.webp` from the
game client (© Grinding Gear Games, Steam build 27775983). Several ranks
share art, so the tier remains visible over each icon. For a catalogue
refresh, match support names to BaseItemTypes and follow ItemVisualIdentity
to the item textures. Keep `src/data/supportArt.json` in sync with the sheet.
It maps 488 catalogue IDs to 341 distinct textures, indexed from zero in
rows of 16 cells of 64 × 64 pixels.

Game data and skill artwork © Grinding Gear Games. English 1.0.1 snapshot
retrieved on December 24, 2026 from PoE2DB's [skill](https://poe2db.tw/us/Skill_Gems),
[Spirit](https://poe2db.tw/us/Spirit_Gems) and [support](https://poe2db.tw/us/Support_Gems)
gemcutting lists and individual skill pages. The catalogue includes the
231 ordinary and 60 Spirit skills in those lists, three additional grants
and 488 tiered supports, including Toxic Residue and Scattered Fragments.
Lineage supports and other grants are outside this snapshot. Descriptions,
stats and support links use all 294 skill and 488 support pages. The original
December 20 icon sheet retains the same skill order. Herald of Plague combines
the separate distance and target count lines, following the 3–5 targets in
[GGG's patch notes](https://pathofexile2.com/community/post/24252). Fluke's source
omits the lower bound on cost recovery, so only the maximum is shown.
Missing Overwhelm, shatter and hit interval values are marked unspecified.
Untranslated internal stat keys are omitted, including some quality effects.
Bind Spectre, Tame Beast and Detonate have options without starred
recommendations. Older tree versions show a patch warning.

The app lazy loads the generated catalogue and local icon sheet. Only explicit
links open the database. To regenerate from a matching offline snapshot use
`node scripts/gen-gems.mjs <directory>`. Place the three English index pages
in that directory as `skill-index.html`, `spirit-index.html` and
`support-index.html`. Under `gem-cache/`, use each skill's PoE2DB URL slug
for its page (`<slug>.html`) and the skill summary's icon (`<slug>.webp`).
Include each support's English page in the same directory as `<slug>.html`.
Use `--reuse-icons` for a full catalogue refresh with unchanged artwork.
This skips the WebP inputs and checks that every skill still has the same index.
To refresh active, Spirit and granted skill text from those skill pages, run
`node scripts/gen-gems.mjs <directory> --skills-only`. Review the summaries
and optional drawbacks in `scripts/skill-summaries.json` against the individual
components. The importer checks that the numbers occur on the page. Confirm
the conditions, units and normal quality placement when updating the snapshot.
To refresh just support text against the committed catalogue, run
`node scripts/gen-gems.mjs <directory> --supports-only`. This only needs the
support pages. Simple effects use the first stat. Review multi-line effects,
conditions and penalties in `scripts/support-summaries.json`. Each entry
has a summary followed by an optional drawback. The importer checks that
summary percentages occur in the source. Check their meaning, other numbers
and version changes manually against the full stats.
Review changes to the gemcutting lists, tags, recommendations, Supported By
sections and missing data before replacing a snapshot. Both the numeric
support references and the 16-column sprite positions depend on sorted IDs.
Keep these files together. Saved builds only use the stable URL slugs.
