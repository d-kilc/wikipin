import { describe, expect, it } from 'vitest';
import type { Candidate } from './candidates.ts';
import { isFit, toleranceKm } from './fit.ts';

const areas = {
  countries: { Cuba: [['Cuba'], ['Cuban']] },
  territories: { Greenland: [['Greenland']] },
  regions: [],
};
const place: Candidate = {
  id: 'Q1',
  title: 'Somewhere',
  description: 'made up',
  kinds: ['ruin'],
  languages: 30,
  views: 100,
  names: [],
  categories: ['Citadels', 'Therapeutic gardens'],
  lat: 1,
  lon: 1,
  areaKm2: null,
  year: null,
  countries: [],
  continents: [],
  inside: [],
};
const fits = (changes: Partial<Candidate>) => isFit({ ...place, ...changes }, areas);

describe('isFit', () => {
  it('refuses countries, but not small territories', () => {
    expect(fits({ title: 'Cuba' })).toBe(false);
    expect(fits({ title: 'Greenland' })).toBe(true);
  });

  it('accepts an ordinary place', () => {
    expect(fits({})).toBe(true);
    expect(fits({ kinds: ['event'], year: 1908 })).toBe(true);
    expect(fits({ kinds: ['battle'], year: -490 })).toBe(true);
  });

  it('refuses what is too large for one point on the map', () => {
    expect(fits({ areaKm2: 30_000 })).toBe(true);
    expect(fits({ areaKm2: 40_000 })).toBe(false);
    expect(fits({ kinds: ['island'], areaKm2: null })).toBe(false);
    expect(fits({ title: 'Cuba', areaKm2: 1 })).toBe(false);
  });

  it('refuses what hardly anyone knows', () => {
    expect(fits({ views: 50 })).toBe(true);
    expect(fits({ views: 49 })).toBe(false);
  });

  it('refuses cruelty, wherever it is mentioned', () => {
    expect(fits({ title: 'Somewhere massacre' })).toBe(false);
    expect(fits({ description: 'site of a mass murder' })).toBe(false);
    expect(fits({ categories: ['Citadels', 'Nazi concentration camps in Poland'] })).toBe(false);
    expect(fits({ categories: ['Terrorist incidents in 1972'] })).toBe(false);
  });

  it('refuses accidents that people caused, but not what nature did', () => {
    expect(fits({ categories: ['Health disasters in Italy'] })).toBe(false);
    expect(fits({ categories: ['Aviation accidents and incidents in 1956'] })).toBe(false);
    expect(fits({ categories: ['Radiation accidents and incidents'] })).toBe(false);
    expect(fits({ categories: ['INES Level 7 accidents'] })).toBe(false);
    expect(fits({ categories: ['Natural disasters in Mexico'] })).toBe(true);
  });

  it('refuses recent events, and ones without a date', () => {
    expect(fits({ kinds: ['event'], year: 2011 })).toBe(false);
    expect(fits({ kinds: ['battle'], year: null })).toBe(false);
  });

  it('refuses the practice places', () => {
    expect(fits({ id: 'Q43332' })).toBe(false);
  });
});

describe('toleranceKm', () => {
  it('grows with the place', () => {
    expect(toleranceKm(place)).toBe(25);
    expect(toleranceKm({ ...place, areaKm2: 0.66 })).toBe(25);
    expect(toleranceKm({ ...place, areaKm2: 8336 })).toBe(52);
  });
});
