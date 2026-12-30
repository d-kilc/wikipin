import * as z from 'zod/mini';
import { RULES } from './rules.ts';

const text = z.string().check(z.minLength(1));

export const latitude = z.number().check(z.gte(-90), z.lte(90));
export const longitude = z.number().check(z.gte(-180), z.lte(180));

const placeSchema = z.object({
  /** The place's Wikidata ID. */
  id: z.string().check(z.regex(/^Q\d+$/)),
  title: text,
  description: text,
  // The page links to this address, so it must not be able to lead anywhere else.
  wikipediaUrl: z.string().check(z.startsWith('https://en.wikipedia.org/wiki/')),
  lat: latitude,
  lon: longitude,
  toleranceKm: z._default(z.number().check(z.positive()), RULES.defaultToleranceKm),
  startingClues: z.array(text).check(z.length(RULES.startingClues)),
  extraClues: z.array(text).check(z.length(RULES.clueMultipliers.length - 1)),
});

const puzzleSchema = z.object({
  schemaVersion: z.literal(1),
  number: z.int().check(z.positive()),
  /** The day it is for. The practice puzzles have none. */
  date: z.optional(z.string().check(z.regex(/^\d{4}-\d\d-\d\d$/))),
  rounds: z.array(placeSchema).check(z.length(RULES.roundsPerDay)),
});

export type Place = z.infer<typeof placeSchema>;
export type Puzzle = z.infer<typeof puzzleSchema>;

/** Checks a puzzle file that was just read or downloaded. Throws if anything is wrong with it. */
export function parsePuzzle(data: unknown): Puzzle {
  return puzzleSchema.parse(data);
}
