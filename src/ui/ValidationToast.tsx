import { useEffect } from 'react';
import { useStore } from '../state/store';

const DISMISS_MS = 3200;

/**
 * Transient banner for blocked actions — e.g. a passive-point or weapon-set
 * cap reached. The message is set in the store (see `tryAllocate`); this
 * renders it centred at the top and auto-dismisses after a few seconds. A new
 * message resets the timer.
 */
export default function ValidationToast() {
  const message = useStore((s) => s.validationMessage);
  const setValidationMessage = useStore((s) => s.setValidationMessage);

  useEffect(() => {
    if (!message) return;
    const timer = globalThis.setTimeout(() => setValidationMessage(null), DISMISS_MS);
    return () => globalThis.clearTimeout(timer);
  }, [message, setValidationMessage]);

  if (!message) return null;

  return (
    <output className="ui-warning validation-toast" aria-live="assertive">
      {message}
    </output>
  );
}
