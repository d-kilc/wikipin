import { type LatLon, shortestPath } from '@wikiplace/core';

/** A guess and the place it was meant for. */
export interface Route {
  readonly from: LatLon;
  readonly to: LatLon;
}

/** Web maps end at 85 degrees north and south. A flight near a pole follows that edge. */
const EDGE = 85;

export type Path = readonly LatLon[];

export const pathOf = ({ from, to }: Route): Path =>
  shortestPath(from, to).map(({ lat, lon }) => ({
    lat: Math.max(-EDGE, Math.min(EDGE, lat)),
    lon,
  }));

export interface Box {
  west: number;
  south: number;
  east: number;
  north: number;
}

/**
 * The narrowest box that holds every path. Longitudes repeat every 360 degrees, so any path can be
 * the most western one. This tries each of them, and keeps the one that needs the least width.
 */
export function boxAround(paths: readonly Path[]): Box {
  const spans = paths.map((path) => {
    const lons = path.map(({ lon }) => lon);
    const west = Math.min(...lons);
    return { west: west - 360 * Math.floor((west + 180) / 360), width: Math.max(...lons) - west };
  });

  const boxes = spans.map(({ west }) => ({
    west,
    east: Math.max(...spans.map((s) => (s.west < west ? s.west + 360 : s.west) + s.width)),
  }));
  const { west, east } = boxes.reduce((best, box) =>
    box.east - box.west < best.east - best.west ? box : best,
  );

  const lats = paths.flat().map(({ lat }) => lat);
  return { west, south: Math.min(...lats), east, north: Math.max(...lats) };
}
