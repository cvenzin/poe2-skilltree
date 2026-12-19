import ControlIcon from './ControlIcon';
interface Props {
  titleId: string;
  title: string;
  closeLabel: string;
  onClose: () => void;
}

export default function DialogHeader({ titleId, title, closeLabel, onClose }: Readonly<Props>) {
  return (
    <header className="ui-dialog-header">
      <h2 id={titleId}>{title}</h2>
      <CloseButton closeLabel={closeLabel} onClose={onClose} />
    </header>
  );
}

export function CloseButton({ closeLabel, onClose }: Readonly<Pick<Props, 'closeLabel' | 'onClose'>>) {
  return (
    <button type="button" className="ui-close" aria-label={closeLabel} onClick={onClose}>
      <ControlIcon name="close" />
    </button>
  );
}
