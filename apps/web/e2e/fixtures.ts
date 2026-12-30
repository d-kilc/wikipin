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
/**
 * Rough coasts and borders from Natural Earth, which is in the public domain. The one name on it,
 * "Nowhere", is an invented country in the Atlantic.
 */
const WORLD = readFileSync(new URL('./world.pbf', import.meta.url));

/** For the tests it is always this day. The first practice puzzle stands in for it. */
export const TODAY = '2026-12-29';

interface Fixtures {
  /** Matches the errors that a test causes on purpose. */
  expectedErrors: RegExp | undefined;
  /** Whether nobody has played in this browser before. Then the first round has a tutorial. */
  isFirstVisit: boolean;
  /** When the page opens, in local time. Tests that set `page.clock` themselves turn it off. */
  opensAt: string | null;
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
  opensAt: [`${TODAY}T12:00:00`, { option: true }],

  quietPage: [
    async ({ context, browserName, baseURL, expectedErrors, isFirstVisit, opensAt }, use) => {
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
        if (message.type() === 'error' && !isPlaywrights(browserName, message.text())) {
          errors.push(message.text());
        }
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

      if (opensAt) {
        // Only the date is different. Playwright's own clock also replaces the timers, which slows
        // down the map.
        await context.addInitScript((start) => {
          const ahead = Date.parse(start) - Date.now();
          window.Date = class extends Date {
            constructor(...parts: Parameters<typeof Date.UTC> | [number | string | Date] | []) {
              // @ts-expect-error: Date takes all of these, but TypeScript wants one kind at a time.
              super(...(parts.length ? parts : [Date.now()]));
            }
            static override now = () => super.now() + ahead;
          } as DateConstructor;
        }, opensAt);
      }

      if (!isFirstVisit) {
        await context.addInitScript(() => {
          // A new tab starts out empty, and an empty page has no storage.
          if (location.href !== 'about:blank') localStorage.setItem('wikipin:has-played', 'yes');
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

/** Two complaints that Playwright causes by itself, and not the game. */
function isPlaywrights(browserName: string, message: string): boolean {
  switch (browserName) {
    case 'firefox':
      // From the script that steers the browser, when a page is left while it is still loading.
      return message.includes('chrome://juggler/');
    case 'webkit':
      // Before a screenshot it adds an empty style sheet, which the site's security rules refuse.
      // If the site did that itself, the same tests would fail in Chrome.
      return message.startsWith('Refused to apply a stylesheet');
    default:
      return false;
  }
}

export { expect };
