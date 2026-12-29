import sharp from 'sharp';

/** The world is worked on as one square of this many pixels, in the projection web maps use. */
export const SIZE = 8192;

export type Colour = readonly [red: number, green: number, blue: number];

/** Opens pixels that are already in memory. */
export const raw = (data: Buffer, size: number, channels: 1 | 3 | 4) =>
  sharp(data, { raw: { width: size, height: size, channels }, limitInputPixels: false });

export const mix = (from: number, to: number, share: number) => from + (to - from) * share;

export const limit = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** Reads one number from a list that is known to be long enough. */
export const at = (list: ArrayLike<number>, index: number) => list[index] as number;
