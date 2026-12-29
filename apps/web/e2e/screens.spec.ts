import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { buyClue, cluesOf, goOn, mainHeadingOf, mapOf, pressMap, readPin, resume } from './play.ts';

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

/** Can the player see this whole element, or do the buttons or the edge of the page hide it? */
const isInSight = (element: Element) => {
  const { left, top, bottom } = element.getBoundingClientRect();
  return [top + 1, bottom - 1].every((y) =>
    element.contains(document.elementFromPoint(left + 1, y)),
  );
};

for (const [phone, size] of Object.entries({
  'a small phone': { width: 320, height: 568 },
  'a phone on its side': { width: 740, height: 340 },
  'a small phone on its side': { width: 568, height: 320 },
})) {
  test(`${phone} always shows the main button and the newest clue`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await expect(cluesOf(page)).toHaveCount(3);

    const mainButton = page.getByRole('button', { name: 'Place your pin' });
    const check = async (clue: Locator) => {
      expect(await clue.evaluate(isInSight), await clue.innerText()).toBe(true);
      await expect(mainButton).toBeInViewport({ ratio: 1 });
    };

    for (const clue of await cluesOf(page).all()) await check(clue);
    for (let i = 0; i < 3; i++) {
      await buyClue(page);
      await check(cluesOf(page).last());
    }
  });
}

test('a new screen starts at its top', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await resume(page, 'revealed', 1);
  await page.addStyleTag({ content: 'html { font-size: 150%; }' });
  const scrollY = () => page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect(await scrollY()).toBeGreaterThan(0);

  await goOn(page, 'Next round');
  await expect(mainHeadingOf(page)).toHaveText('Round 2 of 5');
  expect(await scrollY()).toBe(0);
});

test('a reload leaves a small phone at the map', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  for (let i = 0; i < 3; i++) await buyClue(page);
  await page.evaluate(() => window.scrollTo(0, 0));

  await page.reload();
  await expect(cluesOf(page)).toHaveCount(6);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('text beside the map scrolls below the title, and not through it', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 340 });
  await page.goto('/');
  for (let i = 0; i < 3; i++) await buyClue(page);

  const isPanelBehind = (title: Element) => {
    const { left, bottom } = title.getBoundingClientRect();
    return document.elementFromPoint(left + 1, bottom - 1)?.closest('.panel') !== null;
  };
  expect(await mainHeadingOf(page).evaluate(isPanelBehind)).toBe(false);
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
