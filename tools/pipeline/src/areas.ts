import { query } from './wikidata.ts';
import type { Wikimedia } from './wikimedia.ts';
import { wordsOf } from './words.ts';

/** What gives a location away, as lists of words. */
export interface Areas {
  /** All the names of each country and its people, by its usual name: "Peru" has "Peruvian" too. */
  countries: Record<string, string[][]>;
  /** The same for everything else with a country code, like Greenland and Puerto Rico. */
  territories: Record<string, string[][]>;
  /** Seas, rivers, continents, old empires and peoples. */
  regions: string[][];
}

/** Wikidata's classes for regions, and in how many languages Wikipedia has to know one. */
const REGIONS = {
  Q5107: 0, // continent
  Q2418896: 0, // part of the world
  Q82794: 40, // region
  Q3502482: 40, // cultural region
  Q1620908: 30, // historical region
  Q3024240: 30, // historical country
  Q8432: 30, // civilization
  Q465299: 15, // archaeological culture
  Q41710: 40, // ethnic group
  Q164950: 30, // dynasty
  Q9430: 0, // ocean
  Q165: 25, // sea
  Q39594: 40, // bay
  Q4022: 50, // river
  Q23397: 50, // lake
  Q46831: 40, // mountain range
  Q8514: 25, // desert
  Q34763: 30, // peninsula
  Q33837: 30, // archipelago
};
const COUNTRIES = ['wdt:P31 wd:Q3624078', 'wdt:P31 wd:Q6256'];
const HAS_COUNTRY_CODE = 'wdt:P297 ?code';
const LEAST_LANGUAGES_OF_A_COUNTRY = 30;

export async function findAreas(wikimedia: Wikimedia): Promise<Areas> {
  const countries: Areas['countries'] = {};
  for (const kind of COUNTRIES) {
    for (const { name, words } of await namesOf(wikimedia, kind, LEAST_LANGUAGES_OF_A_COUNTRY)) {
      countries[name] = [...(countries[name] ?? []), words];
    }
  }
  const territories: Areas['territories'] = {};
  for (const { name, words } of await namesOf(
    wikimedia,
    HAS_COUNTRY_CODE,
    LEAST_LANGUAGES_OF_A_COUNTRY,
  )) {
    if (!(name in countries)) territories[name] = [...(territories[name] ?? []), words];
  }

  const regions: string[][] = [];
  for (const [id, languages] of Object.entries(REGIONS)) {
    const names = await namesOf(wikimedia, `wdt:P31 wd:${id}`, languages);
    regions.push(...names.map(({ words }) => words));
  }
  return { countries, territories, regions };
}

/**
 * The names of everything of one kind, and what its people or things are called. Classes below a
 * class don't count, because "region" has so many that Wikidata gives up.
 */
async function namesOf(wikimedia: Wikimedia, kind: string, languages: number) {
  const rows = await query(
    wikimedia,
    `SELECT DISTINCT ?name ?word WHERE {
      ?area ${kind}; wikibase:sitelinks ?languages.
      FILTER(?languages >= ${languages})
      ?area rdfs:label ?name. FILTER(LANG(?name) = "en")
      { ?area rdfs:label ?word } UNION { ?area skos:altLabel ?word } UNION { ?area wdt:P1549 ?word }
      FILTER(LANG(?word) = "en")
    }`,
  );
  return rows
    .map(({ name = '', word = '' }) => ({ name, words: wordsOf(word) }))
    .filter(({ words }) => isName(words));
}

/** Without a capital it is a common word. Short ones could be too, unless they are like "UK". */
const isName = (words: readonly string[]) => {
  const letters = words.join('');
  const isShort = letters.length < (/^\p{Lu}+$/u.test(letters) ? 2 : 4);
  return !isShort && words.some((word) => /^\p{Lu}/u.test(word));
};
