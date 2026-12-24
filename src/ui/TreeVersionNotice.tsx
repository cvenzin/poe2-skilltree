import { useState } from 'react';
import { useStore } from '../state/store';
import { getPatchUpdateVersion } from '../data/versions';
import { prepareBuildVersionChange, type BuildVersionChange } from '../state/buildVersionChange';
import ControlIcon from './ControlIcon';

export default function TreeVersionNotice({ onReview }: Readonly<{ onReview: (change: BuildVersionChange) => void }>) {
  const activeVersion = useStore((s) => s.activeVersion);
  const targetVersion = getPatchUpdateVersion(activeVersion);
  const [checking, setChecking] = useState(false);

  if (!targetVersion || !activeVersion) return null;

  const checkUpdate = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const change = await prepareBuildVersionChange(targetVersion, {
        reportEdit: () => useStore.getState().setValidationMessage('The build changed. Check the update again.'),
      });
      if (change) onReview(change);
    } finally {
      setChecking(false);
    }
  };

  return (
    <button type="button" className="tree-update ui-button" aria-haspopup="dialog"
      aria-disabled={checking} aria-busy={checking} onClick={() => { void checkUpdate(); }}>
      <ControlIcon name="update" size={16} />
      {checking ? 'Checking…' : `Update to ${targetVersion}`}
    </button>
  );
}
