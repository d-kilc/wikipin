import { distanceKm, type Place } from '@wikiplace/core';
import type { Candidate } from './candidates.ts';
import { chooseClues } from './choose.ts';
import { type Clue, judgeOf } from './clues.ts';
import type { Collected } from './content.ts';
import type { Playable } from './days.ts';
import { isFit, toleranceKm } from './fit.ts';

/** A place that is ready to be played. */
export interface Round extends Playable {
  place: Place;
}

/** A tenth of all places is only for trying out the rules. They never become a real puzzle. */
export const isForTrying = ({ id }: { id: string }): boolean => id.endsWith('0');

/** Makes a round of every place that is fit for one and has enough good clues. */
export function makeRounds({ areas, places }: Pick<Collected, 'areas' | 'places'>): Round[] {
  const judge = judgeOf(areas, places);
  const howCommon = countClues(places);
  const continentOf = findContinents(places);

  return places
    .filter((place) => isFit(place, areas))
    .flatMap((place) => {
      const clues = chooseClues(judge(place), howCommon);
      if (!clues) return [];
      const { id, title, description, lat, lon, kinds } = place;
      return {
        ...{ id, lat, lon, kinds, continent: continentOf(place) },
        // Some places are read about a lot in one language, others are known all over the world.
        fame: place.views * place.languages,
        place: {
          ...{ id, title, description, wikipediaUrl: addressOf(title), lat, lon },
          toleranceKm: toleranceKm(place),
          ...clues,
        },
      };
    });
}

const CONTINENTS = /^(Africa|Antarctica|Asia|Europe|North America|Oceania|South America)$/;

/**
 * Finds the continent of a place. Its country may be on two, like Russia, and at sea there is none.
 * Then the nearest place with only one decides.
 */
function findContinents(places: readonly Candidate[]): (place: Candidate) => string {
  const known = ({ continents }: Candidate) => continents.filter((name) => CONTINENTS.test(name));
  const sure = places.filter((place) => known(place).length === 1);

  return (place) => {
    const [first, second] = known(place);
    if (first && !second) return first;
    let nearest: Candidate | undefined;
    for (const other of sure) {
      if (!nearest || distanceKm(place, other) < distanceKm(place, nearest)) nearest = other;
    }
    return nearest ? (known(nearest)[0] ?? '') : '';
  };
}

/** Counts how many places have a clue. "Buildings completed in 1632" counts for every year. */
function countClues(places: readonly Candidate[]): (clue: Clue) => number {
  const withoutYear = (text: string) => text.replace(/\d+/g, '#');
  const times = new Map<string, number>();
  for (const text of places.flatMap(({ categories }) => categories.map(withoutYear))) {
    times.set(text, (times.get(text) ?? 0) + 1);
  }
  return ({ text }) => times.get(withoutYear(text)) ?? 0;
}

/** Wikipedia writes spaces as underscores, and only a few signs have to be escaped. */
export const addressOf = (title: string): string =>
  `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_')).replace(
    /%(2C|3A|2F|40|3B|24)/g,
    decodeURIComponent,
  )}`;
