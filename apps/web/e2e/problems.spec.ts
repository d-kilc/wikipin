import { expect, MAP_SERVER, test } from './fixtures.ts';
import { cluesOf, confirmPin, mainHeadingOf, mapOf, pinOf, pressMap } from './play.ts';

const PUZZLE = '**/puzzles/practice-1.json';
const MAP_CODE = '**/assets/WorldMap-*.js';

test('plays on when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
  });
  await page.goto('/');
  await pressMap(page, 0.6, 0.5);
  await confirmPin(page);

  await page.reload();
  await expect(mainHeadingOf(page)).toHaveText('Round 1 of 5');
});

test('a press counts from the moment the map appears', async ({ page }) => {
  // Presses the map in the same step that puts it on the page, before React can do anything else.
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      const map = document.querySelector('[role="application"]');
      if (!map) return;
      observer.disconnect();

      const { x, y, width, height } = map.getBoundingClientRect();
      const middle = { bubbles: true, clientX: x + width / 2, clientY: y + height / 2 };
      for (const type of ['mousedown', 'mouseup', 'click']) {
        map.dispatchEvent(new MouseEvent(type, middle));
      }
    }).observe(document, { subtree: true, childList: true, attributeFilter: ['role'] });
  });
  await page.goto('/');

  await expect(pinOf(page)).toBeVisible();
});

test.describe('when something fails', () => {
  test.use({ expectedErrors: /Failed to load resource|AJAXError|Cross-Origin Request Blocked/ });

  test('a puzzle that does not load can be tried again', async ({ page }) => {
    await page.route(PUZZLE, (route) => route.abort());
    await page.goto('/');
    await expect(page.getByRole('alert')).toContainText('The puzzle didn’t load');

    await page.unroute(PUZZLE);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(cluesOf(page)).toHaveCount(3);
  });

  test('a broken puzzle is not shown', async ({ page }) => {
    await page.route(PUZZLE, (route) => route.fulfill({ json: { rounds: [] } }));
    await page.goto('/');

    await expect(page.getByRole('alert')).toContainText('The puzzle didn’t load');
  });

  for (const [what, address] of Object.entries({
    'the map server': `${MAP_SERVER}/**`,
    'a part of the first map': `${MAP_SERVER}/0/0/0.pbf`,
  })) {
    test(`a reload brings the map back when ${what} was missing`, async ({ page }) => {
      await page.route(address, (route) => route.abort());
      await page.goto('/');
      await expect(page.getByRole('alert')).toContainText('The map didn’t load.');

      await page.unroute(address);
      await page.getByRole('button', { name: 'Reload the page' }).click();
      await pressMap(page, 0.6, 0.5);
      await confirmPin(page);
    });
  }

  test('the game goes on when a later part of the map is missing', async ({ page }) => {
    // As on the real server: closer views need tiles of their own.
    await page.route(`${MAP_SERVER}/planet`, async (route) => {
      const json = { tilejson: '3.0.0', tiles: [`${MAP_SERVER}/{z}/{x}/{y}.pbf`], maxzoom: 14 };
      await route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
    });
    await page.goto('/');
    await expect(mapOf(page)).toBeVisible();

    await page.route(`${MAP_SERVER}/**`, (route) => route.abort());
    const missing = page.waitForEvent('requestfailed');
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Zoom in' }).click();
    await missing;
    await pressMap(page, 0.6, 0.5);
    await confirmPin(page);
  });
});

test.describe('when the map fails', () => {
  // React and the browsers each report it in their own words.
  test.use({
    expectedErrors:
      /Failed to load resource|dynamically imported module|Importing a module script failed|error occurred|WebGL/i,
  });

  test('a reload brings the map back, in the same round', async ({ page }) => {
    await page.route(MAP_CODE, (route) => route.abort());
    await page.goto('/');
    await expect(page.getByRole('alert')).toContainText('The map didn’t load.');
    await page.getByRole('button', { name: 'Show another clue' }).click();

    await page.unroute(MAP_CODE);
    await page.getByRole('button', { name: 'Reload the page' }).click();
    await expect(mapOf(page)).toBeVisible();
    await expect(cluesOf(page)).toHaveCount(4);
  });

  test('a browser without WebGL 2 says so', async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        ...args: unknown[]
      ) {
        return args[0] === 'webgl2' ? null : Reflect.apply(original, this, args);
      } as typeof original;
    });
    await page.goto('/');

    await expect(page.getByRole('alert')).toContainText('WebGL 2 is missing');
  });
});
