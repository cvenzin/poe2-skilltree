import { Container, Rectangle, Sprite } from 'pixi.js';
import type { TreeData } from '../../data/types';
import type { CampaignPlan } from '../../state/campaign';
import { getFrame, type AtlasBundle } from '../atlas';
import type { MountContext } from './types';
import { attachNodeInteraction } from './nodeInteraction';

// The closest two centres are 189 units apart. Keep the multichoice frame
// inside the same footprint as the fixed rewards, even when hovered.
const diameter = 152;
const choiceIcons: Record<number, string> = {
  47471: 'FireResistNode', 24890: 'LightningResistNode', 37405: 'ColdResistNode',
  51539: 'stunstr', 1322: 'ElementalResistance2', 23584: 'manaregeneration',
  57480: 'flaskint', 28333: 'ArmourElementalDamageDeflect',
};

export function drawCampaignRewards(parent: Container, data: TreeData, atlases: AtlasBundle, ctx: MountContext) {
  const updates = Object.entries(data.campaignRewards ?? {}).map(([key, reward]) => {
    const wrap = parent.addChild(new Container());
    wrap.position.set(reward.x, reward.y);
    wrap.hitArea = new Rectangle(-diameter / 2, -diameter / 2, diameter, diameter);
    const icon = wrap.addChild(new Sprite());
    const frame = wrap.addChild(new Sprite());
    icon.anchor.set(0.5);
    frame.anchor.set(0.5);
    const type = reward.options.length > 1 ? 'Multichoice' : 'Normal';
    attachNodeInteraction(wrap, key, data, ctx);
    ctx.nodeWraps.set(key, wrap);
    return (plan?: CampaignPlan) => {
      const selected = plan?.[key];
      const active = selected !== undefined;
      const art = selected && choiceIcons[selected] || reward.icon;
      const path = 'Art/2DArt/SkillIcons/passives/' + art + '.png';
      icon.texture = active ? getFrame(atlases, 'skills', 'normalActive:' + path)
        : getFrame(atlases, 'skills-disabled', 'normalInactive:' + path);
      frame.texture = getFrame(atlases, 'frame', 'frame:AscendancyFrame' + type + (active ? 'Allocated' : 'Unallocated'));
      frame.setSize(diameter);
      // The normal frame has a wider transparent margin than the choice frame.
      icon.setSize(type === 'Normal' ? 64 : 88);
    };
  });
  return (plan?: CampaignPlan) => { for (const update of updates) update(plan); };
}
