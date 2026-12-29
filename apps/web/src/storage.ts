import { type StartedGame, toSave } from '@wikiplace/core';

// Browsers can block storage or run out of it, and then every use of it throws. The game doesn't
// depend on it: it plays on, and only a refresh starts it over.

/** Every day has an entry of its own, such as "wikiplace:2026-12-29". They all stay, as a history. */
const keyOf = (saveName: string) => `wikiplace:${saveName}`;

/** What was saved for this game, unchecked. `restore` in the core decides whether it is usable. */
export function readSave(saveName: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(keyOf(saveName)) ?? 'null');
  } catch {
    return null;
  }
}

export function writeSave(saveName: string, game: StartedGame): void {
  try {
    localStorage.setItem(keyOf(saveName), JSON.stringify(toSave(game)));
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

const LABELS = 'wikiplace:labels';

/** Whether the map shows names. It doesn't until someone turns them on. */
export function wantsLabels(): boolean {
  try {
    return localStorage.getItem(LABELS) === 'on';
  } catch {
    return false;
  }
}

export function rememberLabels(isOn: boolean): void {
  try {
    localStorage.setItem(LABELS, isOn ? 'on' : 'off');
  } catch {
    // They stay as they are until the page is closed.
  }
}
