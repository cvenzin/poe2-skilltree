import { lazy, Suspense, useState } from 'react';
import { useStore } from '../state/store';
import ControlIcon from './ControlIcon';

const SkillsDialog = lazy(() => import('./SkillsDialog'));

export default function SkillsButton() {
  const [open, setOpen] = useState(false);
  const plan = useStore(s => s.gems);
  return (
    <>
      <button type="button" className="ui-button skills-trigger" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="plan-icon">
          <img src={import.meta.env.BASE_URL + 'uncut-skill-gem.webp'} alt="" />
          <img src={import.meta.env.BASE_URL + 'uncut-support-gem.webp'} alt="" />
        </span>
        Skills &amp; supports
        <span className="skills-summary">{plan ? `${plan.rows.length} skill${plan.rows.length === 1 ? '' : 's'}` : 'Plan gems'}</span>
        <ControlIcon name="down" size={15} />
      </button>
      {open && <Suspense fallback={<div role="status">Loading gems…</div>}>
        <SkillsDialog onClose={() => setOpen(false)} />
      </Suspense>}
    </>
  );
}
