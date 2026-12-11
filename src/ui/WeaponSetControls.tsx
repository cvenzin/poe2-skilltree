import type { TreeData } from '../data/types';
import { countBudgets, effectiveBudgetCaps, ASCENDANCY_CAP } from '../state/budgets';
import { WEAPON_MODES } from '../state/allocation';
import { assignMastery, hasThirdSet, masteryOptions } from '../state/weaponMasteries';
import { modeName } from '../interaction/nodeActions';
import { useStore } from '../state/store';
import BudgetChip from './BudgetChip';

/** Editing context and its independent budgets share one compact area. */
export default function WeaponSetControls({ data }: Readonly<{ data: TreeData }>) {
  const allocation = useStore((s) => s.allocation);
  const ascendancyId = useStore((s) => s.ascendancyId);
  const mode = useStore((s) => s.allocationMode);
  const enabled = useStore((s) => s.weaponSetsEnabled);
  const setMode = useStore((s) => s.setAllocationMode);
  const setEnabled = useStore((s) => s.setWeaponSetsEnabled);
  const counts = countBudgets(allocation, ascendancyId, data);
  const caps = effectiveBudgetCaps(allocation, ascendancyId, data);
  const third = hasThirdSet(data, allocation.shared);
  const sets = third ? [1, 2, 3] as const : [1, 2] as const;
  const hasBranches = WEAPON_MODES.some((key) => counts[key] > 0);
  return (
    <section className="toolbar-points" aria-label="Weapon specialization and points" data-third-set={third}>
      <div className="toolbar-weapon-sets">
        <label className="toolbar-checkbox" title="Plan separate passives per weapon set">
          <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
          <span>Weapon Sets</span>
        </label>
        {enabled && <fieldset className="toolbar-editing">
          <legend>Editing</legend>
          <div className="toolbar-segments">
            <button type="button" aria-pressed={mode === 'shared'} onClick={() => setMode('shared')}>Main</button>
            {sets.map((set) => {
              const key = `set${set}` as const;
              return <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}>{modeName[key]}</button>;
            })}
          </div>
        </fieldset>}
      </div>
      {!enabled && hasBranches &&
        <p className="toolbar-hint">Set allocations retained. Enable Weapon Sets to edit them.</p>}
      {enabled || hasBranches ? <>
        <div className="toolbar-active-totals" aria-label="Active passive totals">
          {sets.map((set) => {
            const active = counts[`activeIn${set}`];
            return <BudgetChip key={set} kind="passive" label={`Set ${set} passives`} count={active} cap={caps.passive}
              note={`${caps.passive - active} remaining`} emphasized={mode === `set${set}`} />;
          })}
        </div>
        <div className="toolbar-point-breakdown" aria-label="Passive breakdown">
          <BudgetChip kind="passive" label="Shared" count={counts.shared} />
          {sets.map((set) => <BudgetChip key={set} kind={`weaponSet${set}`} label={`Set ${set} specialization`}
            count={counts[`set${set}`]} cap={caps.weaponSet} />)}
        </div>
      </> : <BudgetChip kind="passive" label="Passives" count={counts.shared} cap={caps.passive} />}
      {ascendancyId && <div className="toolbar-ascendancy-budget">
        <BudgetChip kind="ascendancy" label="Ascendancy" count={counts.ascendancy} cap={ASCENDANCY_CAP} />
      </div>}
      {third && <WeaponMasteryControls data={data} />}
    </section>
  );
}

function WeaponMasteryControls({ data }: Readonly<{ data: TreeData }>) {
  const allocation = useStore((s) => s.allocation);
  const commit = useStore((s) => s.commitAllocation);
  const options = masteryOptions(data);
  return <fieldset className="toolbar-masteries">
    <legend>Weapon Masteries</legend>
    {WEAPON_MODES.map((mode) => <label key={mode}>
      {modeName[mode]}
      <select aria-label={`${modeName[mode]} mastery`} value={allocation.masteries?.[mode] ?? ''}
        onChange={(e) => commit(assignMastery(data, allocation, mode, e.target.value), data)}>
        <option value="">None</option>
        {options.map((key) => <option key={key} value={key}>{data.nodes[key]?.name?.replace(/^Weapon Mastery: /, '')}</option>)}
      </select>
    </label>)}
  </fieldset>;
}
