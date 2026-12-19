import type { GrantedSkill, SkillProperty } from '../data/types';
import { stripStatsMarkup as plain } from '../interaction/statsMarkup';
import './GrantedSkillInfo.css';

type Display = 'hover' | 'touch' | 'inspector' | 'option' | 'selected';

export default function GrantedSkillInfo({ skill, display }: Readonly<{
  skill: GrantedSkill;
  display: Display;
}>) {
  // The export stores tags as a property with no values.
  const tags = skill.properties.filter(p => !p.values.length).map(p => plain(p.name)).join(', ');
  const description = <>
    {tags && <div className="granted-skill-tags">{tags}</div>}
    <p>{plain(skill.secDescrText)}</p>
  </>;
  const option = display === 'option' || display === 'selected';
  return <div className="granted-skill">
    {!option && description}
    {display === 'hover'
      ? <div className="granted-skill-hint"><kbd>Shift+click</kbd> the node for skill details</div>
      : <details open={display === 'inspector' || display === 'selected'}>
        <summary>{option ? `About ${skill.typeLine}` : 'Skill details'}</summary>
        {option && description}
        <SkillProperties properties={skill.properties.filter(p => p.values.length)} />
        {skill.requirements?.map(p => <div key={p.name}>Requires {plain(p.name)} {values(p)}</div>)}
        {!!skill.weaponRequirements?.length && <div>Weapons: {skill.weaponRequirements.map(values).join(', ')}</div>}
        {skill.gemTabs.map((tab, index) => <SkillTab key={index} tab={tab} name={skill.typeLine} />)}
      </details>}
  </div>;
}

function values(property: SkillProperty) {
  return property.values.map(([text]) => plain(text)).join(', ');
}

function SkillProperties({ properties }: Readonly<{ properties?: SkillProperty[] }>) {
  if (!properties?.length) return null;
  return <dl>{properties.map(p => <div key={p.name}>
    <dt>{plain(p.name)}</dt><dd>{values(p)}</dd>
  </div>)}</dl>;
}

function SkillTab({ tab, name }: Readonly<{ tab: GrantedSkill['gemTabs'][number]; name: string }>) {
  // Some tabs include empty minion panels. Others have unnamed pages with real stats.
  const pages = tab.pages.filter(p => p.description || p.properties?.length || p.stats?.length);
  if (!pages.length) return null;
  const title = tab.name?.trim().replace('{0}', name);
  const showTitle = title && title !== name && title !== pages[0]?.skillName;
  return <>
    {showTitle && <h3>{plain(title)}</h3>}
    {pages.map((page, i) => {
      const label = page.skillName;
      const showLabel = label && label !== name && !(showTitle && title.endsWith(label));
      return <div className="granted-skill-page" key={i}>
        {showLabel && <strong>{plain(label)}</strong>}
        <SkillProperties properties={page.properties} />
        {page.description && <p>{plain(page.description)}</p>}
        {page.stats?.map((stat, j) => <div key={j}>{plain(stat)}</div>)}
      </div>;
    })}
  </>;
}
