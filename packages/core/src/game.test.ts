import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  currentRound,
  type Game,
  type GameEvent,
  latestResult,
  reduce,
  results,
  roundWorth,
  type StartedGame,
  startGame,
  totalPoints,
  usedLabels,
  visibleClues,
} from './game.ts';
import { testPuzzle } from './test-puzzle.ts';

const fresh = startGame(testPuzzle);
const movePin: GameEvent = { type: 'movePin', at: { lat: 0, lon: 10 } };
const buyClue: GameEvent = { type: 'buyClue' };
const confirm: GameEvent = { type: 'confirm', labels: false };
const next: GameEvent = { type: 'next' };

const play = (game: Game, ...events: GameEvent[]): Game => events.reduce(reduce, game);

/** Plays and checks the phase, so TypeScript knows it too. */
function playTo<Phase extends Game['phase']>(phase: Phase, ...events: GameEvent[]) {
  const game = play(fresh, ...events);
  if (game.phase !== phase) throw new Error(`Expected ${phase}, but the game is ${game.phase}`);
  return game as Extract<Game, { phase: Phase }>;
}

const oneRound = [movePin, confirm, next];
const fourRounds = [...oneRound, ...oneRound, ...oneRound, ...oneRound];

describe('reduce', () => {
  const finished = playTo('finished', ...fourRounds, ...oneRound);
  const events: GameEvent[] = [
    { type: 'loaded', game: fresh },
    { type: 'failed' },
    { type: 'retry' },
    movePin,
    buyClue,
    confirm,
    next,
    { type: 'playAgain' },
    { type: 'playedElsewhere', game: finished },
  ];

  // Everything a player or the network can do, in every state. Whatever isn't listed is ignored.
  const states: { name: string; game: Game; moves: Record<string, Game['phase']> }[] = [
    {
      name: 'loading',
      game: { phase: 'loading' },
      moves: { loaded: 'guessing', failed: 'error' },
    },
    { name: 'error', game: { phase: 'error' }, moves: { retry: 'loading' } },
    {
      name: 'guessing without a pin',
      game: fresh,
      moves: { movePin: 'guessing', buyClue: 'guessing', playedElsewhere: 'finished' },
    },
    {
      name: 'guessing with a pin',
      game: play(fresh, movePin),
      moves: {
        movePin: 'guessing',
        buyClue: 'guessing',
        confirm: 'revealed',
        playedElsewhere: 'finished',
      },
    },
    {
      name: 'guessing with every clue bought',
      game: play(fresh, movePin, buyClue, buyClue, buyClue),
      moves: { movePin: 'guessing', confirm: 'revealed', playedElsewhere: 'finished' },
    },
    {
      name: 'revealed',
      game: play(fresh, movePin, confirm),
      moves: { next: 'guessing', playedElsewhere: 'finished' },
    },
    {
      name: 'revealed after the last round',
      game: play(fresh, ...fourRounds, movePin, confirm),
      moves: { next: 'finished', playedElsewhere: 'finished' },
    },
    {
      name: 'finished',
      game: finished,
      moves: { playAgain: 'guessing' },
    },
  ];

  describe.each(states)('while $name', ({ game, moves }) => {
    it.each(events)('handles "$type"', (event) => {
      const after = reduce(game, event);
      const expected = moves[event.type];

      if (expected) {
        expect(after).not.toBe(game);
        expect(after.phase).toBe(expected);
      } else {
        expect(after).toBe(game);
      }
    });
  });

  it('starts each round without a pin or extra clues', () => {
    const second = playTo('guessing', movePin, buyClue, confirm, next);

    expect(second.pin).toBeNull();
    expect(second.extraClues).toBe(0);
  });

  it('lets the pin move, and keeps its longitude on the map', () => {
    const moved = playTo('guessing', movePin, { type: 'movePin', at: { lat: 5, lon: 190 } });

    expect(moved.pin).toEqual({ lat: 5, lon: -170 });
  });

  it('scores a round once, however often it is confirmed', () => {
    const once = playTo('revealed', movePin, confirm);

    expect(play(once, confirm, confirm)).toBe(once);
    expect(once.guesses).toHaveLength(1);
  });

  it('remembers which rounds had labels, and scores them the same', () => {
    const withLabels: GameEvent = { type: 'confirm', labels: true };
    const game = playTo('revealed', movePin, withLabels, next, movePin, confirm);
    const without = playTo('revealed', movePin, confirm, next, movePin, confirm);

    expect(game.guesses.map(({ labels }) => labels)).toEqual([true, false]);
    expect(usedLabels(game)).toBe(true);
    expect(usedLabels(without)).toBe(false);
    expect(totalPoints(game)).toBe(totalPoints(without));
  });

  it('starts over with the same puzzle', () => {
    expect(play(finished, { type: 'playAgain' })).toEqual(fresh);
  });

  it('follows a game in another tab forwards, and never back', () => {
    // Every step that can't be undone, from the first screen to the last.
    const round = [[buyClue], [buyClue], [buyClue], [movePin, confirm], [next]];
    const games: StartedGame[] = [fresh];
    for (const step of [round, round, round, round, round].flat()) {
      games.push(play(games.at(-1) ?? fresh, ...step) as StartedGame);
    }

    for (const [i, here] of games.entries()) {
      for (const [j, there] of games.entries()) {
        const after = reduce(here, { type: 'playedElsewhere', game: there });
        expect(after, `step ${i} here, and ${j} there`).toBe(j > i ? there : here);
      }
    }
  });

  it('never scores more rounds than there are, whatever happens in whatever order', async () => {
    await fc.assert(
      fc.property(fc.array(fc.constantFrom(...events), { maxLength: 80 }), (anyEvents) => {
        const game = play({ phase: 'loading' }, ...anyEvents);
        if (game.phase === 'loading' || game.phase === 'error') return;

        const played = game.guesses.length;
        expect(played).toBeLessThanOrEqual(5);
        if (game.phase === 'guessing') expect(played).toBeLessThan(5);
        if (game.phase === 'revealed') expect(played).toBeGreaterThan(0);
        if (game.phase === 'finished') expect(played).toBe(5);
      }),
    );
  });
});

describe('what the screens show', () => {
  it('stays on the same round when it is revealed', () => {
    const guessing = playTo('guessing', ...oneRound);
    const revealed = playTo('revealed', ...oneRound, movePin, confirm);

    for (const game of [guessing, revealed]) {
      expect(currentRound(game)).toMatchObject({ number: 2, isLast: false });
      expect(currentRound(game).place.title).toBe('Place 2');
    }
  });

  it('knows the last round', () => {
    expect(currentRound(playTo('guessing', ...fourRounds))).toMatchObject({
      number: 5,
      isLast: true,
    });
  });

  it('shows three clues, then one more for each one bought', () => {
    expect(visibleClues(fresh)).toEqual(['1a', '1b', '1c']);
    expect(visibleClues(playTo('guessing', buyClue, buyClue))).toEqual([
      '1a',
      '1b',
      '1c',
      '1d',
      '1e',
    ]);
  });

  it('says what the round is worth, now and after one more clue', () => {
    const afterBuying = (clues: number) =>
      roundWorth(playTo('guessing', ...Array.from({ length: clues }, () => buyClue)));

    expect([0, 1, 2, 3].map(afterBuying)).toEqual([
      { now: 1000, afterNextClue: 850 },
      { now: 850, afterNextClue: 700 },
      { now: 700, afterNextClue: 500 },
      { now: 500, afterNextClue: null },
    ]);
  });

  it('works out the distance and points of the round just played', () => {
    const exact = latestResult(playTo('revealed', movePin, confirm));
    expect(exact.distanceKm).toBeCloseTo(0, 6);
    expect(exact.points).toBe(1000);

    // The second place is 10 degrees further along the equator than the pin.
    const result = latestResult(playTo('revealed', ...oneRound, movePin, buyClue, confirm));
    expect(result.place.title).toBe('Place 2');
    expect(result.distanceKm).toBeCloseTo(1111.95, 2);
    expect(result.points).toBe(494);
  });

  it('adds up the rounds', () => {
    const finished: StartedGame = playTo('finished', ...fourRounds, ...oneRound);

    expect(results(finished).map((result) => result.points)).toEqual([1000, 581, 333, 191, 110]);
    expect(totalPoints(finished)).toBe(2215);
    expect(totalPoints(fresh)).toBe(0);
  });

  it('uses the tolerance of the place itself', () => {
    const [first, ...others] = testPuzzle.rounds;
    if (!first) throw new Error('The test puzzle is empty');
    const wide = { ...testPuzzle, rounds: [{ ...first, toleranceKm: 300 }, ...others] };
    const twoDegreesOff: GameEvent = { type: 'movePin', at: { lat: 2, lon: 10 } };

    const game = play(startGame(wide), twoDegreesOff, confirm);
    expect(game.phase === 'revealed' && latestResult(game).points).toBe(1000);
  });
});
