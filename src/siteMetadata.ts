export const SUPPORT_URL = 'https://ko-fi.com/poe2planner';
export const GGG_UPLOAD_URL = 'https://pathofexile2.com/my-account/builds/upload';
export const PLANNER_DESCRIPTION = 'Plan your PoE 2 build on mobile or desktop. Explore the passive tree, compare weapon sets, find Timeless Jewel seeds and export to the in-game Build Planner.';

export function pageMetadata(version: string) {
  return {
    PLANNER_TITLE: `PoE 2 Passive Skill Tree Planner (${version})`,
    PLANNER_DESCRIPTION,
    GUIDES_TITLE: 'PoE 2 Guides – Passive Tree, Builds & Campaign Rewards',
    GUIDES_DESCRIPTION: 'Learn how to plan your build, allocate weapon set points, find Timeless Jewel seeds and track permanent campaign buffs with interactive PoE 2 guides.',
    PASSIVE_GUIDE_TITLE: `PoE 2 Passive Skill Tree (${version}) – Points & Respecs`,
    PASSIVE_GUIDE_DESCRIPTION: 'How many passive points do you get in PoE 2? See how to reach 125 points, change attribute nodes, plan your path and respec your passive tree.',
    WEAPON_GUIDE_TITLE: `PoE 2 (${version}) – How to Allocate Weapon Set Points`,
    WEAPON_GUIDE_DESCRIPTION: "Can't spend your weapon set points? Learn how to allocate and refund passives, switch between weapon sets and unlock Weapon Set 3 with Master at Arms.",
    EXPORT_GUIDE_TITLE: 'How to Export & Import Builds in PoE 2 – Build Planner',
    EXPORT_GUIDE_DESCRIPTION: 'Create a PoE 2 .build file for the in-game Build Planner. Learn how to import on PC, find downloads on your phone and follow guides on Xbox or PS5.',
    JEWEL_GUIDE_TITLE: `PoE 2 Timeless Jewel Calculator & Seed Finder (${version})`,
    JEWEL_GUIDE_DESCRIPTION: 'Find Heroic Tragedy and Undying Hate seeds for the notables you want. Check your jewel, compare rolls and find the best socket on your passive tree.',
    EVISCERATE_GUIDE_TITLE: `PoE 2 Eviscerate Master at Arms Build (${version})`,
    EVISCERATE_GUIDE_DESCRIPTION: 'Try a level 90 Eviscerate build with three weapon sets. Generate Frenzy Charges with Engage, break armour with Sandblast and explore the full passive tree.',
    CAMPAIGN_GUIDE_TITLE: `PoE 2 Campaign Rewards (${version}) – Permanent Buffs by Act`,
    CAMPAIGN_GUIDE_DESCRIPTION: 'Missing Spirit or passive points? Find all permanent campaign buffs by act, collect 100 Spirit and 24 passive points, and track your rewards on the tree.',
  };
}
