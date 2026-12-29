import * as z from 'zod/mini';
import { placeAt, type StartedGame, startGame } from './game.ts';
import { latitude, longitude, type Puzzle } from './puzzle.ts';

const latLon = z.object({ lat: latitude, lon: longitude });
const extraClues = z.literal([0, 1, 2, 3]);

/** Every `id` is a place's Wikidata ID, so that a save can't be used with another puzzle. */
const saveSchema = z.object({
  version: z.literal(1),
  phase: z.enum(['guessing', 'revealed', 'finished']),
  guesses: z.array(z.extend(latLon, { id: z.string(), extraClues })),
  /** The round being guessed, if there is one. */
  current: z.nullable(z.object({ id: z.string(), pin: z.nullable(latLon), extraClues })),
});

type Save = z.infer<typeof saveSchema>;

/** Everything needed to carry on later, as plain data that can be turned into JSON. */
export function toSave(game: StartedGame): Save {
  const { phase, puzzle, guesses } = game;
  const idOf = (index: number) => placeAt(puzzle, index).id;

  return {
    version: 1,
    phase,
    guesses: guesses.map((guess, i) => ({ id: idOf(i), ...guess })),
    current:
      phase === 'guessing'
        ? { id: idOf(guesses.length), pin: game.pin, extraClues: game.extraClues }
        : null,
  };
}

/** Carries on from a save. If it is missing, damaged or for another puzzle, starts a fresh game. */
export function restore(puzzle: Puzzle, saved: unknown): StartedGame {
  const fresh = startGame(puzzle);
  const { data: save } = saveSchema.safeParse(saved);
  if (!save?.guesses.every((guess, i) => guess.id === puzzle.rounds[i]?.id)) return fresh;

  const { phase, current } = save;
  const guesses = save.guesses.map(({ id: _, ...guess }) => guess);
  const played = guesses.length;

  switch (phase) {
    case 'guessing': {
      if (!current || current.id !== puzzle.rounds[played]?.id) return fresh;
      const { pin, extraClues } = current;
      return { phase, puzzle, guesses, pin, extraClues };
    }
    case 'revealed':
      return played > 0 ? { phase, puzzle, guesses } : fresh;
    case 'finished':
      return played === puzzle.rounds.length ? { phase, puzzle, guesses } : fresh;
  }
}
