import type { Puzzle } from '@wikiplace/core';
import { describe, expect, it } from 'vitest';
import { addDays, planDays, problemsOf } from './plan.ts';
import type { Round } from './rounds.ts';

const CONTINENTS = ['Europe', 'Asia', 'Africa', 'South America', 'Oceania'];
const KINDS = ['ruin', 'battle', 'island', 'nature'] as const;

/** Made-up places all over the world. */
const makeRounds = (howMany: number): Round[] =>
  Array.from({ length: howMany }, (_, i) => {
    const point = { lat: (i % 5) * 20 - 40, lon: (i % 5) * 60 - 120 };
    return {
      ...point,
      id: `Q${i + 1}`,
      kinds: [KINDS[i % 4] ?? 'ruin'],
      continents: [CONTINENTS[i % 5] ?? ''],
      fame: howMany - i,
      place: {
        ...point,
        id: `Q${i + 1}`,
        title: `Place ${i + 1}`,
        description: 'made up',
        wikipediaUrl: 'https://en.wikipedia.org/wiki/Place',
        toleranceKm: 25,
        startingClues: ['a', 'b', 'c'],
        extraClues: ['d', 'e', 'f'],
      },
    };
  });

const idsOf = (puzzles: readonly Puzzle[]) =>
  puzzles.flatMap(({ rounds }) => rounds.map(({ id }) => id));

describe('planDays', () => {
  it('starts on the first day, and goes on after the last one', () => {
    const rounds = makeRounds(200);
    const first = planDays(rounds, [], 3, '2027-02-27');
    const next = planDays(rounds, first, 2, '2030-01-01');

    expect([...first, ...next].map(({ date, number }) => [date, number])).toEqual([
      ['2027-02-27', 1],
      ['2027-02-28', 2],
      ['2027-03-01', 3],
      ['2027-03-02', 4],
      ['2027-03-03', 5],
    ]);
  });

  it('uses no place twice in a year', () => {
    const rounds = makeRounds(200);
    const first = planDays(rounds, [], 10, '2027-01-01');
    const ids = idsOf([...first, ...planDays(rounds, first, 10, '2027-01-01')]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('may use a place again after a year', () => {
    const rounds = makeRounds(5);
    const old = planDays(rounds, [], 1, '2027-01-01');
    const other = { ...old[0], date: '2027-12-31', rounds: [] } as unknown as Puzzle;
    expect(idsOf(planDays(rounds, [...old, other], 1, '')).toSorted()).toEqual(
      idsOf(old).toSorted(),
    );
    expect(() => planDays(rounds, old, 1, '')).toThrow();
  });

  it('refuses when there are too few places', () => {
    expect(() => planDays(makeRounds(20), [], 30, '2027-01-01')).toThrow(/Only enough places/);
  });
});

describe('problemsOf', () => {
  const [puzzle] = planDays(makeRounds(50), [], 1, '2027-01-01') as [Puzzle];
  const withFirst = (changes: object): Puzzle => ({
    ...puzzle,
    rounds: puzzle.rounds.map((round, i) => (i === 0 ? { ...round, ...changes } : round)),
  });

  it('finds nothing wrong with a good puzzle', () => {
    expect(problemsOf(puzzle)).toEqual([]);
  });

  it('finds an answer in a clue', () => {
    const leak = { title: 'Pompeii', extraClues: ['d', 'e', 'History of pompeii'] };
    expect(problemsOf(withFirst(leak))).toEqual(['Round 1 contains its answer']);
  });

  it('finds what is there twice', () => {
    expect(problemsOf(withFirst({ extraClues: ['d', 'e', 'a'] }))).toEqual([
      'Round 1 repeats a clue',
    ]);
    expect(problemsOf(withFirst({ id: puzzle.rounds[1]?.id }))).toEqual(['The same place twice']);
  });
});

describe('addDays', () => {
  it('knows the calendar', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });
});
