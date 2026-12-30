import { describe, expect, it } from 'vitest';
import { parsePuzzle } from './puzzle.ts';
import { rawPuzzle } from './test-puzzle.ts';

const [firstRound, ...otherRounds] = rawPuzzle.rounds;
const withFirstRound = (changes: object) => ({
  ...rawPuzzle,
  rounds: [{ ...firstRound, ...changes }, ...otherRounds],
});

describe('parsePuzzle', () => {
  it('accepts a complete puzzle', () => {
    expect(parsePuzzle(rawPuzzle).rounds.map((place) => place.title)).toEqual([
      'Place 1',
      'Place 2',
      'Place 3',
      'Place 4',
      'Place 5',
    ]);
  });

  it('uses the usual tolerance unless a place sets its own', () => {
    expect(parsePuzzle(rawPuzzle).rounds[0]?.toleranceKm).toBe(25);
    expect(parsePuzzle(withFirstRound({ toleranceKm: 60 })).rounds[0]?.toleranceKm).toBe(60);
  });

  it('keeps the date of a daily puzzle', () => {
    expect(parsePuzzle({ ...rawPuzzle, date: '2027-02-01' }).date).toBe('2027-02-01');
  });

  it.each([
    ['nothing at all', undefined],
    ['a web page instead of a puzzle', '<!doctype html>'],
    ['a format from the future', { ...rawPuzzle, schemaVersion: 2 }],
    ['too few rounds', { ...rawPuzzle, rounds: otherRounds }],
    ['a date that is not one', { ...rawPuzzle, date: 'February 1' }],
    ['a missing clue', withFirstRound({ startingClues: ['a', 'b'] })],
    ['an empty clue', withFirstRound({ extraClues: ['d', 'e', ''] })],
    ['no title', withFirstRound({ title: undefined })],
    ['a latitude off the map', withFirstRound({ lat: 90.1 })],
    ['a longitude off the map', withFirstRound({ lon: -180.1 })],
    ['a negative tolerance', withFirstRound({ toleranceKm: -1 })],
    ['an ID that is not from Wikidata', withFirstRound({ id: 'Pompeii' })],
    ['a link that runs code', withFirstRound({ wikipediaUrl: 'javascript:alert(1)' })],
    [
      'a link to a site that only looks like Wikipedia',
      withFirstRound({ wikipediaUrl: 'https://en.wikipedia.org.example.com/wiki/Pompeii' }),
    ],
  ])('refuses %s', (_problem, data) => {
    expect(() => parsePuzzle(data)).toThrow();
  });
});
