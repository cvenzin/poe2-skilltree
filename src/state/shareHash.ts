import { decodeGemPlan, encodeGemPlan, type GemPlan } from './gemPlan';
import { parseCampaign, type CampaignPlan } from './campaign';
import { parseEndgame, type EndgamePoints } from './endgame';
import { familyFor, JEWEL_VERSION, parseJewel, type JewelPlan } from '../jewels/plan';
import { WEAPON_MODES, type WeaponMasteries } from './allocation';
import { parseMasteries } from './weaponMasteries';
import type { TreeData } from '../data/types';
import type { BuildSnapshot } from './store';
import { reconcileSnapshot } from './persistence';
import { ATTRIBUTE_CHOICES, isAttributeChoice,
  type AttributeChoice, type AttributeChoices } from './attributes';

/**
 * URL share-hash format:
 *
 *   #v=<version>&c=<className>&a=<ascendancyId>&n=<…>&w1=<…>&w2=<…>&w3=<…>
 *
 *   v   version string (e.g. "0.5.0")
 *   c   class name (e.g. "Witch"). Position-independent (survives export
 *       reorders) and resolvable without parsing data.json — so a shared link's
 *       class is known before the data loads (App.tsx eager background load).
 *   a   ascendancy id (e.g. "Witch3"), omitted when none is selected. The
 *       internal id — not the display name — so it survives ascendancy reworks.
 *   n   shared allocations — sorted-ascending numeric node keys, delta-encoded
 *       LEB128 varints, base64url
 *   w1  Weapon Set 1-only allocations (same encoding), omitted when empty
 *   w2  Weapon Set 2-only allocations (same encoding), omitted when empty
 *   w3  optional third branch for Manifold Master
 *   wm  comma-separated mastery keys in set order, with empty slots preserved
 *   at_<choice>  node keys for each chosen attribute bonus (same encoding)
 *   ht / uh  Heroic Tragedy or Undying Hate (socket, seed, leader)
 *   ep  endgame points (martyr, olroth or both), omitted for base budgets
 *   q   collected campaign rewards and choices
 *   g   optional support tier and ordered skill rows
 *   ad  default bonus for future attribute allocations, omitted when unspecified
 *
 * Backward compatibility: pre-weapon-set links carry only `n=` (the full
 * allocation). Those decode as shared-only — `n` → shared, `w1`/`w2` empty,
 * Weapon Set 1 active.
 *
 * Names/ids instead of indices: class names + ascendancy ids are the app's own
 * stable identifiers (the store keys off them), so they don't shift when the
 * export reorders or renames display labels. Legacy `p=` / `ap=` cap params
 * from earlier builds are ignored — caps derive from game rules and allocated
 * ascendancy bonuses. Legacy PoE 1 mastery data (`m`) is unrelated to `wm`.
 */

export interface ShareHashRaw {
  version: string;
  className: string;
  ascendancyId: string | null; // null = no ascendancy
  sharedKeys: string[];
  set1Keys: string[];
  set2Keys: string[];
  set3Keys?: string[];
  masteries?: WeaponMasteries;
  attributeChoices?: AttributeChoices;
  endgame?: EndgamePoints;
  campaign?: CampaignPlan;
  gems?: GemPlan;
  jewel?: JewelPlan;
  defaultAttribute?: AttributeChoice;
}

export function encodeShareHash(s: Readonly<ShareHashRaw>): string {
  const parts = [
    `v=${encodeURIComponent(s.version)}`,
    `c=${encodeURIComponent(s.className)}`,
  ];
  if (s.ascendancyId) parts.push(`a=${encodeURIComponent(s.ascendancyId)}`);
  if (s.sharedKeys.length > 0) parts.push(`n=${encodeNodeKeys(s.sharedKeys)}`);
  if (s.set1Keys.length > 0) parts.push(`w1=${encodeNodeKeys(s.set1Keys)}`);
  if (s.set2Keys.length > 0) parts.push(`w2=${encodeNodeKeys(s.set2Keys)}`);
  if (s.set3Keys?.length) parts.push(`w3=${encodeNodeKeys(s.set3Keys)}`);
  if (s.masteries) parts.push(`wm=${WEAPON_MODES.map((mode) => s.masteries?.[mode] ?? '').join(',')}`);
  if (s.endgame) parts.push('ep=' + s.endgame);
  for (const choice of ATTRIBUTE_CHOICES) {
    const keys = Object.entries(s.attributeChoices ?? {}).filter(([, value]) => value === choice).map(([key]) => key);
    if (keys.length) parts.push(`at_${choice}=${encodeNodeKeys(keys)}`);
  }
  if (s.campaign) parts.push('q=' + Object.entries(s.campaign).map(([key, id]) => key === String(id) ? key : key + ':' + id).join(','));
  if (s.gems) parts.push(`g=${encodeGemPlan(s.gems)}`);
  if (s.jewel && s.version === JEWEL_VERSION) parts.push(`${familyFor(s.jewel.leader)}=${s.jewel.socket},${s.jewel.seed},${s.jewel.leader}`);
  if (s.defaultAttribute) parts.push(`ad=${s.defaultAttribute}`);
  return `#${parts.join('&')}`;
}

export function decodeShareHash(hash: string): ShareHashRaw | null {
  if (!hash.startsWith('#')) return null;
  const params = new URLSearchParams(hash.slice(1));

  const version = params.get('v');
  if (!version) return null;
  const className = params.get('c');
  if (!className) return null;

  const ascendancyId = params.get('a');
  const choices = Object.fromEntries(ATTRIBUTE_CHOICES.flatMap((choice) =>
    decodeNodeKeys(params.get(`at_${choice}`) ?? '').map((key) => [key, choice])));
  const endgame = parseEndgame(params.get('ep'));
  const rewards = params.get('q')?.split(',') ?? [];
  const campaign = parseCampaign(Object.fromEntries(rewards.filter(item => /^\d{1,5}(:\d{1,5})?$/.test(item)).map(item => {
    const [key, id = key] = item.split(':');
    return [key, Number(id)];
  })));
  const gems = decodeGemPlan(params.get('g'));
  const family = params.has('uh') ? 'uh' : 'ht';
  const fields = params.get(family)?.split(',');
  const candidate = version === JEWEL_VERSION && !(params.has('uh') && params.has('ht')) &&
    fields?.length === 3 && /^\d{2,5}$/.test(fields[1]!)
    ? parseJewel({ socket: fields[0], seed: Number(fields[1]), leader: fields[2] }) : undefined;
  const jewel = candidate && familyFor(candidate.leader) === family ? candidate : undefined;
  const defaultAttribute = params.get('ad');
  const slots = params.get('wm')?.split(',');
  const masteries = slots && parseMasteries(Object.fromEntries(WEAPON_MODES.map((mode, i) => [mode, slots[i]])));
  return {
    version,
    className,
    ascendancyId: ascendancyId || null, // '' or absent → no ascendancy
    sharedKeys: decodeNodeKeys(params.get('n') ?? ''),
    set1Keys: decodeNodeKeys(params.get('w1') ?? ''),
    set2Keys: decodeNodeKeys(params.get('w2') ?? ''),
    ...(params.has('w3') && { set3Keys: decodeNodeKeys(params.get('w3') ?? '') }),
    ...(masteries && { masteries }),
    ...(endgame && { endgame }),
    ...(Object.keys(choices).length ? { attributeChoices: choices } : {}),
    ...(campaign && { campaign }),
    ...(gems && { gems }),
    ...(jewel && { jewel }),
    ...(isAttributeChoice(defaultAttribute) ? { defaultAttribute } : {}),
  };
}

/** Map a decoded share-hash into a snapshot the store can `loadSnapshot()`.
 *  Validates the class name + ascendancy id against the live data and drops
 *  allocated keys that no longer exist (version drift). Returns null if the
 *  class is unknown/unplayable. An ascendancy that doesn't belong to the class
 *  (or isn't playable) is dropped to "no ascendancy" rather than failing. */
export function reconcileShareHash(
  raw: ShareHashRaw,
  data: TreeData,
): Omit<BuildSnapshot, 'version'> | null {
  return reconcileSnapshot({
    version: raw.version, className: raw.className, ascendancyId: raw.ascendancyId,
    shared: raw.sharedKeys, set1: raw.set1Keys, set2: raw.set2Keys, set3: raw.set3Keys, masteries: raw.masteries,
    endgame: raw.endgame, campaign: raw.campaign, gems: raw.gems, jewel: raw.jewel,
    attributeChoices: raw.attributeChoices, defaultAttribute: raw.defaultAttribute,
  }, data);
}

// ---------- varint / delta / base64url plumbing ----------

function encodeNodeKeys(keys: readonly string[]): string {
  const nums = keys
    .map((k) => Number(k))
    .filter((n) => Number.isFinite(n) && Number.isInteger(n) && n >= 0)
    .sort((a, b) => a - b);
  const bytes: number[] = [];
  let prev = 0;
  for (const n of nums) {
    writeVarint(bytes, n - prev);
    prev = n;
  }
  return base64urlEncode(new Uint8Array(bytes));
}

function decodeNodeKeys(encoded: string): string[] {
  if (encoded.length === 0) return [];
  try {
    const bytes = base64urlDecode(encoded);
    const out: string[] = [];
    let i = 0;
    let acc = 0;
    while (i < bytes.length) {
      const r = readVarint(bytes, i);
      acc += r.value;
      i = r.next;
      out.push(String(acc));
    }
    return out;
  } catch {
    return [];
  }
}

/** LEB128 unsigned varint write — 7 data bits per byte, high bit = "more". */
function writeVarint(out: number[], n: number): void {
  let v = n >>> 0;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v & 0x7f);
}

function readVarint(bytes: Uint8Array, start: number): { value: number; next: number } {
  let value = 0;
  let shift = 0;
  let i = start;
  while (i < bytes.length) {
    const b = bytes[i++] ?? 0;
    value |= (b & 0x7f) << shift;
    if ((b & 0x80) === 0) return { value: value >>> 0, next: i };
    shift += 7;
    if (shift > 35) throw new Error('Varint too long');
  }
  throw new Error('Truncated varint');
}

function base64urlEncode(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return globalThis.btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64urlDecode(s: string): Uint8Array {
  // Restore base64 padding and reverse URL-safe substitutions.
  const padding = '==='.slice((s.length + 3) % 4);
  const padded = (s + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = globalThis.atob(padded);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
