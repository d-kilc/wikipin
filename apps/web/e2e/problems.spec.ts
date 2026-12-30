import { expect, MAP_SERVER, MAP_SOURCE, TODAY, test } from './fixtures.ts';
import {
  answerOf,
  articleLinkOf,
  cluesOf,
  confirmPin,
  goOn,
  isInSight,
  mainHeadingOf,
  mapOf,
  pinOf,
  pressMap,
  resume,
  roundOf,
  seaBetween,
} from './play.ts';

const PUZZLE = `**/puzzles/${TODAY}.json`;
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

  test('a map that never comes can be reloaded after a while', async ({ page }) => {
    await page.route(`${MAP_SERVER}/**`, () => {});
    await page.goto('/');
    const reload = page.getByRole('button', { name: 'Reload the page' });
    await expect(page.getByText('Loading the map')).toBeVisible();
    await expect(reload).toBeHidden();

    // CSS counts the seconds, so this skips them.
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.finish();
    });
    await page.unroute(`${MAP_SERVER}/**`);
    await reload.click();
    await expect(mapOf(page)).toBeVisible();
  });

  test('the world stands in for closer parts that are missing', async ({ page }) => {
    await page.route(`${MAP_SERVER}/planet`, (route) =>
      route.fulfill({
        json: { ...MAP_SOURCE, maxzoom: 14 },
        headers: { 'access-control-allow-origin': '*' },
      }),
    );
    // Only the tile of the whole world, 0/0/0, still comes.
    await page.route(/[1-9]\d*\/\d+\/\d+\.pbf$/, (route) => route.abort());
    const missing = page.waitForEvent('requestfailed');
    await resume(page, 'revealed', 1);
    await missing;
    // The camera needs a second to get to the flight.
    await page.waitForTimeout(1000);
    expect(await seaBetween(page, 0, 1)).toBeGreaterThan(0.2);

    await goOn(page, 'Next round');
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
    await page.getByRole('button', { name: 'Another Hint' }).click();

    await page.unroute(MAP_CODE);
    await page.getByRole('button', { name: 'Reload the page' }).click();
    await expect(mapOf(page)).toBeVisible();
    await expect(cluesOf(page)).toHaveCount(4);
  });

  test('the answers and their articles are still there', async ({ page }) => {
    await page.route(MAP_CODE, (route) => route.abort());
    await resume(page, 'finished', 5);
    await expect(page.getByRole('alert')).toContainText('The map didn’t load.');

    await roundOf(page, 'Pompeii').click();
    await expect(answerOf(page)).toHaveAccessibleName('Pompeii');
    await expect.poll(() => articleLinkOf(page).evaluate(isInSight)).toBe(true);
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
