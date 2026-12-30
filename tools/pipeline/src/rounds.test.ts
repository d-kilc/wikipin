import { describe, expect, it } from 'vitest';
import type { Candidate } from './candidates.ts';
import { addressOf, makeRounds } from './rounds.ts';

const areas = {
  countries: { Peru: [['Peru'], ['Peruvian']] },
  territories: {},
  regions: [['Inca']],
};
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
        isVolcanic: false,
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

  describe('finds the continent', () => {
    const at = (lat: number, lon: number, country: string, ...continents: string[]) => ({
      ...citadel,
      ...{ lat, lon, countries: [country], continents },
      categories: [...citadel.categories, `Ruins in ${country}`, `Tourism in ${country}`],
    });
    // Places that start with the same clues would be left out.
    const starts = [
      ['citadels', 'terraced farms'],
      ['mountain passes', 'hidden cities'],
      ['salt mines', 'wooden bridges'],
      ['ancient wells', 'royal tombs'],
      ['fishing villages', 'copper roofs'],
      ['sunken harbours', 'glass domes'],
    ];
    const continentsOf = (...places: Candidate[]) =>
      makeRounds({
        areas,
        places: places.map((place, i) => ({
          ...place,
          categories: [...(starts[i] ?? []), ...place.categories.slice(2)],
        })),
      }).map(({ continent }) => continent);

    it('of the nearest place when a country is on two', () => {
      expect(
        continentsOf(
          at(60, 25, 'Finland', 'Europe'),
          at(48, 107, 'Mongolia', 'Asia'),
          at(60, 30, 'Russia', 'Europe', 'Asia'),
          at(52, 104, 'Russia', 'Eurasia', 'Europe', 'Asia'),
          at(59, 31, 'Russian Empire', 'Eurasia', 'North America'),
          at(30, 130, 'Atlantis'),
        ),
      ).toEqual(['Europe', 'Asia', 'Europe', 'Asia', 'Europe', 'Asia']);
    });

    it('of the nearest place when an island is far from its country', () => {
      expect(
        continentsOf(
          at(48, 2, 'France', 'Europe'),
          at(47, 3, 'France', 'Europe'),
          at(16, -61, 'France', 'Europe'),
          at(18, -70, 'Dominican Republic', 'North America'),
        ),
      ).toEqual(['Europe', 'Europe', 'North America', 'North America']);
    });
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

describe('makeRounds, for places that are alike', () => {
  const [citadels = '', farms = '', year = '', ...others] = citadel.categories;
  const idsOf = (...places: Candidate[]) => makeRounds({ areas, places }).map(({ id }) => id);

  it('keeps only the best known of those that start with nearly the same clues', () => {
    const lessKnown = { ...citadel, id: 'Q2', views: 99 };
    const bestKnown = { ...citadel, id: 'Q3', views: 101 };
    const oneOtherClue = {
      ...citadel,
      ...{ id: 'Q4', views: 98, categories: [citadels, farms, 'hidden cities', ...others] },
    };
    expect(idsOf(citadel, lessKnown, bestKnown, oneOtherClue)).toEqual(['Q3']);
  });

  it('keeps both when only one of the clues is the same', () => {
    const twoOtherClues = {
      ...citadel,
      ...{ id: 'Q2', categories: ['mountain passes', 'hidden cities', year, ...others] },
    };
    expect(idsOf(citadel, twoOtherClues)).toEqual(['Q1', 'Q2']);
  });

  it('knows a volcano by its clues or its description, whatever its kind', () => {
    const isVolcanic = (changes: Partial<Candidate>) =>
      makeRounds({ areas, places: [{ ...citadel, ...changes }] })[0]?.isVolcanic;
    expect(isVolcanic({})).toBe(false);
    expect(isVolcanic({ description: 'Stratovolcano in Peru' })).toBe(true);
    expect(isVolcanic({ categories: ['Volcanic islands', ...citadel.categories] })).toBe(true);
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
