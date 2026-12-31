import { useEffect, useEffectEvent, useState } from 'react';
import type { Query, ResultGroup } from '../../jewels/finder';

interface SearchState {
  query: Query;
  results?: ResultGroup[];
  progress?: number;
  failed?: boolean;
}

/** Auto-run only explicit positional rules. A worker belongs to exactly one query. */
export function useSeedSearch(query: Query, active: boolean, automatic: boolean,
  onReady: (results: ResultGroup[]) => void) {
  const [state, setState] = useState<SearchState>({ query });
  const [manual, setManual] = useState<Query>();
  const [cancelled, setCancelled] = useState<Query>();
  if (!active && manual) setManual(undefined);
  const ready = useEffectEvent(onReady);
  const current = state.query === query ? state : undefined;
  const requested = active && (manual === query || (automatic && cancelled !== query));
  const finished = !!current?.results || !!current?.failed;
  useEffect(() => {
    if (!requested || finished) return;
    let worker: Worker | undefined;
    let disposed = false;
    function fail() {
      if (disposed) return;
      worker?.terminate();
      setState({ query, failed: true });
    }
    const timer = window.setTimeout(() => {
      try {
        worker = new Worker(new URL('../../jewels/search.worker.ts', import.meta.url), { type: 'module' });
        worker.onerror = fail;
        worker.onmessage = ({ data }: MessageEvent<ResultGroup[] | number>) => {
          if (disposed) return;
          if (typeof data === 'number') {
            setState({ query, progress: data });
            return;
          }
          worker?.terminate();
          setState({ query, results: data });
        };
        worker.postMessage(query);
      } catch { fail(); }
    }, automatic && manual !== query ? 200 : 0);
    return () => { disposed = true; window.clearTimeout(timer); worker?.terminate(); };
  }, [query, requested, finished, automatic, manual]);

  const results = current?.results;
  useEffect(() => {
    if (active && results) ready(results);
  }, [active, results]);
  function toggle() {
    const stop = requested && !finished;
    setCancelled(stop ? query : undefined);
    setManual(stop ? undefined : query);
    setState({ query });
  }
  return { results, progress: current?.progress, failed: current?.failed, busy: requested && !finished, toggle };
}
