import { describe, expect, it } from 'vitest';
import type { Areas } from './areas.ts';
import { closeness, judgeOf } from './clues.ts';
import { wordsOf } from './words.ts';

// Only places that everyone may know about, because they are in the practice puzzles or the brief.
const machuPicchu = {
  ...{ lat: -13.2, lon: -72.5 },
  title: 'Machu Picchu',
  description: 'Inca citadel in the Andes',
  names: ['Machu Pichu', 'Lost City of the Incas'],
  countries: ['Peru'],
  inside: ['Machupicchu District', 'Urubamba Province', 'Cusco Department', 'Peru'],
  categories: [
    '1911 archaeological discoveries',
    'Archaeoastronomy',
    'Archaeological sites in the Department of Cusco',
    'Citadels',
    'Inca',
    'Machu Picchu',
    'Populated places established in the 1450s',
    'Ruins in Peru',
  ],
};
const pompeii = {
  ...{ lat: 40.8, lon: 14.5 },
  title: 'Pompeii',
  description: 'ancient Roman city near modern Naples, Italy',
  names: ['Pompeji', 'Ancient Roman city of Pompeii'],
  countries: ['Italy'],
  inside: ['Pompei', 'Metropolitan City of Naples', 'Campania', 'Italy'],
  categories: [
    '1748 archaeological discoveries',
    'Archaeological sites in Campania',
    'Destroyed populated places',
    'Italian humour',
    'Latin cities',
    'Pompeian art',
    'Roman towns and cities in Italy',
  ],
};
const alcatraz = {
  ...{ lat: 37.8, lon: -122.4 },
  title: 'Alcatraz Island',
  description: 'island in San Francisco Bay with a former prison',
  names: ['Alcatraz', 'The Rock (prison)'],
  countries: ['United States'],
  inside: ['San Francisco', 'California', 'United States'],
  categories: [
    'Alcatraz Island',
    'American films',
    'Islands of San Francisco Bay',
    'Prison islands',
    'Tourist attractions in San Francisco',
    'The Rock in popular culture',
  ],
};
// Enough of them to show which words are common.
const others = ['Chile', 'Egypt', 'India', 'Japan', 'Kenya', 'Spain'].map((country, i) => ({
  ...{ lat: 0, lon: i * 60 },
  title: `${country}land Island`,
  description: 'island',
  names: [],
  countries: [country],
  inside: [],
  categories: [
    'Archaeoastronomy',
    'Citadels',
    'Destroyed cities',
    'Populated places',
    'Prison islands',
  ],
}));

const areas: Areas = {
  countries: {
    Peru: ['Peru', 'Peruvian'].map(wordsOf),
    Italy: ['Italy', 'Italian'].map(wordsOf),
    'United States': ['United States', 'American'].map(wordsOf),
    Mexico: ['Mexico', 'Mexican'].map(wordsOf),
  },
  territories: { Greenland: ['Greenland', 'Greenlandic'].map(wordsOf) },
  regions: ['Inca Empire', 'Inca', 'Latin', 'Roman', 'Sahara'].map(wordsOf),
};

const judge = judgeOf(areas, [machuPicchu, pompeii, alcatraz, ...others]);
const levelsOf = (place: typeof pompeii) =>
  Object.fromEntries(judge(place).map(({ text, level }) => [text, level]));

describe('judgeOf', () => {
  it('knows what gives a place away, and how much', () => {
    expect(levelsOf(machuPicchu)).toEqual({
      '1911 archaeological discoveries': 'vague',
      Archaeoastronomy: 'vague',
      'Archaeological sites in the Department of Cusco': 'near',
      Citadels: 'vague',
      Inca: 'hint',
      'Populated places established in the 1450s': 'vague',
      'Ruins in Peru': 'country',
    });
  });

  it('never uses the name of the place, or a word that comes from it', () => {
    expect(Object.keys(levelsOf(pompeii))).not.toContain('Pompeian art');
    expect(Object.keys(levelsOf(machuPicchu))).not.toContain('Machu Picchu');
  });

  it('knows a name even when many places share it', () => {
    const sieges = [626, 674, 717, 1203, 1235, 1422, 1453].map((year) => ({
      ...pompeii,
      title: `Siege of Constantinople (${year})`,
      description: 'siege of the capital of an empire',
      names: [],
      categories: ['Sieges of Constantinople', 'Sieges by year'],
    }));
    const [first] = sieges.map(judgeOf(areas, [...sieges, ...others]));
    expect(first?.map(({ text }) => text)).toEqual(['Sieges by year']);
  });

  it('never uses another name of the place', () => {
    expect(Object.keys(levelsOf(alcatraz))).not.toContain('The Rock in popular culture');
  });

  it('understands what people and things from a country are called', () => {
    expect(levelsOf(pompeii)).toMatchObject({ 'Italian humour': 'country' });
    expect(levelsOf(alcatraz)).toMatchObject({ 'American films': 'country' });
  });

  it('still allows ordinary words that are part of the name', () => {
    expect(levelsOf(alcatraz)).toMatchObject({ 'Prison islands': 'vague' });
  });

  it('takes a region for a hint if most of its places are in one country', () => {
    const at = (country: string, i: number, ...categories: string[]) => ({
      ...{ title: `${country} field`, description: 'field', names: [], inside: [] },
      ...{ lat: 0, lon: i * 60, countries: [country], categories },
    });
    const both = ['History of the Sahara', 'Roman bridges'];
    const places = [
      ...['Peru', 'Italy', 'Mexico'].map((country, i) => at(country, i, ...both)),
      ...['Italy', 'Kingdom of Italy', 'Italy'].map((name, i) => at(name, i + 3, 'Roman bridges')),
    ];
    const levelsWith = (more: typeof places) =>
      judgeOf(areas, [...places, ...more])(at('Peru', 0, ...both)).map(({ level }) => level);
    expect(levelsWith([])).toEqual(['region', 'hint']);

    // Places at sea, or in countries that are gone, don't say how many share a region today.
    const atSea = places.map((place) => ({
      ...place,
      countries: [],
      categories: ['Roman bridges'],
    }));
    expect(levelsWith(atSea)).toEqual(['region', 'hint']);
    const empires = ['Ancient Rome', 'Ottoman Empire'];
    const longAgo = atSea.map((place, i) => ({
      ...place,
      countries: empires.slice(i % 2, (i % 2) + 1),
    }));
    expect(levelsWith(longAgo)).toEqual(['region', 'hint']);
  });

  it('notices a town or another strong hint next to the name of a region', () => {
    const at = (lon: number, country: string, ...categories: string[]) => ({
      ...{
        title: `${country} field`,
        description: 'field',
        names: [],
        inside: [`${country}ville`],
      },
      ...{ lat: 0, lon, countries: [country], categories },
    });
    const places = [
      at(0, 'Peru', 'Sahara roads', 'Sahara roads to Italyville', 'Grade I roads in the Sahara'),
      at(1, 'Italy', 'Sahara roads', 'Roads in South Sahara'),
      { ...at(2, 'Mexico', 'Sahara roads'), inside: ['South Sahara', 'Sahara'] },
    ];
    const [first, second] = places.map(judgeOf(areas, [...places, ...others]));
    expect(first?.map(({ level }) => level)).toEqual(['region', 'near', 'hint']);
    expect(second?.map(({ level }) => level)).toEqual(['region', 'near']);
  });

  it('takes a name that is only used in one part of the world for a hint', () => {
    const british = [51, 52, 53].map((lat) => ({
      ...{ title: `Manor ${lat}`, description: 'manor', names: [], countries: [], inside: [] },
      ...{ lat, lon: -1, categories: ['Grade I listed halls', 'Citadels'] },
    }));
    const [first] = british.map(judgeOf(areas, [...british, ...others]));
    expect(first?.map(({ level }) => level)).toEqual(['hint', 'vague']);
  });

  it('notices two ordinary names that only one part of the world has together', () => {
    const at = (lat: number, lon: number, ...categories: string[]) => ({
      ...{ title: `Field ${lat}`, description: 'field', names: [], countries: [], inside: [] },
      ...{ lat, lon, categories },
    });
    const american = [at(40, -90, 'Major League grounds'), at(41, -90, 'Major League grounds')];
    const elsewhere = [at(1, 30, 'Major ports', 'League cups'), at(2, 150, 'Major cups, League')];
    const [first] = american.map(judgeOf(areas, [...american, ...elsewhere, ...others]));
    expect(first?.map(({ level }) => level)).toEqual(['hint']);
  });

  it('leaves out what Wikipedia only uses for its own work', () => {
    expect(levelsOf({ ...pompeii, categories: ['Archaeology stubs'] })).toEqual({});
  });

  it("knows the short name of a country, even if it's a region too", () => {
    const china = "People's Republic of China";
    const judge = judgeOf({ ...areas, countries: { [china]: [['PRC']] }, regions: [['China']] }, [
      machuPicchu,
      ...others,
    ]);
    const categories = ['Parks in China'];
    expect(judge({ ...machuPicchu, countries: [china], categories })).toEqual([
      { text: 'Parks in China', level: 'country' },
    ]);
    expect(judge({ ...machuPicchu, categories })).toEqual([
      { text: 'Parks in China', level: 'hint' },
    ]);
  });

  it('knows a country of the past by its name of today', () => {
    const place = { ...pompeii, countries: ['Kingdom of Italy'], categories: ['Italian humour'] };
    expect(levelsOf(place)).toEqual({ 'Italian humour': 'country' });
  });

  it('knows territories too', () => {
    const categories = ['Greenlandic culture'];
    expect(levelsOf({ ...pompeii, categories })).toEqual({ 'Greenlandic culture': 'hint' });
    expect(levelsOf({ ...pompeii, countries: ['Greenland'], categories })).toEqual({
      'Greenlandic culture': 'country',
    });
  });

  it('takes any town or district for a strong clue', () => {
    const place = { ...pompeii, categories: ['Tourist attractions in San Francisco'] };
    expect(levelsOf(place)).toEqual({ 'Tourist attractions in San Francisco': 'near' });
  });

  it('takes a country that is somewhere else for a hint, not for the answer', () => {
    const place = { ...pompeii, categories: ['Battles involving Mexico'] };
    expect(levelsOf(place)).toEqual({ 'Battles involving Mexico': 'hint' });
  });
});

describe('closeness', () => {
  it('is 1 for one spot and 0 for opposite ones', () => {
    expect(closeness([pompeii, pompeii])).toBeCloseTo(1);
    expect(
      closeness([
        { lat: 0, lon: 0 },
        { lat: 0, lon: 180 },
      ]),
    ).toBeCloseTo(0);
    expect(closeness([pompeii, machuPicchu])).toBeLessThan(0.7);
  });
});
