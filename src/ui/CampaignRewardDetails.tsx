import { useEffect, useId, useRef } from 'react';
import type { CampaignReward } from '../data/campaign';
import { stripStatsMarkup } from '../interaction/statsMarkup';
import { useStore, type HoveredNode } from '../state/store';
import ControlIcon from './ControlIcon';
import DialogHeader from './DialogHeader';
import NodeTooltipFrame from './NodeTooltipFrame';
import PassiveStats from './PassiveStats';
import { closeInspection } from './searchNavigation';
import { fontDisplay, palette } from './theme';

export default function CampaignRewardDetails({ reward, hovered }: Readonly<{
  reward: CampaignReward; hovered: HoveredNode;
}>) {
  const { nodeKey, inputType } = hovered;
  const plan = useStore(s => s.campaign);
  const selected = plan?.[nodeKey];
  const total = useStore(s => s.status.kind === 'ready' ? Object.keys(s.status.data.campaignRewards ?? {}).length : 0);
  const preview = useStore(s => !!s.jewelPreview);
  const setReward = useStore(s => s.setReward);
  const mobile = inputType === 'touch' || inputType === 'search';
  const choice = reward.options.length > 1;
  const current = reward.options.find(option => option.id === selected);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, [inputType]);
  const edit = (id: number | null) => {
    dialog.current?.close();
    closeInspection();
    setReward(nodeKey, id);
  };
  const location = <div className="campaign-location">
    <strong>{reward.area}</strong>
    <span>{reward.objective}</span>
  </div>;
  const toggle = () => edit(selected ? null : reward.options[0]!.id);
  const action = selected ? 'Mark uncollected' : 'Mark collected';
  if (inputType === 'keyboard') {
    return <dialog ref={dialog} className="ui-dialog keyboard-node-inspector campaign-dialog"
      aria-labelledby={titleId} onCancel={closeInspection} onKeyDown={event => event.stopPropagation()}>
      <DialogHeader titleId={titleId} title={reward.name} closeLabel="Close inspection" onClose={closeInspection} />
      {location}
      {!choice && <PassiveStats stats={reward.options[0]!.stats} />}
      <div className="ui-dialog-actions keyboard-node-actions">
        {choice && reward.options.map(option => {
          const active = selected === option.id;
          return <button key={option.id} className="ui-button passive-variant" type="button"
            aria-pressed={active} disabled={active || preview} onClick={() => edit(option.id)}>
            <strong>{option.name === reward.name ? stripStatsMarkup(option.stats[0]!) : option.name}
              {active && ' (selected)'}</strong>
            {option.name !== reward.name && option.stats.map(stat => <span key={stat}>{stripStatsMarkup(stat)}</span>)}
          </button>;
        })}
        <button type="button" className="ui-button" onClick={closeInspection}>Close</button>
        {(!choice || selected) && !preview &&
          <button type="button" className="ui-button ui-primary" onClick={toggle}>{action}</button>}
      </div>
    </dialog>;
  }
  const openChoices = () => useStore.getState().setHovered({ ...hovered, inputType: 'keyboard' });
  const hint = choice ? (selected ? 'Change choice' : 'Choose a bonus') : action;
  return <NodeTooltipFrame hovered={hovered} isMobile={mobile}>
    <div className="node-tooltip-title" style={{ fontFamily: fontDisplay, color: palette.textTitle }}>
      <span>{reward.name}</span>
      {mobile && <button type="button" className="node-tooltip-close" aria-label="Dismiss node inspection"
        onClick={closeInspection}><ControlIcon name="close" /></button>}
    </div>
    {location}
    <PassiveStats stats={current?.stats ?? reward.options.map(option =>
      option.name === reward.name ? option.stats.join(' ') : option.name)} />
    <div className="node-tooltip-cost">
      <span>{selected ? 'Collected' : 'Not collected'} · {Object.keys(plan ?? {}).length} / {total}</span>
      {!mobile && !preview && <strong>{hint}</strong>}
    </div>
    {mobile && !preview && <button type="button" className="ui-button node-tooltip-target"
      onClick={choice ? openChoices : toggle}>{hint}</button>}
  </NodeTooltipFrame>;
}
