import { readdirSync, statSync } from 'node:fs';
import type { RasterSourceSpecification, VectorSourceSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import { mapStyle } from './style.ts';

type Source = RasterSourceSpecification | VectorSourceSpecification;

const folder = new URL('../../public/', import.meta.url);
const { picture, lines } = mapStyle('').sources as Record<'picture' | 'lines', Source>;

/** Every tile the map can ask for: one for the whole world, then four times as many each zoom. */
function tilesOf({ tiles, maxzoom = 0 }: Source): string[] {
  return Array.from({ length: maxzoom + 1 }, (_, zoom) => {
    const side = Array.from({ length: 2 ** zoom }, (_, i) => String(i));
    return side.flatMap((x) =>
      side.map((y) =>
        `${tiles?.[0]}`.replace('{z}', String(zoom)).replace('{x}', x).replace('{y}', y),
      ),
    );
  }).flat();
}

describe.each([
  { name: 'picture', source: picture, biggest: 150_000, together: 5_000_000 },
  { name: 'lines', source: lines, biggest: 80_000, together: 2_500_000 },
])("the map's $name", ({ source, biggest, together }) => {
  const wanted = tilesOf(source);

  it('has every tile, and no others', () => {
    const [root = ''] = wanted[0]?.match(/^\/\w+\//) ?? [];
    const files = readdirSync(new URL(`.${root}`, folder), { recursive: true, encoding: 'utf8' })
      .filter((name) => /\.\w+$/.test(name))
      .map((name) => root + name);

    expect(files.sort()).toEqual(wanted.sort());
  });

  it('is small enough for phones', () => {
    const sizes = wanted.map((name) => statSync(new URL(`.${name}`, folder)).size);

    expect(Math.max(...sizes)).toBeLessThan(biggest);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThan(together);
  });
});
