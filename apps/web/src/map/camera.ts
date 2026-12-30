import type { LatLon } from '@wikiplace/core';
import {
  type CameraOptions,
  LngLatBounds,
  type Map as MapLibre,
  MercatorCoordinate,
} from 'maplibre-gl';
import { GAP, sideOf } from './popup.ts';
import { type Box, boxAround, pathOf, type Route } from './route.ts';

const TILE_SIZE = 512;

/** Where every round starts: as much of the world as fits, without most of the ice at both ends. */
export function worldView({ clientWidth, clientHeight }: HTMLElement) {
  const worldSize = Math.max(clientWidth, clientHeight * 1.27);
  return { center: [12, 22] as [number, number], zoom: Math.log2(worldSize / TILE_SIZE) };
}

export function showWorld(map: MapLibre): void {
  map.easeTo({ ...worldView(map.getContainer()), duration: 800 });
}

/** The pixel where a place is. The map repeats itself sideways, so it takes the closest copy. */
export function onScreen(map: MapLibre, { lat, lon }: LatLon) {
  const shift = 360 * Math.round((map.getCenter().lng - lon) / 360);
  return map.project([lon + shift, lat]);
}

/** Shows whole flights, with enough of the world around them to recognise where they are. */
export function showRoutes(map: MapLibre, routes: readonly Route[]): void {
  const { clientWidth, clientHeight } = map.getContainer();
  // The name of the game lies over the top of the map, a pin stands above its point, the zoom
  // buttons are on the right, and the credits are at the bottom.
  const side = Math.min(72, clientWidth / 6);
  const padding = {
    top: Math.min(120, clientHeight / 3),
    bottom: Math.min(84, clientHeight / 4),
    left: side,
    right: 80,
  };

  const box = toBounds(boxAround(routes.map(pathOf)));
  const camera = map.cameraForBounds(box, { padding });
  // MapLibre always fills the height of the map with the world. On a tall phone, some flights are
  // then too wide. In that case the real places matter more than the guesses.
  const isTooWide = (camera?.zoom ?? 0) < Math.log2(clientHeight / TILE_SIZE);
  if (isTooWide && routes.length > 1) {
    const places = toBounds(boxAround(routes.map(({ to }) => [to])));
    map.fitBounds(places, { padding: { ...padding, left: 24, right: 24 }, duration: 900 });
    return;
  }
  map.fitBounds(box, { padding, maxZoom: closestFor(map, camera?.zoom), duration: 900 });
}

/** Shows one flight, with room for a pop-up of this height next to the real place. */
export function showAnswer(map: MapLibre, route: Route, popupHeight: number): void {
  const { clientWidth, clientHeight } = map.getContainer();
  const [header, credits, room] = [52, 32, popupHeight + GAP];
  const isAbove = sideOf(route) === 'above';

  const side = Math.min(72, clientWidth / 6);
  const [top, bottom] = isAbove ? [header + room, credits + 16] : [header + 24, credits + room];
  // There has to be some height left, or MapLibre gives up.
  const squeeze = Math.min(1, (clientHeight * 0.8) / (top + bottom));
  const padding = { top: top * squeeze, bottom: bottom * squeeze, left: side, right: side };
  const box = toBounds(boxAround([pathOf(route)]));
  const closest = map.cameraForBounds(box, { padding })?.zoom;
  const camera = map.cameraForBounds(box, { padding, maxZoom: closestFor(map, closest) });

  // The highest or lowest spot for the place that leaves room for its pop-up.
  const spot = isAbove
    ? Math.min(header + room, clientHeight - credits)
    : Math.max(clientHeight - credits - room, header);
  const y = camera && heightOf(camera, route.to, clientHeight);
  const hasRoom = y !== undefined && (isAbove ? y >= spot : y <= spot);
  map.easeTo({
    ...(hasRoom ? camera : cameraWith(route.to, spot, camera, clientHeight)),
    duration: 900,
  });
}

/** A flight shouldn't fill the map, or nobody could tell where on Earth it is. */
const closestFor = (map: MapLibre, closest = 0) =>
  Math.min(7, Math.max(worldView(map.getContainer()).zoom, closest - 0.9));

const toBounds = ({ west, south, east, north }: Box) =>
  new LngLatBounds([west, south, east, north]);

/** From 0 in the far north to 1 in the far south. */
const mercatorY = ({ lat, lon }: LatLon) => MercatorCoordinate.fromLngLat([lon, lat]).y;

/** How many pixels below the top of the map a place will be. The map never goes past the poles. */
function heightOf({ center, zoom = 0 }: CameraOptions, place: LatLon, mapHeight: number) {
  if (!center) return undefined;
  const worldSize = TILE_SIZE * 2 ** zoom;
  const middle = MercatorCoordinate.fromLngLat(center).y * worldSize;
  const half = mapHeight / 2;
  const possible = Math.max(half, Math.min(worldSize - half, middle));
  return mercatorY(place) * worldSize - possible + half;
}

/** A camera with the place at this height. It zooms in if the world is too small for that. */
function cameraWith(
  place: LatLon,
  spot: number,
  camera: CameraOptions | undefined,
  mapHeight: number,
) {
  const y = mercatorY(place);
  const smallest = Math.max(spot / y, (mapHeight - spot) / (1 - y));
  const worldSize = Math.max(TILE_SIZE * 2 ** (camera?.zoom ?? 0), smallest);
  const middle = new MercatorCoordinate(0, y + (mapHeight / 2 - spot) / worldSize).toLngLat();
  const center: [number, number] = [place.lon, middle.lat];
  return { center, zoom: Math.log2(worldSize / TILE_SIZE) };
}
