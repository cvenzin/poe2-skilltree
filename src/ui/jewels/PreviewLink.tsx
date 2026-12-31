import { useEffect, useState } from 'react';
import { jewelLink } from '../../jewels/link';
import type { JewelPlan } from '../../jewels/plan';
import ControlIcon from '../ControlIcon';

export default function PreviewLink({ plan }: Readonly<{ plan: JewelPlan }>) {
  const [notice, setNotice] = useState<'copied' | 'manual'>();
  useEffect(() => {
    if (notice !== 'copied') return;
    const timer = setTimeout(() => setNotice(undefined), 2000);
    return () => clearTimeout(timer);
  }, [notice]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(jewelLink(plan, location.origin));
      setNotice('copied');
    } catch { setNotice('manual'); }
  }
  return <>
    <button type="button" className="ui-button tj-link" aria-label="Copy jewel preview link"
      title="Copy this jewel and socket without your build" onClick={() => void copy()}>
      <ControlIcon name={notice === 'copied' ? 'check' : 'link'} />
      <span aria-live="polite">{notice === 'copied' ? 'Copied' : 'Share jewel'}</span>
    </button>
    {notice === 'manual' && <label className="toolbar-field tj-manual">Copy this preview link
      <input readOnly autoFocus className="ui-field" onFocus={e => e.target.select()}
        onClick={e => e.currentTarget.select()} value={jewelLink(plan, location.origin)} />
    </label>}
  </>;
}
