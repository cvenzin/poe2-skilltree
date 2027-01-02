import { useId, useState } from 'react';
import { gemById, matchesGem, nameOf, skills, socketGem, supportChoices, type Gem, type Skill } from '../data/gemCatalogue';
import type { SkillRow } from '../state/gemPlan';
import ControlIcon from './ControlIcon';
import supportArt from '../data/supportArt.json';

export function SkillIcon({ skill }: Readonly<{ skill: Skill | undefined }>) {
  const index = skill ? skills.indexOf(skill) : -1;
  if (index < 0) return <ControlIcon name="gem" />;
  return <span className="skill-art" aria-hidden="true" style={{
    backgroundImage: `url(${import.meta.env.BASE_URL}skills-1.0.webp)`,
    backgroundSize: `1600% ${Math.ceil(skills.length / 16) * 100}%`,
    backgroundPosition: `${index % 16 / 15 * 100}% ${Math.floor(index / 16) / (Math.ceil(skills.length / 16) - 1) * 100}%`,
  }} />;
}

function StatList({ lines }: Readonly<{ lines: string[] }>) {
  return lines.length ? <ul>{lines.map((line, index) => <li key={index}>{line}</li>)}</ul> : null;
}

export function GemInfo({ id }: Readonly<{ id: string }>) {
  const gem = gemById(id);
  const [open, setOpen] = useState(false);
  const details = useId();
  const link = <a className="gem-link" href={`https://poe2db.tw/us/${encodeURIComponent(id)}`} target="_blank"
    rel="noopener noreferrer" aria-label={`${nameOf(id)} on PoE2DB`} title="Details on PoE2DB">
    <ControlIcon name="external" size={16} />
  </a>;
  if (!gem) return link;
  return <>
    <button type="button" className="gem-link" aria-label={`Details for ${gem.name}`}
      title="Gem details" aria-expanded={open} aria-controls={open ? details : undefined}
      onClick={() => setOpen(!open)}>
      <ControlIcon name="info" />
    </button>
    {open && <div className="gem-description" id={details}>
      <header><strong>{gem.tags || gem.name}</strong>{link}</header>
      <p>{gem.description}</p>
      <StatList lines={gem.stats} />
      {gem.triggered.map(({ heading, lines }, index) => <div key={index}>
        <strong>{heading}</strong>
        <StatList lines={lines} />
      </div>)}
    </div>}
  </>;
}

function SkillType({ skill }: Readonly<{ skill: Skill }>) {
  const spirit = skill.kind === 'spirit';
  const type = spirit ? 'Spirit' : 'Skill';
  const cost = spirit ? skill.reservation.replace(' Spirit', ' reserved') : skill.reservation;
  return <small className="gem-type">
    {skill.tier ? `T${skill.tier} ${type}` : 'Granted'}
    {cost && ` · ${cost}`}
  </small>;
}

function GemEffect({ gem }: Readonly<{ gem: Gem }>) {
  return <small className="gem-effect">{gem.effect}
    {gem.penalty && <span>{gem.penalty}</span>}
  </small>;
}

const supportFrames = new Map(Object.entries(supportArt));
const supportRows = Math.ceil((Math.max(...supportFrames.values()) + 1) / 16);

function SupportIcon({ gem }: Readonly<{ gem: Exclude<Gem, Skill> }>) {
  const index = supportFrames.get(gem.id);
  return <span className="gem-tier" data-color={gem.color} style={index === undefined ? undefined : {
    backgroundImage: `url(${import.meta.env.BASE_URL}supports-1.0.webp)`,
    backgroundSize: `1600% ${supportRows * 100}%`,
    backgroundPosition: `${index % 16 / 15 * 100}% ${Math.floor(index / 16) / (supportRows - 1) * 100}%`,
  }}><span>T{gem.tier}</span></span>;
}

export function GemLabel({ gem, selected = false }: Readonly<{ gem: Gem; selected?: boolean }>) {
  const active = 'options' in gem;
  return <>
    {active ? <SkillIcon skill={gem} /> : <SupportIcon gem={gem} />}
    {selected ? <div className="gem-name">
      <h3>{gem.name}</h3>
      {active && <SkillType skill={gem} />}
      <GemEffect gem={gem} />
    </div> : <span className="gem-name">{gem.name}
      {active && <SkillType skill={gem} />}
      <GemEffect gem={gem} />
    </span>}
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
  const placeholder = showSupports ? 'Search supports, effects or tags' : 'Search skills, effects or tags';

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
            title={action + gem.name} aria-label={action + gem.name}
            aria-description={[gem.effect, gem.penalty].filter(Boolean).join('. ')}>
            <GemLabel gem={gem} />
            {recommended && <span className="gem-star" role="img" aria-label="Recommended">
              <ControlIcon name="star" size={12} />
            </span>}
            <span className="gem-add"><ControlIcon name={replaces ? 'replace' : 'add'} size={16} /></span>
          </button>
          <GemInfo id={gem.id} />
        </div>;
      })}
      {!choices.length && <p role="status">{query ? 'No matches. Try another search.' :
        showSupports ? 'No more listed supports at this tier.' : 'No more skills in this category.'}</p>}
    </div>
  </div>;
}
