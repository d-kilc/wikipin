import { type CameraOptions, LngLatBounds, type Map as MapLibre } from 'maplibre-gl';
import { boxAround, pathOf, type Route } from './route.ts';

const TILE_SIZE = 512;

/** Where every round starts: as much of the world as fits, without most of the ice at both ends. */
export function worldView({ clientWidth, clientHeight }: HTMLElement): CameraOptions {
  const worldSize = Math.max(clientWidth, clientHeight * 1.27);
  return { center: [12, 22], zoom: Math.log2(worldSize / TILE_SIZE) };
}

export function showWorld(map: MapLibre): void {
  map.easeTo({ ...worldView(map.getContainer()), duration: 800 });
}

/** Shows whole flights, with some of the world around them. */
export function showRoutes(map: MapLibre, routes: readonly Route[]): void {
  const { clientWidth, clientHeight } = map.getContainer();
  const { west, south, east, north } = boxAround(routes.map(pathOf));
  const side = Math.min(72, clientWidth / 6);

  map.fitBounds(new LngLatBounds([west, south, east, north]), {
    // The name of the game lies over the top of the map, a pin stands above its point, and the zoom
    // buttons are on the right.
    padding: { top: Math.min(120, clientHeight / 3), bottom: side, left: side, right: 80 },
    maxZoom: 4,
    duration: 900,
  });
}
