import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { type ExtraClues, points } from './score.ts';

const extraClues = fc.constantFrom<ExtraClues[]>(0, 1, 2, 3);
const distance = fc.double({ min: 0, max: 20_016, noNaN: true });

describe('points', () => {
  // The table in docs/BRIEF.md.
  it.each([
    [25, [1000, 850, 700, 500]],
    [100, [963, 819, 674, 482]],
    [500, [789, 670, 552, 394]],
    [1000, [614, 522, 430, 307]],
    [2000, [373, 317, 261, 186]],
    [5000, [83, 71, 58, 42]],
  ])('scores %d km after 0, 1, 2 and 3 extra clues', (km, expected) => {
    expect(([0, 1, 2, 3] as const).map((clues) => points(km, clues))).toEqual(expected);
  });

  it('counts anything within the tolerance as exact', () => {
    expect(points(0, 0)).toBe(1000);
    expect(points(24.9, 0)).toBe(1000);
    expect(points(40, 0)).toBeLessThan(1000);
    expect(points(40, 0, 60)).toBe(1000);
  });

  it('is always a whole number from 0 to 1,000', async () => {
    await fc.assert(
      fc.property(distance, extraClues, (km, clues) => {
        const score = points(km, clues);
        expect(Number.isInteger(score)).toBe(true);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(1000);
      }),
    );
  });

  it('never rises with distance', async () => {
    await fc.assert(
      fc.property(distance, distance, extraClues, (a, b, clues) => {
        expect(points(Math.max(a, b), clues)).toBeLessThanOrEqual(points(Math.min(a, b), clues));
      }),
    );
  });

  it('never rises with more clues', async () => {
    await fc.assert(
      fc.property(distance, extraClues, extraClues, (km, a, b) => {
        const [fewer, more] = a < b ? [a, b] : [b, a];
        expect(points(km, more)).toBeLessThanOrEqual(points(km, fewer));
      }),
    );
  });
});
