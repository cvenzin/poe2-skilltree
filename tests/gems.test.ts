import { expect, it } from 'vitest';
import { infernalist, matchesGem, skillById, skills, socketGem, supportChoices, supports } from '../src/data/gemCatalogue';
import { parseGemPlan, type SkillRow } from '../src/state/gemPlan';
import { decodeShareHash, encodeShareHash, reconcileShareHash } from '../src/state/shareHash';
import { parseSnapshot } from '../src/state/buildStorage';
import { makeTree } from './fixtures/tree';

it('resolves every recommended support and every socket in the Infernalist setup', () => {
  expect(new Set([...skills, ...supports].map(g => g.id)).size).toBe(skills.length + supports.length);
  for (const skill of skills) {
    expect(skill.options.length).toBeGreaterThan(0);
    expect(skill.options.every(i => supports[i])).toBe(true);
    expect(skill.recommended.every(i => skill.options.includes(i))).toBe(true);
  }
  expect(parseGemPlan(infernalist)).toEqual(infernalist);
  for (const [id, ...sockets] of infernalist.rows) {
    const skill = skillById(id)!;
    const allowed = supportChoices(skill, infernalist.tier).map(c => c.gem.id);
    if (id === 'Demon_Magus') allowed.push('Fireball');
    expect(sockets).toHaveLength(3);
    for (const gem of sockets) expect(allowed, id).toContain(gem);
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
  const base = { version: '1.0.0', className: 'Witch', ascendancyId: 'Witch1', gems: infernalist };
  const snapshot = parseSnapshot(JSON.parse(JSON.stringify({ ...base, shared: ['2'] })))!;
  const hash = encodeShareHash({ ...base, sharedKeys: snapshot.shared, set1Keys: [], set2Keys: [] });
  expect(reconcileShareHash(decodeShareHash(hash)!, makeTree())?.gems).toEqual(infernalist);
  expect(snapshot.gems).toEqual(infernalist);
  for (const bad of ['', '3~Fireball.Fireball', '6~Unearth', '2~a.b.c.d.e.f.g', '3~../bad']) {
    const raw = decodeShareHash('#v=1.0.0&c=Witch&n=Ag&g=' + bad);
    expect(raw?.sharedKeys).toEqual(['2']);
    expect(raw?.gems).toBeUndefined();
  }
});
