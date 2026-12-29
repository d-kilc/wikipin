import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';

export const MAP_SERVER = 'https://tiles.openfreemap.org';

/** What the real server says about itself, except that one tile holds the whole world. */
export const MAP_SOURCE = {
  tilejson: '3.0.0',
  tiles: [`${MAP_SERVER}/{z}/{x}/{y}.pbf`],
  maxzoom: 0,
  attribution:
    '<a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
};
/** Rough coasts and borders from Natural Earth, which is in the public domain. */
const WORLD = readFileSync(new URL('./world.pbf', import.meta.url));

interface Fixtures {
  /** Matches the errors that a test causes on purpose. */
  expectedErrors: RegExp | undefined;
  /** Whether nobody has played in this browser before. Then the first round has a tutorial. */
  isFirstVisit: boolean;
  quietPage: undefined;
}

/**
 * Use this `test` instead of Playwright's own. After every test it also checks that the page
 * contacted no other site, Wikipedia included, and logged no errors.
 *
 * The map comes from OpenFreeMap, which doesn't want programs to collect its tiles. So tests never
 * reach it, and get a small world of their own.
 */
export const test = base.extend<Fixtures>({
  expectedErrors: [undefined, { option: true }],
  isFirstVisit: [false, { option: true }],

  quietPage: [
    async ({ context, baseURL, expectedErrors, isFirstVisit }, use) => {
      const otherSites: string[] = [];
      const errors: string[] = [];

      await context.route(`${MAP_SERVER}/**`, (route) => {
        const headers = { 'access-control-allow-origin': '*' };
        return route.request().url() === `${MAP_SERVER}/planet`
          ? route.fulfill({ json: MAP_SOURCE, headers })
          : route.fulfill({ body: WORLD, headers });
      });

      context.on('request', (request) => {
        const { protocol, origin } = new URL(request.url());
        if (protocol.startsWith('http') && origin !== baseURL && origin !== MAP_SERVER) {
          otherSites.push(request.url());
        }
      });
      context.on('weberror', (error) => errors.push(error.error().message));
      context.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });

      await context.addInitScript(() => {
        const log = console.error;
        // Firefox would pass on only the word "Error", without what went wrong.
        console.error = (...parts) =>
          log(...parts.map((part) => (part instanceof Error ? part.message : part)));

        // As soon as a page is being left, Safari's engine drops its downloads. The map then logs
        // errors that nobody will see.
        addEventListener('beforeunload', () => {
          console.error = () => {};
        });
      });

      if (!isFirstVisit) {
        await context.addInitScript(() => {
          // A new tab starts out empty, and an empty page has no storage.
          if (location.href !== 'about:blank') localStorage.setItem('wikiplace:has-played', 'yes');
        });
      }

      await use(undefined);

      const surprises = errors.filter((error) => !expectedErrors?.test(error));
      // Soft, so that one problem doesn't hide the other.
      expect.soft(otherSites, 'requests to other sites').toEqual([]);
      expect.soft(surprises, 'errors in the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
