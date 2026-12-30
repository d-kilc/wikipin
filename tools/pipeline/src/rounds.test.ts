import { describe, expect, it } from 'vitest';
import type { Candidate } from './candidates.ts';
import { addressOf, makeRounds } from './rounds.ts';

const areas = { countries: { Peru: [['Peru'], ['Peruvian']] }, regions: [['Inca']] };
const citadel: Candidate = {
  id: 'Q1',
  title: 'Old Stones',
  description: 'made up',
  kinds: ['ruin'],
  languages: 30,
  views: 100,
  names: [],
  categories: [
    'citadels',
    'terraced farms',
    '1911 archaeological discoveries',
    'Inca',
    'Ruins in Peru',
    'Tourism in Peru',
  ],
  lat: -13,
  lon: -72,
  areaKm2: null,
  year: null,
  countries: ['Peru'],
  continents: ['South America'],
  inside: ['Peru'],
};

describe('makeRounds', () => {
  it('makes a place ready to be played', () => {
    expect(makeRounds({ areas, places: [citadel] })).toEqual([
      {
        id: 'Q1',
        lat: -13,
        lon: -72,
        kinds: ['ruin'],
        continent: 'South America',
        fame: 3000,
        place: {
          id: 'Q1',
          title: 'Old Stones',
          description: 'made up',
          wikipediaUrl: 'https://en.wikipedia.org/wiki/Old_Stones',
          lat: -13,
          lon: -72,
          toleranceKm: 25,
          startingClues: ['citadels', 'terraced farms', '1911 archaeological discoveries'],
          extraClues: ['Inca', 'Ruins in Peru', 'Tourism in Peru'],
        },
      },
    ]);
  });

  it('asks the nearest place when a country is on two continents', () => {
    const at = (lon: number, ...continents: string[]) => ({ ...citadel, lon, continents });
    const places = [
      at(10, 'Europe'),
      at(100, 'Asia'),
      at(30, 'Europe', 'Asia'),
      at(90, 'Eurasia', 'Europe', 'Asia'),
      at(110),
    ];
    expect(makeRounds({ areas, places }).map(({ continent }) => continent)).toEqual([
      'Europe',
      'Asia',
      'Europe',
      'Asia',
      'Asia',
    ]);
  });

  it('leaves out places that are not fit, or have too few clues', () => {
    const large = { ...citadel, areaKm2: 1e6 };
    const quiet = { ...citadel, categories: ['Ruins in Peru'] };
    expect(makeRounds({ areas, places: [large, quiet] })).toEqual([]);
  });

  it('prefers clues that few places have, whatever the year', () => {
    const others = ['1950', '1951', '1952'].map((year) => ({
      ...citadel,
      categories: [`${year} archaeological discoveries`],
    }));
    const categories = [...citadel.categories, 'hidden cities'];
    const [round] = makeRounds({ areas, places: [{ ...citadel, categories }, ...others] });
    expect(round?.place.startingClues).toEqual(['citadels', 'terraced farms', 'hidden cities']);
  });
});

describe('addressOf', () => {
  it('writes addresses like Wikipedia does', () => {
    const start = 'https://en.wikipedia.org/wiki/';
    expect(addressOf('Machu Picchu')).toBe(`${start}Machu_Picchu`);
    expect(addressOf('What? (cave)')).toBe(`${start}What%3F_(cave)`);
    expect(addressOf('Chichén Itzá, Mexico')).toBe(`${start}Chich%C3%A9n_Itz%C3%A1,_Mexico`);
  });
});
