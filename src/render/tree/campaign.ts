import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import type { TreeData } from '../../data/types';
import type { CampaignPlan } from '../../state/campaign';
import { getFrame, type AtlasBundle } from '../atlas';
import type { MountContext } from './types';
import { attachNodeInteraction } from './nodeInteraction';

// The closest two centres are 189 units apart. Keep the original hit area.
const diameter = 152;
const atlasName = 'campaign-rewards';
const rewards: Record<string, string> = {
  34570: 'a1wolfhead', 46213: 'a1skull', 17386: 'a1candlemass',
  22820: 'a2altar', 49308: 'a2shrine',
  14354: 'a3skull', 52660: 'a3potion', 49123: 'a3flamecore',
  9654: 'a4hinekora', 30762: 'a4tattoodex', 61559: 'a4tattooint', 7855: 'a4tattoostr',
  61963: 'a4sharkfin', 64768: 'a4goddess', 48343: 'a5vial', 55625: 'a5skull',
  44745: 'endgamequestrune2', 7753: 'endgamequestrune3', 57906: 'endgamequestrune4',
};
const choices: Record<number, string> = {
  59392: 'a2altarleft', 53229: 'a2altarright',
  51539: 'a3potionred', 1322: 'a3potiongreen', 23584: 'a3potionblue',
  37114: 'a4goddessleft', 57480: 'a4goddessright',
};

export function campaignArt(key: string, selected?: number) {
  const base = rewards[key];
  if (!base) return;
  if (selected !== undefined) return choices[selected] ?? base;
  return base.startsWith('endgame') ? base : base + 'unallocated';
}

export function drawCampaignRewards(parent: Container, data: TreeData, atlases: AtlasBundle, ctx: MountContext) {
  const updates = Object.entries(data.campaignRewards ?? {}).map(([key, reward]) => {
    const wrap = parent.addChild(new Container());
    wrap.position.set(reward.x, reward.y);
    // Exclude the highlight's transparent padding from search ring sizing.
    const bounds = new Rectangle(-diameter / 2, -diameter / 2, diameter, diameter);
    wrap.hitArea = bounds;
    wrap.boundsArea = bounds;
    const background = wrap.addChild(new Sprite());
    const icon = wrap.addChild(new Sprite());
    const frame = wrap.addChild(new Sprite());
    for (const sprite of [background, icon, frame]) sprite.anchor.set(.5);
    attachNodeInteraction(wrap, key, data, ctx);
    ctx.nodeWraps.set(key, wrap);
    return (plan?: CampaignPlan) => {
      const selected = plan?.[key];
      const active = selected !== undefined;
      const textures = atlases.atlases.get(atlasName)?.textures;
      const art = textures?.get(campaignArt(key, selected) ?? '');
      const backing = textures?.get('bonusbg');
      const glow = textures?.get('bonusbgcanallocate');
      if (art && backing && glow) {
        background.texture = backing;
        background.setSize(diameter);
        icon.texture = art;
        icon.setSize(diameter * 168 / 188);
        // Expedition boons have only one item texture each.
        icon.alpha = !active && rewards[key]?.startsWith('endgame') ? .52 : 1;
        frame.texture = glow;
        frame.setSize(diameter * 248 / 188);
        frame.alpha = active ? .72 : 0;
        return;
      }

      // Keep every reward usable during loading or if the sheet fails.
      background.texture = Texture.EMPTY;
      const type = reward.options.length > 1 ? 'Multichoice' : 'Normal';
      const path = 'Art/2DArt/SkillIcons/passives/' + reward.icon + '.png';
      icon.texture = active ? getFrame(atlases, 'skills', 'normalActive:' + path)
        : getFrame(atlases, 'skills-disabled', 'normalInactive:' + path);
      frame.texture = getFrame(atlases, 'frame', 'frame:AscendancyFrame' + type + (active ? 'Allocated' : 'Unallocated'));
      frame.setSize(diameter);
      icon.setSize(type === 'Normal' ? 64 : 88);
    };
  });

  let current: CampaignPlan | undefined;
  function update(plan?: CampaignPlan) {
    current = plan;
    for (const apply of updates) apply(plan);
  }
  if (updates.length && !atlases.atlases.has(atlasName)) {
    void atlases.ensure(atlasName).then(() => {
      if (ctx.cancelled || parent.destroyed || !atlases.atlases.has(atlasName)) return;
      update(current);
      ctx.requestRender?.();
    }, () => { /* Keep the bundled passive icons. */ });
  }
  return update;
}
