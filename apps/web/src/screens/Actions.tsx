import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';

/** Two presses this close together are one double click. */
const DOUBLE_CLICK_MS = 500;

/** The last press that counted, on whichever screen it was. */
let last: { button: Element | null; at: number } = { button: null, at: Number.NEGATIVE_INFINITY };

/**
 * The buttons at the bottom of a screen. They are in the same place on every screen, so a double
 * click could skip a result, or buy a clue that nobody asked for. That's why its second press is
 * ignored, and so is a key that is held down.
 */
export function Actions({ children }: { children: ReactNode }) {
  const ignoreDoubleClick = (event: MouseEvent<HTMLElement>) => {
    const button = (event.target as Element).closest('button, a');
    if (!button) return;

    // While the last button is still there, pressing a different one is a choice, however quick.
    // A button in a dialog that just closed takes no space, but can still be in the page.
    const isChoice = last.button !== button && last.button?.getClientRects().length;
    if (isChoice || event.timeStamp - last.at >= DOUBLE_CLICK_MS) {
      last = { button, at: event.timeStamp };
    } else {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const ignoreHeldKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && event.repeat) event.preventDefault();
  };

  return (
    <div className="actions" onClickCapture={ignoreDoubleClick} onKeyDownCapture={ignoreHeldKey}>
      {children}
    </div>
  );
}
