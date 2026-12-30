import { describe, expect, it } from 'vitest';
import { toCandidate } from './candidates.ts';
import type { Facts, Found } from './wikidata.ts';
import type { Article } from './wikipedia.ts';

const found: Found = { id: 'Q43332', title: 'Pompeii', kinds: ['ruin'], languages: 122 };
const facts: Facts = {
  lat: 40.7506,
  lon: 14.4897,
  areaKm2: 0.66,
  year: null,
  countries: ['Italy'],
  continents: ['Europe'],
  inside: ['Campania', 'Italy'],
};
const article: Article = {
  title: 'Pompeii',
  description: 'Ancient Roman city near modern Naples, Italy',
  lat: 40.75,
  lon: 14.48611,
  views: 9500,
  names: ['Pompeji'],
  categories: ['Ruins in Italy'],
};

describe('toCandidate', () => {
  it('takes the point from Wikipedia and the rest from both', () => {
    expect(toCandidate(found, facts, article)).toEqual({ ...facts, ...found, ...article });
  });

  it('takes the point from Wikidata when Wikipedia has none', () => {
    const place = toCandidate(found, facts, { ...article, lat: null, lon: null });
    expect(place).toMatchObject({ lat: 40.7506, lon: 14.4897 });
  });

  it('refuses a place when the two disagree', () => {
    expect(toCandidate(found, { ...facts, lat: 44 }, article)).toBe(null);
    expect(toCandidate(found, { ...facts, lon: -14.4897 }, article)).toBe(null);
  });

  it('knows that both sides of the date line are close', () => {
    const [east, west] = [
      { ...facts, lat: -17, lon: 179.9 },
      { ...article, lat: -17, lon: -179.9 },
    ];
    expect(toCandidate(found, east, west)).not.toBe(null);
  });

  it('refuses a place that nobody has described', () => {
    expect(toCandidate(found, facts, { ...article, description: '' })).toBe(null);
    expect(toCandidate(found, facts, { ...article, categories: [] })).toBe(null);
    expect(toCandidate(found, undefined, article)).toBe(null);
    expect(toCandidate(found, facts, undefined)).toBe(null);
  });
});
