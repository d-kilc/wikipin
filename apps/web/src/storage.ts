import { type StartedGame, toSave } from '@wikiplace/core';

// Browsers can block storage or run out of it, and then every use of it throws. The game doesn't
// depend on it: it plays on, and only a refresh starts it over.

const keyOf = (puzzleName: string) => `wikiplace:${puzzleName}`;

/** What was saved for this puzzle, unchecked. `restore` in the core decides whether it is usable. */
export function readSave(puzzleName: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(keyOf(puzzleName)) ?? 'null');
  } catch {
    return null;
  }
}

export function writeSave(puzzleName: string, game: StartedGame): void {
  try {
    localStorage.setItem(keyOf(puzzleName), JSON.stringify(toSave(game)));
  } catch {
    // Nothing to do.
  }
}

const HAS_PLAYED = 'wikiplace:has-played';

/** Whether someone has confirmed a pin in this browser before. Nothing about them is kept. */
export function hasPlayed(): boolean {
  try {
    return localStorage.getItem(HAS_PLAYED) !== null;
  } catch {
    return false;
  }
}

export function rememberPlayer(): void {
  try {
    localStorage.setItem(HAS_PLAYED, 'yes');
  } catch {
    // They get the tutorial again next time.
  }
}
