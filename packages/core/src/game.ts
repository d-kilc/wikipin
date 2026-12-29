import { distanceKm, type LatLon, wrapLon } from './geo.ts';
import type { Place, Puzzle } from './puzzle.ts';
import { type ExtraClues, points } from './score.ts';

/**
 * One game, from loading the puzzle to the final score.
 *
 *     loading ──loaded──▶ guessing ──confirm──▶ revealed ──next──▶ guessing, or finished
 *      │   ▲               ▲                                                   │
 *    failed retry          └──────────────────── playAgain ────────────────────┘
 *      ▼   │
 *      error
 *
 * A started game holds only what the player did. Distances and points are worked out from that each
 * time, so they can never disagree with it.
 */
export type Game = { readonly phase: 'loading' } | { readonly phase: 'error' } | StartedGame;

export type StartedGame = Guessing | Revealed | Finished;

interface Started {
  readonly puzzle: Puzzle;
  /** One for every confirmed round, in order. */
  readonly guesses: readonly Guess[];
}

export interface Guessing extends Started {
  readonly phase: 'guessing';
  readonly pin: LatLon | null;
  readonly extraClues: ExtraClues;
}

export interface Revealed extends Started {
  readonly phase: 'revealed';
}

export interface Finished extends Started {
  readonly phase: 'finished';
}

export interface Guess extends LatLon {
  readonly extraClues: ExtraClues;
  /** Whether the map showed names, which makes it easier. The points are the same. */
  readonly labels: boolean;
}

export type GameEvent =
  | { readonly type: 'loaded'; readonly game: StartedGame }
  | { readonly type: 'failed' }
  | { readonly type: 'retry' }
  | { readonly type: 'movePin'; readonly at: LatLon }
  | { readonly type: 'buyClue' }
  | { readonly type: 'confirm'; readonly labels: boolean }
  | { readonly type: 'next' }
  | { readonly type: 'playAgain' }
  /** The same game, as another tab left it. */
  | { readonly type: 'playedElsewhere'; readonly game: StartedGame };

const ONE_MORE_CLUE = { 0: 1, 1: 2, 2: 3, 3: null } as const;

export function startGame(puzzle: Puzzle): Guessing {
  return nextRound(puzzle, []);
}

export function isStarted(game: Game): game is StartedGame {
  return game.phase !== 'loading' && game.phase !== 'error';
}

/** How far a game is, in rounds. Everything that can't be taken back makes this higher. */
export function progressOf(game: StartedGame): number {
  const confirmed = game.guesses.length;

  switch (game.phase) {
    case 'guessing':
      return confirmed + game.extraClues / 10;
    case 'revealed':
      return confirmed - 0.5;
    case 'finished':
      return confirmed;
  }
}

/**
 * The game after an event. An event that makes no sense right now, such as confirming a round twice,
 * changes nothing and returns the same object.
 */
export function reduce(game: Game, event: GameEvent): Game {
  switch (event.type) {
    case 'loaded':
      return game.phase === 'loading' ? event.game : game;

    case 'failed':
      return game.phase === 'loading' ? { phase: 'error' } : game;

    case 'retry':
      return game.phase === 'error' ? { phase: 'loading' } : game;

    case 'movePin': {
      if (game.phase !== 'guessing') return game;
      const { lat, lon } = event.at;
      return { ...game, pin: { lat, lon: wrapLon(lon) } };
    }

    case 'buyClue': {
      if (game.phase !== 'guessing') return game;
      const extraClues = ONE_MORE_CLUE[game.extraClues];
      return extraClues === null ? game : { ...game, extraClues };
    }

    case 'confirm': {
      if (game.phase !== 'guessing' || !game.pin) return game;
      const { puzzle, guesses, pin, extraClues } = game;
      const guess = { ...pin, extraClues, labels: event.labels };
      return { phase: 'revealed', puzzle, guesses: [...guesses, guess] };
    }

    case 'next': {
      if (game.phase !== 'revealed') return game;
      const { puzzle, guesses } = game;
      const isOver = guesses.length === puzzle.rounds.length;
      return isOver ? { phase: 'finished', puzzle, guesses } : nextRound(puzzle, guesses);
    }

    case 'playAgain':
      return game.phase === 'finished' ? startGame(game.puzzle) : game;

    // Otherwise a round could be played again in a tab that was left behind.
    case 'playedElsewhere':
      return isStarted(game) && progressOf(event.game) > progressOf(game) ? event.game : game;
  }
}

function nextRound(puzzle: Puzzle, guesses: readonly Guess[]): Guessing {
  return { phase: 'guessing', puzzle, guesses, pin: null, extraClues: 0 };
}

// What the screens show. They ask here instead of counting rounds or points themselves.

/** The round on screen: the one being guessed, or the one just revealed. */
export function currentRound({ phase, puzzle, guesses }: Guessing | Revealed) {
  const number = phase === 'guessing' ? guesses.length + 1 : guesses.length;
  return { number, isLast: number === puzzle.rounds.length, place: placeAt(puzzle, number - 1) };
}

export function visibleClues(game: Guessing): string[] {
  const { startingClues, extraClues } = currentRound(game).place;
  return [...startingClues, ...extraClues.slice(0, game.extraClues)];
}

/** What a perfect pin scores, now and after buying one more clue. There may be none left to buy. */
export function roundWorth({ extraClues }: Guessing) {
  const oneMore = ONE_MORE_CLUE[extraClues];
  return { now: points(0, extraClues), afterNextClue: oneMore && points(0, oneMore) };
}

export interface RoundResult {
  readonly place: Place;
  readonly guess: Guess;
  readonly distanceKm: number;
  readonly points: number;
}

export function latestResult({ puzzle, guesses }: Revealed): RoundResult {
  const guess = guesses.at(-1);
  if (!guess) throw new Error('A round was revealed without a guess');
  return resultOf(placeAt(puzzle, guesses.length - 1), guess);
}

export function results({ puzzle, guesses }: StartedGame): RoundResult[] {
  return guesses.map((guess, i) => resultOf(placeAt(puzzle, i), guess));
}

/** Whether the map showed names in any round. */
export const usedLabels = (game: StartedGame): boolean => game.guesses.some(({ labels }) => labels);

export function totalPoints(game: StartedGame): number {
  return results(game).reduce((total, result) => total + result.points, 0);
}

function resultOf(place: Place, guess: Guess): RoundResult {
  const km = distanceKm(guess, place);
  return {
    place,
    guess,
    distanceKm: km,
    points: points(km, guess.extraClues, place.toleranceKm),
  };
}

export function placeAt(puzzle: Puzzle, index: number): Place {
  const place = puzzle.rounds[index];
  if (!place) throw new Error(`The puzzle has no round ${index + 1}`);
  return place;
}
