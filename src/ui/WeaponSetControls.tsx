import { useEffect, useRef } from 'react';
import type { TreeData } from '../data/types';
import { endgameBonuses, toggleEndgame } from '../state/endgame';
import ControlIcon from './ControlIcon';
import { countBudgets, effectiveBudgetCaps, ASCENDANCY_CAP } from '../state/budgets';
import { ALLOCATION_MODES, WEAPON_MODES } from '../state/allocation';
import { assignMastery, hasThirdSet, masteryOptions } from '../state/weaponMasteries';
import { modeName } from '../interaction/nodeActions';
import { useStore } from '../state/store';
import BudgetChip from './BudgetChip';
import './WeaponSetControls.css';

/** Editing context and its independent budgets share one compact area. */
export default function WeaponSetControls({ data, budgetOpen, setBudgetOpen }: Readonly<{
  data: TreeData;
  budgetOpen: boolean;
  setBudgetOpen: (open: boolean) => void;
}>) {
  const allocation = useStore((s) => s.allocation);
  const ascendancyId = useStore((s) => s.ascendancyId);
  const mode = useStore((s) => s.allocationMode);
  const enabled = useStore((s) => s.weaponSetsEnabled);
  const setMode = useStore((s) => s.setAllocationMode);
  const setEnabled = useStore((s) => s.setWeaponSetsEnabled);
  const counts = countBudgets(allocation, ascendancyId, data);
  const caps = effectiveBudgetCaps(allocation, ascendancyId, data);
  const extra = endgameBonuses(allocation.endgame).passive;
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (budgetOpen) section.current?.scrollIntoView({ block: 'nearest' });
  }, [budgetOpen]);
  const third = hasThirdSet(data, allocation.shared);
  const sets = third ? [1, 2, 3] as const : [1, 2] as const;
  const modes = third ? ALLOCATION_MODES : ALLOCATION_MODES.slice(0, 3);
  const hasBranches = WEAPON_MODES.some((key) => counts[key] > 0);
  const showSets = enabled || hasBranches;
  return (
    <section ref={section} className="toolbar-points" aria-label="Weapon specialization and points">
      <div className="points-heading">
        <h2>
          <button className="budget-toggle" type="button" aria-expanded={budgetOpen}
            aria-controls="endgame-points" title="Endgame passive points" onClick={() => setBudgetOpen(!budgetOpen)}>
            Point budget
            {extra > 0 && <span aria-label={extra + ' extra passive ' + (extra === 1 ? 'point' : 'points')}>+{extra}</span>}
            <ControlIcon name="down" size={16} />
          </button>
        </h2>
        <label className="toolbar-checkbox" title="Plan separate passives per weapon set">
          <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
          Weapon Sets
        </label>
      </div>
      <div id="endgame-points" hidden={!budgetOpen}>
        {budgetOpen && <EndgamePoints data={data} />}
      </div>
      {enabled && (
        <fieldset className="toolbar-editing">
          <legend className="visually-hidden">Editing</legend>
          <div className="toolbar-segments">
            <span aria-hidden="true">Editing</span>
            {modes.map((key) => (
              <button key={key} type="button" className="ui-button" data-mode={key}
                aria-pressed={mode === key} onClick={() => setMode(key)}>
                {modeName[key]}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {!enabled && hasBranches &&
        <p className="toolbar-hint">Set allocations retained. Enable Weapon Sets to edit them.</p>}
      {showSets && (
        <table className="weapon-budgets" aria-label="Active passive totals by weapon set">
          <thead>
            <tr><th scope="col">Set</th><th scope="col">Active</th>
              <th scope="col">Remaining</th><th scope="col">Specialization</th></tr>
          </thead>
          <tbody>
            {sets.map((set) => {
              const key = `set${set}` as const;
              const active = counts[`activeIn${set}`];
              return (
                <tr key={key} data-mode={key} data-editing={mode === key}>
                  <th scope="row">{modeName[key]}</th>
                  <td>
                    <BudgetChip kind="passive" label={`Set ${set} passives`} count={active} cap={caps.passive} inTable />
                  </td>
                  <td aria-label={`${caps.passive - active} remaining`}>{caps.passive - active}</td>
                  <td>
                    <BudgetChip kind={`weaponSet${set}`} label={`Set ${set} specialization`}
                      count={counts[key]} cap={caps.weaponSet} inTable />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <div className="points-summary">
        {showSets
          ? <BudgetChip kind="passive" label="Shared" count={counts.shared} />
          : <BudgetChip kind="passive" label="Passives" count={counts.shared} cap={caps.passive}
              note={`${caps.passive - counts.shared} remaining`} />}
        {ascendancyId && <BudgetChip kind="ascendancy" label="Ascendancy" count={counts.ascendancy} cap={ASCENDANCY_CAP} />}
      </div>
      {third && <WeaponMasteryControls data={data} />}
    </section>
  );
}

function EndgamePoints({ data }: Readonly<{ data: TreeData }>) {
  const allocation = useStore(s => s.allocation);
  const commit = useStore(s => s.commitAllocation);
  const points = endgameBonuses(allocation.endgame);
  const toggle = (key: 'martyr' | 'olroth') =>
    commit({ ...allocation, endgame: toggleEndgame(allocation.endgame, key) }, data);
  return (
    <fieldset className="endgame-options">
      <legend className="visually-hidden">Endgame passive points</legend>
      <label className="toolbar-checkbox">
        <input type="checkbox" checked={points.martyr} onChange={() => toggle('martyr')} />
        <span>Martyr of the First Edict<small>Site of the Chosen · +1 passive point</small></span>
      </label>
      <label className="toolbar-checkbox">
        <input type="checkbox" checked={points.olroth} onChange={() => toggle('olroth')} />
        <span>Olroth’s Boon<small>+1 passive point usable in each weapon set</small></span>
      </label>
    </fieldset>
  );
}

function WeaponMasteryControls({ data }: Readonly<{ data: TreeData }>) {
  const allocation = useStore((s) => s.allocation);
  const commit = useStore((s) => s.commitAllocation);
  const options = masteryOptions(data);
  return <fieldset className="toolbar-masteries">
    <legend>Weapon Masteries</legend>
    {WEAPON_MODES.map((mode) => <label key={mode} data-mode={mode}>
      {modeName[mode]}
      <select className="ui-field" aria-label={`${modeName[mode]} mastery`} value={allocation.masteries?.[mode] ?? ''}
        onChange={(e) => commit(assignMastery(data, allocation, mode, e.target.value), data)}>
        <option value="">None</option>
        {options.map((key) => <option key={key} value={key}>{data.nodes[key]?.name?.replace(/^Weapon Mastery: /, '')}</option>)}
      </select>
    </label>)}
  </fieldset>;
}
