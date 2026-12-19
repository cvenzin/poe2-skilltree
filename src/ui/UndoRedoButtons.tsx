import { useStore } from '../state/store';

/** Undo/redo pair — buttons disable when the corresponding stack is empty so
 *  the user gets a visual cue. Hotkeys (Ctrl/Cmd+Z, Ctrl/Cmd+Y) live in
 *  {@link useKeyboardShortcuts}. */
export default function UndoRedoButtons() {
  const past = useStore((s) => s.past);
  const future = useStore((s) => s.future);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);

  return (
    <div style={{ display: 'inline-flex', gap: 5 }}>
      <button
        type="button"
        onClick={undo}
        disabled={past.length === 0}
        className="ui-button history-step"
        title="Undo (Ctrl/Cmd+Z)"
        aria-label="Undo"
      >
        <HistoryIcon />
      </button>
      <button
        type="button"
        onClick={redo}
        disabled={future.length === 0}
        className="ui-button history-step"
        title="Redo (Ctrl/Cmd+Y or Ctrl/Cmd+Shift+Z)"
        aria-label="Redo"
      >
        <HistoryIcon redo />
      </button>
    </div>
  );
}

function HistoryIcon({ redo = false }: Readonly<{ redo?: boolean }>) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 3 2 8l5 5M2 8h10a5 5 0 0 1 5 5v3" transform={redo ? 'translate(20 0) scale(-1 1)' : undefined} />
    </svg>
  );
}
