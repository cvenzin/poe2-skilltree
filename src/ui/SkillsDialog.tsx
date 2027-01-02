import { useEffect, useRef, useState } from 'react';
import { gemById, nameOf, skillById, socketGem, tips } from '../data/gemCatalogue';
import { isReleaseTree } from '../data/versions';
import { MAX_SKILLS, MAX_SOCKETS, type SkillRow } from '../state/gemPlan';
import { useStore } from '../state/store';
import DialogHeader from './DialogHeader';
import ControlIcon from './ControlIcon';
import GemPicker, { GemInfo, GemLabel, SkillIcon } from './GemPicker';
import './SkillsDialog.css';

function overTier(id: string, tier: number) {
  const gem = gemById(id);
  return gem?.kind === 'support' && gem.tier > tier;
}

export default function SkillsDialog({ onClose }: Readonly<{ onClose: () => void }>) {
  const saved = useStore(s => s.gems);
  const version = useStore(s => s.activeVersion);
  const shared = useStore(s => s.allocation.shared);
  const [rows, setRows] = useState<SkillRow[]>(saved?.rows ?? []);
  const [tier, setTier] = useState(saved?.tier ?? 3);
  const [selected, select] = useState(saved?.rows[0]?.[0]);
  const dialog = useRef<HTMLDialogElement>(null);
  const row = rows.find(entry => entry[0] === selected);
  const skill = selected ? skillById(selected) : undefined;
  const count = rows.reduce((sum, entry) => sum + entry.length - 1, 0);

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  const close = () => {
    dialog.current?.close();
    onClose();
  };
  const apply = () => {
    useStore.getState().setGems(rows.length ? { tier, rows } : undefined);
    close();
  };
  function change(next: SkillRow) {
    setRows(rows.map(r => r === row ? next : r));
  }
  function pick(id: string) {
    if (row) change(socketGem(row, id));
    else {
      setRows([...rows, [id]]);
      select(id);
    }
  }
  function remove() {
    const remaining = rows.filter(r => r !== row);
    setRows(remaining);
    select(remaining[0]?.[0]);
  }
  const needsPassive = isReleaseTree(version) && ((selected === 'Demon_Magus' && !shared.has('13174')) ||
    (selected === 'Summon_Infernal_Hound' && !shared.has('17754')));
  const missingSpell = selected === 'Demon_Magus' && !row?.slice(1).some(id => skillById(id));
  return <dialog className="ui-dialog gem-dialog" ref={dialog} aria-labelledby="gem-heading"
    onKeyDown={e => e.stopPropagation()} onCancel={e => { e.preventDefault(); close(); }}>
    <DialogHeader titleId="gem-heading" title="Skills & supports" closeLabel="Close without saving" onClose={close} />
    <div className="gem-layout">
      <section className="gem-plan" aria-label="Skill setup">
        <div className="gem-filter">
          <strong>My skills · {rows.length}</strong>
          {rows.length > 0 && <button type="button" className="ui-button" disabled={rows.length >= MAX_SKILLS}
            onClick={() => select(undefined)}>+ Add skill</button>}
        </div>
        {rows.length > 0 && <select className="ui-field gem-mobile-skill" aria-label="Selected skill"
          value={selected ?? ''} onChange={e => select(e.target.value || undefined)}>
          {!selected && <option value="">Choose a new skill below</option>}
          {rows.map(([id, ...gems]) => <option key={id} value={id}>
            {nameOf(id)} · {gems.length} socketed{gems.some(g => overTier(g, tier)) ? ' · Above tier' : ''}
          </option>)}
        </select>}
        <div className="gem-rows">
          {rows.map(([id, ...gems]) => <button key={id} type="button" className="gem-row"
            aria-pressed={selected === id} onClick={() => select(id)}>
            <SkillIcon skill={skillById(id)} />
            <span className="gem-name">{nameOf(id)}
              <small>{gems.map(nameOf).join(' · ') || 'No gems socketed'}</small>
            </span>
            {gems.some(g => overTier(g, tier)) && <span className="gem-alert" title="Above tier">!</span>}
          </button>)}
          {!rows.length && <div className="gem-empty">
            <img src={import.meta.env.BASE_URL + 'uncut-skill-gem.webp'} width="56" height="56" alt="" />
            <strong>Start with a skill</strong>
            <p>Choose a skill from the list to see its supports.</p>
          </div>}
        </div>
      </section>
      <section className="gem-detail" aria-label="Gem selection" key={selected}>
        {row && <>
          <div className="gem-title">
            {skill ? <GemLabel gem={skill} selected /> : <div>
              <h3>{nameOf(row[0])}</h3>
              <small>Unavailable in this catalogue</small>
            </div>}
            <GemInfo id={row[0]} />
            <button type="button" className="gem-link" aria-label={`Remove ${nameOf(row[0])}`} onClick={remove}>
              <ControlIcon name="delete" />
            </button>
          </div>
          {Object.hasOwn(tips, row[0]) && <p className="gem-tip">{tips[row[0]]}</p>}
          {needsPassive && <small className="gem-alert">Required passive is unallocated on this tree.</small>}
          {missingSpell && <small className="gem-alert">Add an active spell for your Magus to cast.</small>}
          <div className="gem-socket-heading">Sockets · {row.length - 1} / {MAX_SOCKETS}
            {row.length > MAX_SOCKETS && <span>Remove a gem to free a socket.</span>}
          </div>
          <div className="gem-sockets">
            {row.slice(1).map(id => {
              const gem = gemById(id);
              return <div key={id} className="gem-equipped">
                {gem ? <GemLabel gem={gem} /> : <span>{nameOf(id)}</span>}
                {overTier(id, tier) && <small className="gem-alert">Above T{tier}</small>}
                <GemInfo id={id} />
                <button className="gem-link" type="button" aria-label={`Unsocket ${nameOf(id)}`}
                  onClick={() => change([row[0], ...row.slice(1).filter(g => g !== id)])}><ControlIcon name="close" size={16} /></button>
              </div>;
            })}
          </div>
        </>}
        {(!row || skill) && <GemPicker rows={rows} row={row} skill={skill} tier={tier} onTier={setTier} pick={pick} />}
      </section>
    </div>
    <footer className="ui-dialog-actions">
      <small><a className="ui-link" href="https://poe2db.tw/us/Skill_Gems" target="_blank" rel="noopener noreferrer">PoE2DB · 1.0.1</a>
        {version !== '1.0.1' ? ' · May differ from this patch' : ` · ${count} socketed`}</small>
      <button className="ui-button" type="button" onClick={close}>Cancel</button>
      <button className="ui-button ui-primary" type="button" onClick={apply} disabled={!rows.length && !saved}>Save skills</button>
    </footer>
  </dialog>;
}
