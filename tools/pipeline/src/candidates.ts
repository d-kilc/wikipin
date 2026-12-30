import { distanceKm } from '@wikiplace/core';
import type { Kind } from './kinds.ts';
import type { Facts, Found, Names } from './wikidata.ts';
import type { Article } from './wikipedia.ts';

/** Everything we know about a place that could become a round. */
export interface Candidate extends Facts {
  id: string;
  title: string;
  description: string;
  kinds: Kind[];
  languages: number;
  views: number;
  names: string[];
  categories: string[];
}

/** Wikipedia and Wikidata may disagree by this much. Beyond that, one of them is wrong. */
const MOST_KM_APART = 50;

/** Wikidata's description, unless it only says "castle" and Wikipedia's says more. */
const describe = (wikidata: string, wikipedia: string) =>
  wikidata.split(' ').length < 4 && wikipedia.length > wikidata.length ? wikipedia : wikidata;

/** Puts together what the two sites say. Returns nothing for a place that isn't known well enough. */
export function toCandidate(
  { id, title, kinds, languages }: Found,
  facts: Facts | undefined,
  names: Names | undefined,
  article: Article | undefined,
): Candidate | null {
  if (!facts || !article || article.categories.length === 0) return null;
  const description = describe(names?.description ?? '', article.description);
  if (!description) return null;

  // Wikipedia's points are checked by more people. For events it often has none.
  const { lat, lon } = article.lat === null ? facts : article;
  if (lat === null || lon === null) return null;
  if (distanceKm({ lat, lon }, facts) > MOST_KM_APART) return null;

  return {
    ...facts,
    ...{ id, title, description, lat, lon, kinds, languages },
    views: article.views,
    names: [...new Set([...article.names, ...(names?.aliases ?? [])])],
    categories: article.categories,
  };
}
