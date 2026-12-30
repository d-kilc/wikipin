/** Red, yellow and green, from the worst score to the best. All are easy to read on the dark page. */
const SCALE = [
  [255, 107, 107],
  [255, 210, 63],
  [93, 214, 140],
] as const;

/** The colour of a score. `share` is how much of the possible points it is, from 0 to 1. */
export function colorOf(share: number): string {
  const [bad, fair, good] = SCALE;
  const [from, to, along] = share < 0.5 ? [bad, fair, share * 2] : [fair, good, share * 2 - 1];
  const mixed = from.map((value, i) => Math.round(value + ((to[i] ?? value) - value) * along));
  return `rgb(${mixed.join(' ')})`;
}
