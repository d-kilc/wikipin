import { dayNumber, dayOf } from '@wikiplace/core';
import { formatDay } from './format.ts';

/** Every puzzle there is so far. The files are in public/puzzles. */
export const PUZZLES = ['practice-1', 'practice-2'] as const;

export type ChosenGame = Daily | Practice;

interface Game {
  /** The name of its file, without `.json`. */
  puzzle: string;
  /** What it is called in the browser's storage. */
  saveName: string;
  /** What players call it. */
  title: string;
  /** The address that leads back to it. */
  link: string;
}

/** Everyone gets one a day. */
interface Daily extends Game {
  /** Such as "2026-12-29". */
  day: string;
}

/** Can be played again and again. */
interface Practice extends Game {
  day: null;
  linkToNext: string;
}

/** The practice puzzle in the address, such as `?practice=2`, or else today's game. */
export function chooseGame(search: string, now: Date): ChosenGame {
  const number = Number(new URLSearchParams(search).get('practice'));
  const practice = PUZZLES[number - 1];
  if (practice) {
    return {
      puzzle: practice,
      day: null,
      saveName: practice,
      title: `Practice ${number}`,
      link: `?practice=${number}`,
      linkToNext: `?practice=${(number % PUZZLES.length) + 1}`,
    };
  }

  const day = dayOf(now);
  return {
    // Until Milestone 3 brings a new puzzle for every day, these take turns.
    puzzle: PUZZLES[dayNumber(day) % PUZZLES.length] ?? PUZZLES[0],
    day,
    saveName: day,
    title: formatDay(day),
    link: '/',
  };
}
