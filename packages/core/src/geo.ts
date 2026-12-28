export interface LatLon {
  readonly lat: number;
  readonly lon: number;
}

/** The Earth's mean radius. */
const EARTH_RADIUS_KM = 6371.0088;

const PATH_STEPS = 128;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

/** The angle between two places, seen from the centre of the Earth (the haversine formula). */
function angleBetween(a: LatLon, b: LatLon): number {
  const halfLat = toRadians(b.lat - a.lat) / 2;
  const halfLon = toRadians(b.lon - a.lon) / 2;
  const h =
    Math.sin(halfLat) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(halfLon) ** 2;

  // Rounding can push h just past 1, and the arcsine of that isn't a number.
  return 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

/** The shortest distance over the Earth's surface. */
export function distanceKm(a: LatLon, b: LatLon): number {
  return EARTH_RADIUS_KM * angleBetween(a, b);
}

/** Brings any longitude back to -180 up to, but not including, 180. */
export function wrapLon(lon: number): number {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

/**
 * Points along the shortest route from one place to another, for drawing on a map.
 *
 * Longitudes run on past 180 or -180 when the route crosses the date line. That way a flat map
 * draws one line, instead of jumping back across the whole world.
 */
export function shortestPath(from: LatLon, to: LatLon): LatLon[] {
  const angle = angleBetween(from, to);
  if (angle === 0) return [from, from];

  // Between exactly opposite places every direction is equally short, so aim a hair to one side.
  if (Math.PI - angle < 1e-6) {
    const besideTo = { lat: to.lat + (to.lat > 0 ? -0.001 : 0.001), lon: to.lon };
    return shortestPath(from, besideTo);
  }

  const start = toVector(from);
  const end = toVector(to);
  const path = [from];
  let previousLon = from.lon;

  for (let step = 1; step <= PATH_STEPS; step += 1) {
    const share = step / PATH_STEPS;
    const startWeight = Math.sin((1 - share) * angle) / Math.sin(angle);
    const endWeight = Math.sin(share * angle) / Math.sin(angle);
    const x = startWeight * start.x + endWeight * end.x;
    const y = startWeight * start.y + endWeight * end.y;
    const z = startWeight * start.z + endWeight * end.z;

    const lat = toDegrees(Math.atan2(z, Math.hypot(x, y)));
    const lon = toDegrees(Math.atan2(y, x));
    previousLon = lon + 360 * Math.round((previousLon - lon) / 360);
    path.push({ lat, lon: previousLon });
  }

  return path;
}

function toVector(place: LatLon) {
  const lat = toRadians(place.lat);
  const lon = toRadians(place.lon);
  return { x: Math.cos(lat) * Math.cos(lon), y: Math.cos(lat) * Math.sin(lon), z: Math.sin(lat) };
}
