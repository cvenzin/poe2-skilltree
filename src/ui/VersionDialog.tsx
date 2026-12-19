import { useEffect, useId, useRef } from 'react';
import type { TreeData } from '../data/types';
import { commitBuildVersionChange, type BuildVersionChange } from '../state/buildVersionChange';
import { useStore } from '../state/store';
import DialogHeader from './DialogHeader';

interface Props {
  change: BuildVersionChange;
  data: TreeData;
  onClose: () => void;
}

/** Both patch controls review the same losses before creating a copy. */
export default function VersionDialog({ change, data, onClose }: Readonly<Props>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const title = useId();
  const droppedNames = change.droppedKeys.map((key) => data.nodes[key]?.name ?? `Node ${key}`);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    cancel.current?.focus();
    return () => el?.close();
  }, []);
  const dismiss = () => {
    dialog.current?.close();
    onClose();
  };
  const confirm = () => {
    if (commitBuildVersionChange(change) === 'edited') {
      useStore.getState().setValidationMessage('The build changed. Check the update again.');
    }
    dismiss();
  };

  return (
    <dialog ref={dialog} className="ui-dialog version-dialog" aria-labelledby={title}
      onCancel={(e) => { e.preventDefault(); dismiss(); }} onKeyDown={(e) => e.stopPropagation()}>
      <DialogHeader titleId={title} title={`Copy to tree ${change.targetVersion}?`}
        closeLabel="Close patch review" onClose={dismiss} />
      <div className="ui-dialog-body">
        <p>Your original build will be kept. These changes affect the copy.</p>
        {droppedNames.length > 0 && (
          <>
            <p>
              {droppedNames.length} allocated {droppedNames.length === 1 ? 'node will' : 'nodes will'} be removed to keep the build valid in this tree version.
            </p>
            <ul>
              {droppedNames.slice(0, 5).map((name, index) => (
                <li key={`${name}-${index}`}>{name}</li>
              ))}
              {droppedNames.length > 5 && (
                <li>And {droppedNames.length - 5} more</li>
              )}
            </ul>
          </>
        )}
        {change.ascendancyCleared && (
          <p>The selected ascendancy will be cleared.</p>
        )}
        {change.droppedAttributeChoices > 0 && (
          <p>
            {change.droppedAttributeChoices} attribute {change.droppedAttributeChoices === 1 ? 'choice will' : 'choices will'} be cleared.
          </p>
        )}
        {change.defaultAttributeCleared && (
          <p>The default attribute choice will be cleared.</p>
        )}
      </div>
      <div className="ui-dialog-actions">
        <button ref={cancel} type="button" onClick={dismiss} className="ui-button">Cancel</button>
        <button type="button" onClick={confirm} className="ui-button ui-primary">Update a copy</button>
      </div>
    </dialog>
  );
}
