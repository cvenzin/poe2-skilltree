/** Optional endgame rewards are part of the allocation's budget, never nodes. */
export type EndgamePoints = 'martyr' | 'olroth' | 'both';

export function parseEndgame(value: unknown): EndgamePoints | undefined {
  return value === 'martyr' || value === 'olroth' || value === 'both' ? value : undefined;
}

/** The Martyr has unlocked the point in Conquerors of Wraeclast. Only
 * assume it for new builds on this release. Preserve older links verbatim. */
export function newBuildPoints(version: string): EndgamePoints | undefined {
  return version === '1.0.1' || version === '1.0.0' ? 'martyr' : undefined;
}

export function endgameBonuses(points?: EndgamePoints) {
  const martyr = points === 'martyr' || points === 'both';
  const olroth = points === 'olroth' || points === 'both';
  // Olroth grants one dual-purpose point, just like a campaign book point.
  return { martyr, olroth, passive: Number(martyr) + Number(olroth), weaponSet: Number(olroth) };
}

export function toggleEndgame(points: EndgamePoints | undefined, key: 'martyr' | 'olroth'): EndgamePoints | undefined {
  if (points === 'both') return key === 'martyr' ? 'olroth' : 'martyr';
  if (points === key) return undefined;
  return points ? 'both' : key;
}
