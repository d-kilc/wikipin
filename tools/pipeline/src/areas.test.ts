import { describe, expect, it } from 'vitest';
import { findAreas } from './areas.ts';
import type { Wikimedia } from './wikimedia.ts';

const row = (name: string, word: string) => ({ name: { value: name }, word: { value: word } });

/** Knows one country, one territory and one empire. */
const wikimedia: Wikimedia = {
  ask: async (url) => {
    const sparql = new URL(url).searchParams.get('query') ?? '';
    const bindings = sparql.includes('wd:Q6256;')
      ? [
          row('Peru', 'Peru'),
          row('Peru', 'Peruvian'),
          row('Peru', 'PE'),
          row('Peru', 'Per'),
          row('Peru', 'the land'),
        ]
      : sparql.includes('wd:Q1620908;')
        ? [row('Inca Empire', 'Inca Empire'), row('Inca Empire', 'Inca')]
        : sparql.includes('wdt:P297')
          ? [row('Greenland', 'Greenlandic'), row('Peru', 'Peru')]
          : [];
    return { results: { bindings } };
  },
};

describe('findAreas', () => {
  it('knows what the people and things of a country are called', async () => {
    const { countries, territories, regions } = await findAreas(wikimedia);
    expect(countries).toEqual({ Peru: [['Peru'], ['Peruvian'], ['PE']] });
    expect(territories).toEqual({ Greenland: [['Greenlandic']] });
    expect(regions).toEqual([['Inca', 'Empire'], ['Inca']]);
  });
});
