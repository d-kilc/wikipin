import { describe, expect, it } from 'vitest';
import type { Wikimedia } from './wikimedia.ts';
import { median, readArticles } from './wikipedia.ts';

function pretend(...parts: unknown[]) {
  const asked: URLSearchParams[] = [];
  const wikimedia: Wikimedia = {
    ask: async (url) => {
      asked.push(new URL(url).searchParams);
      return parts.shift() ?? { query: { pages: [] } };
    },
  };
  return { wikimedia, asked };
}

describe('readArticles', () => {
  it('puts an article together from several answers', async () => {
    const { wikimedia, asked } = pretend(
      {
        continue: { clcontinue: '43332|Ruins', continue: '||' },
        query: {
          pages: [
            {
              title: 'Pompeii',
              description: 'Ancient Roman city near modern Naples, Italy',
              coordinates: [{ lat: 40.75, lon: 14.48611, globe: 'earth' }],
              categories: [{ title: 'Category:79 disestablishments' }],
              pageviews: { '2026-12-01': 9000, '2026-12-02': 90_000, '2026-12-03': null },
            },
          ],
        },
      },
      {
        query: {
          pages: [
            {
              title: 'Pompeii',
              categories: [{ title: 'Category:Ruins in Italy' }],
              redirects: [{ title: 'Pompeji' }],
              pageviews: { '2026-12-01': 9000, '2026-12-02': 90_000, '2026-12-04': 9500 },
            },
          ],
        },
      },
    );

    expect((await readArticles(wikimedia, ['Pompeii'])).get('Pompeii')).toEqual({
      title: 'Pompeii',
      description: 'Ancient Roman city near modern Naples, Italy',
      lat: 40.75,
      lon: 14.48611,
      views: 9500,
      names: ['Pompeji'],
      categories: ['79 disestablishments', 'Ruins in Italy'],
    });
    expect(asked[1]?.get('clcontinue')).toBe('43332|Ruins');
  });

  it('leaves out what does not exist, and points on other planets', async () => {
    const { wikimedia } = pretend({
      query: {
        pages: [
          { title: 'Nowhere', missing: true },
          { title: 'Gale (crater)', coordinates: [{ lat: -5.4, lon: 137.8, globe: 'mars' }] },
        ],
      },
    });
    const articles = await readArticles(wikimedia, ['Nowhere', 'Gale (crater)']);
    expect([...articles.keys()]).toEqual(['Gale (crater)']);
    expect(articles.get('Gale (crater)')?.lat).toBe(null);
  });

  it('asks about 50 articles at a time', async () => {
    const { wikimedia, asked } = pretend();
    await readArticles(
      wikimedia,
      Array.from({ length: 120 }, (_, i) => `Place ${i}`),
    );
    expect(asked.map((parameters) => parameters.get('titles')?.split('|').length)).toEqual([
      50, 50, 20,
    ]);
  });
});

describe('median', () => {
  it('ignores a day in the news', () => {
    expect(median([100, 110, 90, 25_000, 105])).toBe(105);
  });
});
