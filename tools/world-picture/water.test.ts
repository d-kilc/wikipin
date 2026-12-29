import { describe, expect, it } from 'vitest';
import { EXTENT, findWater, looksRight, type Outline } from './water.ts';

/** A square, given by its corner and the length of its side. */
const square = (x: number, y: number, side: number): Outline => [
  [x, y],
  [x + side, y],
  [x + side, y + side],
  [x, y + side],
  [x, y],
];

const island = square(1000, 1000, 2000);
const lake = square(1500, 1500, 500);

describe('findWater', () => {
  it('fills a tile without land', () => {
    expect(findWater([], [])).toHaveLength(1);
  });

  it('leaves land out, and puts lakes back in', () => {
    const [sea, lakeWater, ...others] = findWater([island], [lake]);

    expect(sea).toHaveLength(2); // The sea has one hole: the island.
    expect(lakeWater).toHaveLength(1);
    expect(others).toEqual([]);
  });

  it('keeps the biggest islands when there are more than the map draws', () => {
    const small = Array.from({ length: 600 }, (_, i) =>
      square(100 + 100 * (i % 30), 100 + 100 * Math.floor(i / 30), 20),
    );
    const big = square(3500, 3500, 200);

    const [[outside, ...islands] = []] = findWater([...small, big], []);

    expect(outside).toBeDefined();
    expect(islands).toHaveLength(499);
    expect(islands).toContainEqual(
      expect.arrayContaining([
        [3500, 3500],
        [3700, 3700],
      ]),
    );
  });
});

describe('looksRight', () => {
  /** On the screen, two units of the tile are one pixel. */
  const WIDEST = EXTENT / 2;

  it('accepts the water that belongs to the land', async () => {
    expect(await looksRight(findWater([island], [lake]), [island], [lake], WIDEST)).toBe(true);
  });

  it.each([
    { pixels: 1, right: true },
    { pixels: 3, right: false },
  ])('says $right when a shore is $pixels px off', async ({ pixels, right }) => {
    const moved = square(1000 + 2 * pixels, 1000, 2000);

    expect(await looksRight(findWater([moved], []), [island], [], WIDEST)).toBe(right);
  });

  it('notices a stripe of sea across the land, even half a pixel wide', async () => {
    const stripe: Outline = [
      [1100, 2000],
      [2900, 2000],
      [2900, 2001],
      [1100, 2001],
      [1100, 2000],
    ];

    expect(await looksRight(findWater([island], [stripe]), [island], [], WIDEST)).toBe(false);
  });

  it('notices water that would be drawn twice, and look darker', async () => {
    const [sea = [], lakeWater = []] = findWater([island], [lake]);

    expect(await looksRight([sea, lakeWater, lakeWater], [island], [lake], WIDEST)).toBe(false);
  });
});
