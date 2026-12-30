import { distanceKm, RULES } from '@wikipin/core';
import type { Kind } from './kinds.ts';

/** What counts when places are put together. */
export interface Playable {
  id: string;
  lat: number;
  lon: number;
  kinds: readonly Kind[];
  continent: string;
  /** Volcanoes are islands, mountains or nature, so their kinds don't tell. */
  isVolcanic: boolean;
  /** How well known it is. Only the order matters. */
  fame: number;
}

const LEAST_CONTINENTS = 3;
const MOST_OF_A_KIND = 2;
/** Any closer, and one answer would help with the next. */
const LEAST_KM_APART = 700;
/** How often to start a day again before giving up. */
const MOST_TRIES = 10_000;

/**
 * Puts places into days, from well known to hardly known. Every place is used once. It stops when
 * the places that are left don't make a good day any more.
 *
 * This code is public, so the order must be random. Anyone could work out a fixed one.
 */
export function makeDays<Place extends Playable>(
  places: readonly Place[],
  howMany: number,
  random: () => number = Math.random,
): Place[][] {
  const byFame = places.toSorted((a, b) => b.fame - a.fame);
  const size = Math.ceil(byFame.length / RULES.roundsPerDay);
  // The first round of every day comes from the best known fifth, and so on.
  const fifths = Array.from({ length: RULES.roundsPerDay }, (_, i) =>
    byFame.slice(i * size, (i + 1) * size),
  );

  const days: Place[][] = [];
  while (days.length < howMany) {
    const day = makeDay(fifths, random);
    if (!day) break;
    days.push(day);
    for (const [i, place] of day.entries()) fifths[i]?.splice(fifths[i].indexOf(place), 1);
  }
  return days;
}

function makeDay<Place extends Playable>(
  fifths: readonly (readonly Place[])[],
  random: () => number,
): Place[] | null {
  for (let tries = 0; tries < MOST_TRIES; tries++) {
    const day = fifths.map((places) => places[Math.floor(random() * places.length)]);
    const complete = day.filter((place) => place !== undefined);
    if (complete.length < fifths.length) return null;
    if (isVaried(complete)) return complete;
  }
  return null;
}

/** Whether five places are different enough from each other, and far enough apart. */
export function isVaried(day: readonly Playable[]): boolean {
  const continents = new Set(day.map(({ continent }) => continent));
  const kinds = day.map(({ kinds }) => kinds[0]);
  const isMixed = kinds.every((a) => kinds.filter((b) => a === b).length <= MOST_OF_A_KIND);
  const hasFewVolcanoes = day.filter(({ isVolcanic }) => isVolcanic).length <= MOST_OF_A_KIND;
  const isFarApart = day.every((a, i) =>
    day.slice(i + 1).every((b) => distanceKm(a, b) >= LEAST_KM_APART),
  );
  return continents.size >= LEAST_CONTINENTS && isMixed && hasFewVolcanoes && isFarApart;
}
