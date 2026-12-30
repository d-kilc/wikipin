import type { LatLon } from '@wikiplace/core';
import type { Areas } from './areas.ts';
import type { Candidate } from './candidates.ts';
import { hasName, isRelated, wordsOf } from './words.ts';

/**
 * How much a clue gives away, from nothing to nearly everything. A `region` is a part of the world
 * that several countries share, like the Sahara. A `hint` names something that points to one place
 * on the map in another way, like a river in one country, a different country, or a football club.
 */
export const LEVELS = ['vague', 'region', 'hint', 'country', 'near'] as const;
export type Level = (typeof LEVELS)[number];

export interface Clue {
  text: string;
  level: Level;
}

type ClueSource = Pick<
  Candidate,
  'title' | 'description' | 'names' | 'categories' | 'countries' | 'inside' | 'lat' | 'lon'
>;

/** Categories that Wikipedia's writers use among themselves. */
const HOUSEKEEPING = /\bstubs$/;

/** Finds out what clues give away. It needs all places, to know which words are only for one. */
export function judgeOf(areas: Areas, places: readonly ClueSource[]) {
  const texts = places.flatMap(({ description, categories }) => [description, ...categories]);
  const withoutCapital = new Set(texts.flatMap(wordsOf).filter((word) => !isCapital(word)));
  const areaNames = [...new Set(places.flatMap(({ inside }) => inside))];
  const isCommon = commonWordsOf(
    places.map(({ title }) => title),
    withoutCapital,
  );
  const isCommonInAreas = commonWordsOf(areaNames, withoutCapital);
  const isCommonArea = (word: string) => isCommon(word) || isCommonInAreas(word);

  const countries = Object.keys({ ...areas.countries, ...areas.territories });
  const countryNames = lookUpBy(countries.flatMap((name) => namesOfCountry(areas, name)));
  const townNames = lookUpBy(areaNames.map(wordsOf));
  const regionNames = lookUpBy(areas.regions);
  const isShared = sharedNamesOf(places, regionNames, new Set(countries.map(shortName)));
  const isLocal = localNamesOf(places);

  /** The clues that may be used for a place. The ones that contain its name are missing. */
  return (place: ClueSource): Clue[] => {
    const ownWords = wordsOf(place.title).filter((word) => !isCommon(word) && word.length >= 4);
    const ownNames = [place.title, ...place.names].map((name) =>
      wordsOf(name.replace(/ \(.*/, '')),
    );
    const ownCountries = place.countries.flatMap((name) => namesOfCountry(areas, name));
    const around = place.inside
      .map(wordsOf)
      .filter((name) => !ownCountries.some((country) => country.join(' ') === name.join(' ')));
    const wordsAround = around.flat().filter((word) => word.length >= 4 && !isCommonArea(word));

    return place.categories.flatMap((text): Clue[] => {
      if (HOUSEKEEPING.test(text)) return [];
      const words = wordsOf(text);
      const isLeak =
        words.some((word) => ownWords.some((own) => isRelated(word, own, 2))) ||
        ownNames.some((name) => hasName(words, name));
      if (isLeak) return [];

      const isNear =
        around.some((name) => hasName(words, name)) ||
        words.some((word) => isCapital(word) && wordsAround.some((own) => isRelated(word, own, 1)));
      if (isNear) return [{ text, level: 'near' }];
      if (ownCountries.some((name) => hasName(words, name))) return [{ text, level: 'country' }];
      if (countryNames(words).length > 0) return [{ text, level: 'hint' }];

      const regions = regionNames(words);
      // Wikidata doesn't always say that a place is in a district, but Wikipedia just did. "South
      // Tyrol" is a district, even though Tyrol is a region.
      const towns = townNames(words).filter((town) => !regions.some((name) => hasName(name, town)));
      if (towns.length > 0) return [{ text, level: 'near' }];
      const inRegions = new Set(regions.flat());
      const others = words.map((word) => (inRegions.has(word) ? '' : word));
      if (isLocal(others) || !regions.every(isShared)) return [{ text, level: 'hint' }];
      return [{ text, level: regions.length > 0 ? 'region' : 'vague' }];
    });
  };
}

/** "People's Republic of China" is also "China", which Wikidata only knows as a region. */
const LONG_NAME = /^.*\b(?:Republic|Kingdom|States|State|Sultanate) of (?:the )?/;

const shortName = (country: string) => country.replace(LONG_NAME, '');

const namesOfCountry = (areas: Areas, name: string): string[][] =>
  [...new Set([name, shortName(name)])].flatMap((either) => [
    wordsOf(either),
    ...(areas.countries[either] ?? areas.territories[either] ?? []),
  ]);

const isCapital = (word: string) => /^\p{Lu}/u.test(word);

/** A word in this many names doesn't belong to one of them, like "Castle" or "Province". */
const COMMON_FROM = 6;

/**
 * Tells names from words. "Castle" is in many names, and people also write "castle". Many sieges
 * were in Constantinople, but it always has a capital, so it is a name.
 */
function commonWordsOf(
  names: readonly string[],
  withoutCapital: ReadonlySet<string>,
): (word: string) => boolean {
  const times = new Map<string, number>();
  for (const name of names) {
    for (const word of new Set(wordsOf(name))) times.set(word, (times.get(word) ?? 0) + 1);
  }
  return (word) =>
    !isCapital(word) ||
    ((times.get(word) ?? 0) >= COMMON_FROM && withoutCapital.has(word.toLowerCase()));
}

/** If this many of the places that mention a region are in one country, it gives that one away. */
const MOST_IN_ONE_COUNTRY = 0.5;

/** Tells regions that several countries share, like the Sahara, from ones like the River Severn. */
function sharedNamesOf(
  places: readonly ClueSource[],
  regionNames: (words: readonly string[]) => string[][],
  countriesOfToday: ReadonlySet<string>,
): (region: readonly string[]) => boolean {
  const total = new Map<string, number>();
  const inCountry = new Map<string, Map<string, number>>();
  for (const place of places) {
    const names = place.countries.map(shortName);
    const countries = new Set(names.filter((name) => countriesOfToday.has(name)));
    if (countries.size === 0) continue;
    const mentioned = place.categories.flatMap((text) => regionNames(wordsOf(text)));
    for (const region of new Set(mentioned.map((name) => name.join(' ')))) {
      total.set(region, (total.get(region) ?? 0) + 1);
      const times = inCountry.get(region) ?? new Map<string, number>();
      for (const country of countries) times.set(country, (times.get(country) ?? 0) + 1);
      inCountry.set(region, times);
    }
  }
  return (region) => {
    const name = region.join(' ');
    const most = Math.max(0, ...(inCountry.get(name)?.values() ?? []));
    return most < (total.get(name) ?? 0) * MOST_IN_ONE_COUNTRY;
  };
}

/**
 * How close together places may be before what they share points to a region. 0 is all over the
 * Earth, and 1 is one spot. Europe alone is about 0.97, and all of our places together 0.6.
 */
const MOST_CLOSENESS = 0.85;

/** An ordinary word at the start of a clue has a capital too. Elsewhere it has none, this often. */
const LEAST_WITHOUT_CAPITAL = 0.05;

/**
 * Finds the names that point to a region because of where they are used. "Grade" is one, because
 * only Britain has "Grade I listed buildings". "Olympics" isn't one. Two names together count too:
 * "Major" and "League" are everywhere, but "Major League" isn't.
 */
function localNamesOf(places: readonly ClueSource[]): (words: readonly string[]) => boolean {
  const usedAt = new Map<string, LatLon[]>();
  const withoutCapital = new Map<string, number>();
  for (const place of places) {
    const lists = place.categories.map(wordsOf);
    for (const name of new Set(lists.flatMap(namesIn))) {
      usedAt.set(name, [...(usedAt.get(name) ?? []), place]);
    }
    for (const word of new Set(lists.flat())) {
      if (!isCapital(word)) withoutCapital.set(word, (withoutCapital.get(word) ?? 0) + 1);
    }
  }
  const isPlain = (name: string, times: number) =>
    PLAIN_WORDS.has(name) ||
    (withoutCapital.get(name.toLowerCase()) ?? 0) >= times * LEAST_WITHOUT_CAPITAL;

  const local = new Set<string>();
  for (const [name, at] of usedAt) {
    if (closeness(at) > MOST_CLOSENESS && !isPlain(name, at.length)) local.add(name);
  }
  return (words) => namesIn(words).some((name) => local.has(name));
}

/** All words with a capital, and all pairs of them. */
const namesIn = (words: readonly string[]): string[] =>
  words.flatMap((word, i) => {
    const next = words[i + 1];
    if (!isCapital(word)) return [];
    return next && isCapital(next) ? [word, `${word} ${next}`] : [word];
  });

/** They are only used in some parts of the world by chance, and don't point to one. */
const PLAIN_WORDS = new Set(
  'BC AD III IV Old Stone Bronze Iron Middle Ages Age Grand Upper Lower Ruined Rebuilt'.split(' '),
);

/** Adds up arrows from the middle of the Earth to every place. Opposite ones cancel each other. */
export function closeness(places: readonly LatLon[]): number {
  let [x, y, z] = [0, 0, 0];
  for (const place of places) {
    const [lat, lon] = [(place.lat * Math.PI) / 180, (place.lon * Math.PI) / 180];
    x += Math.cos(lat) * Math.cos(lon);
    y += Math.cos(lat) * Math.sin(lon);
    z += Math.sin(lat);
  }
  return Math.hypot(x, y, z) / places.length;
}

/** Looks for many names at once. */
function lookUpBy(names: readonly string[][]): (words: readonly string[]) => string[][] {
  const byFirstWord = new Map<string, string[][]>();
  for (const name of names) {
    const [first] = name;
    if (first) byFirstWord.set(first, [...(byFirstWord.get(first) ?? []), name]);
  }
  return (words) =>
    [...new Set(words)].flatMap((word) =>
      (byFirstWord.get(word) ?? []).filter((name) => hasName(words, name)),
    );
}
