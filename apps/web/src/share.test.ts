import { readFileSync } from 'node:fs';
import { parsePuzzle, type StartedGame } from '@wikiplace/core';
import { expect, it } from 'vitest';
import { shareText } from './share.ts';

const puzzle = parsePuzzle(
  JSON.parse(readFileSync(new URL('../public/puzzles/practice-1.json', import.meta.url), 'utf8')),
);

/** A finished game whose pins are this far north or south of the real places. */
const gameWith = (kmOff: number[]): StartedGame => ({
  phase: 'finished',
  puzzle,
  guesses: puzzle.rounds.map(({ lat, lon }, i) => ({
    lat: lat - Math.sign(lat) * ((kmOff[i] ?? 0) / 111.195),
    lon,
    extraClues: 0,
  })),
});

it('gives the total, how every round went, and the link', () => {
  // 1,000, 789, 614, 226 and 83 points.
  const game = gameWith([0, 500, 1000, 3000, 5000]);

  expect(shareText(game, 'December 29', 'https://example.com/')).toBe(
    'Wikiplace December 29: 2,712/5,000\n🌟😲👍😂💀\nhttps://example.com/',
  );
});

it('gives none of the answers away', () => {
  const text = shareText(gameWith([]), 'December 29', 'https://example.com/');

  for (const { title, startingClues, extraClues } of puzzle.rounds) {
    for (const spoiler of [title, ...startingClues, ...extraClues]) {
      expect(text).not.toContain(spoiler);
    }
  }
});
