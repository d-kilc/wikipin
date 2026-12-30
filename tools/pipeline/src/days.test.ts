import { distanceKm } from '@wikiplace/core';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { isVaried, makeDays, type Playable } from './days.ts';
import type { Kind } from './kinds.ts';

const CORNERS = [
  { continents: ['Europe'], lat: 48, lon: 8 },
  { continents: ['Asia'], lat: 25, lon: 100 },
  { continents: ['Africa'], lat: 0, lon: 25 },
  { continents: ['South America'], lat: -15, lon: -60 },
  { continents: ['Europe', 'Asia'], lat: 62, lon: 95 },
];
const KINDS: Kind[] = ['ruin', 'battle', 'island', 'nature'];

/** Made-up places all over the world. The first ones are the best known. */
const world = (howMany: number): Playable[] =>
  Array.from({ length: howMany }, (_, i) => {
    const { continents, lat, lon } = CORNERS[i % CORNERS.length] ?? {
      continents: [],
      lat: 0,
      lon: 0,
    };
    return {
      id: `Q${i}`,
      continents,
      lat: lat + (i % 7),
      lon: lon + (i % 11),
      kinds: [KINDS[i % KINDS.length] ?? 'ruin'],
      fame: howMany - i,
    };
  });

/** Always the same "random" numbers for the same seed. */
const randomFrom = (seed: number) => () => {
  seed = (seed * 48271 + 1) % 2147483647;
  return seed / 2147483647;
};

describe('makeDays', () => {
  it('makes good days, whatever the order', async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 1, max: 1e9 }), (seed) => {
        const days = makeDays(world(300), 20, randomFrom(seed));
        expect(days.length).toBe(20);

        const ids = days.flat().map(({ id }) => id);
        expect(new Set(ids).size).toBe(100);
        for (const day of days) {
          expect(day.length).toBe(5);
          expect(isVaried(day)).toBe(true);
          // Easy to hard.
          const fame = day.map((place) => place.fame);
          expect(fame).toEqual(fame.toSorted((a, b) => b - a));
        }
      }),
      { numRuns: 30 },
    );
  });

  it('makes other days each time', () => {
    const [a, b] = [makeDays(world(300), 5), makeDays(world(300), 5)];
    expect(a).not.toEqual(b);
  });

  it('stops when no good day is left', () => {
    const days = makeDays(world(40), 100, randomFrom(1));
    expect(days.length).toBeGreaterThan(2);
    expect(days.length).toBeLessThanOrEqual(8);
    expect(makeDays(world(4), 1)).toEqual([]);
  });
});

describe('isVaried', () => {
  const good = world(5);
  const change = (i: number, changes: Partial<Playable>) =>
    good.map((place, at) => (at === i ? { ...place, ...changes } : place));

  it('wants three continents', () => {
    expect(isVaried(good)).toBe(true);
    const twoContinents = good.map((place, i) => ({
      ...place,
      continents: [i % 2 ? 'Europe' : 'Asia'],
    }));
    expect(isVaried(twoContinents)).toBe(false);
  });

  it('wants two of a kind at most', () => {
    const battles = (from: number) =>
      good.map((place, i): Playable => ({ ...place, kinds: [i < from ? 'battle' : 'ruin'] }));
    expect(isVaried(change(0, { kinds: ['battle'] }))).toBe(true);
    expect(isVaried(battles(3))).toBe(false);
  });

  it('wants them far apart', () => {
    const near = { lat: 49, lon: 9 };
    expect(distanceKm(near, good[0] ?? near)).toBeLessThan(200);
    expect(isVaried(change(2, near))).toBe(false);
  });
});
