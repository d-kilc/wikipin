import type { Route } from './route.ts';

/** From the middle of a place to the box of its pop-up, in pixels. The tip lies in between. */
export const GAP = 22;
/** Between the box and the edges of the map. At the top, the name of the game needs some room. */
const EDGE = 8;
export const TOP = 48;
/** The tip can't get any closer to a rounded corner. */
const CORNER = 20;

interface Size {
  width: number;
  height: number;
}

/** The side of the place that the flight doesn't come from, so the pop-up doesn't cover it. */
export const sideOf = ({ from, to }: Route) => (from.lat > to.lat ? 'below' : 'above');

/** Where the corner of a pop-up goes on the map, and how far along its edge the tip is. */
export function popupAt(
  place: { x: number; y: number },
  popup: Size,
  map: Size,
  wish: ReturnType<typeof sideOf>,
) {
  const inside = clamp(place.x - popup.width / 2, EDGE, map.width - popup.width - EDGE);
  const left = clamp(inside, place.x - popup.width + CORNER, place.x - CORNER);
  const tip = place.x - left;

  const [above, below] = [place.y - GAP - popup.height, place.y + GAP];
  const lowest = map.height - popup.height - EDGE;
  if (above >= TOP && (wish === 'above' || below > lowest)) {
    return { side: 'above', left, top: above, tip };
  }
  if (below <= lowest && (wish === 'below' || above < TOP)) {
    return { side: 'below', left, top: below, tip };
  }
  // There is no room on either side. Then it covers the place, because its words matter more.
  return { side: 'over', left, top: clamp(wish === 'above' ? above : below, TOP, lowest), tip };
}

const clamp = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(most, value));
