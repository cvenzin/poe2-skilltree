import DialogHeader from './DialogHeader';
import { useEffect, useId, useRef, useState } from 'react';
import BuildNameField from './BuildNameField';
import { useBuildLibrary } from '../state/buildLibrary';

interface Props {
  mode: 'name' | 'duplicate' | 'delete';
  name: string;
  onClose: () => void;
  onConfirm: (name: string) => boolean;
}

export default function BuildNameDialog({ mode, name, onClose, onConfirm }: Readonly<Props>) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [value, setValue] = useState(mode === 'duplicate' ? `${name} (copy)` : name);
  const [failed, setFailed] = useState(false);
  const error = useBuildLibrary((s) => s.error);
  const deleting = mode === 'delete';
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    if (deleting) cancel.current?.focus();
    else dialog?.querySelector('input')?.select();
    return () => dialog?.close();
  }, [deleting]);
  const dismiss = () => { ref.current?.close(); onClose(); };
  return (
    <dialog ref={ref} className="ui-dialog build-name-dialog" aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); dismiss(); }} onKeyDown={(e) => e.stopPropagation()}>
      <DialogHeader titleId={titleId} closeLabel="Close build dialog" onClose={dismiss}
        title={deleting ? 'Delete saved build?' : mode === 'duplicate' ? 'Duplicate build' : 'Name your build'} />
      <form onSubmit={(e) => {
        e.preventDefault();
        if (onConfirm(value)) dismiss(); else setFailed(true);
      }}>
        <div className="ui-dialog-body">
          {deleting ? <p>Delete <strong>“{name}”</strong> from this browser? This cannot be undone.</p> :
            <>
              <BuildNameField value={value} onChange={setValue} autoFocus />
              <p className="build-library__status">{mode === 'duplicate'
                ? 'The original build stays in My builds.' : 'You’ll find this build under My builds in this browser.'}</p>
            </>}
          {failed && <p role="alert">{error ?? 'The build could not be changed. Try again.'}</p>}
        </div>
        <div className="ui-dialog-actions">
          <button ref={cancel} type="button" className="ui-button" onClick={dismiss}>Cancel</button>
          <button type="submit" className={deleting ? 'ui-button ui-danger' : 'ui-button ui-primary'} disabled={!deleting && !value.trim()}>{deleting ? 'Delete build' : 'Save build'}</button>
        </div>
      </form>
    </dialog>
  );
}
