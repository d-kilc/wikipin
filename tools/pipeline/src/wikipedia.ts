import * as z from 'zod/mini';
import type { Wikimedia } from './wikimedia.ts';

/** The most that Wikipedia takes at once. */
const BATCH = 50;

export interface Article {
  title: string;
  /** What it is, in a few words. */
  description: string;
  lat: number | null;
  lon: number | null;
  /** The usual number of readers per day, over the last two months. */
  views: number;
  /** Other names that lead to the article. */
  names: string[];
  /** Without the ones that Wikipedia itself hides. */
  categories: string[];
}

const titles = z._default(z.array(z.object({ title: z.string() })), []);

const partSchema = z.object({
  continue: z.optional(z.record(z.string(), z.string())),
  query: z.object({
    pages: z.array(
      z.object({
        title: z.string(),
        missing: z.optional(z.literal(true)),
        description: z.optional(z.string()),
        coordinates: z._default(
          z.array(z.object({ lat: z.number(), lon: z.number(), globe: z.string() })),
          [],
        ),
        categories: titles,
        redirects: titles,
        pageviews: z._default(z.record(z.string(), z.nullable(z.number())), {}),
      }),
    ),
  }),
});

/** Reads what we need to know about articles. The ones that don't exist are left out. */
export async function readArticles(
  wikimedia: Wikimedia,
  wanted: readonly string[],
): Promise<Map<string, Article>> {
  const articles = new Map<string, Article>();

  for (let start = 0; start < wanted.length; start += BATCH) {
    const parameters = {
      action: 'query',
      format: 'json',
      formatversion: '2',
      maxlag: '5',
      prop: 'coordinates|categories|redirects|description|pageviews',
      coprop: 'globe',
      colimit: 'max',
      clshow: '!hidden',
      cllimit: 'max',
      rdnamespace: '0',
      rdlimit: 'max',
      titles: wanted.slice(start, start + BATCH).join('|'),
    };

    // One answer can come in several parts, and each has another piece of the same articles.
    const daily = new Map<string, number[]>();
    let more: Record<string, string> | undefined = {};
    while (more) {
      const address = `https://en.wikipedia.org/w/api.php?${new URLSearchParams({ ...parameters, ...more })}`;
      const part = partSchema.parse(await wikimedia.ask(address));

      for (const page of part.query.pages) {
        if (page.missing) continue;
        const article = articles.get(page.title) ?? {
          title: page.title,
          description: '',
          lat: null,
          lon: null,
          views: 0,
          names: [],
          categories: [],
        };
        articles.set(page.title, article);

        const point = page.coordinates.find(({ globe }) => globe === 'earth');
        if (point) Object.assign(article, { lat: point.lat, lon: point.lon });
        if (page.description) article.description = page.description;
        article.names.push(...page.redirects.map(({ title }) => title));
        article.categories.push(
          ...page.categories.map(({ title }) => title.replace(/^Category:/, '')),
        );
        const views = Object.values(page.pageviews).filter((count) => count !== null);
        if (views.length > 0) daily.set(page.title, views);
      }
      more = part.continue;
    }
    for (const [title, views] of daily) {
      const article = articles.get(title);
      if (article) article.views = median(views);
    }
  }
  return articles;
}

/** One day in the news doesn't change it. */
export function median(values: readonly number[]): number {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}
