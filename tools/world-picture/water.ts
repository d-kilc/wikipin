import {
  booleanOpWithPolyTree,
  ClipType,
  difference,
  FillRule,
  type Path64,
  type PolyPath64,
  PolyTree64,
} from 'clipper2-ts';
import earcut, { flatten } from 'earcut';
import sharp from 'sharp';

/** A closed outline inside a tile. Its last point is its first one again. */
export type Outline = [x: number, y: number][];
/** One area: its outer outline, then those of the holes in it. */
export type Shape = Outline[];

/** The size of a tile in its own units, which are always whole numbers. */
export const EXTENT = 4096;
/** How far land reaches past the edge of a tile, so that no seams show between tiles. */
export const BUFFER = 64;
/** The map draws no more outlines than this in one shape. It leaves out the smallest. */
const MOST_OUTLINES = 500;

/** Finds the water in a tile: the whole square, minus the land, plus the lakes. */
export function findWater(land: Outline[], lakes: Outline[]): Shape[] {
  // The square is a little bigger than the land can be. Otherwise the outlines would touch.
  const [near, far] = [-2 * BUFFER, EXTENT + 2 * BUFFER];
  const square = [
    { x: near, y: near },
    { x: far, y: near },
    { x: far, y: far },
    { x: near, y: far },
  ];
  const dryLand = difference(land.map(toPath), lakes.map(toPath), FillRule.NonZero);

  const tree = new PolyTree64();
  booleanOpWithPolyTree(ClipType.Difference, [square], dryLand, tree, FillRule.NonZero);
  return shapesIn(tree);
}

/** Clipper answers with a tree: areas, the holes in them, the areas in those holes, and so on. */
function shapesIn(tree: PolyPath64): Shape[] {
  return childrenOf(tree).flatMap((area) => {
    const holes = childrenOf(area)
      .sort((a, b) => Math.abs(b.area()) - Math.abs(a.area()))
      .slice(0, MOST_OUTLINES - 1);
    return [[area, ...holes].map(({ poly }) => toOutline(poly ?? [])), ...holes.flatMap(shapesIn)];
  });
}

const childrenOf = (node: PolyPath64) =>
  Array.from({ length: node.count }, (_, i) => node.child(i));

const toPath = (outline: Outline): Path64 => outline.slice(1).map(([x, y]) => ({ x, y }));

const toOutline = (path: Path64): Outline =>
  [...path, ...path.slice(0, 1)].map(({ x, y }) => [x, y]);

/**
 * Says whether the map would draw the water of a tile without a visible mistake.
 *
 * The map cuts every shape into triangles. When an outline touches itself, that can go badly wrong:
 * one bad corner once drew a stripe of sea across Arabia. Simplifying a coast can cause it.
 *
 * So this draws the same triangles, `size` pixels wide, and compares them with the real coast. Only
 * along the shores may they differ, by a pixel, because simplified ones aren't exact.
 */
export async function looksRight(
  water: Shape[],
  land: Outline[],
  lakes: Outline[],
  size: number,
): Promise<boolean> {
  const [landPath, lakePath] = [land, lakes].map((outlines) => outlines.map(toSvg).join(''));
  const [drawn, real] = await Promise.all([
    // The map would draw water darker where two triangles overlap. "evenodd" leaves a gap there.
    draw(`<path fill-rule="evenodd" d="${water.map(toTriangles).join('')}"/>`, size),
    // Water is black, land is white, and the shores are two pixels wide and grey.
    draw(
      `<path d="M0 0H${EXTENT}V${EXTENT}H0z"/><path fill="#fff" d="${landPath}"/><path d="${lakePath}"/><path fill="none" stroke="#808080" stroke-width="${(2 * EXTENT) / size}" d="${landPath}${lakePath}"/>`,
      size,
    ),
  ]);
  return drawn.every((shade, pixel) => {
    const expected = real[pixel] ?? 0;
    const isShore = expected > 0 && expected < 255;
    // Less than a quarter of a pixel can't be seen.
    return isShore || Math.abs(shade - expected) < 64;
  });
}

const draw = (shapes: string, size: number) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${EXTENT} ${EXTENT}"><path fill="#fff" d="M0 0H${EXTENT}V${EXTENT}H0z"/>${shapes}</svg>`,
    ),
    { unlimited: true },
  )
    .extractChannel(0)
    .raw()
    .toBuffer();

/** Cuts a shape into triangles with the same code that the map uses. */
function toTriangles(shape: Shape): string {
  const { vertices, holes, dimensions } = flatten(shape);
  const corners = earcut(vertices, holes, dimensions).map(
    (corner) => `${vertices[corner * dimensions]} ${vertices[corner * dimensions + 1]}`,
  );
  return corners
    .map((corner, i) => `${i % 3 === 0 ? 'zM' : ' '}${corner}`)
    .join('')
    .slice(1);
}

const toSvg = (outline: Outline) => `M${outline.map((point) => point.join(' ')).join(' ')}z`;
