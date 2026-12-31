import type { TreeData } from '../data/types';
import { JEWEL_VERSION, reconcileJewel, type JewelPlan } from './plan';

export function jewelLink(plan: JewelPlan, origin: string) {
  const url = new URL(import.meta.env.BASE_URL, origin);
  url.hash = ['jewel=' + JEWEL_VERSION, plan.socket, plan.seed, plan.leader].join(',');
  return url.href;
}

export function isPreviewLink(hash?: string) {
  return hash === '#heroic-tragedy-955' || hash === '#undying-hate-79' || hash?.startsWith('#jewel=');
}

export function readPreviewLink(hash: string, data: TreeData) {
  if (hash === '#heroic-tragedy-955') return reconcileJewel({ socket: '45196', seed: 955, leader: 'Medved' }, data);
  if (hash === '#undying-hate-79') return reconcileJewel({ socket: '45196', seed: 79, leader: 'Amanamu' }, data);
  const fields = hash.split(',');
  if (fields[0] !== '#jewel=' + JEWEL_VERSION || fields.length !== 4 || !/^\d{2,5}$/.test(fields[2]!)) return;
  return reconcileJewel({ socket: fields[1], seed: Number(fields[2]), leader: fields[3] }, data);
}
