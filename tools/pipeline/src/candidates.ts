import type { Kind } from './kinds.ts';
import type { Facts, Found } from './wikidata.ts';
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
const MOST_DEGREES_APART = 0.5;

/** Puts together what the two sites say. Returns nothing for a place that isn't known well enough. */
export function toCandidate(
  { id, title, kinds, languages }: Found,
  facts: Facts | undefined,
  article: Article | undefined,
): Candidate | null {
  if (!facts || !article?.description || article.categories.length === 0) return null;

  // Wikipedia's points are checked by more people. For events it often has none.
  const { lat, lon } = article.lat === null ? facts : article;
  if (lat === null || lon === null) return null;
  const isDisputed =
    Math.abs(lat - facts.lat) > MOST_DEGREES_APART ||
    // At the poles, all lines of longitude meet. Around the date line, 179 is next to -179.
    Math.abs(((lon - facts.lon + 540) % 360) - 180) * Math.cos((lat * Math.PI) / 180) >
      MOST_DEGREES_APART;
  if (isDisputed) return null;

  const { description, views, names, categories } = article;
  return { ...facts, id, title, description, lat, lon, kinds, languages, views, names, categories };
}
