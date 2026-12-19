import ControlIcon from './ControlIcon';
import { useState } from 'react';
import { autoUpdate, flip, FloatingPortal, offset, safePolygon, shift, useClick, useDismiss,
  useFloating, useFocus, useHover, useInteractions, useRole } from '@floating-ui/react';

/** Full build details without expanding the closed native selector. */
export default function BuildNamePreview({ name, details }: Readonly<{ name: string; details: string }>) {
  const [open, setOpen] = useState(false);
  const { refs: { setReference, setFloating }, floatingStyles, context } = useFloating({
    open, onOpenChange: setOpen, placement: 'bottom-end', whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip(), shift({ padding: 16 })],
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useHover(context, { mouseOnly: true, handleClose: safePolygon() }), useFocus(context), useClick(context),
    useDismiss(context), useRole(context, { role: 'tooltip' }),
  ]);
  return <>
    <button ref={setReference} type="button" className="ui-button build-name-preview__trigger"
      aria-label="Show full build name" aria-expanded={open} {...getReferenceProps()}>
      <ControlIcon name="info" />
    </button>
    {open && <FloatingPortal>
      <div ref={setFloating} className="ui-popover build-name-preview" {...getFloatingProps()} style={floatingStyles}>
        <strong>{name}</strong><span>{details}</span>
      </div>
    </FloatingPortal>}
  </>;
}
