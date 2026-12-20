export const PLANNER_DESCRIPTION = 'Theorycraft your next PoE 2 build. Explore the passive tree, discover synergies, optimize your pathing and export your build to the game.';

export function plannerTitle(version: string) {
  const release = version.split('.', 2).join('.');
  return `PoE2 Passive Skill Tree Planner – Path of Exile 2 (${release})`;
}
