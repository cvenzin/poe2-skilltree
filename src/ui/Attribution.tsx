import ControlIcon from './ControlIcon';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { CloseButton } from './DialogHeader';
import './Attribution.css';

const REPO_URL = 'https://github.com/cvenzin/poe2-skilltree';

export default function Attribution() {
  const [showInfo, setShowInfo] = useState(false);
  const activeVersion = useStore((s) => s.activeVersion);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const trigger = useRef<HTMLButtonElement>(null);
  const dismiss = () => { setShowInfo(false); trigger.current?.focus(); };

  // Close the popover when the user clicks/taps anywhere else on the page.
  useEffect(() => {
    if (!showInfo) return;
    const onDocPointer = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setShowInfo(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (containerRef.current?.contains(e.target as Node)) {
        e.stopPropagation();
        trigger.current?.focus();
      }
      setShowInfo(false);
    };
    document.addEventListener('pointerdown', onDocPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDocPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [showInfo]);

  return (
    <div ref={containerRef} className="site-info">
      <button ref={trigger} type="button" aria-label="About this site" aria-expanded={showInfo}
        aria-describedby={activeVersion ? 'site-version' : undefined}
        aria-controls="site-info" onClick={() => setShowInfo((v) => !v)} className="site-info-button">
        {activeVersion && <span id="site-version" aria-label={`Tree data version ${activeVersion}`}>v{activeVersion}</span>}
        <ControlIcon name="info" />
      </button>
      <section id="site-info" className="ui-popover site-info__panel" aria-labelledby="site-info-title" hidden={!showInfo}>
        <header>
          <img src={import.meta.env.BASE_URL + 'favicon.svg'} width="28" height="28" alt="" />
          <h2 id="site-info-title">PoE 2 Planner</h2>
          <CloseButton closeLabel="Close site information" onClose={dismiss} />
        </header>
        <p>Plan your class, ascendancy and weapon sets for free on mobile or desktop. Share a link or export your passive tree to the game.</p>
        <a href={`${import.meta.env.BASE_URL}guides/export-to-poe2/`} target="_blank"
          rel="noopener noreferrer" className="ui-link">Step-by-step export guide <ControlIcon name="external" size={16} /></a>
        <footer>
          {activeVersion && <div>Tree data v{activeVersion}</div>}
          <div>Created by cvenzin · MIT licensed</div>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="ui-link">Source on GitHub <ControlIcon name="external" size={16} /></a>
          <p>Path of Exile 2 is a trademark of Grinding Gear Games Ltd. This product is not affiliated with or endorsed by Grinding Gear Games.</p>
        </footer>
      </section>
    </div>
  );
}
