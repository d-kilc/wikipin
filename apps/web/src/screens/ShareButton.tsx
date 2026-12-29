import { useEffect, useState } from 'react';
import { copy } from '../clipboard.ts';

const LABELS = {
  ready: 'Copy results',
  copied: 'Copied',
  failed: 'Copying didn’t work',
};

/** On a phone this opens the phone's own share menu. Everywhere else it copies the results. */
export function ShareButton({ text }: { text: string }) {
  const [state, setState] = useState<keyof typeof LABELS>('ready');
  // Some computers have a share menu too, but there people paste.
  const hasMenu = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ text });

  useEffect(() => {
    if (state === 'ready') return;
    const timer = setTimeout(() => setState('ready'), 3000);
    return () => clearTimeout(timer);
  }, [state]);

  const share = async () => {
    if (hasMenu) {
      try {
        return await navigator.share({ text });
      } catch (error) {
        // The player closed the menu, which is fine.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    setState((await copy(text)) ? 'copied' : 'failed');
  };

  return (
    <>
      <button className="button main-button" type="button" onClick={share}>
        {hasMenu && state === 'ready' ? 'Share results' : LABELS[state]}
      </button>
      <p className="visually-hidden" role="status">
        {state !== 'ready' && LABELS[state]}
      </p>
    </>
  );
}
