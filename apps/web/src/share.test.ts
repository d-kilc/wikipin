import { readFileSync } from 'node:fs';
import { parsePuzzle, type StartedGame } from '@wikiplace/core';
import { expect, it } from 'vitest';
import { shareText } from './share.ts';

const puzzle = parsePuzzle(
  JSON.parse(readFileSync(new URL('../public/puzzles/practice-1.json', import.meta.url), 'utf8')),
);

/** A finished game whose pins are this far north or south of the real places. */
const gameWith = (kmOff: number[], labels = false): StartedGame => ({
  phase: 'finished',
  puzzle,
  guesses: puzzle.rounds.map(({ lat, lon }, i) => ({
    lat: lat - Math.sign(lat) * ((kmOff[i] ?? 0) / 111.195),
    lon,
    extraClues: 0,
    labels,
  })),
});

it('gives the total, a square for each round, and the link', () => {
  // 1,000, 789, 614, 373 and 226 points.
  const game = gameWith([0, 500, 1000, 2000, 3000]);

  expect(shareText(game, 'December 29', 'https://example.com/')).toBe(
    'Wikiplace December 29: 3,002/5,000\n🟩🟩🟨🟨🟥\nhttps://example.com/',
  );
});

it('needs 700 points for green and 350 for yellow', () => {
  // 700, 699, 350, 349 and 1,000 points.
  const text = shareText(gameWith([738, 741, 2124, 2128, 0]), 'December 29', '');

  expect(text).toContain('🟩🟨🟨🟥🟩');
});

it('says so when the map had labels', () => {
  const text = shareText(gameWith([], true), 'December 29', '');

  expect(text).toMatch(/^Wikiplace December 29: 5,000\/5,000 with labels\n/);
});

it('gives none of the answers away', () => {
  const text = shareText(gameWith([]), 'December 29', 'https://example.com/');

  for (const { title, startingClues, extraClues } of puzzle.rounds) {
    for (const spoiler of [title, ...startingClues, ...extraClues]) {
      expect(text).not.toContain(spoiler);
    }
  }
});
