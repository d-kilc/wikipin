import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import {
  answerOf,
  articleLinkOf,
  cluesOf,
  gapBetweenAnswers,
  goOn,
  mainHeadingOf,
  mapOf,
  nextPuzzle,
  pressPlace,
  puzzle,
  resume,
  roundOf,
  spotOf,
} from './play.ts';

test('every answer opens on the map, with what it is and its article', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await resume(page, 'finished', 5);
  await expect(mapOf(page)).toBeVisible();

  for (const [i, { title, description, wikipediaUrl }] of puzzle.rounds.entries()) {
    await roundOf(page, title).click();

    // The one before it has closed.
    await expect(answerOf(page)).toHaveCount(1);
    await expect(answerOf(page)).toHaveAccessibleName(title);
    await expect(answerOf(page)).toContainText(description, { ignoreCase: true });
    await expect(articleLinkOf(page)).toHaveAttribute('href', wikipediaUrl);

    // It is right above or below its place.
    const [box, spot] = [await answerOf(page).boundingBox(), await spotOf(page, i)];
    if (!box) throw new Error('The answer is not on the page');
    expect(spot.x, title).toBeGreaterThan(box.x);
    expect(spot.x, title).toBeLessThan(box.x + box.width);
    const gap = Math.max(box.y - spot.y, spot.y - box.y - box.height);
    expect(gap, title).toBeGreaterThan(15);
    expect(gap, title).toBeLessThan(30);
  }

  await roundOf(page, 'Yalta Conference').click();
  await expect(answerOf(page)).toHaveCount(0);
});

test('a press on a place opens its answer, and a press elsewhere closes it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await resume(page, 'finished', 5);
  await expect(mapOf(page)).toBeVisible();

  await pressPlace(page, 2);
  await expect(answerOf(page)).toHaveAccessibleName('Robben Island');
  await expect(roundOf(page, 'Robben Island')).toHaveAttribute('aria-expanded', 'true');

  // The map stays, so that the player can see what was under the answer.
  const gap = await gapBetweenAnswers(page);
  await pressPlace(page, 2, 60);
  await expect(answerOf(page)).toHaveCount(0);
  await page.waitForTimeout(300);
  expect(await gapBetweenAnswers(page)).toBe(gap);
});

test('closing an answer leads back to all five', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await resume(page, 'finished', 5);
  await expect(mapOf(page)).toBeVisible();
  const all = await gapBetweenAnswers(page);

  await roundOf(page, 'Pompeii').click();
  await expect.poll(() => gapBetweenAnswers(page)).toBeGreaterThan(all);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(answerOf(page)).toHaveCount(0);
  await expect.poll(() => gapBetweenAnswers(page)).toBe(all);
});

test('closing an answer leaves the map where the player moved it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await resume(page, 'finished', 5);
  await expect(mapOf(page)).toBeVisible();

  await roundOf(page, 'Pompeii').click();
  await page.waitForTimeout(300);
  const before = await gapBetweenAnswers(page);
  await page.getByRole('button', { name: 'Zoom out' }).click();
  await page.waitForTimeout(300);
  const zoomedOut = await gapBetweenAnswers(page);
  expect(zoomedOut).toBeLessThan(before);

  await answerOf(page).press('Escape');
  await expect(answerOf(page)).toHaveCount(0);
  await page.waitForTimeout(300);
  expect(await gapBetweenAnswers(page)).toBe(zoomedOut);
});

test('playing again closes the answer', async ({ page }) => {
  await resume(page, 'finished', 5, { inPractice: true });
  await roundOf(page, 'Pompeii').click();
  await expect(answerOf(page)).toBeVisible();
  await goOn(page, 'Play again');

  await expect(mainHeadingOf(page)).toHaveText('Round 1 of 5');
  await expect(answerOf(page)).toHaveCount(0);
});

test('one practice puzzle leads to the other', async ({ page }) => {
  await resume(page, 'finished', 5, { inPractice: true });
  await page.getByRole('link', { name: 'Next puzzle' }).click();

  await expect(mainHeadingOf(page)).toHaveText('Round 1 of 5');
  await expect(cluesOf(page)).toHaveText(nextPuzzle.rounds[0]?.startingClues ?? []);
});

// These replace the clipboard and the share menu, because the real ones belong to the computer that
// runs the tests.
test.describe('the results', () => {
  const RESULTS =
    /^Wikipin December 29\n((💀|😂|👍|😲|🌟) [\d,]+\n){5}Final score: \d,\d{3}\/5,000\nhttp:\/\/localhost:4173\/$/u;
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
