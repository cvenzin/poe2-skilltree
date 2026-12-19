import { useEffect, useState } from 'react';
import { useStore } from '../state/store';
import { shareCurrentBuild } from '../state/buildActions';

const TOAST_MS = 1500;

/** Copies a snapshot of the current build to the clipboard. */
export default function ShareButton() {
  const className = useStore((s) => s.className);

  const [notice, setNotice] = useState<{ copied: boolean } | null>(null);

  // A second copy gets its own full display interval, even for the same outcome.
  useEffect(() => {
    if (!notice) return;
    const timer = globalThis.setTimeout(() => setNotice(null), TOAST_MS);
    return () => globalThis.clearTimeout(timer);
  }, [notice]);

  const onClick = async () => {
    const url = shareCurrentBuild();
    if (!url) return;

    try {
      await globalThis.navigator.clipboard.writeText(url);
      setNotice({ copied: true });
    } catch {
      setNotice({ copied: false });
    }
  };

  return (
    <div className="share-control">
      <button
        type="button"
        onClick={() => { void onClick(); }}
        className="ui-button"
        disabled={!className}
        title="Copy a shareable URL of this build"
      >
        Share
      </button>
      <output aria-live="polite" data-copied={notice?.copied}>
        {notice && (notice.copied ? 'Link copied' : 'Clipboard blocked')}
      </output>
    </div>
  );
}
