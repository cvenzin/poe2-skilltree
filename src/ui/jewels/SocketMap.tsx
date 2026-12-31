import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { TreeData } from '../../data/types';
import type { Site } from '../../jewels/calculator';
import ControlIcon from '../ControlIcon';
import './SocketMap.css';

interface Props {
  data: TreeData;
  sites: Site[];
  allocated: Set<string>;
  selected: string;
  onChoose: (key: string) => void;
  onClose: () => void;
}

const span = 29000;
function graph(data: TreeData) {
  const points = new Map<string, string>();
  const stars = [];
  for (const [key, node] of Object.entries(data.nodes)) {
    if (node.x == null || node.y == null || node.ascendancyId || node.isBlighted ||
        node.isMastery || node.unlockConstraint || node.variantParent) continue;
    const xy = Math.round(node.x) + ' ' + Math.round(node.y);
    points.set(key, xy);
    if (!node.isJewelSocket) stars.push('M' + xy + 'h1');
  }
  const lines = data.edges.flatMap(({ from, to }) =>
    points.has(from) && points.has(to) ? ['M' + points.get(from) + 'L' + points.get(to)] : []);
  return { lines: lines.join(''), stars: stars.join('') };
}

export default function SocketMap({ data, sites, selected, allocated, onChoose, onClose }: Readonly<Props>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [choice, setChoice] = useState(selected);
  const { lines, stars } = useMemo(() => graph(data), [data]);
  const [zoom, setZoom] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const site = sites.find(s => s.key === choice)!;
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    if (zoom) area.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'center', inline: 'center' });
  }, [zoom]);
  return <dialog ref={dialog} aria-label="Choose a jewel socket" className="tj-map" onCancel={onClose}>
    <header className="toolbar-header">
      <button type="button" className="ui-close" onClick={onClose} aria-label="Close socket map"><ControlIcon name="previous" /></button>
      <span className="toolbar-title">Socket map</span>
      <button type="button" className="ui-close" aria-label={zoom ? 'Fit map' : 'Zoom map'} aria-pressed={zoom}
        onClick={() => setZoom(!zoom)}><ControlIcon name={zoom ? 'target' : 'search'} /></button>
    </header>
    <div className="tj-map-area" ref={area}>
      <div className="tj-map-tree" data-zoom={zoom}>
        <svg aria-hidden="true" viewBox="-14500 -14500 29000 29000">
          <path d={lines} fill="none" stroke="#776e58" strokeWidth="39" opacity=".64" />
          <path d={stars} stroke="#9d8d69" strokeWidth="107" strokeLinecap="round" opacity=".85" />
        </svg>
        {sites.map(s => {
          const point = data.nodes[s.key]!;
          const label = 'Near ' + s.label + ' · ' + s.key + (allocated.has(s.key) ? ' · Allocated' : '');
          return <button key={s.key} type="button" className="tj-map-point" aria-label={label}
            aria-pressed={s.key === choice} title={label} data-owned={allocated.has(s.key)}
            style={{ left: 50 + 100 * point.x! / span + '%', top: 50 + 100 * point.y! / span + '%' }}
            onClick={() => setChoice(s.key)} />;
        })}
      </div>
    </div>
    <div className="tj-map-legend"><span>◈ Selected</span><span>◆ Allocated</span><span>◇ Available</span></div>
    <footer>
      <div aria-live="polite"><strong>Near {site.label} · {site.key}</strong>
        <small>{site.nodes.filter(n => !n.keystone).length} notables
          {site.nodes.some(n => n.keystone) && ' · ' + site.nodes.filter(n => n.keystone).map(n => data.nodes[n.key]!.name).join(', ')}
        </small>
      </div>
      <button type="button" className="ui-button ui-primary" onClick={() => onChoose(choice)}>Use socket</button>
    </footer>
  </dialog>;
}
