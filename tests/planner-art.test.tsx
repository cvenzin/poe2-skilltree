import { readFileSync } from 'node:fs';
import { Container, Sprite, Texture } from 'pixi.js';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { supports } from '../src/data/gemCatalogue';
import { normalizeTreeData } from '../src/data/normalize';
import supportArt from '../src/data/supportArt.json';
import type { RawTreeData } from '../src/data/types';
import { buildAtlasBundle, type AtlasJson } from '../src/render/atlas';
import { campaignArt, drawCampaignRewards } from '../src/render/tree/campaign';
import type { MountContext } from '../src/render/tree/types';
import BuildPortrait from '../src/ui/BuildPortrait';

const raw = JSON.parse(readFileSync('public/trees/1.0.1/data.json', 'utf8')) as RawTreeData;
const data = normalizeTreeData(raw, '1.0.1');

it('maps every support rank to an existing cell, allowing shared art', async () => {
  expect(Object.keys(supportArt).sort()).toEqual(supports.map(gem => gem.id).sort());
  const frames = new Set(Object.values(supportArt));
  expect(frames).toEqual(new Set(Array.from({ length: frames.size }, (_, i) => i)));
  expect(await sharp('public/supports-1.0.webp').metadata()).toMatchObject({
    width: 16 * 64, height: Math.ceil(frames.size / 16) * 64,
  });
});

it('has a distinct portrait for every playable class and ascendancy', async () => {
  const characters = [...data.playableClassIndices.map(i => data.classes[i]!.name), ...data.playableAscendancyIds];
  const portrait = (id: string) => renderToStaticMarkup(<BuildPortrait character={id} size={24} />);
  const images = characters.map(portrait);
  expect(images.every(image => image.includes('portraits-1.0.webp'))).toBe(true);
  expect(new Set(images).size).toBe(characters.length);
  expect(portrait('Unknown')).toContain('favicon.svg');
  expect(await sharp('public/portraits-1.0.webp').metadata()).toMatchObject({ width: 480, height: 480 });
});

it('covers all campaign reward states and choices within the atlas', async () => {
  const { frames, meta } = JSON.parse(readFileSync('public/campaign-rewards.json', 'utf8')) as AtlasJson;
  const { width, height } = await sharp('public/' + meta.image).metadata();
  expect(meta.size).toEqual({ w: width, h: height });
  for (const { frame } of Object.values(frames)) {
    expect(frame.x + frame.w).toBeLessThanOrEqual(width);
    expect(frame.y + frame.h).toBeLessThanOrEqual(height);
  }
  expect(frames.bonusbg).toBeDefined();
  expect(frames.bonusbgcanallocate).toBeDefined();
  for (const [key, reward] of Object.entries(data.campaignRewards!)) {
    expect(frames[campaignArt(key)!]).toBeDefined();
    for (const option of reward.options) expect(frames[campaignArt(key, option.id)!]).toBeDefined();
  }
  expect(campaignArt('52660', 23584)).toBe('a3potionblue');
  expect(campaignArt('52660', 51539)).toBe('a3potionred');
  expect(campaignArt('52660', 1322)).toBe('a3potiongreen');
});

it('keeps a choice made while reward textures are loading and preserves search bounds', async () => {
  const reward = data.campaignRewards!['52660']!;
  const parent = new Container();
  const ctx = { nodeWraps: new Map() } as MountContext;
  const bundle = buildAtlasBundle('1.0.1', []);
  const path = 'Art/2DArt/SkillIcons/passives/' + reward.icon + '.png';
  const sheet = (name: string, ...frames: string[]) => {
    const textures = new Map(frames.map(label => [label, new Texture({ source: Texture.WHITE.source, label })]));
    bundle.atlases.set(name, { name, textures, imageUrl: '' });
  };
  sheet('skills', 'normalActive:' + path);
  sheet('skills-disabled', 'normalInactive:' + path);
  sheet('frame', 'frame:AscendancyFrameMultichoiceAllocated', 'frame:AscendancyFrameMultichoiceUnallocated');
  const pending = Promise.withResolvers<boolean>();
  bundle.ensure = () => pending.promise;
  const update = drawCampaignRewards(parent, { ...data, campaignRewards: { 52660: reward } }, bundle, ctx);
  update();
  const wrap = ctx.nodeWraps.get('52660')!;
  const icon = wrap.children[1] as Sprite;
  expect(icon.texture.label).toBe('normalInactive:' + path);
  const width = wrap.getLocalBounds().width;
  update({ 52660: 23584 });
  sheet('campaign-rewards', 'bonusbg', 'bonusbgcanallocate', 'a3potionblue', 'a3potionunallocated');
  pending.resolve(true);
  await pending.promise;
  expect(icon.texture.label).toBe('a3potionblue');
  expect(wrap.getLocalBounds().width).toBe(width);
  update();
  expect(icon.texture.label).toBe('a3potionunallocated');
  parent.destroy({ children: true });
  for (const atlas of bundle.atlases.values()) for (const tex of atlas.textures.values()) tex.destroy(false);
});
