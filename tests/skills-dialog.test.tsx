import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { GemPlan } from '../src/state/gemPlan';
import SkillsDialog from '../src/ui/SkillsDialog';

const state = {
  ascendancyId: 'Witch1' as string | null,
  activeVersion: '1.0.1',
  allocation: { shared: new Set<string>() },
  gems: undefined as GemPlan | undefined,
};
vi.mock('../src/state/store', () => ({
  useStore: (select: (s: typeof state) => unknown) => select(state),
}));

it.each(['Witch1', null])('opens the skill picker with no preset for ascendancy %s', ascendancyId => {
  state.ascendancyId = ascendancyId;
  state.gems = undefined;
  const html = renderToStaticMarkup(<SkillsDialog onClose={vi.fn()} />);
  expect(html).toContain('My skills · 0');
  expect(html).toContain('Start with a skill');
  expect(html).toContain('uncut-skill-gem.webp');
  expect(html).toContain('Search skills, effects or tags');
  expect(html).toContain('Details for Raging Spirits');
  expect(html).toContain('T4 Spirit · 30 reserved');
  expect(html).toContain('Consume a Fire Infusion to launch 12 firebolts');
  expect(html).not.toContain('Infernalist starter');
  expect(html).not.toContain('Unsocket ');
});

it('opens an existing Infernalist plan with only the saved skills and sockets', () => {
  state.ascendancyId = 'Witch1';
  state.gems = { tier: 4, rows: [['Flame_Wall', 'Rapid_Casting_II']] };
  const html = renderToStaticMarkup(<SkillsDialog onClose={vi.fn()} />);
  expect(html).toContain('My skills · 1');
  expect(html).not.toContain('uncut-skill-gem.webp');
  expect(html).toContain('Remove Flame Wall');
  expect(html).toContain('Details for Flame Wall');
  expect(html).toContain('add fire damage to projectiles crossing the wall');
  expect(html).toContain('Unsocket Rapid Casting II');
  expect(html).toContain('supports-1.0.webp');
  expect(html).toMatch(/class="gem-tier"[^>]*><span>T\d<\/span>/);
  expect(html).toContain('1 socketed');
});
