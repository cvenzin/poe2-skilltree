import { useEffect, useId, useRef } from 'react';
import type { TreeData } from '../data/types';
import { commitBuildVersionChange, hasVersionLosses, type BuildVersionChange } from '../state/buildVersionChange';
import { useStore } from '../state/store';
import DialogHeader from './DialogHeader';
import ControlIcon from './ControlIcon';
import { classOverrides } from '../data/passiveDisplay';

interface Props {
  change: BuildVersionChange;
  data: TreeData;
  onClose: () => void;
  onUpdated?: (version: string) => void;
}

function groupBonuses(changes: BuildVersionChange['bonusChanges']) {
  const groups = new Map<string, { change: typeof changes[number]; count: number }>();
  for (const change of changes) {
    const signature = JSON.stringify([change.before, change.after]);
    const existing = groups.get(signature);
    if (existing) existing.count++;
    else groups.set(signature, { change, count: 1 });
  }
  return [...groups.values()];
}

function AllocationSummary({ change, data }: Readonly<Pick<Props, 'change' | 'data'>>) {
  if (!hasVersionLosses(change)) {
    return <p className="version-preserved"><ControlIcon name="check" /> All allocations preserved</p>;
  }
  const overrides = classOverrides(data, change.snapshot.className);
  const droppedNames = change.droppedKeys.map((key) => overrides[key]?.name ?? data.nodes[key]?.name ?? `Node ${key}`);
  return (
    <div className="version-losses">
      {droppedNames.length > 0 && (
        <>
          <p>
            {droppedNames.length} allocated {droppedNames.length === 1 ? 'node will' : 'nodes will'} be removed to keep the build valid in this tree version.
          </p>
          <ul>
            {droppedNames.slice(0, 5).map((name, index) => (
              <li key={change.droppedKeys[index]}>{name}</li>
            ))}
            {droppedNames.length > 5 && <li>And {droppedNames.length - 5} more</li>}
          </ul>
        </>
      )}
      {change.ascendancyCleared && <p>The selected ascendancy will be cleared.</p>}
      {change.campaignCleared && <p>Campaign rewards are unavailable on this patch and will be cleared from the copy.</p>}
      {change.jewelCleared && <p>The Timeless Jewel plan is unavailable on this patch and will be cleared.</p>}
      {change.droppedAttributeChoices > 0 && (
        <p>
          {change.droppedAttributeChoices} attribute {change.droppedAttributeChoices === 1 ? 'choice will' : 'choices will'} be cleared.
        </p>
      )}
      {change.defaultAttributeCleared && <p>The default attribute choice will be cleared.</p>}
    </div>
  );
}

/** Both patch controls review the same changes before creating a copy. */
export default function VersionDialog({ change, data, onClose, onUpdated }: Readonly<Props>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const title = useId();
  const count = change.bonusChanges.length;
  const { source, targetVersion } = change;
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    cancel.current?.focus({ preventScroll: true });
    return () => el?.close();
  }, []);
  const dismiss = () => {
    dialog.current?.close();
    onClose();
  };
  const confirm = () => {
    const result = commitBuildVersionChange(change);
    if (result === 'saved') {
      onUpdated?.(targetVersion);
    } else if (result === 'save-failed') {
      useStore.getState().setValidationMessage('Could not save the copy in this browser. Your current build is still open.');
    } else if (result === 'edited') {
      useStore.getState().setValidationMessage('The build changed. Check the update again.');
    }
    dismiss();
  };

  return (
    <dialog ref={dialog} className="ui-dialog version-dialog" aria-labelledby={title}
      onCancel={(e) => { e.preventDefault(); dismiss(); }} onKeyDown={(e) => e.stopPropagation()}>
      <DialogHeader titleId={title} title={onUpdated ? `Update to ${targetVersion}?` : `Copy to tree ${targetVersion}?`}
        closeLabel="Close patch review" onClose={dismiss} />
      <div className="ui-dialog-body">
        {onUpdated ? <p>{source.buildId
          ? `Your ${source.version} build will stay in My builds. You'll open a new copy on ${targetVersion}.`
          : `Your ${source.version} draft will be saved as “My build”. You'll open a new copy on ${targetVersion}.`}</p>
          : <p>Your original build will be kept. These changes affect the copy.</p>}
        <AllocationSummary change={change} data={data} />
        {count > 0 && <details className="version-bonuses">
          <summary>{count} allocated {count === 1 ? 'passive has' : 'passives have'} changed bonuses</summary>
          {groupBonuses(change.bonusChanges).map(({ change: { key, before, after }, count: copies }) => <section key={key}>
            <h3>{before.name}{before.name !== after.name && ` → ${after.name}`}{copies > 1 && ` (×${copies})`}</h3>
            <dl>
              <dt>{change.source.version}</dt><dd>{before.stats.join('\n') || 'No listed bonuses'}</dd>
              <dt>{change.targetVersion}</dt><dd>{after.stats.join('\n') || 'No listed bonuses'}</dd>
            </dl>
          </section>)}
        </details>}
      </div>
      <div className="ui-dialog-actions">
        <button ref={cancel} type="button" onClick={dismiss} className="ui-button">Cancel</button>
        <button type="button" onClick={confirm} className="ui-button ui-primary">
          {onUpdated ? 'Update build' : 'Update a copy'}
        </button>
      </div>
    </dialog>
  );
}
