import * as z from 'zod/mini';
import { placeAt, results, type StartedGame, startGame } from './game.ts';
import { latitude, longitude, type Puzzle } from './puzzle.ts';

const latLon = z.object({ lat: latitude, lon: longitude });
const extraClues = z.literal([0, 1, 2, 3]);

/** Every `id` is a place's Wikidata ID, so that a save can't be used with another puzzle. */
const saveSchema = z.object({
  version: z.literal(1),
  phase: z.enum(['guessing', 'revealed', 'finished']),
  guesses: z.array(
    z.extend(latLon, {
      id: z.string(),
      extraClues,
      // Older saves don't have it, because there were no labels.
      labels: z._default(z.boolean(), false),
    }),
  ),
  /** The round being guessed, if there is one. */
  current: z.nullable(z.object({ id: z.string(), pin: z.nullable(latLon), extraClues })),
});

/**
 * Everything needed to carry on later, as plain data that can be turned into JSON.
 *
 * The points are only there to look back on. New rules mustn't change what an old game was worth.
 */
export function toSave(game: StartedGame) {
  const { phase, puzzle, guesses } = game;

  return {
    version: 1,
    phase,
    guesses: results(game).map(({ place, guess, points }) => ({ id: place.id, ...guess, points })),
    current:
      phase === 'guessing'
        ? {
            id: placeAt(puzzle, guesses.length).id,
            pin: game.pin,
            extraClues: game.extraClues,
          }
        : null,
  } satisfies z.input<typeof saveSchema>;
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
