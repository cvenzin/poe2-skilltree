import { Fragment, useId, useLayoutEffect, useRef, useState } from 'react';
import { keywordDefinition } from '../data/passiveKeywords';
import { tokenizeStatLine } from '../interaction/statsMarkup';
import { useStore } from '../state/store';
import { palette } from './theme';

interface Explanation {
  id: string;
  line: string;
  label: string;
  definition: string;
}

/** The pointer-following tooltip receives no version, so it remains passive. */
export default function PassiveStats({ stats, version, replaced }: Readonly<{
  stats: readonly string[]; version?: string; replaced?: boolean;
}>) {
  const Stat = replaced ? 's' : Fragment;
  const [active, setActive] = useState<Explanation | null>(null);
  const description = useRef<HTMLDivElement>(null);
  const descriptionId = useId();
  useLayoutEffect(() => {
    description.current?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  function toggle(term: Explanation) {
    // A keyword tap ends any pending tap-to-allocate gesture.
    const state = useStore.getState();
    if (state.hovered?.inputType === 'touch') state.setPreviewPath(null);
    setActive(active?.id === term.id ? null : term);
  }

  function renderLine(raw: string, line: string) {
    const bullet = raw.startsWith('•');
    const tokens = tokenizeStatLine(raw.replace(/^•\s*/, ''));
    return <div key={line} className={bullet ? 'passive-stat-bullet' : undefined}>
      {bullet && <span aria-hidden style={{ color: palette.textMetal }}>•</span>}
      <div>
        <Stat>{tokens.map((token, i) => {
          const id = line + '-' + i;
          if (token.kind === 'underline') return <u key={id}>{token.text}</u>;
          const definition = token.kind === 'keyword' && keywordDefinition(version, token.tag);
          if (!definition) return token.text;
          const expanded = active?.id === id;
          return <button key={id} type="button" className="passive-keyword"
            aria-expanded={expanded} aria-controls={expanded ? descriptionId : undefined}
            onClick={() => toggle({ id, line, definition, label: token.text })}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && active) {
                e.preventDefault();
                e.stopPropagation();
                setActive(null);
              }
            }}>{token.text}</button>;
        })}</Stat>
        {active?.line === line && <div ref={description} id={descriptionId}
          className="passive-definition" role="status">
          <strong>{active.label}</strong> {active.definition}
        </div>}
      </div>
    </div>;
  }

  return <ul className="passive-stats" style={{ color: palette.textStat }}>
    {stats.map((stat, i) => <li key={i}>
      {stat.split('\n').map((line, j) => renderLine(line, i + '-' + j))}
    </li>)}
  </ul>;
}
