import { distanceKm, type LatLon, type Place } from '@wikipin/core';
import type { Candidate } from './candidates.ts';
import { chooseClues } from './choose.ts';
import { type Clue, judgeOf } from './clues.ts';
import type { Collected } from './content.ts';
import type { Playable } from './days.ts';
import { isFit, toleranceKm } from './fit.ts';
import { median } from './wikipedia.ts';

/** A place that is ready to be played. */
export interface Round extends Playable {
  place: Place;
}

/** A tenth of all places is only for trying out the rules. They never become a real puzzle. */
export const isForTrying = ({ id }: { id: string }): boolean => id.endsWith('0');

/** Two places are too alike if this many of their three starting clues are the same. */
const TOO_MANY_SHARED = 2;

/** Makes a round of every place that is fit for one, has enough good clues and stands out. */
export function makeRounds({ areas, places }: Pick<Collected, 'areas' | 'places'>): Round[] {
  const judge = judgeOf(areas, places);
  const howCommon = countClues(places);
  const continentOf = findContinents(places);

  const rounds = places
    .filter((place) => isFit(place, areas))
    .flatMap((place): Round[] => {
      const clues = chooseClues(judge(place), howCommon);
      if (!clues) return [];
      const { id, title, description, lat, lon, kinds } = place;
      const texts = [description, ...clues.startingClues, ...clues.extraClues];
      const round = {
        ...{ id, lat, lon, kinds, continent: continentOf(place) },
        isVolcanic: texts.some((text) => /volcan/i.test(text)),
        // Some places are read about a lot in one language, others are known all over the world.
        fame: place.views * place.languages,
        place: {
          ...{ id, title, description, wikipediaUrl: addressOf(title), lat, lon },
          toleranceKm: toleranceKm(place),
          ...clues,
        },
      };
      return [round];
    });
  return rounds.filter((round) => !rounds.some((other) => isOvershadowed(round, other)));
}

/**
 * Whether a better known place starts with nearly the same clues. Many race tracks do, for example,
 * and then the best known one is the only fair answer.
 */
function isOvershadowed(round: Round, other: Round): boolean {
  const clues = new Set(other.place.startingClues);
  const shared = round.place.startingClues.filter((clue) => clues.has(clue)).length;
  return shared >= TOO_MANY_SHARED && other.fame > round.fame;
}

const CONTINENTS = /^(Africa|Antarctica|Asia|Europe|North America|Oceania|South America)$/;
/** Beyond this from the middle of a country, its continent may be another one, as in Hawaii. */
const FAR_FROM_HOME_KM = 2000;

/**
 * Finds the continent of a place. Wikidata only knows the ones of its country. Some are on two, some
 * have islands on the other side of the Earth, and at sea there is none. For all of those, the
 * nearest place that is sure decides.
 */
function findContinents(places: readonly Candidate[]): (place: Candidate) => string {
  const homes = new Map<string, LatLon>();
  for (const [country, group] of Map.groupBy(places, ({ countries }) => countries[0] ?? '')) {
    homes.set(country, {
      lat: median(group.map(({ lat }) => lat)),
      lon: median(group.map(({ lon }) => lon)),
    });
  }

  const sure = places.flatMap((place) => {
    const [continent = '', second] = place.continents.filter((name) => name !== 'Insular Oceania');
    const home = homes.get(place.countries[0] ?? '');
    const isNearHome = home && distanceKm(place, home) <= FAR_FROM_HOME_KM;
    const isSure = CONTINENTS.test(continent) && !second && isNearHome;
    return isSure ? [{ place, continent }] : [];
  });

  return (place) => {
    let nearest = { km: Number.POSITIVE_INFINITY, continent: '' };
    for (const other of sure) {
      const km = distanceKm(place, other.place);
      if (km < nearest.km) nearest = { km, continent: other.continent };
    }
    return nearest.continent;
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
