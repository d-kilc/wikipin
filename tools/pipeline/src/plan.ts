import { type Place, type Puzzle, parsePuzzle } from '@wikipin/core';
import { makeDays } from './days.ts';
import type { Round } from './rounds.ts';
import { hasName, wordsOf } from './words.ts';

const DAYS_WITHOUT_REPEAT = 365;
const DAYS_AHEAD = 14;
const MS_PER_HOUR = 60 * 60 * 1000;

const dayOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export const addDays = (date: string, days: number): string =>
  dayOf(Date.parse(date) + days * 24 * MS_PER_HOUR);

/** The oldest day that somebody can still play. The last time zone is 12 hours behind UTC. */
export const oldestDay = (now: Date): string => dayOf(now.getTime() - 12 * MS_PER_HOUR);

/** The days whose puzzles belong online, up to 14 days ahead. */
export function daysToUpload(now: Date): string[] {
  const last = addDays(dayOf(now.getTime()), DAYS_AHEAD);
  const days: string[] = [];
  for (let day = oldestDay(now); day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

/**
 * Makes the puzzles for the days after the ones that are planned already. The first one ever is
 * for the given day. Throws if there aren't enough places, so that no day is left out.
 */
export function planDays(
  rounds: readonly Round[],
  planned: readonly Puzzle[],
  howMany: number,
  firstDay: string,
  random?: () => number,
): Puzzle[] {
  const last = planned.at(-1);
  const start = last?.date ? addDays(last.date, 1) : firstDay;
  const days = makeDays(unused(rounds, planned, start), howMany, random);
  if (days.length < howMany) {
    throw new Error(`Only enough places for ${days.length} more days, not for ${howMany}.`);
  }
  return days.map((day, i) =>
    parsePuzzle({
      schemaVersion: 1,
      number: (last?.number ?? 0) + i + 1,
      date: addDays(start, i),
      rounds: day.map(({ place }) => place),
    }),
  );
}

/** The places that weren't in a puzzle in the year before a day. */
export function unused(rounds: readonly Round[], planned: readonly Puzzle[], day: string): Round[] {
  const yearBefore = addDays(day, -DAYS_WITHOUT_REPEAT);
  const recent = planned.filter(({ date = '' }) => date > yearBefore);
  const used = new Set(recent.flatMap((puzzle) => puzzle.rounds.map(({ id }) => id)));
  return rounds.filter(({ id }) => !used.has(id));
}

/**
 * Looks for the answer and for repeated clues once more, without trusting the steps before. A place
 * that fails is left out, and another one takes its turn.
 */
export function isSound({ title, startingClues, extraClues }: Place): boolean {
  const clues = [...startingClues, ...extraClues];
  const name = wordsOf(title.replace(/(?<=.)[,(].*/, '').toLowerCase());
  const isLeak = clues.some((clue) => hasName(wordsOf(clue.toLowerCase()), name));
  return !isLeak && new Set(clues).size === clues.length;
}
