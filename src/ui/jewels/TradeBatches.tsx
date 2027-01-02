import type { ReactNode } from 'react';
import type { Leader } from '../../jewels/plan';
import { tradeBatch } from '../../jewels/trade';
import ControlIcon from '../ControlIcon';
import CopyAction from './CopyAction';

interface Props {
  seeds: number[];
  page: number;
  setPage: (page: number) => void;
  seed: number;
  leader: Leader;
  any: boolean;
  link: (numbers: number[], label: string) => ReactNode;
}

export default function TradeBatches({ seeds, seed, leader, any, link, page, setPage }: Readonly<Props>) {
  const { start, end, numbers } = tradeBatch(seeds, seed, leader, any, page);
  const multiple = numbers.length > 1;
  const label = multiple ? 'These ' + numbers.length + ' seeds' : 'Seed ' + numbers[0];
  return <>
    <div className="tj-actions">
      {link([seed], 'Seed ' + seed)}
      {(multiple || numbers[0] !== seed) && link(numbers, label)}
    </div>
    <div className="tj-batches">
      {(start > 0 || end < seeds.length) && <>
        <button type="button" className="ui-button" aria-label="Previous trade batch"
          disabled={!start} onClick={() => setPage(page - 1)}><ControlIcon name="previous" /></button>
        <small aria-live="polite">{start + 1}{multiple && '–' + end} of {seeds.length}</small>
        <button type="button" className="ui-button" aria-label="Next trade batch"
          disabled={end === seeds.length} onClick={() => setPage(page + 1)}><ControlIcon name="next" /></button>
      </>}
      <CopyAction value={() => seeds.join(', ')} manualLabel="Copy matching seeds"
        label="Copy all seeds" title="Copy all matching seeds in this group" />
    </div>
    {multiple && <small>{numbers.join(' · ')}</small>}
  </>;
}
