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
    { type: 'confirm' },
    { type: 'next' },
    { type: 'playAgain' },
  ),
);

describe('saving a game', () => {
  it('brings back exactly the same game, wherever it was left', () => {
    fc.assert(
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
      { type: 'confirm' },
      { type: 'next' },
      { type: 'buyClue' },
      { type: 'buyClue' },
      { type: 'movePin', at: { lat: 48.5, lon: -4.25 } },
    );

    expect(restore(testPuzzle, throughStorage(game))).toMatchObject({
      phase: 'guessing',
      guesses: [{ lat: 1, lon: 2, extraClues: 0 }],
      pin: { lat: 48.5, lon: -4.25 },
      extraClues: 2,
    });
  });
});

describe('a save that cannot be used', () => {
  const halfWay = throughStorage(
    play(
      { type: 'movePin', at: { lat: 1, lon: 2 } },
      { type: 'confirm' },
      { type: 'next' },
      { type: 'buyClue' },
    ),
  ) as object;
  const guess = { id: 'Q1', lat: 1, lon: 2, extraClues: 0 };

  it.each([
    ['nothing saved', null],
    ['something else', 'hello'],
    ['a newer format', { ...halfWay, version: 2 }],
    ['another puzzle', { ...halfWay, guesses: [{ ...guess, id: 'Q99' }] }],
    ['an unknown phase', { ...halfWay, phase: 'paused' }],
    ['a pin off the map', { ...halfWay, pin: { lat: 200, lon: 0 } }],
    ['too many clues', { ...halfWay, extraClues: 4 }],
    ['a result with no guess', { ...halfWay, phase: 'revealed', guesses: [] }],
    ['a finished game with one guess', { ...halfWay, phase: 'finished' }],
    ['a sixth round', { ...halfWay, guesses: Array.from({ length: 6 }, () => guess) }],
    [
      'a round after the last one',
      { ...halfWay, guesses: [1, 2, 3, 4, 5].map((n) => ({ ...guess, id: `Q${n}` })) },
    ],
  ])('starts a fresh game: %s', (_problem, saved) => {
    expect(restore(testPuzzle, saved)).toEqual(fresh);
  });
});
