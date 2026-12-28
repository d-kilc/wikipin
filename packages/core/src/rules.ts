/**
 * The numbers that shape the game. They are all here so that playtesting can change them.
 *
 *     points = round(maxRoundPoints × clueMultiplier × e^(−(distanceKm − toleranceKm) / decayKm))
 */
export const RULES = {
  roundsPerDay: 5,
  startingClues: 3,

  maxRoundPoints: 1000,

  /** What a round is still worth after buying 0, 1, 2 or 3 extra clues. */
  clueMultipliers: [1, 0.85, 0.7, 0.5],

  /** A pin this close counts as exact. A physically large place can set a higher value. */
  defaultToleranceKm: 25,

  /** Beyond the tolerance, every further 2,000 km costs about 63% of the remaining points. */
  decayKm: 2000,
} as const;
