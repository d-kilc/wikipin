/**
 * Collects well-known places from Wikidata and Wikipedia into the private folder. It can be stopped
 * and started again at any time, because every answer is kept there.
 *
 * It only reports numbers. The owner plays too, and any name on the screen could be an answer.
 */
import { findAreas } from './areas.ts';
import { toCandidate } from './candidates.ts';
import { RAW, writeCollected } from './content.ts';
import { findPlaces, lookUp, lookUpNames } from './wikidata.ts';
import { connect } from './wikimedia.ts';
import { readArticles } from './wikipedia.ts';

const wikimedia = connect(RAW);

console.log('Looking for places. The first time takes about 20 minutes.');
const found = await findPlaces(wikimedia);
console.log(`${found.length} places are known in enough languages.`);

const ids = found.map(({ id }) => id);
const facts = await lookUp(wikimedia, ids);
const names = await lookUpNames(wikimedia, ids);
console.log(`${facts.size} of them are on Earth.`);

const articles = await readArticles(
  wikimedia,
  found.filter(({ id }) => facts.has(id)).map(({ title }) => title),
);
const places = found
  .map((place) =>
    toCandidate(place, facts.get(place.id), names.get(place.id), articles.get(place.title)),
  )
  .filter((place) => place !== null);

const areas = await findAreas(wikimedia);
writeCollected({ date: new Date().toISOString().slice(0, 10), areas, places });
console.log(`${places.length} have everything that a round needs. Saved.`);
