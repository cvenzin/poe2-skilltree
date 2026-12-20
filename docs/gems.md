# Skills and supports

Open **Skills & supports** below **My builds**. Select **Add skill** to search by
name or tag and filter by skill, Spirit or granted gems. Select a skill to see its
sockets. The star marks a recommendation from PoE2DB. Other suggestions come
from the skill's broader support list. Each gem links to its source for details.

The tier selector limits new support suggestions across the whole plan.
Lowering it flags higher tiers already in sockets. Choosing another numbered
rank replaces the existing rank in place. Active gems in meta skills have their
own picker and are independent of the support tier. For Demon Magus, choose
an active spell such as Fireball. Fire spells can summon Raging Spirits as of
[1.0.0c](https://pathofexile2.com/en/community/post/12865).

An Infernalist with no saved skills sees an editable example with three
sockets per skill and supports through tier 3. Other characters can try it
from an empty plan. This example and its tips are editorial choices. It
does not allocate passives. The editor checks the two Infernalist grants
on the 1.0.0 tree. It does not simulate equipment, Spirit, attributes, socket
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

Game data and skill artwork © Grinding Gear Games. English 1.0 snapshot
retrieved on December 20, 2026 from PoE2DB's [skill](https://poe2db.tw/us/Skill_Gems),
[Spirit](https://poe2db.tw/us/Spirit_Gems) and [support](https://poe2db.tw/us/Support_Gems)
gemcutting lists and individual skill pages. The catalogue includes the
231 ordinary and 60 Spirit skills in those lists, three additional grants
and 486 tiered supports. Lineage supports and other grants are outside this
snapshot. Bind Spectre, Tame Beast and Detonate have options without starred
recommendations. Older tree versions show a patch warning.

The app lazy loads the generated catalogue and local icon sheet. Only explicit
links open the database. To regenerate from a matching offline snapshot use
`node scripts/gen-gems.mjs <directory>`. Place the three English index pages
in that directory as `skill-index.html`, `spirit-index.html` and
`support-index.html`. Under `gem-cache/`, use each skill's PoE2DB URL slug
for its page (`<slug>.html`) and the skill summary's icon (`<slug>.webp`).
Review changes to the gemcutting lists, tags, recommendations, Supported By
sections and missing data before replacing a snapshot. Both the numeric
support references and the 16-column sprite positions depend on sorted IDs.
Keep these files together. Saved builds only use the stable URL slugs.
