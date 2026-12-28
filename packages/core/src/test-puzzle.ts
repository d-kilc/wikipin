import { parsePuzzle } from './puzzle.ts';

/** For tests only: five made-up places on the equator, 10 degrees (about 1,112 km) apart. */
export const rawPuzzle = {
  schemaVersion: 1,
  number: 1,
  rounds: [1, 2, 3, 4, 5].map((n) => ({
    id: `Q${n}`,
    title: `Place ${n}`,
    description: `made-up place number ${n}`,
    wikipediaUrl: `https://en.wikipedia.org/wiki/Place_${n}`,
    lat: 0,
    lon: n * 10,
    startingClues: [`${n}a`, `${n}b`, `${n}c`],
    extraClues: [`${n}d`, `${n}e`, `${n}f`],
  })),
};

export const testPuzzle = parsePuzzle(rawPuzzle);
