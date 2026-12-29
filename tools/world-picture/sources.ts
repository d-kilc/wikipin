import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';

const NATURAL_EARTH =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson';

/**
 * Everything the map is made from. Natural Earth is in the public domain. NASA lets anyone use Blue
 * Marble, and asks for the credit "NASA Earth Observatory", which the map shows.
 */
const SOURCES = {
  /** NASA's Blue Marble for July 2004: land colours and sea depth. */
  'blue-marble.jpg': {
    url: 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x10800.jpg',
    sha256: 'd225f1f35a6448a4d1d8f6de6e48f3433e470085b70a35800e64f384f269a7b0',
  },
  'relief.zip': {
    url: 'https://naciscdn.org/naturalearth/50m/raster/SR_50M.zip',
    sha256: 'ff810f5f2747463fd8ffa612b23e5f5e5d593a345218976872b6749610976ab7',
  },
  'land.geojson': {
    url: `${NATURAL_EARTH}/ne_10m_land.geojson`,
    sha256: '1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416',
  },
  'small-islands.geojson': {
    url: `${NATURAL_EARTH}/ne_10m_minor_islands.geojson`,
    sha256: '8c933ca7a4760256bdc46408355706e39764b0fa01c160c28888b90b4faec29f',
  },
  'lakes.geojson': {
    url: `${NATURAL_EARTH}/ne_10m_lakes.geojson`,
    sha256: '2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9',
  },
  'rivers.geojson': {
    url: `${NATURAL_EARTH}/ne_10m_rivers_lake_centerlines.geojson`,
    sha256: 'bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a',
  },
  'borders.geojson': {
    url: `${NATURAL_EARTH}/ne_10m_admin_0_boundary_lines_land.geojson`,
    sha256: '74d9c16229c095fde65943a9919e337682f044bcebccb120764f38edf3b70f4a',
  },
} as const;

type SourceName = keyof typeof SOURCES;

/** Git ignores this folder. */
const folder = new URL('./downloads/', import.meta.url);

/** Reads a source, downloading it first if it isn't here yet. */
export async function readSource(name: SourceName): Promise<Buffer> {
  const { url, sha256 } = SOURCES[name];
  const file = new URL(name, folder);

  if (!existsSync(file)) {
    console.log(`Downloading ${name}`);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);

    // A download that breaks off halfway must not be mistaken for the real file next time.
    const unfinished = new URL(`${name}.part`, folder);
    await mkdir(folder, { recursive: true });
    await writeFile(unfinished, Buffer.from(await response.arrayBuffer()));
    await rename(unfinished, file);
  }

  const data = await readFile(file);
  if (createHash('sha256').update(data).digest('hex') !== sha256) {
    throw new Error(`${name} isn't the file this tool was written for. Delete it and try again.`);
  }
  return data;
}

/** Mountains and valleys as shades of grey. */
export async function readRelief(): Promise<Buffer> {
  await readSource('relief.zip');
  const zip = new URL('relief.zip', folder).pathname;
  return execFileSync('unzip', ['-p', zip, 'SR_50M.tif'], { maxBuffer: 100_000_000 });
}

type GeoJsonName = SourceName & `${string}.geojson`;

/** Every shape in a GeoJSON file. */
export async function readFeatures(name: GeoJsonName): Promise<Feature[]> {
  return JSON.parse((await readSource(name)).toString()).features;
}

/** Every area in a GeoJSON file. */
export async function readAreas(name: GeoJsonName): Promise<Area[]> {
  return (await readFeatures(name)).flatMap(({ geometry }) => {
    if (geometry.type === 'Polygon') return [geometry.coordinates];
    if (geometry.type === 'MultiPolygon') return geometry.coordinates;
    return [];
  });
}

export type Line = [lon: number, lat: number][];
/** The outline of an area, then those of the holes in it, such as the islands in a lake. */
export type Area = Line[];

export interface Feature {
  type: 'Feature';
  properties: Record<string, unknown>;
  geometry:
    | { type: 'LineString'; coordinates: Line }
    | { type: 'MultiLineString'; coordinates: Line[] }
    | { type: 'Polygon'; coordinates: Area }
    | { type: 'MultiPolygon'; coordinates: Area[] };
}
