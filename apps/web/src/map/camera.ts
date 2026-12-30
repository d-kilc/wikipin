import { LngLatBounds, type Map as MapLibre } from 'maplibre-gl';
import { boxAround, pathOf, type Route } from './route.ts';

const TILE_SIZE = 512;

/** Where every round starts: as much of the world as fits, without most of the ice at both ends. */
export function worldView({ clientWidth, clientHeight }: HTMLElement) {
  const worldSize = Math.max(clientWidth, clientHeight * 1.27);
  return { center: [12, 22] as [number, number], zoom: Math.log2(worldSize / TILE_SIZE) };
}

export function showWorld(map: MapLibre): void {
  map.easeTo({ ...worldView(map.getContainer()), duration: 800 });
}

/** Shows whole flights, with enough of the world around them to recognise where they are. */
export function showRoutes(map: MapLibre, routes: readonly Route[]): void {
  const container = map.getContainer();
  const { west, south, east, north } = boxAround(routes.map(pathOf));
  const box = new LngLatBounds([west, south, east, north]);

  // The name of the game lies over the top of the map, a pin stands above its point, the zoom
  // buttons are on the right, and the switch for the labels is at the bottom.
  const side = Math.min(72, container.clientWidth / 6);
  const top = Math.min(120, container.clientHeight / 3);
  const bottom = Math.min(84, container.clientHeight / 4);
  const padding = { top, bottom, left: side, right: 80 };

  const closest = map.cameraForBounds(box, { padding })?.zoom ?? 0;
  const withSurroundings = Math.max(worldView(container).zoom, closest - 0.9);
  map.fitBounds(box, { padding, maxZoom: Math.min(7, withSurroundings), duration: 900 });
}
