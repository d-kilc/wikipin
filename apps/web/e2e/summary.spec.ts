import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import {
  articleLinkOf,
  cluesOf,
  gapBetweenAnswers,
  mainHeadingOf,
  mapOf,
  puzzle,
  resume,
} from './play.ts';

test('every answer opens to what it is and to its article', async ({ page }) => {
  await resume(page, 'finished', 5);

  for (const { title, description, wikipediaUrl } of puzzle.rounds) {
    await expect(page.getByText(description)).toBeHidden();
    await page.getByText(title, { exact: true }).click();

    await expect(page.getByText(description)).toBeVisible();
    // The one before it has closed.
    await expect(articleLinkOf(page)).toHaveCount(1);
    await expect(articleLinkOf(page)).toHaveAttribute('href', wikipediaUrl);
  }
});

test('opening an answer leaves the map where the player moved it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Only a tall phone has a map that gets lower when an answer opens.
  await page.setViewportSize({ width: 390, height: 844 });
  await resume(page, 'finished', 5);
  await expect(mapOf(page)).toBeVisible();

  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.waitForTimeout(300);
  const zoomedIn = await gapBetweenAnswers(page);
  const mapHeight = async () => (await mapOf(page).boundingBox())?.height ?? 0;
  const before = await mapHeight();

  await page.getByText('Pompeii', { exact: true }).click();
  await expect.poll(mapHeight).toBeLessThan(before);
  await page.waitForTimeout(300);
  expect(await gapBetweenAnswers(page)).toBe(zoomedIn);
});

test('the summary leads to the other practice puzzle', async ({ page }) => {
  await resume(page, 'finished', 5);
  await page.getByRole('link', { name: 'Next puzzle' }).click();

  await expect(mainHeadingOf(page)).toHaveText('Round 1 of 5');
  await expect(cluesOf(page)).toHaveCount(3);
  await expect(cluesOf(page)).not.toHaveText(puzzle.rounds[0]?.startingClues ?? []);
});

// These replace the clipboard and the share menu, because the real ones belong to the computer that
// runs the tests.
test.describe('the results', () => {
  const RESULTS =
    /^Wikiplace practice 1: \d,\d{3}\/5,000\n(🟩|🟨|🟥){5}\nhttp:\/\/localhost:4173\/\?practice=1$/u;
  const sentFrom = (page: Page) => page.evaluate(() => document.documentElement.dataset.sent ?? '');

  test('can be copied', async ({ page }) => {
    await page.addInitScript(() => {
      const writeText = async (text: string) => {
        document.documentElement.dataset.sent = text;
      };
      Object.defineProperty(navigator, 'clipboard', { value: { writeText } });
      Object.defineProperty(navigator, 'canShare', { value: undefined });
    });
    await resume(page, 'finished', 5);
    await page.getByRole('button', { name: 'Copy results' }).click();

    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('Copied');
    expect(await sentFrom(page)).toMatch(RESULTS);
    await expect(page.getByRole('button', { name: 'Copy results' })).toBeVisible();
  });

  test('can be copied without https', async ({ page }) => {
    await page.addInitScript(() => {
      document.execCommand = () => {
        const { value, selectionStart, selectionEnd } =
          document.activeElement as HTMLTextAreaElement;
        document.documentElement.dataset.sent = value.slice(selectionStart, selectionEnd);
        return true;
      };
      Object.defineProperty(navigator, 'clipboard', { value: undefined });
      Object.defineProperty(navigator, 'canShare', { value: undefined });
    });
    await resume(page, 'finished', 5);
    await page.getByRole('button', { name: 'Copy results' }).focus();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('button', { name: 'Copied' })).toBeFocused();
    expect(await sentFrom(page)).toMatch(RESULTS);
  });

  test('say so when they could not be copied', async ({ page }) => {
    await page.addInitScript(() => {
      document.execCommand = () => false;
      Object.defineProperty(navigator, 'clipboard', { value: undefined });
      Object.defineProperty(navigator, 'canShare', { value: undefined });
    });
    await resume(page, 'finished', 5);
    await page.getByRole('button', { name: 'Copy results' }).click();

    await expect(page.getByRole('status')).toHaveText('Copying didn’t work');
  });
});
