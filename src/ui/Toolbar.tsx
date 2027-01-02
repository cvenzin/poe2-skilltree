import SkillsButton from './SkillsButton';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { VERSIONS } from '../data/versions';
import { families, familyFor, jewelArtUrl, JEWEL_VERSION, ordinarySocket } from '../jewels/plan';
import ControlIcon from './ControlIcon';
import { useStore } from '../state/store';
import type { TreeData } from '../data/types';
import WeaponSetControls from './WeaponSetControls';
import UndoRedoButtons from './UndoRedoButtons';
import ResetButton from './ResetButton';
import SearchInput from './SearchInput';
import MobileSearchNav from './MobileSearchNav';
import { commitSearch, inspectCampaign } from './searchNavigation';
import ShareButton from './ShareButton';
import ExportBuildButton from './ExportBuildButton';
import AttributeControls from './AttributeControls';
import TreeVersionNotice from './TreeVersionNotice';
import BuildLibraryControls from './BuildLibraryControls';
import BuildPortrait from './BuildPortrait';
import ClassSelector from './ClassSelector';
import { changeBuildVersion, type BuildVersionChange } from '../state/buildVersionChange';
import { useBuildLibrary } from '../state/buildLibrary';
import VersionDialog from './VersionDialog';
import { useIsMobile } from './useIsMobile';
import { isPreviewLink, readPreviewLink } from '../jewels/link';
import './Toolbar.css';

const JewelPanel = lazy(() => import('./jewels/JewelPanel'));

interface Props {
  data: TreeData;
  justUpdated?: boolean;
  onUpdated: (version: string) => void;
}

/** Character setup, search, point counters, and build actions over the canvas. */
export default function Toolbar({ data, justUpdated, onUpdated }: Readonly<Props>) {
  const className = useStore((s) => s.className);
  const ascendancyId = useStore((s) => s.ascendancyId);
  const activeVersion = useStore((s) => s.activeVersion);
  const setAscendancy = useStore((s) => s.setAscendancy);
  const [pending, setPending] = useState<{ change: BuildVersionChange; update: boolean } | null>(null);
  const activeId = useBuildLibrary((s) => s.library.activeId);
  const update = <TreeVersionNotice onReview={change => setPending({ change, update: true })} />;
  const review = pending && pending.change.source.version === activeVersion && pending.change.source.buildId === activeId
    ? <VersionDialog data={data} change={pending.change} onClose={() => setPending(null)}
        onUpdated={pending.update ? onUpdated : undefined} /> : null;

  const isMobile = useIsMobile();
  const [budgetOpen, setBudgetOpen] = useState(false);
  // Use the initial viewport only: resizing must not discard an open panel.
  const [expanded, setExpanded] = useState(() => (!isMobile && !justUpdated) || !!isPreviewLink(globalThis.location?.hash));
  const jewel = useStore(s => s.jewel);
  const jewelFamily = jewel && familyFor(jewel.leader);
  const preview = useStore(s => s.jewelPreview);
  const displayingJewel = !!preview;
  const trigger = useRef<HTMLButtonElement>(null);
  // Preview links never load or save a build.
  useEffect(() => {
    const openLink = () => {
      const hash = window.location.hash;
      if (hash === '#endgame') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        useStore.getState().dismissInspection();
        useStore.setState({ jewelPreview: null });
        setExpanded(true);
        setBudgetOpen(true);
        return;
      }
      if (hash.startsWith('#campaign=')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        inspectCampaign(hash.slice('#campaign='.length), data);
        if (isMobile) setExpanded(false);
        return;
      }
      if (!isPreviewLink(hash)) return;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      const plan = readPreviewLink(hash, data);
      const s = useStore.getState();
      if (!plan || activeVersion !== JEWEL_VERSION) {
        s.setValidationMessage(activeVersion === JEWEL_VERSION ? 'Invalid jewel preview link.' :
          'Update your tree to ' + JEWEL_VERSION + ' to preview Timeless Jewels.');
        return;
      }
      s.dismissInspection();
      s.clearSearch();
      useStore.setState({ jewelPreview: { ...plan, session: (s.jewelPreview?.session ?? 0) + 1,
        highlights: [], focus: 0, left: 0, bottom: 0 } });
    };
    // A discarded Strict Mode mount dismisses inspection on cleanup. Only
    // consume a campaign fragment once the surviving canvas can keep it open.
    let disposed = false;
    if (window.location.hash.startsWith('#campaign=')) {
      queueMicrotask(() => { if (!disposed) openLink(); });
    } else openLink();
    window.addEventListener('hashchange', openLink);
    return () => {
      disposed = true;
      window.removeEventListener('hashchange', openLink);
    };
  }, [activeVersion, data, isMobile]);
  const wasOpen = useRef(false);
  useLayoutEffect(() => {
    if (wasOpen.current && !preview) trigger.current?.focus();
    wasOpen.current = !!preview;
  }, [preview]);
  const openJewels = () => {
    const s = useStore.getState();
    const socket = jewel?.socket ?? s.searchMatches[s.searchCursor];
    const key = socket && ordinarySocket(data, socket) ? socket :
      [...s.allocation.shared].find(k => ordinarySocket(data, k)) ?? '45196';
    s.dismissInspection();
    s.clearSearch();
    useStore.setState({ jewelPreview: {
      socket: key, seed: jewel?.seed, mods: jewel?.mods, leader: jewel?.leader ?? families.ht.leader, highlights: [], focus: 0,
      left: isMobile ? 0 : 408, bottom: isMobile ? window.innerHeight / 2 : 0,
    } });
  };
  const resetConfirmOpen = useStore((s) => s.resetConfirmOpen);
  if (resetConfirmOpen && !expanded) setExpanded(true);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // Phone search collapses Build on submit and uses the whole canvas.
    const measure = () => {
      const right = isMobile ? 0 : panel.current?.getBoundingClientRect().right ?? 0;
      if (right !== useStore.getState().searchPanelRight) useStore.setState({ searchPanelRight: right });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [expanded, isMobile, displayingJewel]);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // :active can match before the next pointerdown reaches React. Clear
    // the previous press even if it ended outside the panel.
    const release = () => panel.current?.removeAttribute('data-search-press');
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener('pointerup', release, { capture: true, signal });
    window.addEventListener('pointercancel', release, { capture: true, signal });
    window.addEventListener('blur', release, { signal });
    return () => controller.abort();
  }, []);
  const focusSearchOnExpand = useRef(false);
  const restoreFocus = useRef(!!justUpdated);
  useEffect(() => {
    const state = useStore.getState();
    if ((expanded || !isMobile) && state.hovered?.inputType === 'search') state.dismissInspection();
  }, [expanded, isMobile]);
  useEffect(() => {
    if (focusSearchOnExpand.current) {
      searchRef.current?.focus();
      searchRef.current?.select();
      focusSearchOnExpand.current = false;
    } else if (restoreFocus.current) {
      toggleRef.current?.focus();
      restoreFocus.current = false;
    }
  }, [expanded]);
  // The toolbar stays mounted when collapsed; the search input does not.
  useEffect(() => {
    const handler = () => {
      restoreFocus.current = false;
      if (searchRef.current) {
        searchRef.current.focus();
        searchRef.current.select();
      } else {
        focusSearchOnExpand.current = true;
        setExpanded(true);
      }
    };
    globalThis.addEventListener('poe2:focus-search', handler);
    return () => { globalThis.removeEventListener('poe2:focus-search', handler); };
  }, []);
  const toggleExpanded = () => {
    if (expanded && searchRef.current) commitSearch(searchRef.current.value, data);
    if (resetConfirmOpen) useStore.getState().setResetConfirmOpen(false);
    restoreFocus.current = true;
    setExpanded((value) => !value);
  };

  const playableClasses = data.playableClassIndices
    .map((i) => data.classes[i])
    .filter((c): c is NonNullable<typeof c> => c !== undefined);
  const activeClass = playableClasses.find((c) => c.name === className);

  if (preview && activeVersion === JEWEL_VERSION) return <Suspense fallback={<div className="tree-toolbar" role="status">Loading jewels…</div>}>
    <JewelPanel mobile={isMobile} key={preview.session} data={data} preview={preview} />
  </Suspense>;

  if (!expanded) {
    return (
      <>
        <div className="toolbar-collapsed">
          <button ref={toggleRef} type="button" className="toolbar-toggle"
            aria-label="Open build controls"
            aria-expanded={false} aria-controls="tree-toolbar-content" onClick={toggleExpanded}>
            <BuildPortrait character={ascendancyId ?? className} size={24} />
            <span>Build</span>
            <ControlIcon name="down" size={16} />
          </button>
          {update}
          {isMobile && <MobileSearchNav data={data} buildButton={toggleRef} />}
          {justUpdated && <output className="update-success" aria-live="polite">
            <ControlIcon name="check" /> Updated to {activeVersion} · Original build saved
          </output>}
        </div>
        {/* Keep node and first-allocation dialogs available with the menu closed. */}
        <AttributeControls data={data} showTrigger={false} />
        {review}
      </>
    );
  }

  return (
    <div ref={panel} className="tree-toolbar" role="region" aria-label="Build planner"
      onPointerDownCapture={(event) => {
        // Blur hides the shortcut row before mouseup, moving buttons out from under the pointer.
        // Sample focus before each press. CSS limits the hold to the active press.
        event.currentTarget.toggleAttribute('data-search-press', document.activeElement === searchRef.current);
      }}>
      <header className="toolbar-header">
        <BuildPortrait character={ascendancyId ?? className} size={32} />
        <span className="toolbar-title">Build planner</span>
        <button ref={toggleRef} type="button" className="toolbar-close" aria-label="Collapse toolbar"
          aria-expanded={true} aria-controls="tree-toolbar-content" onClick={toggleExpanded}>
          <ControlIcon name="close" />
        </button>
      </header>

      <div id="tree-toolbar-content" className="toolbar-content">
        <BuildLibraryControls data={data} />
        <div className="build-plans">
          <SkillsButton key={activeId ?? 'draft'} />
          {activeVersion === JEWEL_VERSION && <button type="button" ref={trigger} className="ui-button skills-trigger"
            onClick={openJewels} aria-label={jewelFamily ? 'Timeless jewels, ' + families[jewelFamily].name + ' ' + jewel.seed : 'Timeless jewels'}>
            <span className="plan-icon">
              {jewelFamily !== 'uh' && <img src={jewelArtUrl('ht')} alt="" />}
              {jewelFamily !== 'ht' && <img src={jewelArtUrl('uh')} alt="" />}
            </span>
            {jewel ? 'Jewel · ' + jewel.seed : 'Timeless jewels'}
            <ControlIcon name="next" size={15} />
          </button>}
        </div>
        <SearchInput data={data} inputRef={searchRef} onMobileSubmit={isMobile ? toggleExpanded : undefined} />
        <div className="toolbar-character">
          <ClassSelector className={className} playableClasses={playableClasses} />
          <label className="toolbar-field">
            <span>Ascendancy</span>
            <select className="ui-field" value={ascendancyId ?? ''} onChange={(e) => setAscendancy(e.target.value || null)}
              disabled={!activeClass || activeClass.ascendancies.length === 0}>
              <option value="">(none)</option>
              {activeClass?.ascendancies.filter((a) => data.playableAscendancyIds.has(a.id))
                .map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
        </div>

        <WeaponSetControls data={data} budgetOpen={budgetOpen} setBudgetOpen={setBudgetOpen} />
        <div className="toolbar-settings">
          <AttributeControls data={data} />
          <div className="toolbar-patch">
            {VERSIONS.length > 1 && (
              <label className="toolbar-version">
                <span>Game patch</span>
                <select className="ui-field" aria-label="Game patch" value={activeVersion ?? ''}
                  onChange={(e) => { void changeBuildVersion(e.target.value, {
                    reviewLosses: change => setPending({ change, update: false }),
                  }); }}>
                  {VERSIONS.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </label>
            )}
            {update}
          </div>
        </div>
        {review}
      </div>

      <footer className="toolbar-actions">
        <div className="toolbar-row toolbar-history">
          <UndoRedoButtons />
          <ResetButton />
        </div>
        <div className="toolbar-row toolbar-output">
          <ShareButton />
          <ExportBuildButton data={data} />
        </div>
      </footer>
    </div>
  );
}
