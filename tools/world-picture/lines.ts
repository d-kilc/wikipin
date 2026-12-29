/**
 * Makes the sharp lines that the map draws over its picture of the world: shores, rivers and
 * borders, cut into 341 vector tiles: apps/web/public/lines/{zoom}/{x}/{y}.pbf
 *
 * Run it by hand with `pnpm --filter @wikiplace/world-picture lines`. It takes about 40 seconds,
 * after downloading 26 MB the first time. Running it again gives the same lines.
 * docs/decisions/006-the-map.md explains why the map has its own.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { GeoJSONVT } from '@maplibre/geojson-vt';
import { fromGeojsonVt } from '@maplibre/vt-pbf';
import { kindOf } from './borders.ts';
import { joinLines } from './join.ts';
import { type Feature, type Line, readFeatures } from './sources.ts';
import { BUFFER, EXTENT, findWater, looksRight, type Outline, type Shape } from './water.ts';

const OUTPUT = new URL('../../apps/web/public/lines/', import.meta.url);

/** The closest that the map can zoom in. */
const CLOSEST_VIEW = 6;
/** There are no tiles for closer views. The map stretches these, until one unit is half a pixel. */
const DEEPEST_ZOOM = 4;
/** From further away, the picture alone shows the sea. */
const FIRST_ZOOM_WITH_WATER = 2;
const FIRST_ZOOM_WITH_RIVERS = 3;
/** Natural Earth ranks rivers from 0, the biggest, to 10. */
const SMALLEST_RIVER = 6;

/** How far a simplified line may stray, in units of the tile. */
const ROUGH = 3;
const FINE = 1;
/**
 * What to try for the water of a tile, from the smallest file to the real coast. Now and then one
 * goes wrong, partly by bad luck, so the next one is never much bigger.
 */
const WATER_STEPS = [ROUGH, 2.5, 1.7, 1.5, FINE, 0.9, 0.8, 0.6, 0.3, 0];

console.log('Reading the sources');
const land = await readFeatures('land.geojson');
const islands = await readFeatures('small-islands.geojson');
const lakes = await readFeatures('lakes.geojson');
const rivers = await readFeatures('rivers.geojson');
const borders = await readFeatures('borders.geojson');

const landTiles = WATER_STEPS.map((stray) => slice([...land, ...islands], stray));
const lakeTiles = WATER_STEPS.map((stray) => slice(lakes, stray));
const lineTiles = {
  rivers: sliceLines(
    rivers.filter(
      ({ properties }) =>
        properties.featurecla === 'River' && Number(properties.scalerank) <= SMALLEST_RIVER,
    ),
  ),
  borders: sliceLines(borders.filter(({ properties }) => kindOf(properties) === 'agreed')),
  disputed: sliceLines(borders.filter(({ properties }) => kindOf(properties) === 'disputed')),
};

console.log('Cutting tiles');
await rm(OUTPUT, { recursive: true, force: true });
let bytes = 0;
for (let zoom = 0; zoom <= DEEPEST_ZOOM; zoom += 1) {
  const side = Array.from({ length: 2 ** zoom }, (_, i) => i);
  for (const x of side) {
    await mkdir(new URL(`${zoom}/${x}/`, OUTPUT), { recursive: true });
    // Checking a whole column at once takes half as long.
    const column = await Promise.all(side.map((y) => cutTile(zoom, x, y)));
    for (const [y, tile] of column.entries()) {
      await writeFile(new URL(`${zoom}/${x}/${y}.pbf`, OUTPUT), tile);
      bytes += tile.length;
    }
  }
}
console.log(`Done: ${(bytes / 1e6).toFixed(1)} MB`);

type Tiles = GeoJSONVT;
type Tile = NonNullable<ReturnType<Tiles['getTile']>>;

function slice(features: Feature[], stray: number): Tiles {
  return new GeoJSONVT(
    // Without their properties, which the map doesn't need.
    { type: 'FeatureCollection', features: features.map((one) => ({ ...one, properties: {} })) },
    {
      // The deepest zoom is never simplified, so this names one that isn't used.
      maxZoom: DEEPEST_ZOOM + 1,
      indexMaxZoom: DEEPEST_ZOOM,
      indexMaxPoints: 0,
      tolerance: stray,
      extent: EXTENT,
      buffer: BUFFER,
    },
  );
}

/** Rough lines for most zooms, and fine ones for the deepest, which the map stretches. */
function sliceLines(features: Feature[]) {
  const all: Feature = {
    type: 'Feature',
    properties: {},
    geometry: { type: 'MultiLineString', coordinates: joinLines(features.flatMap(linesIn)) },
  };
  const [rough, fine] = [slice([all], ROUGH), slice([all], FINE)];
  return (zoom: number) => (zoom === DEEPEST_ZOOM ? fine : rough);
}

function linesIn({ geometry }: Feature): Line[] {
  if (geometry.type === 'LineString') return [geometry.coordinates];
  if (geometry.type === 'MultiLineString') return geometry.coordinates;
  throw new Error(`Expected lines, not a ${geometry.type}`);
}

async function cutTile(zoom: number, x: number, y: number): Promise<Uint8Array> {
  const layers: Record<string, Tile> = {};
  if (zoom >= FIRST_ZOOM_WITH_WATER) layers.water = await cutWater(zoom, x, y);

  for (const [name, tiles] of Object.entries(lineTiles)) {
    if (name === 'rivers' && zoom < FIRST_ZOOM_WITH_RIVERS) continue;
    const tile = tiles(zoom).getTile(zoom, x, y);
    if (tile?.features.length) layers[name] = tile;
  }
  return fromGeojsonVt(layers, { version: 2, extent: EXTENT });
}

/** Uses the simplest water that the map draws without a visible mistake. */
async function cutWater(zoom: number, x: number, y: number): Promise<Tile> {
  const coast = (step: number): [land: Outline[], lakes: Outline[]] => [
    outlinesIn(landTiles.at(step), zoom, x, y),
    outlinesIn(lakeTiles.at(step), zoom, x, y),
  ];
  const real = coast(-1);

  // A tile is 512 pixels wide at first, and twice that by the time the next zoom takes over.
  const widest = 512 * 2 ** (zoom === DEEPEST_ZOOM ? CLOSEST_VIEW - zoom : 1);

  const first = zoom === DEEPEST_ZOOM ? WATER_STEPS.indexOf(FINE) : 0;
  for (let step = first; step < WATER_STEPS.length; step += 1) {
    const water = findWater(...coast(step));
    if (await looksRight(water, ...real, widest)) {
      return { features: water.map((geometry: Shape) => ({ type: 3, tags: null, geometry })) };
    }
  }
  throw new Error(`The map would draw the water of tile ${zoom}/${x}/${y} wrongly`);
}

function outlinesIn(tiles: Tiles | undefined, zoom: number, x: number, y: number): Outline[] {
  const features = tiles?.getTile(zoom, x, y)?.features ?? [];
  return features.flatMap(({ geometry }) => geometry as Outline[]);
}
