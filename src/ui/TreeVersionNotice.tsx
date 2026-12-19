import { useState } from 'react';
import { useStore } from '../state/store';
import { getPatchUpdateVersion } from '../data/versions';
import { changeBuildVersion, type BuildVersionChange } from '../state/buildVersionChange';
import { useBuildLibrary } from '../state/buildLibrary';

export default function TreeVersionNotice({ reviewLosses }: Readonly<{ reviewLosses: (change: BuildVersionChange) => void }>) {
  const activeVersion = useStore((s) => s.activeVersion);
  const draft = useBuildLibrary((s) => !s.library.activeId);
  const targetVersion = getPatchUpdateVersion(activeVersion);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!targetVersion || !activeVersion) return null;

  const checkUpdate = async () => {
    setChecking(true);
    setError(null);
    try {
      await changeBuildVersion(targetVersion, {
        reviewLosses,
        reportError: setError,
        reportEdit: () => setError('The build changed while checking. Check the update again.'),
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="tree-update" role="region" aria-label="Tree update">
      <button type="button" onClick={() => { void checkUpdate(); }} disabled={checking} className="ui-button">
        {checking ? 'Checking…' : draft ? `Save draft and copy to ${targetVersion}` : `Copy to ${targetVersion}`}
      </button>
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
