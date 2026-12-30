import { dayOf } from '@wikipin/core';
import { formatDay } from './format.ts';

/** They are in public/practice, called 1.json, 2.json and so on. */
export const PRACTICE_PUZZLES = 2;

export type ChosenGame = Daily | Practice;

interface Game {
  /** The address of its puzzle. */
  file: string;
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
  if (Number.isInteger(number) && number >= 1 && number <= PRACTICE_PUZZLES) {
    return {
      file: `/practice/${number}.json`,
      day: null,
      saveName: `practice-${number}`,
      title: `Practice ${number}`,
      link: `?practice=${number}`,
      linkToNext: `?practice=${(number % PRACTICE_PUZZLES) + 1}`,
    };
  }

  const day = dayOf(now);
  return {
    file: `/puzzles/${day}.json`,
    day,
    saveName: day,
    title: formatDay(day),
    link: '/',
  };
}
