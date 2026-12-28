import * as z from 'zod/mini';
import { placeAt, type StartedGame, startGame } from './game.ts';
import { latitude, longitude, type Puzzle } from './puzzle.ts';

const extraClues = z.literal([0, 1, 2, 3]);

const saveSchema = z.object({
  version: z.literal(1),
  phase: z.enum(['guessing', 'revealed', 'finished']),
  /** `id` says which place the guess was for, so a save can't be used with another puzzle. */
  guesses: z.array(z.object({ id: z.string(), lat: latitude, lon: longitude, extraClues })),
  pin: z.nullable(z.object({ lat: latitude, lon: longitude })),
  extraClues,
});

type Save = z.infer<typeof saveSchema>;

/** Everything needed to carry on later, as plain data that can be turned into JSON. */
export function toSave(game: StartedGame): Save {
  const isGuessing = game.phase === 'guessing';
  return {
    version: 1,
    phase: game.phase,
    guesses: game.guesses.map((guess, i) => ({ id: placeAt(game.puzzle, i).id, ...guess })),
    pin: isGuessing ? game.pin : null,
    extraClues: isGuessing ? game.extraClues : 0,
  };
}

/** Carries on from a save. If it is missing, damaged or for another puzzle, starts a fresh game. */
export function restore(puzzle: Puzzle, saved: unknown): StartedGame {
  const { data: save } = saveSchema.safeParse(saved);
  if (!save || !isPossible(puzzle, save)) return startGame(puzzle);

  const guesses = save.guesses.map(({ id: _, ...guess }) => guess);
  return save.phase === 'guessing'
    ? { phase: 'guessing', puzzle, guesses, pin: save.pin, extraClues: save.extraClues }
    : { phase: save.phase, puzzle, guesses };
}

function isPossible(puzzle: Puzzle, { phase, guesses }: Save): boolean {
  const played = guesses.length;
  const fitsPhase = {
    guessing: played < puzzle.rounds.length,
    revealed: played > 0,
    finished: played === puzzle.rounds.length,
  };
  return fitsPhase[phase] && guesses.every((guess, i) => guess.id === puzzle.rounds[i]?.id);
}
