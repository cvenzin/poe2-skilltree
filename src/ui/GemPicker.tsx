import { useState } from 'react';
import { effects, matchesGem, nameOf, skills, socketGem, supportChoices, type Gem, type Skill } from '../data/gemCatalogue';
import type { SkillRow } from '../state/gemPlan';
import ControlIcon from './ControlIcon';

export function SkillIcon({ skill }: Readonly<{ skill: Skill | undefined }>) {
  const index = skill ? skills.indexOf(skill) : -1;
  if (index < 0) return <ControlIcon name="gem" />;
  return <span className="skill-art" aria-hidden="true" style={{
    backgroundImage: `url(${import.meta.env.BASE_URL}skills-1.0.webp)`,
    backgroundSize: `1600% ${Math.ceil(skills.length / 16) * 100}%`,
    backgroundPosition: `${index % 16 / 15 * 100}% ${Math.floor(index / 16) / (Math.ceil(skills.length / 16) - 1) * 100}%`,
  }} />;
}

export function GemLink({ id }: Readonly<{ id: string }>) {
  return <a className="gem-link" href={`https://poe2db.tw/us/${encodeURIComponent(id)}`} target="_blank"
    rel="noopener noreferrer" aria-label={`${nameOf(id)} on PoE2DB`} title="Details on PoE2DB">
    <ControlIcon name="external" size={16} />
  </a>;
}

export function GemLabel({ gem }: Readonly<{ gem: Gem }>) {
  const active = 'options' in gem;
  return <>
    {active ? <SkillIcon skill={gem} /> : <span className="gem-tier" data-color={gem.color}>T{gem.tier}</span>}
    <span className="gem-name">{gem.name}
      <small>{active ? (gem.tier ? `${gem.kind === 'spirit' ? 'Spirit' : 'Skill'} · T${gem.tier} · ` : 'Granted · ') + gem.tags :
        effects[gem.id] || gem.tags || 'Support'}</small>
    </span>
  </>;
}

type PickerProps = {
  rows: SkillRow[];
  row?: SkillRow;
  skill?: Skill;
  tier: number;
  onTier: (tier: number) => void;
  pick: (id: string) => void;
};

export default function GemPicker({ rows, row, skill, tier, onTier, pick }: Readonly<PickerProps>) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(skill?.id === 'Demon_Magus' && row?.length === 1);
  const [category, setCategory] = useState('');
  const isMeta = skill?.tags.includes('Meta');
  const socketing = Boolean(skill && row);
  const showSupports = socketing && !active;
  const candidates: { gem: Gem; recommended: boolean }[] = showSupports && skill ?
    supportChoices(skill, tier) : skills.filter(gem => {
      if (socketing) return gem.kind === 'skill' && !gem.tags.includes('Meta') &&
        (skill?.id !== 'Demon_Magus' || gem.tags.split(', ').includes('Spell'));
      return (!category || gem.kind === category) && !rows.some(r => r[0] === gem.id);
    }).map(gem => ({ gem, recommended: false }));
  const choices = candidates.filter(({ gem }) => !row?.includes(gem.id) && matchesGem(gem, query));
  const placeholder = showSupports ? 'Search supports or tags' : 'Search skills or tags';

  return <div className="gem-picker">
    <div className="gem-filter">
      {isMeta ? <select className="ui-field" aria-label="Socket type" value={active ? 'active' : 'support'}
        onChange={e => { setActive(e.target.value === 'active'); setQuery(''); }}>
        <option value="support">Supports</option><option value="active">Active gems</option>
      </select> : <strong>{showSupports ? 'Add support' : 'Add skill'}</strong>}
      {showSupports ? <label>Up to
        <select className="ui-field" aria-label="Maximum support tier" value={tier} onChange={e => onTier(Number(e.target.value))}>
          {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>Tier {n}</option>)}
        </select>
      </label> : !socketing && <select className="ui-field" aria-label="Skill type" value={category}
        onChange={e => setCategory(e.target.value)}>
        <option value="">All gems</option><option value="skill">Skill</option>
        <option value="spirit">Spirit</option><option value="granted">Granted</option>
      </select>}
    </div>
    <input className="ui-field" type="search" placeholder={placeholder} aria-label={placeholder}
      value={query} onChange={e => setQuery(e.target.value)} />
    {showSupports && <small>★ PoE2DB pick · ↔ Replaces another rank · + Adds a socketed gem</small>}
    {active && <small>Check the meta skill’s trigger rules in game before socketing.</small>}
    <div className="gem-results" key={query + category + tier + String(active)}>
      {choices.map(({ gem, recommended }) => {
        const next = row && socketGem(row, gem.id);
        const replaces = row?.find(id => !next?.includes(id));
        const action = replaces ? `Replace ${nameOf(replaces)} with ` : 'Add ';
        return <div className="gem-choice" key={gem.id}>
          <button type="button" className="gem-pick" onClick={() => {
              pick(gem.id);
              if (active) { setActive(false); setQuery(''); }
            }} disabled={!!row && next === row}
            title={action + gem.name} aria-label={action + gem.name}>
            <GemLabel gem={gem} />
            {recommended && <span className="gem-star" aria-label="Recommended">★</span>}
            <span className="gem-add" aria-hidden="true">{replaces ? '↔' : '+'}</span>
          </button>
          <GemLink id={gem.id} />
        </div>;
      })}
      {!choices.length && <p role="status">{query ? 'No matches. Try another name or tag.' :
        showSupports ? 'No more listed supports at this tier.' : 'No more skills in this category.'}</p>}
    </div>
  </div>;
}
