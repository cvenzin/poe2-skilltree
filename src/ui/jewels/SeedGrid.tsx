import { useId, useRef, useState, type KeyboardEvent } from 'react';
import ControlIcon from '../ControlIcon';
import './SeedGrid.css';

interface Props {
  seeds: number[];
  value: number;
  choose: (value: number) => void;
  expanded?: boolean;
}

const columns = 4;
const size = columns * 2;

// Keep the selected seed, keyboard focus and visible page together even for thousands of matches.
export default function SeedGrid({ seeds, value, choose, expanded = false }: Readonly<Props>) {
  const [open, setOpen] = useState(expanded);
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const index = seeds.indexOf(value);
  const start = Math.floor(index / size) * size;
  function move(e: KeyboardEvent<HTMLDivElement>) {
    const keys: Record<string, number> = {
      ArrowLeft: index - 1, ArrowRight: index + 1, ArrowUp: index - columns,
      ArrowDown: index + columns, Home: 0, End: seeds.length - 1, PageUp: index - size, PageDown: index + size,
    };
    if (!Object.hasOwn(keys, e.key) || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const target = Math.max(0, Math.min(seeds.length - 1, keys[e.key]!));
    choose(seeds[target]!);
    if (open) requestAnimationFrame(() => list.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus());
  }
  return <div className="tj-browser" role="group" aria-label="Matching seeds" onKeyDown={move}>
    <div className="tj-seeds">
      <button type="button" className="ui-button" aria-label="Previous seed" disabled={index <= 0}
        onClick={() => choose(seeds[index - 1]!)}><ControlIcon name="previous" /></button>
      <button type="button" className="ui-button tj-browse" aria-expanded={open} aria-controls={id}
        title={open ? 'Collapse matching seeds' : 'Browse matching seeds'} onClick={() => setOpen(!open)}>
        <strong>{value}</strong><span aria-live="polite">{index + 1} of {seeds.length.toLocaleString()}</span>
        <ControlIcon name="down" size={14} />
      </button>
      <button type="button" className="ui-button" aria-label="Next seed" disabled={index === seeds.length - 1}
        onClick={() => choose(seeds[index + 1]!)}><ControlIcon name="next" /></button>
    </div>
    <div id={id} hidden={!open} ref={list}>
      {open && <div className="tj-grid">
        {seeds.slice(start, start + size).map(n => <button type="button" className="ui-button" key={n}
          aria-pressed={n === value} tabIndex={n === value ? 0 : -1} onClick={() => choose(n)}>{n}</button>)}
      </div>}
      {seeds.length > size && <div className="tj-pages">
        <button className="tj-sample" type="button" disabled={!start} onClick={() => choose(seeds[start - size]!)}>‹ Previous page</button>
        <span>{start + 1}–{Math.min(start + size, seeds.length)}</span>
        <button className="tj-sample" type="button" disabled={start + size >= seeds.length}
          onClick={() => choose(seeds[start + size]!)}>Next page ›</button>
      </div>}
    </div>
  </div>;
}
