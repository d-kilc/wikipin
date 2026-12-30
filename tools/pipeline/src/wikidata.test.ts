import { describe, expect, it } from 'vitest';
import { findPlaces, lookUp, lookUpNames, readPoint, readYear } from './wikidata.ts';
import type { Wikimedia } from './wikimedia.ts';

type Row = Record<string, string>;

/** Answers a query with the rows that go with the first text that it contains. */
function pretend(answers: Record<string, Row[]>) {
  const asked: string[] = [];
  const wikimedia: Wikimedia = {
    ask: async (url) => {
      const sparql = new URL(url).searchParams.get('query') ?? '';
      asked.push(sparql);
      const [, rows = []] = Object.entries(answers).find(([text]) => sparql.includes(text)) ?? [];
      const bindings = rows.map((row) =>
        Object.fromEntries(Object.entries(row).map(([name, value]) => [name, { value }])),
      );
      return { results: { bindings } };
    },
  };
  return { wikimedia, asked };
}

const entity = (id: string) => `http://www.wikidata.org/entity/${id}`;
const pompeii = { item: entity('Q43332'), title: 'Pompeii', languages: '122' };

describe('findPlaces', () => {
  it('lists a place once, with all of its kinds', async () => {
    const { wikimedia } = pretend({
      'wd:Q839954;': [pompeii],
      'wd:Q74047;': [pompeii],
      'wd:Q3839081;': [pompeii],
    });
    expect(await findPlaces(wikimedia)).toEqual([
      { id: 'Q43332', title: 'Pompeii', kinds: ['ruin', 'event'], languages: 122 },
    ]);
  });
});

describe('lookUp', () => {
  it('reads what Wikidata knows', async () => {
    const { wikimedia } = pretend({
      'wd:Q43332': [
        {
          item: entity('Q43332'),
          where: 'Point(14.489722222 40.750555555)',
          area: '660000',
          countries: 'Italy',
          continents: 'Europe',
          inside: 'Metropolitan City of Naples|Campania|Italy',
        },
      ],
    });
    expect((await lookUp(wikimedia, ['Q43332'])).get('Q43332')).toEqual({
      lat: 40.750555555,
      lon: 14.489722222,
      areaKm2: 0.66,
      year: null,
      countries: ['Italy'],
      continents: ['Europe'],
      inside: ['Metropolitan City of Naples', 'Campania', 'Italy'],
    });
  });

  it('leaves out what is not on Earth', async () => {
    const { wikimedia } = pretend({
      VALUES: [{ item: entity('Q1'), where: `<${entity('Q111')}> Point(137.4 -4.6)` }],
    });
    expect(await lookUp(wikimedia, ['Q1'])).toEqual(new Map());
  });

  it('asks about a few places at a time', async () => {
    const { wikimedia, asked } = pretend({});
    await lookUp(
      wikimedia,
      Array.from({ length: 400 }, (_, i) => `Q${i}`),
    );
    expect(asked.length).toBe(3);
  });
});

describe('lookUpNames', () => {
  it('reads the description and all other names', async () => {
    const { wikimedia } = pretend({
      VALUES: [
        { item: entity('Q43332'), description: 'ancient Roman city', aliases: 'Pompeji|Pompeya' },
        { item: entity('Q1'), aliases: '' },
      ],
    });
    expect([...(await lookUpNames(wikimedia, ['Q43332', 'Q1']))]).toEqual([
      ['Q43332', { description: 'ancient Roman city', aliases: ['Pompeji', 'Pompeya'] }],
      ['Q1', { description: '', aliases: [] }],
    ]);
  });
});

describe('readPoint', () => {
  it('knows south and west', () => {
    expect(readPoint('Point(-72.5455 -13.1633)')).toEqual({ lat: -13.1633, lon: -72.5455 });
  });
});

describe('readYear', () => {
  it('reads years on both sides of the common era', () => {
    expect(readYear('1945-02-04T00:00:00Z')).toBe(1945);
    expect(readYear('-0490-01-01T00:00:00Z')).toBe(-490);
  });

  it('knows when a date is unknown', () => {
    expect(readYear('http://www.wikidata.org/.well-known/genid/3f1c')).toBe(null);
    expect(readYear(undefined)).toBe(null);
  });
});
