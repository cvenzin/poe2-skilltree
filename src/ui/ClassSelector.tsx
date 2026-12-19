import { useId, useRef, useState } from 'react';
import type { ClassEntry } from '../data/types';
import { isEmptyAllocation, type Allocation } from '../state/allocation';
import { useStore } from '../state/store';
import DialogHeader from './DialogHeader';

export default function ClassSelector({ className, playableClasses }: Readonly<{
  className: string | null;
  playableClasses: readonly ClassEntry[];
}>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const selector = useRef<HTMLSelectElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const title = useId();
  const description = useId();
  const [pending, setPending] = useState<{ name: string; source: Allocation } | null>(null);

  const request = (name: string) => {
    const state = useStore.getState();
    if (name === state.className) return;
    if (isEmptyAllocation(state.allocation)) {
      state.setClass(name);
      return;
    }
    setPending({ name, source: state.allocation });
    dialog.current?.showModal();
    cancel.current?.focus();
  };

  const confirm = () => {
    const state = useStore.getState();
    if (pending && pending.source === state.allocation) state.setClass(pending.name);
    dialog.current?.close();
  };

  return <>
    <label className="toolbar-field">
      <span>Class</span>
      <select ref={selector} className="ui-field" value={className ?? ''} onChange={(e) => request(e.target.value)}>
        {playableClasses.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
      </select>
    </label>
    <dialog ref={dialog} className="ui-dialog" role="alertdialog" aria-labelledby={title}
      aria-describedby={description} onClose={() => { setPending(null); selector.current?.focus(); }} onKeyDown={(e) => e.stopPropagation()}>
      <DialogHeader titleId={title} title={`Change class to ${pending?.name ?? ''}?`}
        closeLabel="Close class change" onClose={() => dialog.current?.close()} />
      <div className="ui-dialog-body">
        <p id={description}>This clears all allocations in the current build and cannot be undone.</p>
      </div>
      <div className="ui-dialog-actions">
        <button ref={cancel} type="button" className="ui-button" onClick={() => dialog.current?.close()}>Cancel</button>
        <button type="button" className="ui-button ui-danger" onClick={confirm}>Change class</button>
      </div>
    </dialog>
  </>;
}
