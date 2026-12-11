import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useStore } from '../state/store';
import { bucketOf } from '../state/allocation';
import { proposeNodeEdit, modeName } from '../interaction/nodeActions';
import type { TreeData } from '../data/types';
import { nodePanelTheme } from './theme';
import { stripStatsMarkup } from '../interaction/statsMarkup';
import { classOverrides } from '../data/passiveDisplay';

/** Full, scrollable details and actions are explicit keyboard/search inspection,
 * separate from the ordinary pointer tooltip. Native dialog manages focus. */
export default function KeyboardNodeInspector({ nodeKey, data, children }: Readonly<{
  nodeKey: string; data: TreeData; children: ReactNode;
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
  return <dialog ref={ref} className="keyboard-node-inspector" style={nodePanelTheme}
    aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); dismiss(); }}
    onKeyDown={(e) => e.stopPropagation()}>
    <h2 id={titleId} className="visually-hidden">{classOverrides(data, state.className)[nodeKey]?.name ?? data.nodes[nodeKey]?.name}</h2>
    {children}
    <div className="keyboard-node-actions">
      {!inspectionOnly && state.weaponSetsEnabled && <p>Editing: {modeName[state.allocationMode]}</p>}
      {error && <p role="status">{error}</p>}
      {variants?.map(({ effect }) => {
        const key = String(effect);
        const option = data.nodes[key]!;
        const current = state.allocation.shared.has(key);
        return <button type="button" className="passive-variant" key={key} aria-pressed={current}
          disabled={current || state.allocationMode !== 'shared'} onClick={() => {
            dismiss();
            useStore.getState().requestNodeAllocation(key, data);
          }}>
          <strong>{option.name}{current && ' (selected)'}</strong>
          {option.stats?.map((stat) =>
            <span key={stat}>{stripStatsMarkup(stat)}</span>)}
        </button>;
      })}
      <button type="button" onClick={dismiss}>Close</button>
      {!inspectionOnly && !error && (!variants || allocated) && <button type="button" onClick={() => {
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
