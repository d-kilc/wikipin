import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import {
  answerOf,
  articleLinkOf,
  buyClue,
  cluesOf,
  goOn,
  isInSight,
  mainHeadingOf,
  mapOf,
  pressMap,
  puzzle,
  readPin,
  resume,
  roundOf,
  seaBetween,
  setTextSize,
  whiteInTheAtlantic,
} from './play.ts';

const SCREENS: Record<string, (page: Page) => Promise<unknown>> = {
  round: async (page) => {
    await page.goto('/');
    await expect(mapOf(page)).toBeVisible();
  },
  result: (page) => resume(page, 'revealed', 1),
  summary: (page) => resume(page, 'finished', 5),
  'open answer': async (page) => {
    await resume(page, 'finished', 5);
    await roundOf(page, 'Pompeii').click();
    await expect(answerOf(page)).toBeVisible();
  },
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

    await setTextSize(page, '200%');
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

for (const { phone, text, ...size } of [
  { phone: 'a small phone', text: '100%', width: 320, height: 568 },
  { phone: 'a small phone with large text', text: '130%', width: 320, height: 568 },
  { phone: 'a small phone on its side', text: '100%', width: 568, height: 320 },
]) {
  test(`${phone} shows the whole answer that opens`, async ({ page }) => {
    await page.setViewportSize(size);
    await resume(page, 'finished', 5);
    await setTextSize(page, text);

    for (const { title } of puzzle.rounds) {
      await roundOf(page, title).click();
      await expect.poll(() => articleLinkOf(page).evaluate(isInSight), title).toBe(true);
      await expect(answerOf(page).getByRole('heading', { name: title })).toBeInViewport();
    }
  });
}

test('the map shows names', async ({ page }) => {
  await page.goto('/');
  await expect(mapOf(page)).toBeVisible();
  await expect.poll(() => whiteInTheAtlantic(page)).toBeGreaterThan(0);
});

test('rows that open can be told apart in high contrast', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await resume(page, 'revealed', 1);

  const [triangle, background] = await page.evaluate(() => {
    const row = document.querySelector('.answer summary') ?? document.body;
    return [getComputedStyle(row, '::before'), getComputedStyle(document.documentElement)].map(
      (style) => style.backgroundColor,
    );
  });
  expect(triangle).not.toBe(background);
});

test('a new screen starts at its top', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await resume(page, 'revealed', 1);
  await setTextSize(page, '150%');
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

test('a much smaller window still shows the whole flight', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  // This one goes from north to south, so it needs the height of the map.
  await resume(page, 'revealed', 3);
  await expect(mapOf(page)).toBeVisible();

  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.locator('.flight-start')).toBeInViewport();
  await expect(page.locator('.flight-end')).toBeInViewport();
});

test('the map shows the world in the right place', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => seaBetween(page, 0.5, 0.5), 'the Sahara').toBe(0);
  await expect.poll(() => seaBetween(page, 0.3, 0.3), 'the Atlantic').toBe(1);

  await pressMap(page, 0.5, 0.5);
  const { lat, lon } = await readPin(page);
  expect(Math.abs(lat - 22)).toBeLessThan(1);
  expect(Math.abs(lon - 12)).toBeLessThan(1);
});

test('the map credits everyone it comes from', async ({ page }) => {
  await page.goto('/');

  for (const name of ['OpenFreeMap', 'OpenMapTiles', 'OpenStreetMap']) {
    await expect(page.getByRole('link', { name })).toBeInViewport({ ratio: 1 });
  }
});

test('nothing moves for people who prefer less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await resume(page, 'revealed', 1);
  await expect(mapOf(page)).toBeVisible();

  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});
