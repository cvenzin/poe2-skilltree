import DialogHeader from './DialogHeader';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useStore } from '../state/store';
import { bucketOf } from '../state/allocation';
import { proposeNodeEdit, modeName } from '../interaction/nodeActions';
import type { TreeData } from '../data/types';
import { stripStatsMarkup } from '../interaction/statsMarkup';
import { grantedSkillFor } from '../data/passiveDisplay';
import GrantedSkillInfo from './GrantedSkillInfo';

/** Full, scrollable details and actions are explicit keyboard/search inspection,
 * separate from the ordinary pointer tooltip. Native dialog manages focus. */
export default function KeyboardNodeInspector({ nodeKey, data, title, children }: Readonly<{
  nodeKey: string; data: TreeData; title: string; children: ReactNode;
}>) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const state = useStore();
  const inspectionOnly = data.nodes[nodeKey]?.isBlighted;
  const proposal = inspectionOnly ? null : proposeNodeEdit(nodeKey, data, state);
  const error = typeof proposal === 'string' ? proposal : proposal?.error;
  const allocated = bucketOf(state.allocation, nodeKey) !== null;
  const variants = data.nodes[nodeKey]?.variantEffects;
  const attribute = allocated && data.nodes[nodeKey]?.isGenericAttribute;
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const dismiss = () => { ref.current?.close(); useStore.getState().dismissInspection(); };
  return <dialog ref={ref} className="ui-dialog keyboard-node-inspector"
    aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); dismiss(); }}
    onKeyDown={(e) => e.stopPropagation()}>
    <DialogHeader titleId={titleId} closeLabel="Close inspection" onClose={dismiss}
      title={title} />
    {children}
    <div className="ui-dialog-actions keyboard-node-actions">
      {!inspectionOnly && state.weaponSetsEnabled && <p>Editing: {modeName[state.allocationMode]}</p>}
      {error && <p role="status" className="ui-warning">{error}</p>}
      {variants?.map(({ effect }) => {
        const key = String(effect);
        const option = data.nodes[key]!;
        const current = state.allocation.shared.has(key);
        const skill = grantedSkillFor(option, data.nodes[nodeKey]);
        const button = <button type="button" className="ui-button passive-variant" key={key} aria-pressed={current}
          disabled={current || state.allocationMode !== 'shared'} onClick={() => {
            dismiss();
            useStore.getState().requestNodeAllocation(key, data);
          }}>
          <strong>{option.name}{current && ' (selected)'}</strong>
          {option.stats?.map((stat) =>
            <span key={stat}>{stripStatsMarkup(stat)}</span>)}
        </button>;
        if (!skill) return button;
        return <div className="passive-variant-choice" key={key}>
          {button}
          <GrantedSkillInfo skill={skill} display={current ? 'selected' : 'option'} />
        </div>;
      })}
      <button type="button" className="ui-button" onClick={dismiss}>Close</button>
      {!inspectionOnly && !error && (!variants || allocated) && <button type="button" className={allocated && !attribute ? 'ui-button ui-danger' : 'ui-button ui-primary'} onClick={() => {
        const live = useStore.getState();
        if (live.hovered?.nodeKey !== nodeKey || live.status.kind !== 'ready' || live.status.data !== data) return;
        dismiss();
        if (attribute) live.openAttributeEditor({ kind: 'node', nodeKey });
        else if (allocated) live.requestRemoval(nodeKey, data);
        else live.requestNodeAllocation(nodeKey, data);
      }}>{attribute ? 'Edit attribute' : allocated ? 'Remove node' : 'Allocate path'}</button>}
    </div>
  </dialog>;
}
