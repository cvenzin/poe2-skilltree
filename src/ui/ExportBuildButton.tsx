import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { TreeData } from '../data/types';
import ExportBuildDialog from './ExportBuildDialog';

export default function ExportBuildButton({ data }: Readonly<{ data: TreeData }>) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const onClose = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };
  return (
    <>
      <button ref={buttonRef} className="ui-button ui-primary build-export-button" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Export to PoE 2
      </button>
      {open && createPortal(<ExportBuildDialog data={data} onClose={onClose} />, document.body)}
    </>
  );
}
