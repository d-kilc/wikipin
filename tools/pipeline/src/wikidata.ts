import * as z from 'zod/mini';
import { KINDS, type Kind } from './kinds.ts';
import type { Wikimedia } from './wikimedia.ts';

/** In how many languages Wikipedia must have an article. Fewer, and hardly anyone knows the place. */
const LEAST_LANGUAGES = 20;
/** Few enough for Wikidata to answer in a second or two. */
const BATCH = 150;
/** Stands between the parts of a list, because names contain commas and spaces. */
const SEPARATOR = '|';

export interface Found {
  /** The Wikidata ID. */
  id: string;
  /** The title of its article in the English Wikipedia. */
  title: string;
  kinds: Kind[];
  languages: number;
}

export interface Facts {
  lat: number;
  lon: number;
  areaKm2: number | null;
  /** When it happened, for events. Negative before the common era. */
  year: number | null;
  countries: string[];
  continents: string[];
  /** Every area around it, from the town to the country. */
  inside: string[];
}

export interface Names {
  /** Empty when nobody has written one. */
  description: string;
  aliases: string[];
}

const answerSchema = z.object({
  results: z.object({
    bindings: z.array(z.record(z.string(), z.object({ value: z.string() }))),
  }),
});

export type Row = Record<string, string | undefined>;

export async function query(wikimedia: Wikimedia, sparql: string): Promise<Row[]> {
  const parameters = new URLSearchParams({ format: 'json', query: sparql.replace(/\s+/g, ' ') });
  const answer = await wikimedia.ask(`https://query.wikidata.org/sparql?${parameters}`);
  return answerSchema
    .parse(answer)
    .results.bindings.map((row) =>
      Object.fromEntries(Object.entries(row).map(([name, { value }]) => [name, value])),
    );
}

/** Finds every well-known place of our kinds. Some are of more than one kind. */
export async function findPlaces(wikimedia: Wikimedia): Promise<Found[]> {
  const found = new Map<string, Found>();

  for (const [kind, classes] of Object.entries(KINDS) as [Kind, Record<string, string>][]) {
    for (const id of Object.values(classes)) {
      const rows = await query(
        wikimedia,
        `SELECT DISTINCT ?item ?title ?languages WHERE {
          ?item wdt:P31/wdt:P279* wd:${id}; wdt:P625 []; wikibase:sitelinks ?languages.
          FILTER(?languages >= ${LEAST_LANGUAGES})
          ?article schema:about ?item; schema:name ?title;
            schema:isPartOf <https://en.wikipedia.org/>.
        }`,
      );
      for (const { item = '', title = '', languages } of rows) {
        const place = found.get(idOf(item));
        if (place) place.kinds = [...new Set([...place.kinds, kind])];
        else {
          found.set(idOf(item), {
            id: idOf(item),
            title,
            kinds: [kind],
            languages: Number(languages),
          });
        }
      }
    }
  }
  return [...found.values()];
}

/** Looks up where places are. The ones that aren't on Earth are missing from the answer. */
export async function lookUp(
  wikimedia: Wikimedia,
  ids: readonly string[],
): Promise<Map<string, Facts>> {
  const facts = new Map<string, Facts>();

  for (let start = 0; start < ids.length; start += BATCH) {
    const items = ids.slice(start, start + BATCH).map((id) => `wd:${id}`);
    const rows = await query(
      wikimedia,
      `SELECT ?item (SAMPLE(?point) AS ?where) (MAX(?m2) AS ?area) (MIN(?date) AS ?when)
        (GROUP_CONCAT(DISTINCT ?countryName; separator="${SEPARATOR}") AS ?countries)
        (GROUP_CONCAT(DISTINCT ?continentName; separator="${SEPARATOR}") AS ?continents)
        (GROUP_CONCAT(DISTINCT ?areaName; separator="${SEPARATOR}") AS ?inside)
      WHERE {
        VALUES ?item { ${items.join(' ')} }
        ?item wdt:P625 ?point.
        OPTIONAL { ?item p:P2046/psn:P2046/wikibase:quantityAmount ?m2. }
        OPTIONAL { ?item wdt:P585|wdt:P580 ?date. }
        OPTIONAL {
          ?item wdt:P17 ?country. ?country rdfs:label ?countryName.
          FILTER(LANG(?countryName) = "en")
          OPTIONAL {
            ?country wdt:P30 ?continent. ?continent rdfs:label ?continentName.
            FILTER(LANG(?continentName) = "en")
          }
        }
        OPTIONAL {
          ?item (wdt:P131|wdt:P276|wdt:P706)/wdt:P131* ?around. ?around rdfs:label ?areaName.
          FILTER(LANG(?areaName) = "en")
        }
      } GROUP BY ?item`,
    );
    for (const { item = '', where, area, when, countries, continents, inside } of rows) {
      const point = readPoint(where);
      if (!point) continue;
      facts.set(idOf(item), {
        ...point,
        areaKm2: area === undefined ? null : Number(area) / 1e6,
        year: readYear(when),
        countries: readList(countries),
        continents: readList(continents),
        inside: readList(inside),
      });
    }
  }
  return facts;
}

/** Looks up what else places are called, and what they are in a few words. */
export async function lookUpNames(
  wikimedia: Wikimedia,
  ids: readonly string[],
): Promise<Map<string, Names>> {
  const names = new Map<string, Names>();

  for (let start = 0; start < ids.length; start += BATCH) {
    const items = ids.slice(start, start + BATCH).map((id) => `wd:${id}`);
    const rows = await query(
      wikimedia,
      `SELECT ?item (SAMPLE(?text) AS ?description)
        (GROUP_CONCAT(DISTINCT ?alias; separator="${SEPARATOR}") AS ?aliases)
      WHERE {
        VALUES ?item { ${items.join(' ')} }
        OPTIONAL { ?item schema:description ?text. FILTER(LANG(?text) = "en") }
        OPTIONAL { ?item skos:altLabel ?alias. FILTER(LANG(?alias) = "en") }
      } GROUP BY ?item`,
    );
    for (const { item = '', description = '', aliases } of rows) {
      names.set(idOf(item), { description, aliases: readList(aliases) });
    }
  }
  return names;
}

const idOf = (address: string) => address.slice(address.lastIndexOf('/') + 1);

const readList = (text = '') => text.split(SEPARATOR).filter(Boolean);

/** "Point(14.48 40.75)". On the Moon or on Mars, the address of that globe comes first. */
export function readPoint(text = ''): { lat: number; lon: number } | null {
  const [, lon, lat] = /^Point\((-?[\d.]+) (-?[\d.]+)\)$/.exec(text) ?? [];
  return lat === undefined || lon === undefined ? null : { lat: Number(lat), lon: Number(lon) };
}

/** "1945-02-04T00:00:00Z" or "-0490-01-01T00:00:00Z". An unknown date is an address instead. */
export function readYear(text = ''): number | null {
  const [, year] = /^(-?\d+)-\d\d-\d\d/.exec(text) ?? [];
  return year === undefined ? null : Number(year);
}
