import type { MouseEvent, ReactNode } from 'react';

/** Two presses this close together are one double click. */
const DOUBLE_CLICK_MS = 500;

/** On whichever screen it was. The second press often lands on the next one. */
let lastPress = Number.NEGATIVE_INFINITY;

/**
 * The buttons at the bottom of a screen. They are in the same place on every screen, so a double
 * click could skip a result, or buy a clue that nobody asked for. That's why its second press is
 * ignored.
 */
export function Actions({ children }: { children: ReactNode }) {
  const ignoreDoubleClick = (event: MouseEvent) => {
    if (event.timeStamp - lastPress < DOUBLE_CLICK_MS) {
      event.preventDefault();
      event.stopPropagation();
    }
    lastPress = event.timeStamp;
  };

  return (
    <div className="actions" onClickCapture={ignoreDoubleClick}>
      {children}
    </div>
  );
}
