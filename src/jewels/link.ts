import type { TreeData } from '../data/types';
import { decodeJewel, encodeJewel, JEWEL_VERSION, reconcileJewel, type JewelPlan } from './plan';

export function jewelLink(plan: JewelPlan, origin: string) {
  const url = new URL(import.meta.env.BASE_URL, origin);
  url.hash = 'jewel=' + JEWEL_VERSION + ',' + encodeJewel(plan);
  return url.href;
}

export function isPreviewLink(hash?: string) {
  return hash === '#heroic-tragedy-955' || hash === '#undying-hate-79' || hash?.startsWith('#jewel=');
}

export function readPreviewLink(hash: string, data: TreeData) {
  if (hash === '#heroic-tragedy-955') return reconcileJewel({ socket: '45196', seed: 955, leader: 'Medved' }, data);
  if (hash === '#undying-hate-79') return reconcileJewel({ socket: '45196', seed: 79, leader: 'Amanamu' }, data);
  const prefix = '#jewel=' + JEWEL_VERSION + ',';
  if (!hash.startsWith(prefix)) return;
  return reconcileJewel(decodeJewel(hash.slice(prefix.length)), data);
}
