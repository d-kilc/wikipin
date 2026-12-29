import { expect, MAP_SERVER, test } from './fixtures.ts';
import { cluesOf, confirmPin, mainHeadingOf, mapOf, pressMap } from './play.ts';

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

  test('the map can be used without its borders', async ({ page }) => {
    await page.route(`${MAP_SERVER}/**`, (route) => route.abort());
    await page.goto('/');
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
