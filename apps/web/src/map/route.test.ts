import { describe, expect, it } from 'vitest';
import { boxAround, pathOf } from './route.ts';

/** A straight path along one line of latitude. */
const along = (lat: number, ...lons: number[]) => lons.map((lon) => ({ lat, lon }));

describe('boxAround', () => {
  it('holds a whole path, not only its ends', () => {
    // The shortest way from Spain to Japan runs through the far north.
    const box = boxAround([pathOf({ from: { lat: 40, lon: -4 }, to: { lat: 36, lon: 140 } })]);

    expect(box.west).toBeCloseTo(-4);
    expect(box.east).toBeCloseTo(140);
    expect(box.south).toBeCloseTo(36);
    expect(box.north).toBeGreaterThan(65);
  });

  it('holds several paths', () => {
    expect(boxAround([along(10, -70, -60), along(-20, 30, 45)])).toEqual({
      west: -70,
      south: -20,
      east: 45,
      north: 10,
    });
  });

  it('takes the short way across the date line', () => {
    // New Zealand and Hawaii are neighbours on a round world.
    const box = boxAround([along(-40, 172, 175), along(20, -158, -155)]);

    expect(box).toMatchObject({ west: 172, east: 205 });
  });

  it('keeps a path that crosses the date line in one piece', () => {
    expect(boxAround([along(0, 170, 190)])).toMatchObject({ west: 170, east: 190 });
    expect(boxAround([along(0, -170, -190)])).toMatchObject({ west: 170, east: 190 });
  });
});

it('keeps paths on the map near the poles', () => {
  const path = pathOf({ from: { lat: 80, lon: 0 }, to: { lat: 80, lon: 180 } });

  expect(Math.max(...path.map(({ lat }) => lat))).toBe(85);
});
