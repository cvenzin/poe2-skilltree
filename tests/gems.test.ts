import { expect, it } from 'vitest';
import { matchesGem, skillById, skills, socketGem, supportChoices, supports } from '../src/data/gemCatalogue';
import type { GemPlan, SkillRow } from '../src/state/gemPlan';
import { decodeShareHash, encodeShareHash, reconcileShareHash } from '../src/state/shareHash';
import { parseSnapshot } from '../src/state/buildStorage';
import { makeTree } from './fixtures/tree';

it('resolves every support option and recommendation in the catalogue', () => {
  expect(new Set([...skills, ...supports].map(g => g.id)).size).toBe(skills.length + supports.length);
  for (const skill of skills) {
    expect(skill.options.length).toBeGreaterThan(0);
    expect(skill.options.every(i => supports[i])).toBe(true);
    expect(skill.recommended.every(i => skill.options.includes(i))).toBe(true);
  }
});

it('filters support tiers separately from active gem tiers and searches tags', () => {
  const magus = skillById('Demon_Magus')!;
  expect(matchesGem(magus, 'minion mag')).toBe(true);
  const choices = (tier: number) => supportChoices(magus, tier).filter(c => c.recommended).map(c => c.gem.id);
  expect(choices(1)).toContain('Last_Gasp');
  expect(choices(2)).not.toContain('Feeding_Frenzy_I');
  expect(choices(3)).toContain('Feeding_Frenzy_I');
  expect(choices(3)).not.toContain('Feeding_Frenzy_II');
});

it('replaces ranks in place and prevents duplicates or a sixth socket', () => {
  const row: SkillRow = ['Flame_Wall', 'Efficiency_I', 'Fortress_I', 'Ignite_II', 'Acrimony', 'Rapid_Casting_I'];
  expect(socketGem(row, 'Efficiency_I')).toBe(row);
  expect(socketGem(row, 'Fiery_Death')).toBe(row);
  const next = socketGem(row, 'Efficiency_II');
  expect(next[1]).toBe('Efficiency_II');
  expect(next).toHaveLength(6);
  expect(row[1]).toBe('Efficiency_I');
});

it('preserves socket order and tier through storage, share URLs and reconciliation', () => {
  const gems: GemPlan = { tier: 4, rows: [
    ['Demon_Magus', 'Fireball', 'Loyalty', 'Feeding_Frenzy_II', 'Hulking_Minions'],
    ['Flame_Wall', 'Fortress_I'],
  ] };
  const base = { version: '1.0.0', className: 'Witch', ascendancyId: 'Witch1', gems };
  const snapshot = parseSnapshot(JSON.parse(JSON.stringify({ ...base, shared: ['2'] })))!;
  const hash = encodeShareHash({ ...base, sharedKeys: snapshot.shared, set1Keys: [], set2Keys: [] });
  expect(reconcileShareHash(decodeShareHash(hash)!, makeTree())?.gems).toEqual(gems);
  expect(snapshot.gems).toEqual(gems);
  for (const bad of ['', '3~Fireball.Fireball', '6~Unearth', '2~a.b.c.d.e.f.g', '3~../bad']) {
    const raw = decodeShareHash('#v=1.0.0&c=Witch&n=Ag&g=' + bad);
    expect(raw?.sharedKeys).toEqual(['2']);
    expect(raw?.gems).toBeUndefined();
  }
});
