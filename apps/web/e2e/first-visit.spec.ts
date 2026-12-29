import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import {
  buyClue,
  cluesOf,
  confirmPin,
  goOn,
  isInSight,
  mainHeadingOf,
  mapOf,
  pressMap,
  resume,
} from './play.ts';

test.use({ isFirstVisit: true });

const tutorialOf = (page: Page) => page.getByRole('region', { name: 'How to play' });
const nextOf = (page: Page) => page.getByRole('button', { name: 'Next', exact: true });

/** The steps, and what a player does to get to each one from the one before it. */
const STEPS = [
  { title: 'Read the clues', reach: (page: Page) => page.goto('/') },
  { title: 'Pin the place', reach: (page: Page) => nextOf(page).click() },
  { title: 'Confirm your pin', reach: (page: Page) => pressMap(page, 0.6, 0.5) },
];

test('a new player is shown around in the first round, and never again', async ({ page }) => {
  for (const [i, { title, reach }] of STEPS.entries()) {
    await reach(page);
    await expect(tutorialOf(page).getByRole('heading')).toHaveText(`${title} ${i + 1} of 3`);
  }
  await confirmPin(page);
  await expect(tutorialOf(page)).toBeHidden();

  await goOn(page, 'Next round');
  await expect(mainHeadingOf(page)).toHaveText('Round 2 of 5');
  await expect(tutorialOf(page)).toBeHidden();

  await page.goto('/?practice=2');
  await expect(mainHeadingOf(page)).toHaveText('Round 1 of 5');
  await expect(tutorialOf(page)).toBeHidden();
});

test('the tutorial comes back until a pin is confirmed', async ({ page }) => {
  await page.goto('/');
  await nextOf(page).click();
  await page.reload();
  await expect(tutorialOf(page)).toContainText('Read the clues');

  // Going straight to the map skips ahead.
  await pressMap(page, 0.6, 0.5);
  await expect(tutorialOf(page)).toContainText('Confirm your pin');
  await page.reload();
  await expect(tutorialOf(page)).toContainText('Confirm your pin');
});

test('someone with a finished game is not new', async ({ page }) => {
  await resume(page, 'finished', 5, { inPractice: true });
  await goOn(page, 'Play again');

  await expect(mainHeadingOf(page)).toHaveText('Round 1 of 5');
  await expect(tutorialOf(page)).toBeHidden();
});

test('a hint can be bought once the clues are read', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Another Hint' })).toBeDisabled();

  await nextOf(page).click();
  await buyClue(page);
  await pressMap(page, 0.6, 0.5);
  await expect(tutorialOf(page)).toContainText('up to 850');
});

test('no step has accessibility problems', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  for (const { title, reach } of STEPS) {
    await reach(page);
    await expect(mapOf(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations, title).toEqual([]);
  }
});

test('every step fits every phone', async ({ page }) => {
  const phones = {
    'a small phone': { width: 320, height: 533 },
    'a phone with the bars of its browser': { width: 375, height: 553 },
    'a phone on its side': { width: 740, height: 340 },
    'a small phone on its side': { width: 568, height: 320 },
  };

  for (const { title, reach } of STEPS) {
    await reach(page);
    await expect(mapOf(page)).toBeVisible();

    for (const [phone, size] of Object.entries(phones)) {
      await page.setViewportSize(size);
      const words = await tutorialOf(page).locator('h2, p').all();
      for (const part of [...words, ...(await cluesOf(page).all())]) {
        const what = `${title}, ${phone}: ${await part.textContent()}`;
        await expect.poll(() => part.evaluate(isInSight), what).toBe(true);
      }
      await expect(page.locator('.main-button')).toBeInViewport({ ratio: 1 });
    }
  }
});

test('every step fits a small phone with double-size text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });

  for (const { title, reach } of STEPS) {
    await reach(page);
    await expect(mapOf(page)).toBeVisible();
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, title).toBe(0);
  }
});

test('large text stays in sight until the button leads to the map', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await expect(mapOf(page)).toBeVisible();
  await page.addStyleTag({ content: 'html { font-size: 150%; }' });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

  const words = tutorialOf(page).getByRole('paragraph');
  await expect.poll(() => words.evaluate(isInSight)).toBe(true);
  await nextOf(page).click();
  await expect(words).toContainText('Put your pin');
  await expect.poll(() => words.evaluate(isInSight)).toBe(true);

  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Place your pin on the map' }).click();
  await expect(mapOf(page)).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.crosshair'), 'only for the keyboard').toBeHidden();
});
