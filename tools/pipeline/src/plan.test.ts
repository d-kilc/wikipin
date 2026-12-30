import type { Puzzle } from '@wikipin/core';
import { describe, expect, it } from 'vitest';
import { addDays, daysToUpload, isSound, oldestDay, planDays } from './plan.ts';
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
      continent: CONTINENTS[i % 5] ?? '',
      isVolcanic: false,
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

describe('isSound', () => {
  const [round] = makeRounds(1) as [Round];
  const soundWith = (changes: object) => isSound({ ...round.place, ...changes });

  it('accepts a good place', () => {
    expect(soundWith({})).toBe(true);
  });

  it('refuses an answer in a clue, whatever its capitals and accents', () => {
    const extraClues = ['d', 'e', 'History of pompeii'];
    expect(soundWith({ title: 'Pompeii', extraClues })).toBe(false);
    expect(soundWith({ title: 'Pómpeii (city)', extraClues })).toBe(false);
  });

  it('accepts a word that only contains the answer', () => {
    expect(soundWith({ title: 'Troy', extraClues: ['d', 'e', 'Destroyed cities'] })).toBe(true);
  });

  it('refuses the same clue twice', () => {
    expect(soundWith({ extraClues: ['d', 'e', 'a'] })).toBe(false);
  });
});

describe('oldestDay', () => {
  it.each([
    ['2027-03-01T11:59:59Z', '2027-02-28'],
    ['2027-03-01T12:00:00Z', '2027-03-01'],
    ['2027-03-01T23:59:59Z', '2027-03-01'],
  ])('at %s, the last players to finish are at %s', (now, day) => {
    expect(oldestDay(new Date(now))).toBe(day);
  });
});

describe('daysToUpload', () => {
  const daysAt = (now: string) => daysToUpload(new Date(now));

  it('begins with the oldest day that somebody can still play', () => {
    expect(daysAt('2027-02-28T05:00:00Z')[0]).toBe('2027-02-27');
    expect(daysAt('2027-02-28T17:00:00Z')[0]).toBe('2027-02-28');
  });

  it('ends 14 days ahead, whatever the hour', () => {
    expect(daysAt('2027-02-28T00:00:00Z').at(-1)).toBe('2027-03-14');
    expect(daysAt('2027-02-28T23:59:59Z').at(-1)).toBe('2027-03-14');
  });

  it('leaves no day out', () => {
    const days = daysAt('2027-02-28T05:00:00Z');
    expect(days).toHaveLength(16);
    for (const [i, day] of days.entries()) expect(day).toBe(addDays('2027-02-27', i));
  });
});

describe('addDays', () => {
  it('knows the calendar', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });
});
