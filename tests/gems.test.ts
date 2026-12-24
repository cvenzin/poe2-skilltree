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

it('provides readable effect summaries and source details for the full gem catalogue', () => {
  expect(skills.filter(g => g.kind === 'skill')).toHaveLength(231);
  expect(skills.filter(g => g.kind === 'spirit')).toHaveLength(60);
  expect(skills.filter(g => g.kind === 'granted')).toHaveLength(3);
  expect(supports).toHaveLength(488);
  for (const gem of [...skills, ...supports]) {
    const { id, tags, name, effect, penalty, description, stats, triggered } = gem;
    expect(['', tags, name, 'Support'], id).not.toContain(effect.trim());
    expect(description.trim(), id).not.toBe('');
    const lines = [...stats, ...triggered.flatMap(s => [s.heading, ...s.lines])];
    expect(lines.length, id).toBeGreaterThan(0);
    expect([effect, penalty, description, ...lines].join(' '), id)
      .not.toMatch(/<[^>]*>|&\w+;|\[|\{\d+\}|between %|undefined|every seconds|Advanced Thaumaturgy/);
  }
});

it('offers the 1.0.1 supports at their cutting tiers and keeps updated poison effects searchable', () => {
  for (const [skill, support, tier] of [
    ['Gas_Arrow', 'Toxic_Residue', 3], ['Escape_Shot', 'Scattered_Fragments', 5],
  ] as const) {
    const options = (level: number) => supportChoices(skillById(skill)!, level).map(c => c.gem.id);
    expect(options(tier - 1)).not.toContain(support);
    expect(options(tier)).toContain(support);
  }
  expect(matchesGem(skillById('Cobra_Lash')!, 'non-necrotic poison')).toBe(true);
  expect(skillById('Herald_of_Plague')!.stats.join(' ')).toContain('(3—5) enemies within (1.6—1.8) metres');
});

it('preserves level ranges, reservations, and searchable active and Spirit effects', () => {
  for (const gem of skills) {
    expect(gem.stats.some(s => s.startsWith('Level:')), gem.id).toBe(true);
    if (gem.kind === 'spirit' && gem.id !== 'Blasphemy') expect(gem.reservation, gem.id).toMatch(/ Spirit$/);
  }
  expect(skillById('Blasphemy')!.penalty).toContain('60 Spirit per curse');
  expect(skillById('Raging_Spirits')!.reservation).toBe('30 Spirit');
  expect(matchesGem(skillById('Raging_Spirits')!, 'meta minions 1.5')).toBe(true);
  expect(matchesGem(skillById('Demon_Magus')!, 'spell costs 50%')).toBe(true);
  expect(matchesGem(skillById('Fireball')!, 'firebolts 12')).toBe(true);
  expect(skillById('Fireball')!.triggered.map(s => s.heading)).toEqual(['Projectile', 'Explosion', 'Firebolts']);
});

it('keeps normal quality on the correct minion command and excludes alternate quality', () => {
  const arsonist = skillById('Skeletal_Arsonist')!;
  const explosion = arsonist.triggered.find(s => s.heading === 'Explosive Demise')!;
  expect(explosion.lines.some(s => s.startsWith('Normal quality') && s.includes('Fire damage'))).toBe(true);
  expect(arsonist.stats.join(' ')).not.toContain('Normal quality');
  expect(matchesGem(arsonist, 'projectiles')).toBe(false);
});

it('searches benefits, penalties and details while keeping rank-specific values separate', () => {
  const support = (id: string) => supports.find(g => g.id === id)!;
  const first = support('Feeding_Frenzy_I');
  const second = support('Feeding_Frenzy_II');
  expect(first.effect).toBe('Minions deal 30% more damage');
  expect(first.penalty).toBe('Minions take 20% more damage');
  expect(second.effect).toBe('Minions deal 35% more damage');
  expect(second.penalty).toBe('Minions take 30% more damage');
  expect(matchesGem(second, 'minion damage 35%')).toBe(true);
  expect(matchesGem(first, 'minion damage 35%')).toBe(false);
  expect(matchesGem(second, 'damageable frenzy')).toBe(true);
  expect(matchesGem(support('Brutality_II'), 'less elemental')).toBe(true);
  expect(matchesGem(support('Rapid_Casting_II'), 'cast speed')).toBe(true);
  expect(matchesGem(support('Impaling_Blade_III'), 'blade length 4.5')).toBe(true);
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
