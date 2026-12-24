import { useEffect, useState } from 'react';
import { useStore } from './state/store';
import { loadTreeData } from './data/loader';
import { VERSIONS } from './data/versions';
import { resolveBootVersion } from './state/bootVersion';
import {
  buildAtlasBundle,
  classBackgroundName,
  STATIC_ATLAS_NAMES,
  type AtlasBundle,
} from './render/atlas';
import { reconcileSnapshot, startPersistence } from './state/persistence';
import { initializeBuildLibrary } from './state/buildLibrary';
import { applyBootSnapshot, bootClassNameWithoutData, handleSharedHashChange, resolveBootClassName } from './state/buildRestore';
import TreeCanvas from './render/TreeCanvas';
import Toolbar from './ui/Toolbar';
import NodeTooltip from './ui/NodeTooltip';
import RemovalConfirmation from './ui/RemovalConfirmation';
import ValidationToast from './ui/ValidationToast';
import Attribution from './ui/Attribution';
import LoadingScreen from './ui/LoadingScreen';
import { useKeyboardShortcuts } from './ui/useKeyboardShortcuts';

export default function App() {
  const status = useStore((s) => s.status);
  const className = useStore((s) => s.className);
  const ascendancyId = useStore((s) => s.ascendancyId);
  const activeVersion = useStore((s) => s.activeVersion);
  const retryToken = useStore((s) => s.retryToken);
  const setStatus = useStore((s) => s.setStatus);
  const setActiveVersion = useStore((s) => s.setActiveVersion);
  const loadSnapshot = useStore((s) => s.loadSnapshot);
  const retry = useStore((s) => s.retry);
  // The toolbar unmounts while the new tree loads. Start the notice only
  // once the copy is restored, so slow atlas loads don't consume its timer.
  const [updatedVersion, setUpdatedVersion] = useState<string | null>(null);
  if (updatedVersion && updatedVersion !== activeVersion) setUpdatedVersion(null);
  const justUpdated = status.kind === 'ready' && status.version === updatedVersion;
  useEffect(() => {
    if (!justUpdated) return;
    const timer = globalThis.setTimeout(() => setUpdatedVersion(null), 3200);
    return () => globalThis.clearTimeout(timer);
  }, [justUpdated]);

  useKeyboardShortcuts();

  // Pick the initial version once: installed hash > saved build > default.
  // Then setting `activeVersion` kicks off the version-keyed load effect.
  useEffect(() => {
    initializeBuildLibrary();
    setActiveVersion(resolveBootVersion(globalThis.location.hash));
  }, [setActiveVersion]);

  // Load data + atlases for the active version. Re-runs on version change;
  // cleanup destroys the previous bundle so WebGL textures don't leak.
  // Boot precedence: URL hash > localStorage > defaults.
  useEffect(() => {
    if (!activeVersion) return;
    let cancelled = false;
    let loadedBundle: AtlasBundle | null = null;
    let stopPersist: (() => void) | null = null;
    void (async () => {
      try {
        setStatus({ kind: 'loading', version: activeVersion });

        // Build the bundle now and load every atlas through it, so the bundle
        // owns all texture lifecycle — cleanup below just calls destroy(), and
        // in-flight loads that land after teardown free themselves. Nothing
        // reads the bundle until `ready`, so starting empty is safe.
        const atlases = buildAtlasBundle(activeVersion, []);
        loadedBundle = atlases;

        // Static atlases don't depend on the data — load them in parallel with
        // `data.json` so the slow WebP decode overlaps the JSON fetch/parse.
        // Critical: a failure here means we can't render, so it propagates.
        const staticReady = Promise.all(STATIC_ATLAS_NAMES.map((n) => atlases.ensure(n)));
        staticReady.catch(() => { /* real handling at the await below */ });

        // The boot class is known without the parsed data — the share hash now
        // carries the class name, localStorage the saved name, else the default
        // — so start its background (the single biggest asset) right now, before
        // data.json even downloads. Best-effort; the authoritative ensure after
        // parse corrects any mismatch (e.g. a hash with a bogus class name).
        const earlyClass = bootClassNameWithoutData(activeVersion);
        atlases.ensure(classBackgroundName(earlyClass)).catch(() => { /* covered below */ });

        const data = await loadTreeData(activeVersion);
        if (cancelled) return; // cleanup's destroy() frees the bundle + in-flight loads

        await staticReady; // throws → error screen if a static atlas failed
        if (cancelled) return;

        // Authoritative boot class (covers hash + first-playable). Dedupes with
        // the early load when they agree; otherwise the lazy swapContext path
        // repaints the backdrop once this lands.
        const bootClass = resolveBootClassName(activeVersion, data);
        if (bootClass) {
          atlases.ensure(classBackgroundName(bootClass)).catch(() => { /* lazy path retries */ });
        }

        setStatus({ kind: 'ready', version: activeVersion, data, atlases });
        const migration = useStore.getState().pendingVersionMigration;
        if (migration?.version === activeVersion) {
          const migrated = reconcileSnapshot({ version: activeVersion, ...migration.snapshot }, data);
          useStore.getState().clearPendingVersionMigration();
          if (migrated) {
            loadSnapshot(migrated);
          } else {
            setUpdatedVersion(null);
            applyBootSnapshot(activeVersion, data, loadSnapshot);
            useStore.getState().setValidationMessage('The build could not be carried into this tree version.');
          }
        } else {
          applyBootSnapshot(activeVersion, data, loadSnapshot);
        }

        // Start AFTER restore so the saved build includes the loaded version
        // and reconciled allocation. Unchanged saved builds are not rewritten.
        stopPersist = startPersistence(activeVersion);
      } catch (e: unknown) {
        if (cancelled) return;
        setUpdatedVersion(null);
        setStatus({
          kind: 'error',
          version: activeVersion,
          message: e instanceof Error ? e.message : String(e),
        });
      }
    })();
    return () => {
      cancelled = true;
      stopPersist?.();
      loadedBundle?.destroy();
    };
  }, [activeVersion, retryToken, setStatus, loadSnapshot]);

  // External hash changes (back/forward navigation, manual edit, paste). If
  // the hash names a different version, switch to it — the load effect will
  // pick up the hash on remount. Otherwise, apply the snapshot to the
  // already-loaded data.
  useEffect(() => {
    globalThis.addEventListener('hashchange', handleSharedHashChange);
    return () => { globalThis.removeEventListener('hashchange', handleSharedHashChange); };
  }, []);

  if (status.kind === 'error') {
    return (
      <div className="load-error">
        <div className="ui-popover" role="alert">
          <header className="ui-dialog-header"><h2>Couldn’t load the skill tree</h2></header>
          <div className="ui-dialog-body">
            <pre>{status.message}</pre>
            {status.version && <p>Expected files under <code>public/trees/{status.version}/</code>.</p>}
          </div>
          <div className="ui-dialog-actions">
            <button type="button" onClick={retry} className="ui-button ui-primary">
              Retry
            </button>
            {VERSIONS.length > 1 && (
              <select
                value={activeVersion ?? ''}
                onChange={(e) => setActiveVersion(e.target.value)}
                className="ui-field"
                aria-label="Try a different version"
              >
                {VERSIONS.map((v) => (
                  <option key={v} value={v}>Try {v}</option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (status.kind === 'ready' && className) {
    return (
      <>
        <TreeCanvas
          data={status.data}
          atlases={status.atlases}
          className={className}
          ascendancyId={ascendancyId}
        />
        <Toolbar key={status.version} data={status.data} justUpdated={justUpdated} onUpdated={setUpdatedVersion} />
        <NodeTooltip />
        <RemovalConfirmation />
        <ValidationToast />
        <Attribution />
      </>
    );
  }

  return <LoadingScreen key={`${activeVersion}:${retryToken}`} version={activeVersion} />;
}
