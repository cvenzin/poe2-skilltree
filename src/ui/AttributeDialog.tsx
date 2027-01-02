import DialogHeader from './DialogHeader';
import { useEffect, useId, useRef } from 'react';
import type { TreeData } from '../data/types';
import { useStore, type AttributeEditor } from '../state/store';
import { allAllocated, bucketOf } from '../state/allocation';
import { attributeOptions, attributeRecommendation, type AttributeChoice } from '../state/attributes';
import { modeName, pathCost } from '../interaction/nodeActions';
import AttributeRemoval from './AttributeRemoval';
import AttributeIcon from './AttributeIcon';

export default function AttributeDialog({ data, editor }: Readonly<{ data: TreeData; editor: AttributeEditor }>) {
  const allocation = useStore((s) => s.allocation);
  const choices = useStore((s) => s.attributeChoices);
  const defaultChoice = useStore((s) => s.defaultAttribute);
  const ascendancyId = useStore((s) => s.ascendancyId);
  const mode = useStore((s) => s.allocationMode);
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const options = attributeOptions(data, allocation, ascendancyId);
  const nodeKey = editor.kind === 'node' ? editor.nodeKey : null;
  const selected = nodeKey ? choices[nodeKey] : defaultChoice;
  const unspecified = [...allAllocated(allocation)].filter((key) => data.nodes[key]?.isGenericAttribute && !choices[key]).length;
  const pending = editor.kind === 'default' ? editor.pending : undefined;
  const pendingCount = pending ? [...allAllocated(pending)].filter((key) =>
    data.nodes[key]?.isGenericAttribute && bucketOf(allocation, key) === null).length : 0;
  const owner = nodeKey ? bucketOf(allocation, nodeKey) : null;
  const editable = nodeKey === null || owner === mode;

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const dismiss = () => {
    ref.current?.close();
    useStore.getState().openAttributeEditor(null);
  };
  const choose = (choice: AttributeChoice) => {
    const state = useStore.getState();
    if (state.attributeEditor !== editor) return;
    if (nodeKey) {
      state.setNodeAttribute(nodeKey, choice);
      dismiss();
    } else {
      state.setDefaultAttribute(choice);
      if (pending) {
        // Recheck budgets and gates before committing the pending path.
        state.tryAllocate(pending, data);
        dismiss();
      }
    }
  };

  return (
    <dialog className="ui-dialog attribute-dialog" ref={ref} aria-labelledby={titleId} aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        if (nodeKey && useStore.getState().pendingRemoval?.key === nodeKey) useStore.getState().cancelRemoval();
        else dismiss();
      }} onKeyDown={(event) => event.stopPropagation()}>
      <DialogHeader titleId={titleId} closeLabel="Close attribute picker" onClose={dismiss}
        title={nodeKey ? 'Choose this node’s bonus' : pending ? 'New attribute nodes' : 'Default attribute'} />
      <div className="ui-dialog-body">
        <p id={descriptionId}>{nodeKey ? 'Change the bonus without removing your path.'
          : pending ? `Choose a default for the ${pendingCount} new attribute ${pendingCount === 1 ? 'node' : 'nodes'} in this path.`
            : 'Your default applies to future allocations. Existing choices stay as they are.'}</p>
        {pending && <p>Path cost: {pathCost(allocation, pending, data, ascendancyId)}</p>}
        {nodeKey && <p className="attribute-dialog__status">{selected
          ? `Selected: ${options.find((option) => option.choice === selected)?.override.name ?? 'Unspecified'}` : 'Selected: Unspecified'}
          {owner && owner !== 'shared' ? ` · Weapon ${modeName[owner]}` : ' · Shared'}</p>}
        <div className="attribute-dialog__options" aria-label="Node bonus">
          {options.map(({ choice, override }) => (
            <button key={choice} type="button" className={`ui-button attribute-dialog__option attribute-dialog__option--${choice}`}
              aria-pressed={selected === choice} disabled={!editable} onClick={() => choose(choice)}>
              <AttributeIcon icon={override.icon} />
              <strong>{override.name}</strong>
              <span className="attribute-dialog__bonus">{attributeRecommendation(override)}</span>
            </button>
          ))}
        </div>
        {!nodeKey && !pending && unspecified > 0 && (
          <button type="button" className="ui-button attribute-dialog__action" disabled={!defaultChoice}
            onClick={() => { useStore.getState().applyDefaultToUnspecified(); dismiss(); }}>
            Apply default to {unspecified} unspecified {unspecified === 1 ? 'node' : 'nodes'}
          </button>
        )}
        {nodeKey && <AttributeRemoval nodeKey={nodeKey} data={data} editable={editable} />}
      </div>
      <div className="ui-dialog-actions">
        <button type="button" className={pending ? 'ui-button' : 'ui-button ui-primary'} onClick={dismiss}>
          {pending ? 'Cancel path' : 'Done'}
        </button>
      </div>
    </dialog>
  );
}
