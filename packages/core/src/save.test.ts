import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { type GameEvent, reduce, type StartedGame, startGame } from './game.ts';
import { restore, toSave } from './save.ts';
import { testPuzzle } from './test-puzzle.ts';

const fresh = startGame(testPuzzle);

function play(...events: GameEvent[]): StartedGame {
  const game = events.reduce(reduce, fresh);
  if (game.phase === 'loading' || game.phase === 'error') throw new Error('The game never started');
  return game;
}

/** What comes back out of the browser's storage, which only keeps text. */
const throughStorage = (game: StartedGame): unknown => JSON.parse(JSON.stringify(toSave(game)));

const pinAt = fc.record({
  type: fc.constant('movePin' as const),
  at: fc.record({
    lat: fc.double({ min: -85, max: 85, noNaN: true }),
    lon: fc.double({ min: -540, max: 540, noNaN: true }),
  }),
});
const anyEvent: fc.Arbitrary<GameEvent> = fc.oneof(
  pinAt,
  fc.constantFrom<GameEvent[]>(
    { type: 'buyClue' },
    { type: 'confirm', labels: false },
    { type: 'confirm', labels: true },
    { type: 'next' },
    { type: 'playAgain' },
  ),
);

describe('saving a game', () => {
  it('brings back exactly the same game, wherever it was left', async () => {
    await fc.assert(
      fc.property(fc.array(anyEvent, { maxLength: 60 }), (events) => {
        const game = play(...events);
        // JSON has no -0, and to the game it is the same as 0.
        expect(restore(testPuzzle, throughStorage(game))).toEqual(JSON.parse(JSON.stringify(game)));
      }),
    );
  });

  it('keeps the bought clues and the pin that was not confirmed yet', () => {
    const game = play(
      { type: 'movePin', at: { lat: 1, lon: 2 } },
      { type: 'confirm', labels: true },
      { type: 'next' },
      { type: 'buyClue' },
      { type: 'buyClue' },
      { type: 'movePin', at: { lat: 48.5, lon: -4.25 } },
    );

    expect(restore(testPuzzle, throughStorage(game))).toMatchObject({
      phase: 'guessing',
      guesses: [{ lat: 1, lon: 2, extraClues: 0, labels: true }],
      pin: { lat: 48.5, lon: -4.25 },
      extraClues: 2,
    });
  });
});

it('writes down the points of every round, to look back on later', () => {
  const threeRounds = [1, 2, 3].flatMap((): GameEvent[] => [
    { type: 'movePin', at: { lat: 0, lon: 10 } },
    { type: 'confirm', labels: false },
    { type: 'next' },
  ]);

  expect(toSave(play(...threeRounds)).guesses.map(({ points }) => points)).toEqual([
    1000, 581, 333,
  ]);
});

it('reads a game from before there were labels', () => {
  const old = { version: 1, phase: 'revealed', current: null };
  const guesses = [{ id: 'Q1', lat: 1, lon: 2, extraClues: 0 }];

  expect(restore(testPuzzle, { ...old, guesses })).toMatchObject({
    phase: 'revealed',
    guesses: [{ labels: false }],
  });
});

describe('a save that cannot be used', () => {
  const pin = { lat: 1, lon: 2 };
  const guess = { id: 'Q1', ...pin, extraClues: 0, labels: true };
  const allGuesses = [1, 2, 3, 4, 5].map((n) => ({ ...guess, id: `Q${n}` }));

  // The first round is confirmed, and the second has a pin and an extra clue.
  const secondRound = {
    version: 1,
    phase: 'guessing',
    guesses: [guess],
    current: { id: 'Q2', pin, extraClues: 1 },
  };
  const withCurrent = (changes: object) => ({
    ...secondRound,
    current: { ...secondRound.current, ...changes },
  });

  it('is compared with one that can', () => {
    expect(restore(testPuzzle, secondRound)).toEqual({
      phase: 'guessing',
      puzzle: testPuzzle,
      guesses: [{ ...pin, extraClues: 0, labels: true }],
      pin,
      extraClues: 1,
    });
  });

  it.each([
    ['nothing saved', null],
    ['something else', 'hello'],
    ['a newer format', { ...secondRound, version: 2 }],
    ['an unknown phase', { ...secondRound, phase: 'paused' }],
    ['a guess for another puzzle', { ...secondRound, guesses: [{ ...guess, id: 'Q99' }] }],
    ['a pin for another puzzle', withCurrent({ id: 'Q99' })],
    ['a pin off the map', withCurrent({ pin: { lat: 200, lon: 0 } })],
    ['too many clues', withCurrent({ extraClues: 4 })],
    ['no current round', { ...secondRound, current: null }],
    ['no round left to play', { ...secondRound, guesses: allGuesses }],
    [
      'no round left to play, and no current one',
      { phase: 'guessing', guesses: allGuesses, version: 1, current: null },
    ],
    ['labels that are neither on nor off', { ...secondRound, guesses: [{ ...guess, labels: 1 }] }],
    ['a sixth guess', { ...secondRound, phase: 'finished', guesses: [...allGuesses, guess] }],
    ['a result with no guess', { ...secondRound, phase: 'revealed', guesses: [] }],
    ['a finished game with one guess', { ...secondRound, phase: 'finished' }],
  ])('starts a fresh game: %s', (_problem, saved) => {
    expect(restore(testPuzzle, saved)).toEqual(fresh);
  });
});
