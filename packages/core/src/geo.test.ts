import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { distanceKm, type LatLon, shortestPath, wrapLon } from './geo.ts';

const HALF_WAY_ROUND_KM = 20_015.12;

const LONDON = { lat: 51.5074, lon: -0.1278 };
const PARIS = { lat: 48.8566, lon: 2.3522 };
const NEW_YORK = { lat: 40.7128, lon: -74.006 };
const TOKYO = { lat: 35.6762, lon: 139.6503 };
const SAN_FRANCISCO = { lat: 37.7749, lon: -122.4194 };
const AUCKLAND = { lat: -36.8509, lon: 174.7645 };
const HONOLULU = { lat: 21.3069, lon: -157.8583 };

const anywhere = fc.record({
  lat: fc.double({ min: -90, max: 90, noNaN: true }),
  lon: fc.double({ min: -180, max: 180, noNaN: true }),
});

describe('distanceKm', () => {
  it.each([
    ['London', 'Paris', LONDON, PARIS, 343.6],
    ['London', 'New York', LONDON, NEW_YORK, 5570.2],
    ['Tokyo', 'San Francisco', TOKYO, SAN_FRANCISCO, 8274.6],
    ['Auckland', 'Honolulu', AUCKLAND, HONOLULU, 7075.9],
  ])('measures %s to %s', (_from, _to, a, b, km) => {
    expect(distanceKm(a, b)).toBeCloseTo(km, 1);
  });

  it('goes the short way across the date line', () => {
    expect(distanceKm({ lat: 0, lon: 179 }, { lat: 0, lon: -179 })).toBeCloseTo(222.39, 2);
  });

  it('is zero for the same place, however its longitude is written', () => {
    expect(distanceKm(LONDON, LONDON)).toBe(0);
    expect(distanceKm({ lat: 10, lon: 180 }, { lat: 10, lon: -180 })).toBeCloseTo(0, 6);
  });

  it('is the same in both directions and never more than half way round the Earth', async () => {
    await fc.assert(
      fc.property(anywhere, anywhere, (a, b) => {
        const km = distanceKm(a, b);
        expect(km).toBeCloseTo(distanceKm(b, a), 6);
        expect(km).toBeGreaterThanOrEqual(0);
        expect(km).toBeLessThanOrEqual(HALF_WAY_ROUND_KM);
      }),
    );
  });
});

describe('wrapLon', () => {
  it.each([
    [0, 0],
    [179.5, 179.5],
    [180, -180],
    [-180, -180],
    [190, -170],
    [-190, 170],
    [725, 5],
  ])('turns %d into %d', (lon, wrapped) => {
    expect(wrapLon(lon)).toBeCloseTo(wrapped, 9);
  });
});

describe('shortestPath', () => {
  const lengthKm = (path: LatLon[]) =>
    path.slice(1).reduce((km, point, i) => km + distanceKm(path[i] ?? point, point), 0);

  const longestJump = (path: LatLon[]) =>
    Math.max(...path.slice(1).map((point, i) => Math.abs(point.lon - (path[i] ?? point).lon)));

  it('starts at one place and ends at the other', () => {
    const path = shortestPath(LONDON, NEW_YORK);

    expect(path.at(0)).toEqual(LONDON);
    expect(path.at(-1)?.lat).toBeCloseTo(NEW_YORK.lat, 9);
    expect(path.at(-1)?.lon).toBeCloseTo(NEW_YORK.lon, 9);
  });

  it('bends towards the pole, as the real shortest route does', () => {
    const furthestNorth = Math.max(...shortestPath(LONDON, NEW_YORK).map((point) => point.lat));

    expect(furthestNorth).toBeGreaterThan(LONDON.lat + 1);
  });

  it('crosses the date line without jumping back across the map', () => {
    const eastward = shortestPath(TOKYO, SAN_FRANCISCO);
    expect(eastward.at(-1)?.lon).toBeCloseTo(SAN_FRANCISCO.lon + 360, 9);
    expect(longestJump(eastward)).toBeLessThan(5);

    const westward = shortestPath(SAN_FRANCISCO, TOKYO);
    expect(westward.at(-1)?.lon).toBeCloseTo(TOKYO.lon - 360, 9);
    expect(longestJump(westward)).toBeLessThan(5);
  });

  it('is as long as the distance between the two places', async () => {
    await fc.assert(
      fc.property(anywhere, anywhere, (a, b) => {
        expect(Math.abs(lengthKm(shortestPath(a, b)) - distanceKm(a, b))).toBeLessThan(0.5);
      }),
    );
  });

  it('copes with two places exactly opposite each other', () => {
    const path = shortestPath({ lat: 30, lon: 40 }, { lat: -30, lon: -140 });

    expect(path.every(({ lat, lon }) => Number.isFinite(lat) && Number.isFinite(lon))).toBe(true);
    expect(lengthKm(path)).toBeCloseTo(HALF_WAY_ROUND_KM, 0);
  });

  it('copes with a perfect pin', () => {
    const path = shortestPath(LONDON, LONDON);

    expect(path.every(({ lat, lon }) => lat === LONDON.lat && lon === LONDON.lon)).toBe(true);
  });
});
