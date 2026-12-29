import { readdirSync, statSync } from 'node:fs';
import type { RasterSourceSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import { mapStyle } from './style.ts';

const folder = new URL('../../public/', import.meta.url);
const picture = mapStyle('').sources.picture as RasterSourceSpecification;

/** Every tile the map can ask for: one for the whole world, then four times as many each zoom. */
const wanted = Array.from({ length: (picture.maxzoom ?? 0) + 1 }, (_, zoom) => {
  const side = Array.from({ length: 2 ** zoom }, (_, i) => String(i));
  return side.flatMap((x) =>
    side.map((y) =>
      `${picture.tiles?.[0]}`.replace('{z}', String(zoom)).replace('{x}', x).replace('{y}', y),
    ),
  );
}).flat();

describe("the map's picture of the world", () => {
  it('has every tile, and no others', () => {
    const files = readdirSync(new URL('world/', folder), { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.webp'))
      .map((name) => `/world/${name}`);

    expect(files.sort()).toEqual(wanted.sort());
  });

  it('is small enough for phones', () => {
    const sizes = wanted.map((name) => statSync(new URL(`.${name}`, folder)).size);

    expect(Math.max(...sizes)).toBeLessThan(150_000);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThan(5_000_000);
  });
});
