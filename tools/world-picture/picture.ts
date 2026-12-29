/**
 * Makes the picture of the world that lies under the game's map, cut into 85 square tiles:
 * apps/web/public/world/{zoom}/{x}/{y}.webp
 *
 * Run it by hand with `pnpm --filter @wikiplace/world-picture picture`. It takes about a minute,
 * 4 GB of memory and 50 MB of downloads, and needs the `unzip` command. Running it again gives the
 * same picture. docs/decisions/006-the-map.md explains why the map needs one.
 */
import { mkdir, rm } from 'node:fs/promises';
import { drawMask, latitudeOf, loadBent } from './mercator.ts';
import { at, type Colour, limit, mix, raw, SIZE } from './pixels.ts';
import { readAreas, readRelief, readSource } from './sources.ts';

const OUTPUT = new URL('../../apps/web/public/world/', import.meta.url);

/** The map shows a tile 512 pixels wide. Twice as many keeps it sharp on phones. */
const TILE = 1024;
const DEEPEST_ZOOM = Math.log2(SIZE / TILE);

/** From the deep sea to the shallows. The deep sea is also the background colour of the game. */
const SEA: readonly Colour[] = [
  [7, 27, 51],
  [9, 36, 67],
  [16, 53, 91],
  [30, 80, 121],
];
const LAKE: Colour = [16, 58, 99];
/** For islands too far from any other land to borrow a colour from, and for those near the poles. */
const LONELY_ISLAND: Colour = [88, 92, 58];
const ICY_ISLAND: Colour = [167, 180, 189];

/** How far land reaches under the sea in the deepest zoom. See `closeUp` below. */
const HIDDEN_SHORE = 2;

/** The shade of flat ground in the relief. Lighter slopes face the sun, darker ones face away. */
const FLAT = 206;
const sunlight = Float32Array.from({ length: 256 }, (_, shade) =>
  limit((shade / FLAT) ** 1.25, 0.5, 1.4),
);

console.log('Reading the sources');
const marble = await loadBent(await readSource('blue-marble.jpg'), 3);
const relief = await loadBent(await readRelief(), 1);
const lakes = await readAreas('lakes.geojson');
const land = [...(await readAreas('land.geojson')), ...(await readAreas('small-islands.geojson'))];

console.log('Drawing the shores');
const shores = await drawMask({ land, lakes });
const hiddenShores = await drawMask({ land, lakes, widenLand: HIDDEN_SHORE });

console.log('Colouring');
const inland = await colourInland();
const nearestLand = await spreadOverSea(inland);
const depth = await seaDepth();
const seaColours = Array.from({ length: 256 }, (_, shallowness) => seaColour(shallowness));

/** The world as it is, for the zooms where this picture is all there is. */
const world = Buffer.allocUnsafe(SIZE * SIZE * 3);
/**
 * The same for the deepest zoom. There the map draws its own sharp shores on top, so the land
 * reaches a little way under the sea. Otherwise the blurred edge of this picture would show.
 */
const closeUp = Buffer.allocUnsafe(SIZE * SIZE * 3);

for (let pixel = 0; pixel < SIZE * SIZE; pixel += 1) {
  const sea = seaColours[at(depth, pixel)] as number[];
  const trust = at(inland, pixel * 4 + 3) / 255;
  const light = at(sunlight, at(relief, pixel));

  for (let channel = 0; channel < 3; channel += 1) {
    const i = pixel * 3 + channel;
    const water = at(sea, channel);
    const lake = at(LAKE, channel);
    const borrowed = limit(at(nearestLand, i) * light, 0, 255);
    const ground = mix(borrowed, at(inland, pixel * 4 + channel), trust);

    const withLand = mix(water, ground, at(shores, pixel * 3) / 255);
    world[i] = mix(withLand, lake, at(shores, pixel * 3 + 1) / 255);

    const withHiddenShore = mix(water, ground, at(hiddenShores, pixel * 3) / 255);
    closeUp[i] = mix(withHiddenShore, lake, at(hiddenShores, pixel * 3 + 1) / 255);
  }
}

console.log('Cutting tiles');
await rm(OUTPUT, { recursive: true, force: true });
let bytes = await cut(closeUp, DEEPEST_ZOOM);
for (let zoom = DEEPEST_ZOOM - 1; zoom >= 0; zoom -= 1) bytes += await cut(world, zoom);
console.log(`Done: ${(bytes / 1e6).toFixed(1)} MB`);

/**
 * Blue Marble at cabin brightness, with Natural Earth's mountains. The fourth channel says how far
 * to trust its colours, from 0 to 255. They are no use where they are mixed with water.
 */
async function colourInland(): Promise<Buffer> {
  // Not a mistake: sharp's "dilate" grows the dark parts, so the land shrinks by a pixel.
  const awayFromSea = await raw(shores, SIZE, 3).extractChannel(0).dilate(1).raw().toBuffer();
  const water = await findWaterOnLand(awayFromSea);

  // Forests are almost black in Blue Marble, and deserts almost white. This brings them closer.
  const evenOut = Float32Array.from({ length: 256 }, (_, v) => 255 * (v / 255) ** 0.7 * 0.68 + 8);

  const coloured = Buffer.allocUnsafe(SIZE * SIZE * 4);
  for (let pixel = 0; pixel < SIZE * SIZE; pixel += 1) {
    const red = at(evenOut, at(marble, pixel * 3));
    const green = at(evenOut, at(marble, pixel * 3 + 1));
    const blue = at(evenOut, at(marble, pixel * 3 + 2));
    const grey = 0.3 * red + 0.59 * green + 0.11 * blue;
    const light = at(sunlight, at(relief, pixel));
    // Bright and without colour means snow. A hint of blue makes it look cold.
    const snow = limit((grey - 125) / 40, 0, 1) * limit(1 - (red - blue) / 24, 0, 1);

    const saturate = (value: number) => mix(grey, value, 1.28) * light;
    coloured[pixel * 4] = limit(saturate(red) * (1 - 0.07 * snow), 0, 255);
    coloured[pixel * 4 + 1] = limit(saturate(green), 0, 255);
    coloured[pixel * 4 + 2] = limit(saturate(blue) * (1 + 0.05 * snow), 0, 255);
    coloured[pixel * 4 + 3] = at(awayFromSea, pixel) === 255 ? 255 - at(water, pixel) : 0;
  }
  return coloured;
}

/**
 * Marks where Blue Marble has the colours of the sea on what is land, from 0 to 255. Its shores are
 * less exact in the far north. It is also from 2004, and the Aral Sea has shrunk a lot since then.
 */
async function findWaterOnLand(land: Buffer): Promise<Uint8Array> {
  const water = Buffer.allocUnsafe(SIZE * SIZE);
  for (let pixel = 0; pixel < SIZE * SIZE; pixel += 1) {
    const red = at(marble, pixel * 3);
    const green = at(marble, pixel * 3 + 1);
    const blue = at(marble, pixel * 3 + 2);
    // Ice is blue too, but much brighter. And no forest is as green as a shallow sea.
    const isSea = (blue > red + 40 && red < 90) || green > red + 42;
    water[pixel] = isSea && at(land, pixel) === 255 ? 255 : 0;
  }

  // The colours next to it are mixed with water, so it fades out over a few pixels.
  const around = await raw(water, SIZE, 1).blur(3).extractChannel(0).raw().toBuffer();
  return water.map((here, pixel) => Math.max(here, limit(at(around, pixel) * 6, 0, 255)));
}

/**
 * A blurred world without any sea: every pixel has the colour of the land around it. It starts from
 * a few big blocks that all contain land, then adds finer and finer land where there is any.
 */
async function spreadOverSea(coloured: Buffer): Promise<Buffer> {
  let size = 8;
  const isPolar = (row: number) => row === 0 || row === size - 1;
  let spread = Buffer.from(
    Array.from({ length: size * size }, (_, block) =>
      isPolar(Math.floor(block / size)) ? ICY_ISLAND : LONELY_ISLAND,
    ).flat(),
  );

  while (size < SIZE / 8) {
    const blurred = await raw(spread, size, 3)
      .resize(size * 2, size * 2, { kernel: 'cubic' })
      .raw()
      .toBuffer();
    size *= 2;
    const finer = await raw(coloured, SIZE, 4).resize(size, size).raw().toBuffer();

    spread = Buffer.allocUnsafe(size * size * 3);
    for (let i = 0; i < spread.length; i += 1) {
      const pixel = Math.floor(i / 3);
      const landShare = limit(at(finer, pixel * 4 + 3) / 128, 0, 1);
      spread[i] = mix(at(blurred, i), at(finer, pixel * 4 + (i % 3)), landShare);
    }
  }
  return raw(spread, size, 3).resize(SIZE, SIZE, { kernel: 'cubic' }).raw().toBuffer();
}

/** How shallow the sea is, from 0 to 255. Blue Marble shows that in its blue channel. */
async function seaDepth(): Promise<Buffer> {
  const blue = await raw(marble, SIZE, 3).extractChannel(2).raw().toBuffer();
  // Ice hides the bottom of the Arctic Ocean, which leaves specks and a seam. Blurring removes them.
  const smooth = await raw(blue, SIZE, 1).blur(30).extractChannel(0).raw().toBuffer();

  for (let row = 0; latitudeOf(row) > 62; row += 1) {
    const share = limit((latitudeOf(row) - 62) / 6, 0, 1);
    for (let pixel = row * SIZE; pixel < (row + 1) * SIZE; pixel += 1) {
      blue[pixel] = mix(at(blue, pixel), at(smooth, pixel), share);
    }
  }
  return blue;
}

function seaColour(shallowness: number): number[] {
  const position = limit((shallowness - 18) / 105, 0, 1) * (SEA.length - 1);
  const step = Math.min(SEA.length - 2, Math.floor(position));
  const [from, to] = SEA.slice(step, step + 2) as [Colour, Colour];
  return from.map((value, channel) => mix(value, at(to, channel), position - step));
}

/** Saves the tiles of one zoom, and returns how many bytes they take. */
async function cut(picture: Buffer, zoom: number): Promise<number> {
  const across = 2 ** zoom;
  const size = across * TILE;
  const scaled =
    size === SIZE ? picture : await raw(picture, SIZE, 3).resize(size).raw().toBuffer();
  let bytes = 0;

  for (let x = 0; x < across; x += 1) {
    const folder = new URL(`${zoom}/${x}/`, OUTPUT);
    await mkdir(folder, { recursive: true });
    await Promise.all(
      Array.from({ length: across }, async (_, y) => {
        const { size: tileBytes } = await raw(scaled, size, 3)
          .extract({ left: x * TILE, top: y * TILE, width: TILE, height: TILE })
          .webp({ quality: 75, smartSubsample: true, effort: 5 })
          .toFile(new URL(`${y}.webp`, folder).pathname);
        bytes += tileBytes;
      }),
    );
  }
  return bytes;
}
