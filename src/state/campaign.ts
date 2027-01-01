import type { TreeData } from '../data/types';

// Parent skill key → fixed skill ID or one of that reward's effect IDs.
// Keep these out of all four passive buckets, even when editing a weapon set.
export type CampaignPlan = Readonly<Record<string, number>>;

export function parseCampaign(value: unknown): CampaignPlan | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const entries = Object.entries(value).filter(([key, id]) =>
    /^\d{1,5}$/.test(key) && Number.isSafeInteger(id) && id > 0 && id <= 65535);
  return entries.length ? Object.fromEntries(entries) : undefined;
}

export function reconcileCampaign(plan: CampaignPlan | undefined, data: TreeData): CampaignPlan | undefined {
  if (!plan || !data.campaignRewards) return;
  const entries = Object.entries(plan).filter(([key, id]) =>
    data.campaignRewards?.[key]?.options.some(option => option.id === id));
  return entries.length ? Object.fromEntries(entries) : undefined;
}

export function changeReward(plan: CampaignPlan | undefined, data: TreeData, key: string, id: number | null) {
  const reward = data.campaignRewards?.[key];
  if (!reward || (plan?.[key] ?? null) === id ||
    (id !== null && !reward.options.some(option => option.id === id))) return plan;
  const next = { ...plan };
  if (id === null) delete next[key];
  else next[key] = id;
  return Object.keys(next).length ? next : undefined;
}
