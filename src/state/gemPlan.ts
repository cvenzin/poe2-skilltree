/** Slugs survive catalogue reordering. Each row starts with a skill followed
 * by its ordered sockets, which can include active gems in a meta skill. */
export type SkillRow = [string, ...string[]];
export interface GemPlan {
  tier: number;
  rows: SkillRow[];
}
export const MAX_SKILLS = 20;
export const MAX_SOCKETS = 5;

export function parseGemPlan(value: unknown): GemPlan | undefined {
  if (!value || typeof value !== 'object') return;
  const { tier, rows } = value as Partial<GemPlan>;
  if (!tier || !Number.isInteger(tier) || tier < 1 || tier > 5 ||
    !Array.isArray(rows) || !rows.length || rows.length > MAX_SKILLS) return;
  const seen = new Set<string>();
  for (const row of rows) {
    if (!Array.isArray(row) || !row.length || row.length > MAX_SOCKETS + 1 ||
      !row.every(id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(id)) ||
      new Set(row).size !== row.length || seen.has(row[0])) return;
    seen.add(row[0]);
  }
  return { tier, rows };
}

export function encodeGemPlan(plan: GemPlan): string {
  return [plan.tier, ...plan.rows.map(row => row.join('.'))].join('~');
}

export function decodeGemPlan(raw: string | null): GemPlan | undefined {
  if (!raw || raw.length > 10000) return;
  const [tier, ...rows] = raw.split('~');
  return parseGemPlan({ tier: Number(tier), rows: rows.map(row => row.split('.')) });
}
