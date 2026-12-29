import { expect, TODAY, test } from './fixtures.ts';
import {
  buyClue,
  cluesOf,
  confirmPin,
  mainHeadingOf,
  pressMap,
  readResult,
  saveOf,
} from './play.ts';

test('a second tab follows the first', async ({ page, context }) => {
  await page.goto('/');
  const second = await context.newPage();
  await second.goto('/');
  await expect(cluesOf(second)).toHaveCount(3);

  await buyClue(page);
  await expect(cluesOf(second)).toHaveCount(4);
  await pressMap(page, 0.6, 0.5);
  await confirmPin(page);
  await expect(mainHeadingOf(second)).toContainText('away');
  expect(await readResult(second)).toEqual(await readResult(page));
});

test('a tab that was asleep catches up', async ({ page }) => {
  await page.goto('/');
  await pressMap(page, 0.6, 0.5);
  await confirmPin(page);

  // No other tab says anything here, just as when the browser has put this one to sleep.
  await page.evaluate(
    ([key = '', save = '']) => localStorage.setItem(key, save),
    [`wikiplace:${TODAY}`, saveOf('finished', 5)],
  );
  await expect(mainHeadingOf(page)).toContainText('away');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(mainHeadingOf(page)).toHaveText('Thanks for Playing!');
});
