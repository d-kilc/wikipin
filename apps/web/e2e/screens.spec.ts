import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { cluesOf, mapOf, pressMap, readPin, resume } from './play.ts';

const SCREENS: Record<string, (page: Page) => Promise<unknown>> = {
  round: async (page) => {
    await page.goto('/');
    await expect(mapOf(page)).toBeVisible();
  },
  result: (page) => resume(page, 'revealed', 1),
  summary: (page) => resume(page, 'finished', 5),
};

for (const [name, open] of Object.entries(SCREENS)) {
  test(`the ${name} fits a small phone, even with double-size text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page);
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    expect(await overflow()).toBe(0);

    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    expect(await overflow()).toBe(0);
  });

  test(`the ${name} has no accessibility problems, in light or dark mode`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await expect(mapOf(page)).toBeVisible();

    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations, colorScheme).toEqual([]);
    }
  });
}

test('the main button is on screen without scrolling, even on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Show another clue' }).click();
  await expect(cluesOf(page)).toHaveCount(6);

  await expect(page.getByRole('button', { name: 'Place your pin' })).toBeInViewport({ ratio: 1 });
});

test('the map shows the world in the right place', async ({ page }) => {
  /** The colour in the middle of the map, or this far to the left of it. */
  const colourAt = async (left: number) => {
    const box = await mapOf(page).boundingBox();
    if (!box) throw new Error('The map is not on the page');
    const x = box.x + box.width * (0.5 - left);
    const y = box.y + box.height / 2;
    const picture = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });

    return page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const context = document.createElement('canvas').getContext('2d');
      context?.drawImage(image, 0, 0);
      const [red = 0, , blue = 0] = context?.getImageData(0, 0, 1, 1).data ?? [];
      return red > blue ? 'sand' : 'sea';
    }, picture.toString('base64'));
  };

  await page.goto('/');
  await expect.poll(() => colourAt(0), 'the Sahara').toBe('sand');
  await expect.poll(() => colourAt(0.2), 'the Atlantic').toBe('sea');

  await pressMap(page, 0.5, 0.5);
  const { lat, lon } = await readPin(page);
  expect(Math.abs(lat - 22)).toBeLessThan(1);
  expect(Math.abs(lon - 12)).toBeLessThan(1);
});

test('the map credits everyone whose data it shows', async ({ page }) => {
  await page.goto('/');

  for (const name of ['NASA Earth Observatory', 'OpenFreeMap', 'OpenMapTiles', 'OpenStreetMap']) {
    await expect(page.getByRole('link', { name })).toBeInViewport({ ratio: 1 });
  }
});

test('nothing moves for people who prefer less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await resume(page, 'revealed', 1);
  await expect(mapOf(page)).toBeVisible();

  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});
