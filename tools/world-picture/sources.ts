import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';

const NATURAL_EARTH =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson';

/**
 * Everything the world picture is made from. Natural Earth is in the public domain. NASA lets anyone
 * use Blue Marble, and asks for the credit "NASA Earth Observatory", which the map shows.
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

/** The outer ring of every polygon in a GeoJSON file, as [longitude, latitude] pairs. */
export async function readOutlines(name: SourceName & `${string}.geojson`): Promise<Ring[]> {
  const { features } = JSON.parse((await readSource(name)).toString()) as FeatureCollection;

  return features.flatMap(({ geometry }) =>
    geometry.type === 'Polygon'
      ? geometry.coordinates.slice(0, 1)
      : geometry.coordinates.flatMap((polygon) => polygon.slice(0, 1)),
  );
}

export type Ring = [lon: number, lat: number][];

interface FeatureCollection {
  features: {
    geometry:
      | { type: 'Polygon'; coordinates: Ring[] }
      | { type: 'MultiPolygon'; coordinates: Ring[][] };
  }[];
}
