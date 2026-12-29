import sharp from 'sharp';
import { at, limit, SIZE } from './pixels.ts';
import type { Area } from './sources.ts';

/** The latitude at the top edge of a row of pixels. */
export function latitudeOf(row: number): number {
  return (Math.atan(Math.sinh(Math.PI * (1 - (2 * row) / SIZE))) * 180) / Math.PI;
}

/**
 * Loads a picture of the whole world with evenly spaced latitudes and bends it into Web Mercator.
 * Only the rows move, so each new row is the average of the old rows it covers.
 */
export async function loadBent(file: Buffer, channels: 1 | 3): Promise<Buffer> {
  const picture = sharp(file, { limitInputPixels: false }).removeAlpha();
  const { height } = await picture.metadata();
  const data = await (channels === 1 ? picture.greyscale() : picture)
    .resize(SIZE, height, { fit: 'fill' })
    .raw()
    .toBuffer();

  const width = SIZE * channels;
  const bent = Buffer.allocUnsafe(SIZE * width);
  const sum = new Float32Array(width);
  const oldRow = (row: number) => ((90 - latitudeOf(row)) / 180) * height;

  for (let row = 0; row < SIZE; row += 1) {
    const middle = (oldRow(row) + oldRow(row + 1)) / 2;
    // Near the poles a new row covers less than one old row. Then blend the two nearest ones.
    const reach = Math.max(1, oldRow(row + 1) - oldRow(row)) / 2;
    const top = Math.max(0, middle - reach);
    const bottom = Math.min(height, middle + reach);

    sum.fill(0);
    for (let old = Math.floor(top); old < bottom; old += 1) {
      const share = (Math.min(old + 1, bottom) - Math.max(old, top)) / (bottom - top);
      const start = old * width;
      for (let i = 0; i < width; i += 1) sum[i] = at(sum, i) + at(data, start + i) * share;
    }
    bent.set(sum, row * width);
  }
  return bent;
}

/** How the outlines are drawn. Lakes go over the land, so they always win. */
interface Outlines {
  land: Area[];
  lakes: Area[];
  /** Pushes every shore this many pixels outwards, and keeps tiny islands at least twice as wide. */
  widenLand?: number;
}

/** Marks what is what: the first channel is land and the second is lakes, both from 0 to 255. */
export async function drawMask({ land, lakes, widenLand = 0 }: Outlines): Promise<Buffer> {
  const mask = Buffer.alloc(SIZE * SIZE * 3);
  const part = SIZE / 4;
  const shapes = [
    ...land.map((area) => toShape(area, '#f00', widenLand)),
    ...lakes.map((area) => toShape(area, '#0f0', 0)),
    // Widening the land narrows the lakes by the same amount.
    ...(widenLand ? lakes.map((area) => toShape(area, 'none', widenLand, '#f00')) : []),
  ];

  for (let top = 0; top < SIZE; top += part) {
    await Promise.all(
      [0, part, 2 * part, 3 * part].map(async (left) => {
        const inside = shapes.filter(
          ({ box }) =>
            box.right >= left &&
            box.left <= left + part &&
            box.bottom >= top &&
            box.top <= top + part,
        );
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${part}" height="${part}" viewBox="${left} ${top} ${part} ${part}"><rect x="${left}" y="${top}" width="${part}" height="${part}"/>${inside.map((shape) => shape.svg).join('')}</svg>`;
        const drawn = await sharp(Buffer.from(svg), { unlimited: true })
          .removeAlpha()
          .raw()
          .toBuffer();

        for (let row = 0; row < part; row += 1) {
          const from = row * part * 3;
          drawn.copy(mask, ((top + row) * SIZE + left) * 3, from, from + part * 3);
        }
      }),
    );
  }
  return mask;
}

function toShape(area: Area, fill: string, widen: number, stroke = fill) {
  const outlines = area.map((ring) =>
    ring.map(([lon, lat]) => {
      const sine = Math.sin((limit(lat, -85.1, 85.1) * Math.PI) / 180);
      return {
        x: ((lon + 180) / 360) * SIZE,
        y: (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * SIZE,
      };
    }),
  );

  const box = { left: SIZE, top: SIZE, right: 0, bottom: 0 };
  for (const { x, y } of outlines.flat()) {
    box.left = Math.min(box.left, x - widen);
    box.right = Math.max(box.right, x + widen);
    box.top = Math.min(box.top, y - widen);
    box.bottom = Math.max(box.bottom, y + widen);
  }

  const outline = widen
    ? ` stroke="${stroke}" stroke-width="${2 * widen}" stroke-linejoin="round"`
    : '';
  const path = outlines
    .map((points) => `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')}z`)
    .join('');
  return { box, svg: `<path fill="${fill}" fill-rule="evenodd"${outline} d="${path}"/>` };
}
