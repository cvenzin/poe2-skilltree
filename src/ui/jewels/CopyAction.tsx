import { useEffect, useState } from 'react';
import ControlIcon from '../ControlIcon';

interface Props {
  value: () => string;
  label: string;
  title: string;
  manualLabel: string;
  preview?: boolean;
}

export default function CopyAction({ value, label, title, manualLabel, preview }: Readonly<Props>) {
  const [notice, setNotice] = useState<'copied' | 'manual'>();
  useEffect(() => {
    if (notice !== 'copied') return;
    const timer = setTimeout(() => setNotice(undefined), 2000);
    return () => clearTimeout(timer);
  }, [notice]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value());
      setNotice('copied');
    } catch { setNotice('manual'); }
  }
  return <>
    <button type="button" className={preview ? 'ui-button tj-link' : 'tj-sample'}
      aria-label={preview ? 'Copy jewel preview link' : label} title={title} onClick={() => void copy()}>
      {preview && <ControlIcon name={notice === 'copied' ? 'check' : 'link'} />}
      <span aria-live="polite">{notice === 'copied' ? 'Copied' : label}</span>
    </button>
    {notice === 'manual' && <label className="toolbar-field tj-manual">{manualLabel}
      <input readOnly autoFocus className="ui-field" onFocus={e => e.target.select()}
        onClick={e => e.currentTarget.select()} value={value()} />
    </label>}
  </>;
}
