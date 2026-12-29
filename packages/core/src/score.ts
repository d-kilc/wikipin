import { RULES } from './rules.ts';

/** How many clues were bought on top of the starting ones. */
export type ExtraClues = 0 | 1 | 2 | 3;

/** Points for one round, from 0 to 1,000. */
export function points(
  distanceKm: number,
  extraClues: ExtraClues,
  toleranceKm: number = RULES.defaultToleranceKm,
): number {
  const kmTooFar = Math.max(0, distanceKm - toleranceKm);
  const closeness = Math.exp(-kmTooFar / RULES.decayKm);

  return Math.round(RULES.maxRoundPoints * RULES.clueMultipliers[extraClues] * closeness);
}
