import { type Puzzle, parsePuzzle, RULES } from '@wikiplace/core';
import { makeDays } from './days.ts';
import type { Round } from './rounds.ts';

const DAYS_WITHOUT_REPEAT = 365;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(date) + days * MS_PER_DAY).toISOString().slice(0, 10);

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

/** Looks at a finished puzzle once more, without trusting the steps that made it. */
export function problemsOf(puzzle: Puzzle): string[] {
  const problems: string[] = [];
  if (new Set(puzzle.rounds.map(({ id }) => id)).size < RULES.roundsPerDay) {
    problems.push('The same place twice');
  }
  for (const [i, { title, startingClues, extraClues }] of puzzle.rounds.entries()) {
    const clues = [...startingClues, ...extraClues];
    const name = title
      .replace(/[,(].*/, '')
      .trim()
      .toLowerCase();
    if (clues.some((clue) => clue.toLowerCase().includes(name))) {
      problems.push(`Round ${i + 1} contains its answer`);
    }
    if (new Set(clues).size < clues.length) problems.push(`Round ${i + 1} repeats a clue`);
  }
  return problems;
}
