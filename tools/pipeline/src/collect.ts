/**
 * Collects well-known places from Wikidata and Wikipedia into the private folder. It can be stopped
 * and started again at any time, because every answer is kept there.
 *
 * It only reports numbers. The owner plays too, and any name on the screen could be an answer.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { toCandidate } from './candidates.ts';
import { findPlaces, lookUp } from './wikidata.ts';
import { connect } from './wikimedia.ts';
import { readArticles } from './wikipedia.ts';

/** Git ignores this folder here. It is a private repo of its own. */
const CONTENT = fileURLToPath(new URL('../../../content/', import.meta.url));

const wikimedia = connect(`${CONTENT}raw`);

console.log('Looking for places. The first time takes about 20 minutes.');
const found = await findPlaces(wikimedia);
console.log(`${found.length} places are known in enough languages.`);

const facts = await lookUp(
  wikimedia,
  found.map(({ id }) => id),
);
console.log(`${facts.size} of them are on Earth.`);

const articles = await readArticles(
  wikimedia,
  found.filter(({ id }) => facts.has(id)).map(({ title }) => title),
);
const candidates = found
  .map((place) => toCandidate(place, facts.get(place.id), articles.get(place.title)))
  .filter((place) => place !== null);

writeFileSync(`${CONTENT}places.json`, `${JSON.stringify(candidates, null, 1)}\n`);
console.log(`${candidates.length} have everything that a round needs. Saved.`);
